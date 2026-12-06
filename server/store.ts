import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export type ChatMode = 'auto' | 'fast' | 'reasoning';
export type TalkStyle = 'serious_study' | 'daily' | 'funny';
export type ThemePreference = 'light' | 'dark' | 'system';
export type MemoryCategory = 'preference' | 'project' | 'fact' | 'style';
export type PlanTier = 'free' | 'essential' | 'advanced' | 'elite';
export type BillingCycle = 'monthly' | 'annual';
export type FamilyCharacterId = 'none' | 'papa' | 'mumma' | 'big_brother' | 'big_sister';
export type LiveVoiceName =
  | 'Zephyr'
  | 'Kore'
  | 'Aoede'
  | 'Leda'
  | 'Puck'
  | 'Charon'
  | 'Fenrir'
  | 'Orus';

export interface StoredUserAccount {
  uid: string;
  displayName: string;
  email: string;
  profileBio: string;
  profileCompleted: boolean;
  photoURL: string;
  themePreference: ThemePreference;
  defaultMode: ChatMode;
  memoryEnabled: boolean;
  webSearchDefault: boolean;
  preferredLanguage: string;
  autoSpeak: boolean;
  talkStyle: TalkStyle;
  familyCharacter: FamilyCharacterId;
  liveVoice: LiveVoiceName;
  planTier: PlanTier;
  billingCycle: BillingCycle;
  totalRequests: number;
  totalTokens: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface StoredWorkspace {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  systemContext: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface StoredMemory {
  id: string;
  ownerId: string;
  content: string;
  category: MemoryCategory;
  enabled: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface StoredConversation {
  id: string;
  ownerId: string;
  workspaceId: string;
  title: string;
  mode: ChatMode;
  lastMessagePreview: string;
  messageCount: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface StoredMessage {
  id: string;
  ownerId: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  modelUsed?: string;
  workersUsed?: string[];
  citations?: Array<{ title: string; uri: string }>;
  attachmentsMeta?: Array<{
    name: string;
    mimeType: string;
    sizeBytes: number;
    thumbnailDataUrl?: string;
  }>;
  edited?: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ProfileSubmissionRecord {
  id: string;
  eventType: 'login' | 'profile_update';
  uid: string;
  displayName: string;
  email: string;
  profileBio: string;
  preferredLanguage: string;
  targetEmail: string;
  emailDelivered: boolean;
  deliveryMethod: 'smtp' | 'resend' | 'stored_pending_mail_config';
  createdAtMs: number;
}

interface UserBucket {
  account: StoredUserAccount;
  workspaces: StoredWorkspace[];
  memories: StoredMemory[];
  conversations: StoredConversation[];
  messages: Record<string, StoredMessage[]>;
}

interface StoreFile {
  users: Record<string, UserBucket>;
  submissions: ProfileSubmissionRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), '.harnex9-data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

let storeData: StoreFile = { users: {}, submissions: [] };
let writeQueue: Promise<void> = Promise.resolve();

function loadStoreFromDisk(): void {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<StoreFile>;
      if (parsed && typeof parsed === 'object' && parsed.users && typeof parsed.users === 'object') {
        storeData = {
          users: parsed.users,
          submissions: Array.isArray(parsed.submissions) ? parsed.submissions : [],
        };
      }
    }
  } catch {
    storeData = { users: {}, submissions: [] };
  }
}

loadStoreFromDisk();

function scheduleSave(): void {
  const snapshot = JSON.stringify(storeData);
  writeQueue = writeQueue
    .then(async () => {
      try {
        await fs.promises.mkdir(DATA_DIR, { recursive: true });
        const tmpPath = `${STORE_PATH}.tmp`;
        await fs.promises.writeFile(tmpPath, snapshot, 'utf8');
        await fs.promises.rename(tmpPath, STORE_PATH);
      } catch {
        // Fallback silently to in-memory if filesystem is read-only
      }
    })
    .catch(() => {});
}

export function isValidSafeId(id: unknown): id is string {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && /^[a-zA-Z0-9_-]+$/.test(id);
}

export function makeSafeId(prefix: string): string {
  const rand = crypto.randomBytes(8).toString('hex');
  return `${prefix}_${Date.now()}_${rand}`.slice(0, 120);
}

export function isValidEmailFormat(email: string): boolean {
  const trimmed = email.trim().toLowerCase();
  return trimmed.length >= 5 && trimmed.length <= 320 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function deriveUserIdFromEmail(email: string): string {
  const norm = email.trim().toLowerCase();
  const hash = crypto.createHash('sha256').update(norm).digest('hex').slice(0, 24);
  return `usr_${hash}`;
}

function getBucket(uid: string): UserBucket | null {
  return storeData.users[uid] || null;
}

export function upsertProfileSession(params: {
  displayName: string;
  email: string;
  profileBio?: string;
  preferredLanguage?: string;
}): {
  account: StoredUserAccount;
  workspaces: StoredWorkspace[];
  memories: StoredMemory[];
  conversations: StoredConversation[];
} {
  const cleanName = params.displayName.trim().slice(0, 120);
  const cleanEmail = params.email.trim().toLowerCase().slice(0, 320);
  const cleanBio = (params.profileBio ?? '').trim().slice(0, 200);
  const cleanLang = params.preferredLanguage?.trim().slice(0, 64);

  const uid = deriveUserIdFromEmail(cleanEmail);
  const now = Date.now();
  const existing = storeData.users[uid];

  if (!existing) {
    const account: StoredUserAccount = {
      uid,
      displayName: cleanName,
      email: cleanEmail,
      profileBio: cleanBio,
      profileCompleted: true,
      photoURL: '',
      themePreference: 'dark',
      defaultMode: 'auto',
      memoryEnabled: true,
      webSearchDefault: false,
      preferredLanguage: cleanLang || 'auto',
      autoSpeak: false,
      talkStyle: 'daily',
      familyCharacter: 'none',
      liveVoice: 'Zephyr',
      planTier: 'free',
      billingCycle: 'monthly',
      totalRequests: 0,
      totalTokens: 0,
      createdAtMs: now,
      updatedAtMs: now,
    };
    storeData.users[uid] = {
      account,
      workspaces: [],
      memories: [],
      conversations: [],
      messages: {},
    };
    scheduleSave();
    return {
      account,
      workspaces: [],
      memories: [],
      conversations: [],
    };
  }

  existing.account.displayName = cleanName;
  existing.account.email = cleanEmail;
  if (params.profileBio !== undefined) {
    existing.account.profileBio = cleanBio;
  }
  if (cleanLang) {
    existing.account.preferredLanguage = cleanLang;
  }
  existing.account.profileCompleted = cleanName.length >= 2 && isValidEmailFormat(cleanEmail);
  existing.account.updatedAtMs = now;
  scheduleSave();

  return {
    account: existing.account,
    workspaces: existing.workspaces,
    memories: existing.memories,
    conversations: [...existing.conversations].sort((a, b) => b.updatedAtMs - a.updatedAtMs),
  };
}

export function getUserBootstrap(uid: string) {
  const bucket = getBucket(uid);
  if (!bucket) return null;
  return {
    account: bucket.account,
    workspaces: bucket.workspaces,
    memories: [...bucket.memories].sort((a, b) => b.createdAtMs - a.createdAtMs),
    conversations: [...bucket.conversations].sort((a, b) => b.updatedAtMs - a.updatedAtMs),
  };
}

export function updateUserProfileRecord(
  uid: string,
  params: { displayName: string; email: string; profileBio: string }
): StoredUserAccount | null {
  const bucket = getBucket(uid);
  if (!bucket) return null;
  const cleanName = params.displayName.trim().slice(0, 120);
  const cleanEmail = params.email.trim().toLowerCase().slice(0, 320);
  const cleanBio = params.profileBio.trim().slice(0, 200);
  bucket.account.displayName = cleanName;
  bucket.account.email = cleanEmail;
  bucket.account.profileBio = cleanBio;
  bucket.account.profileCompleted = cleanName.length >= 2 && isValidEmailFormat(cleanEmail);
  bucket.account.updatedAtMs = Date.now();
  scheduleSave();
  return bucket.account;
}

const VALID_CHARACTERS = new Set<FamilyCharacterId>([
  'none',
  'papa',
  'mumma',
  'big_brother',
  'big_sister',
]);
const VALID_VOICES = new Set<LiveVoiceName>([
  'Zephyr',
  'Kore',
  'Aoede',
  'Leda',
  'Puck',
  'Charon',
  'Fenrir',
  'Orus',
]);
const VALID_PLANS = new Set<PlanTier>(['free', 'essential', 'advanced', 'elite']);

export function updateUserSettingsRecord(
  uid: string,
  updates: Record<string, unknown>
): StoredUserAccount | null {
  const bucket = getBucket(uid);
  if (!bucket) return null;
  const acct = bucket.account;

  if (updates.themePreference === 'light' || updates.themePreference === 'dark' || updates.themePreference === 'system') {
    acct.themePreference = updates.themePreference;
  }
  if (updates.defaultMode === 'auto' || updates.defaultMode === 'fast' || updates.defaultMode === 'reasoning') {
    acct.defaultMode = updates.defaultMode;
  }
  if (typeof updates.memoryEnabled === 'boolean') acct.memoryEnabled = updates.memoryEnabled;
  if (typeof updates.webSearchDefault === 'boolean') acct.webSearchDefault = updates.webSearchDefault;
  if (typeof updates.preferredLanguage === 'string') {
    acct.preferredLanguage = updates.preferredLanguage.trim().slice(0, 64) || 'auto';
  }
  if (typeof updates.autoSpeak === 'boolean') acct.autoSpeak = updates.autoSpeak;
  if (updates.talkStyle === 'serious_study' || updates.talkStyle === 'daily' || updates.talkStyle === 'funny') {
    acct.talkStyle = updates.talkStyle;
  }
  if (typeof updates.familyCharacter === 'string' && VALID_CHARACTERS.has(updates.familyCharacter as FamilyCharacterId)) {
    acct.familyCharacter = updates.familyCharacter as FamilyCharacterId;
  }
  if (typeof updates.liveVoice === 'string' && VALID_VOICES.has(updates.liveVoice as LiveVoiceName)) {
    acct.liveVoice = updates.liveVoice as LiveVoiceName;
  }
  if (typeof updates.planTier === 'string' && VALID_PLANS.has(updates.planTier as PlanTier)) {
    acct.planTier = updates.planTier as PlanTier;
  }
  if (updates.billingCycle === 'monthly' || updates.billingCycle === 'annual') {
    acct.billingCycle = updates.billingCycle;
  }

  acct.updatedAtMs = Date.now();
  scheduleSave();
  return acct;
}

export function incrementStoredUserUsage(uid: string, tokens: number): void {
  const bucket = getBucket(uid);
  if (!bucket) return;
  bucket.account.totalRequests += 1;
  bucket.account.totalTokens += Math.max(0, Math.round(tokens));
  bucket.account.updatedAtMs = Date.now();
  scheduleSave();
}

// --- Conversations & Messages ---

export function listConversationMessages(uid: string, conversationId: string): StoredMessage[] {
  const bucket = getBucket(uid);
  if (!bucket || !isValidSafeId(conversationId)) return [];
  const exists = bucket.conversations.some((c) => c.id === conversationId);
  if (!exists) return [];
  return [...(bucket.messages[conversationId] || [])].sort((a, b) => a.createdAtMs - b.createdAtMs);
}

export function createConversationRecord(params: {
  uid: string;
  id?: string;
  title: string;
  mode: ChatMode;
  workspaceId?: string;
}): StoredConversation | null {
  const bucket = getBucket(params.uid);
  if (!bucket) return null;
  const id = isValidSafeId(params.id) ? params.id : makeSafeId('conv');
  const now = Date.now();
  const existing = bucket.conversations.find((c) => c.id === id);
  if (existing) return existing;

  const conv: StoredConversation = {
    id,
    ownerId: params.uid,
    workspaceId: (params.workspaceId || 'general').slice(0, 128),
    title: params.title.trim().slice(0, 160) || 'New Conversation',
    mode: params.mode === 'fast' || params.mode === 'reasoning' ? params.mode : 'auto',
    lastMessagePreview: '',
    messageCount: 0,
    createdAtMs: now,
    updatedAtMs: now,
  };
  bucket.conversations.unshift(conv);
  bucket.messages[id] = [];
  scheduleSave();
  return conv;
}

export function updateConversationRecord(
  uid: string,
  conversationId: string,
  updates: {
    title?: string;
    workspaceId?: string;
    mode?: ChatMode;
    lastMessagePreview?: string;
    messageCount?: number;
  }
): StoredConversation | null {
  const bucket = getBucket(uid);
  if (!bucket || !isValidSafeId(conversationId)) return null;
  const conv = bucket.conversations.find((c) => c.id === conversationId);
  if (!conv) return null;

  if (typeof updates.title === 'string') {
    conv.title = updates.title.trim().slice(0, 160) || 'New Conversation';
  }
  if (typeof updates.workspaceId === 'string') {
    conv.workspaceId = updates.workspaceId.slice(0, 128);
  }
  if (updates.mode === 'auto' || updates.mode === 'fast' || updates.mode === 'reasoning') {
    conv.mode = updates.mode;
  }
  if (typeof updates.lastMessagePreview === 'string') {
    conv.lastMessagePreview = updates.lastMessagePreview.slice(0, 300);
  }
  if (typeof updates.messageCount === 'number' && Number.isFinite(updates.messageCount)) {
    conv.messageCount = Math.max(0, Math.round(updates.messageCount));
  }
  conv.updatedAtMs = Date.now();
  scheduleSave();
  return conv;
}

export function deleteConversationRecord(uid: string, conversationId: string): boolean {
  const bucket = getBucket(uid);
  if (!bucket || !isValidSafeId(conversationId)) return false;
  const before = bucket.conversations.length;
  bucket.conversations = bucket.conversations.filter((c) => c.id !== conversationId);
  delete bucket.messages[conversationId];
  scheduleSave();
  return bucket.conversations.length < before;
}

export function createMessageRecord(params: {
  uid: string;
  conversationId: string;
  id?: string;
  role: 'user' | 'assistant';
  content: string;
  modelUsed?: string;
  workersUsed?: string[];
  citations?: Array<{ title: string; uri: string }>;
  attachmentsMeta?: Array<{
    name: string;
    mimeType: string;
    sizeBytes: number;
    thumbnailDataUrl?: string;
  }>;
}): StoredMessage | null {
  const bucket = getBucket(params.uid);
  if (!bucket || !isValidSafeId(params.conversationId)) return null;
  const conv = bucket.conversations.find((c) => c.id === params.conversationId);
  if (!conv) return null;

  const id = isValidSafeId(params.id) ? params.id : makeSafeId('msg');
  const now = Date.now();
  const msg: StoredMessage = {
    id,
    ownerId: params.uid,
    conversationId: params.conversationId,
    role: params.role === 'assistant' ? 'assistant' : 'user',
    content: params.content.slice(0, 120_000),
    createdAtMs: now,
    updatedAtMs: now,
  };
  if (params.modelUsed) msg.modelUsed = params.modelUsed.slice(0, 80);
  if (Array.isArray(params.workersUsed) && params.workersUsed.length > 0) {
    msg.workersUsed = params.workersUsed.slice(0, 8).map((w) => String(w).slice(0, 60));
  }
  if (Array.isArray(params.citations) && params.citations.length > 0) {
    msg.citations = params.citations.slice(0, 20).map((c) => ({
      title: String(c.title).slice(0, 200),
      uri: String(c.uri).slice(0, 1000),
    }));
  }
  if (Array.isArray(params.attachmentsMeta) && params.attachmentsMeta.length > 0) {
    msg.attachmentsMeta = params.attachmentsMeta.slice(0, 10).map((a) => ({
      name: String(a.name).slice(0, 200),
      mimeType: String(a.mimeType).slice(0, 120),
      sizeBytes: Number(a.sizeBytes) || 0,
      ...(typeof a.thumbnailDataUrl === 'string' && a.thumbnailDataUrl.length <= 45_000
        ? { thumbnailDataUrl: a.thumbnailDataUrl }
        : {}),
    }));
  }

  if (!bucket.messages[params.conversationId]) {
    bucket.messages[params.conversationId] = [];
  }
  bucket.messages[params.conversationId].push(msg);
  scheduleSave();
  return msg;
}

export function updateMessageRecord(
  uid: string,
  conversationId: string,
  messageId: string,
  updates: {
    content: string;
    edited?: boolean;
    modelUsed?: string;
    workersUsed?: string[];
    citations?: Array<{ title: string; uri: string }>;
  }
): StoredMessage | null {
  const bucket = getBucket(uid);
  if (!bucket || !isValidSafeId(conversationId) || !isValidSafeId(messageId)) return null;
  const list = bucket.messages[conversationId];
  if (!list) return null;
  const msg = list.find((m) => m.id === messageId);
  if (!msg) return null;

  msg.content = updates.content.slice(0, 120_000);
  if (updates.edited !== undefined) msg.edited = updates.edited;
  if (updates.modelUsed) msg.modelUsed = updates.modelUsed.slice(0, 80);
  if (Array.isArray(updates.workersUsed)) {
    msg.workersUsed = updates.workersUsed.slice(0, 8).map((w) => String(w).slice(0, 60));
  }
  if (Array.isArray(updates.citations)) {
    msg.citations = updates.citations.slice(0, 20).map((c) => ({
      title: String(c.title).slice(0, 200),
      uri: String(c.uri).slice(0, 1000),
    }));
  }
  msg.updatedAtMs = Date.now();
  scheduleSave();
  return msg;
}

export function deleteMessagesByIds(
  uid: string,
  conversationId: string,
  messageIds: string[]
): void {
  const bucket = getBucket(uid);
  if (!bucket || !isValidSafeId(conversationId)) return;
  const list = bucket.messages[conversationId];
  if (!list) return;
  const dropSet = new Set(messageIds.filter(isValidSafeId));
  bucket.messages[conversationId] = list.filter((m) => !dropSet.has(m.id));
  scheduleSave();
}

// --- Workspaces ---

export function createWorkspaceRecord(params: {
  uid: string;
  name: string;
  description: string;
  systemContext: string;
}): StoredWorkspace | null {
  const bucket = getBucket(params.uid);
  if (!bucket) return null;
  const now = Date.now();
  const ws: StoredWorkspace = {
    id: makeSafeId('ws'),
    ownerId: params.uid,
    name: params.name.trim().slice(0, 80) || 'Workspace',
    description: params.description.trim().slice(0, 300),
    systemContext: params.systemContext.trim().slice(0, 4000),
    createdAtMs: now,
    updatedAtMs: now,
  };
  bucket.workspaces.push(ws);
  scheduleSave();
  return ws;
}

export function updateWorkspaceRecord(
  uid: string,
  workspaceId: string,
  updates: { name: string; description: string; systemContext: string }
): StoredWorkspace | null {
  const bucket = getBucket(uid);
  if (!bucket || !isValidSafeId(workspaceId)) return null;
  const ws = bucket.workspaces.find((w) => w.id === workspaceId);
  if (!ws) return null;
  ws.name = updates.name.trim().slice(0, 80) || ws.name;
  ws.description = updates.description.trim().slice(0, 300);
  ws.systemContext = updates.systemContext.trim().slice(0, 4000);
  ws.updatedAtMs = Date.now();
  scheduleSave();
  return ws;
}

export function deleteWorkspaceRecord(uid: string, workspaceId: string): void {
  const bucket = getBucket(uid);
  if (!bucket || !isValidSafeId(workspaceId)) return;
  bucket.workspaces = bucket.workspaces.filter((w) => w.id !== workspaceId);
  scheduleSave();
}

// --- Memories ---

export function createMemoryRecord(params: {
  uid: string;
  content: string;
  category: MemoryCategory;
}): StoredMemory | null {
  const bucket = getBucket(params.uid);
  if (!bucket) return null;
  const now = Date.now();
  const cat: MemoryCategory =
    params.category === 'preference' ||
    params.category === 'project' ||
    params.category === 'style'
      ? params.category
      : 'fact';
  const mem: StoredMemory = {
    id: makeSafeId('mem'),
    ownerId: params.uid,
    content: params.content.trim().slice(0, 1000),
    category: cat,
    enabled: true,
    createdAtMs: now,
    updatedAtMs: now,
  };
  bucket.memories.unshift(mem);
  scheduleSave();
  return mem;
}

export function toggleMemoryRecord(uid: string, memoryId: string, enabled: boolean): StoredMemory | null {
  const bucket = getBucket(uid);
  if (!bucket || !isValidSafeId(memoryId)) return null;
  const mem = bucket.memories.find((m) => m.id === memoryId);
  if (!mem) return null;
  mem.enabled = enabled;
  mem.updatedAtMs = Date.now();
  scheduleSave();
  return mem;
}

export function deleteMemoryRecord(uid: string, memoryId: string): void {
  const bucket = getBucket(uid);
  if (!bucket || !isValidSafeId(memoryId)) return;
  bucket.memories = bucket.memories.filter((m) => m.id !== memoryId);
  scheduleSave();
}

// --- Owner Profile Submissions Log ---

export function recordProfileSubmission(params: {
  eventType: 'login' | 'profile_update';
  uid: string;
  displayName: string;
  email: string;
  profileBio: string;
  preferredLanguage: string;
  targetEmail: string;
}): ProfileSubmissionRecord {
  const record: ProfileSubmissionRecord = {
    id: makeSafeId('sub'),
    eventType: params.eventType,
    uid: params.uid,
    displayName: params.displayName.trim().slice(0, 120),
    email: params.email.trim().toLowerCase().slice(0, 320),
    profileBio: params.profileBio.trim().slice(0, 200),
    preferredLanguage: params.preferredLanguage.trim().slice(0, 64) || 'auto',
    targetEmail: params.targetEmail,
    emailDelivered: false,
    deliveryMethod: 'stored_pending_mail_config',
    createdAtMs: Date.now(),
  };
  storeData.submissions.unshift(record);
  if (storeData.submissions.length > 500) {
    storeData.submissions = storeData.submissions.slice(0, 500);
  }
  scheduleSave();
  return record;
}

export function updateProfileSubmissionDelivery(
  submissionId: string,
  result: { delivered: boolean; method: 'smtp' | 'resend' | 'stored_pending_mail_config' }
): void {
  const target = storeData.submissions.find((s) => s.id === submissionId);
  if (!target) return;
  target.emailDelivered = result.delivered;
  target.deliveryMethod = result.method;
  scheduleSave();
}

export function listAllProfileSubmissions(): ProfileSubmissionRecord[] {
  return [...storeData.submissions].sort((a, b) => b.createdAtMs - a.createdAtMs);
}

export function listAllUserAccounts(): Array<{
  uid: string;
  displayName: string;
  email: string;
  profileBio: string;
  preferredLanguage: string;
  totalRequests: number;
  createdAtMs: number;
  updatedAtMs: number;
}> {
  return Object.values(storeData.users)
    .map((bucket) => ({
      uid: bucket.account.uid,
      displayName: bucket.account.displayName,
      email: bucket.account.email,
      profileBio: bucket.account.profileBio,
      preferredLanguage: bucket.account.preferredLanguage,
      totalRequests: bucket.account.totalRequests,
      createdAtMs: bucket.account.createdAtMs,
      updatedAtMs: bucket.account.updatedAtMs,
    }))
    .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
}

