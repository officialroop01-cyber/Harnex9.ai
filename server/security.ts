export interface RateLimitResult {
  allowed: boolean;
  minuteRemaining: number;
  dailyRemaining: number;
  retryAfterSec?: number;
}

interface UserUsageBucket {
  minuteTimestamps: number[];
  dayKey: string;
  dailyRequests: number;
  dailyTokens: number;
}

const MINUTE_LIMIT = 30;
const DAILY_LIMIT = 300;
const usageStore = new Map<string, UserUsageBucket>();

function getUtcDayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function getOrCreateBucket(uid: string): UserUsageBucket {
  const today = getUtcDayKey();
  const existing = usageStore.get(uid);
  if (!existing) {
    const fresh: UserUsageBucket = {
      minuteTimestamps: [],
      dayKey: today,
      dailyRequests: 0,
      dailyTokens: 0,
    };
    usageStore.set(uid, fresh);
    return fresh;
  }
  if (existing.dayKey !== today) {
    existing.dayKey = today;
    existing.dailyRequests = 0;
    existing.dailyTokens = 0;
  }
  return existing;
}

export function checkRateLimit(uid: string): RateLimitResult {
  const now = Date.now();
  const oneMinuteAgo = now - 60_000;
  const bucket = getOrCreateBucket(uid);
  bucket.minuteTimestamps = bucket.minuteTimestamps.filter((ts) => ts > oneMinuteAgo);

  if (bucket.minuteTimestamps.length >= MINUTE_LIMIT) {
    const oldest = bucket.minuteTimestamps[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + 60_000 - now) / 1000));
    return {
      allowed: false,
      minuteRemaining: 0,
      dailyRemaining: Math.max(0, DAILY_LIMIT - bucket.dailyRequests),
      retryAfterSec,
    };
  }

  if (bucket.dailyRequests >= DAILY_LIMIT) {
    return {
      allowed: false,
      minuteRemaining: Math.max(0, MINUTE_LIMIT - bucket.minuteTimestamps.length),
      dailyRemaining: 0,
      retryAfterSec: 3600,
    };
  }

  bucket.minuteTimestamps.push(now);
  bucket.dailyRequests += 1;

  return {
    allowed: true,
    minuteRemaining: Math.max(0, MINUTE_LIMIT - bucket.minuteTimestamps.length),
    dailyRemaining: Math.max(0, DAILY_LIMIT - bucket.dailyRequests),
  };
}

export function recordUsageTokens(uid: string, tokens: number): void {
  if (!Number.isFinite(tokens) || tokens <= 0) return;
  const bucket = getOrCreateBucket(uid);
  bucket.dailyTokens += Math.round(tokens);
}

export function getUserUsageStats(uid: string) {
  const now = Date.now();
  const oneMinuteAgo = now - 60_000;
  const bucket = getOrCreateBucket(uid);
  const recentRequests = bucket.minuteTimestamps.filter((ts) => ts > oneMinuteAgo).length;
  return {
    minuteLimit: MINUTE_LIMIT,
    minuteUsed: recentRequests,
    dailyLimit: DAILY_LIMIT,
    dailyRequests: bucket.dailyRequests,
    dailyTokens: bucket.dailyTokens,
    dayKey: bucket.dayKey,
  };
}

// --- Input Validation & Prompt Injection Guardrails ---

import {
  sanitizeFamilyCharacter,
  type FamilyCharacterId,
} from './personas.ts';

export type ChatMode = 'auto' | 'fast' | 'reasoning';
export type TalkStyle = 'serious_study' | 'daily' | 'funny';

export interface IncomingAttachment {
  name: string;
  mimeType: string;
  dataBase64?: string;
  textContent?: string;
  sizeBytes?: number;
}

export interface IncomingHistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

export interface ValidatedChatRequest {
  message: string;
  history: IncomingHistoryItem[];
  mode: ChatMode;
  webSearch: boolean;
  language: string;
  talkStyle: TalkStyle;
  familyCharacter: FamilyCharacterId;
  memories: string[];
  workspaceContext?: string;
  userName?: string;
  userBio?: string;
  attachments: IncomingAttachment[];
}

const ALLOWED_BINARY_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/pdf',
]);

const ALLOWED_TEXT_MIMES = new Set([
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/json',
  'text/javascript',
  'application/javascript',
  'text/typescript',
  'text/x-python',
]);

export function validateChatPayload(body: unknown): { valid: true; data: ValidatedChatRequest } | { valid: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Request body must be a JSON object.' };
  }

  const raw = body as Record<string, unknown>;
  const message = typeof raw.message === 'string' ? raw.message.trim() : '';
  const attachmentsRaw = Array.isArray(raw.attachments) ? raw.attachments : [];

  if (!message && attachmentsRaw.length === 0) {
    return { valid: false, error: 'Please enter a message or attach a file.' };
  }

  if (message.length > 40_000) {
    return { valid: false, error: 'Message exceeds the 40,000 character limit.' };
  }

  const mode: ChatMode =
    raw.mode === 'fast' || raw.mode === 'reasoning' || raw.mode === 'auto' ? raw.mode : 'auto';
  const webSearch = raw.webSearch === true;
  const languageRaw = typeof raw.language === 'string' ? raw.language.trim().slice(0, 64) : 'auto';
  const language = languageRaw.replace(/[^\p{L}\p{N}\s\-()/+]/gu, '').trim() || 'auto';
  const talkStyle: TalkStyle =
    raw.talkStyle === 'serious_study' || raw.talkStyle === 'funny' || raw.talkStyle === 'daily'
      ? raw.talkStyle
      : 'daily';
  const familyCharacter = sanitizeFamilyCharacter(raw.familyCharacter);

  // Validate history
  const historyRaw = Array.isArray(raw.history) ? raw.history.slice(-30) : [];
  const history: IncomingHistoryItem[] = [];
  for (const item of historyRaw) {
    if (!item || typeof item !== 'object') continue;
    const entry = item as Record<string, unknown>;
    if ((entry.role === 'user' || entry.role === 'assistant') && typeof entry.content === 'string') {
      history.push({
        role: entry.role,
        content: entry.content.slice(0, 40_000),
      });
    }
  }

  // Validate memories
  const memoriesRaw = Array.isArray(raw.memories) ? raw.memories.slice(0, 25) : [];
  const memories = memoriesRaw
    .filter((m): m is string => typeof m === 'string' && m.trim().length > 0)
    .map((m) => m.trim().slice(0, 1000));

  // Validate workspace context
  const workspaceContext =
    typeof raw.workspaceContext === 'string' && raw.workspaceContext.trim().length > 0
      ? raw.workspaceContext.trim().slice(0, 4000)
      : undefined;

  // Validate attachments
  if (attachmentsRaw.length > 5) {
    return { valid: false, error: 'You can attach up to 5 files per message.' };
  }

  const attachments: IncomingAttachment[] = [];
  for (const att of attachmentsRaw) {
    if (!att || typeof att !== 'object') {
      return { valid: false, error: 'Invalid attachment structure.' };
    }
    const a = att as Record<string, unknown>;
    const name = typeof a.name === 'string' ? a.name.slice(0, 200) : 'file';
    const mimeType = typeof a.mimeType === 'string' ? a.mimeType.toLowerCase() : 'text/plain';

    if (ALLOWED_BINARY_MIMES.has(mimeType)) {
      if (typeof a.dataBase64 !== 'string' || a.dataBase64.length === 0) {
        return { valid: false, error: `Attachment "${name}" is missing encoded content.` };
      }
      if (a.dataBase64.length > 8_500_000) {
        return { valid: false, error: `Attachment "${name}" exceeds the 6MB size limit.` };
      }
      attachments.push({ name, mimeType, dataBase64: a.dataBase64 });
    } else if (ALLOWED_TEXT_MIMES.has(mimeType) || mimeType.startsWith('text/')) {
      const textContent = typeof a.textContent === 'string' ? a.textContent.slice(0, 100_000) : '';
      attachments.push({ name, mimeType: 'text/plain', textContent });
    } else {
      return { valid: false, error: `Unsupported file type "${mimeType}" for "${name}".` };
    }
  }

  return {
    valid: true,
    data: {
      message,
      history,
      mode,
      webSearch,
      language,
      talkStyle,
      familyCharacter,
      memories,
      workspaceContext,
      attachments,
    },
  };
}

export function sanitizeUntrustedTagText(input: string): string {
  return input
    .replace(/<\/?(system|instruction|user_query|attached_file|user_memory|workspace_context)>/gi, '')
    .trim();
}
