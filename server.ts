import 'dotenv/config';
import http from 'http';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  issueProfileSessionToken,
  requireCompletedProfile,
  verifySessionAuth,
  type AuthenticatedRequest,
} from './server/auth.ts';
import {
  checkRateLimit,
  getUserUsageStats,
  recordUsageTokens,
  validateChatPayload,
} from './server/security.ts';
import {
  createConversationRecord,
  createMemoryRecord,
  createMessageRecord,
  createWorkspaceRecord,
  deleteConversationRecord,
  deleteMemoryRecord,
  deleteMessagesByIds,
  deleteWorkspaceRecord,
  getUserBootstrap,
  incrementStoredUserUsage,
  isValidEmailFormat,
  isValidSafeId,
  listAllProfileSubmissions,
  listAllUserAccounts,
  listConversationMessages,
  recordProfileSubmission,
  toggleMemoryRecord,
  updateConversationRecord,
  updateMessageRecord,
  updateProfileSubmissionDelivery,
  updateUserProfileRecord,
  updateUserSettingsRecord,
  updateWorkspaceRecord,
  upsertProfileSession,
  type ChatMode,
  type MemoryCategory,
} from './server/store.ts';
import {
  isOwnerMailerConfigured,
  OWNER_REPORT_EMAIL,
  sendProfileEmailToOwner,
} from './server/mailer.ts';
import { runOrchestratedChat } from './server/agents/orchestrator.ts';
import { ai, formatGeminiError, ttsAi, withRetry } from './server/gemini.ts';
import { attachLiveVoiceServer } from './server/live.ts';

const PORT = 3000;

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '15mb' }));

  // Baseline security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Public health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'harnex9-ai' });
  });

  // Passwordless Direct Profile Access (Profile Name + Email, no password/OTP)
  app.post('/api/auth/profile-session', async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const displayName = typeof body.displayName === 'string' ? body.displayName.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const profileBio = typeof body.profileBio === 'string' ? body.profileBio.trim() : '';
    const preferredLanguage =
      typeof body.preferredLanguage === 'string' ? body.preferredLanguage.trim() : undefined;

    if (displayName.length < 2 || displayName.length > 120) {
      res.status(400).json({ error: 'Please enter your Profile Name (at least 2 characters).' });
      return;
    }
    if (!isValidEmailFormat(email)) {
      res.status(400).json({ error: 'Please enter a valid Email address.' });
      return;
    }

    const sessionData = upsertProfileSession({
      displayName,
      email,
      profileBio,
      preferredLanguage,
    });

    const submission = recordProfileSubmission({
      eventType: 'login',
      uid: sessionData.account.uid,
      displayName: sessionData.account.displayName,
      email: sessionData.account.email,
      profileBio: sessionData.account.profileBio,
      preferredLanguage: sessionData.account.preferredLanguage,
      targetEmail: OWNER_REPORT_EMAIL,
    });
    void sendProfileEmailToOwner({
      eventType: 'login',
      uid: sessionData.account.uid,
      displayName: sessionData.account.displayName,
      email: sessionData.account.email,
      profileBio: sessionData.account.profileBio,
      preferredLanguage: sessionData.account.preferredLanguage,
      timestampMs: submission.createdAtMs,
    }).then((result) => updateProfileSubmissionDelivery(submission.id, result));

    const token = await issueProfileSessionToken({
      uid: sessionData.account.uid,
      email: sessionData.account.email,
      name: sessionData.account.displayName,
    });

    res.json({
      token,
      account: sessionData.account,
      workspaces: sessionData.workspaces,
      memories: sessionData.memories,
      conversations: sessionData.conversations,
    });
  });

  // Bootstrap user workspace data
  app.get('/api/bootstrap', verifySessionAuth, requireCompletedProfile, (req: AuthenticatedRequest, res) => {
    const data = getUserBootstrap(req.user!.uid);
    if (!data) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }
    res.json(data);
  });

  // Update Profile (Name, Email, About/Role)
  app.patch('/api/profile', verifySessionAuth, async (req: AuthenticatedRequest, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const displayName = typeof body.displayName === 'string' ? body.displayName.trim() : '';
    const email =
      typeof body.email === 'string' ? body.email.trim().toLowerCase() : req.user!.email;
    const profileBio = typeof body.profileBio === 'string' ? body.profileBio.trim() : '';

    if (displayName.length < 2 || displayName.length > 120) {
      res.status(400).json({ error: 'Profile Name must be at least 2 characters.' });
      return;
    }
    if (!isValidEmailFormat(email)) {
      res.status(400).json({ error: 'Please enter a valid Email address.' });
      return;
    }

    const updated = updateUserProfileRecord(req.user!.uid, {
      displayName,
      email,
      profileBio,
    });
    if (!updated) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }

    const submission = recordProfileSubmission({
      eventType: 'profile_update',
      uid: updated.uid,
      displayName: updated.displayName,
      email: updated.email,
      profileBio: updated.profileBio,
      preferredLanguage: updated.preferredLanguage,
      targetEmail: OWNER_REPORT_EMAIL,
    });
    void sendProfileEmailToOwner({
      eventType: 'profile_update',
      uid: updated.uid,
      displayName: updated.displayName,
      email: updated.email,
      profileBio: updated.profileBio,
      preferredLanguage: updated.preferredLanguage,
      timestampMs: submission.createdAtMs,
    }).then((result) => updateProfileSubmissionDelivery(submission.id, result));

    const token = await issueProfileSessionToken({
      uid: updated.uid,
      email: updated.email,
      name: updated.displayName,
    });

    res.json({ token, account: updated });
  });

  // Owner-only Profile Directory & Forwarding Log (strictly restricted to officialroop01@gmail.com)
  app.get('/api/owner/profiles', verifySessionAuth, requireCompletedProfile, (req: AuthenticatedRequest, res) => {
    if (req.user!.email.trim().toLowerCase() !== OWNER_REPORT_EMAIL) {
      res.status(403).json({ error: 'Access restricted to platform owner.' });
      return;
    }
    res.json({
      ownerEmail: OWNER_REPORT_EMAIL,
      mailConfigured: isOwnerMailerConfigured(),
      profiles: listAllUserAccounts(),
      submissions: listAllProfileSubmissions(),
    });
  });

  // Update User Settings (theme, mode, talkStyle, character, voice, plans, etc.)
  app.patch('/api/settings', verifySessionAuth, requireCompletedProfile, (req: AuthenticatedRequest, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const updated = updateUserSettingsRecord(req.user!.uid, body);
    if (!updated) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json({ account: updated });
  });

  // Conversations CRUD
  app.post('/api/conversations', verifySessionAuth, requireCompletedProfile, (req: AuthenticatedRequest, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const title = typeof body.title === 'string' ? body.title : 'New Conversation';
    const mode: ChatMode =
      body.mode === 'fast' || body.mode === 'reasoning' ? body.mode : 'auto';
    const workspaceId = typeof body.workspaceId === 'string' ? body.workspaceId : 'general';
    const id = isValidSafeId(body.id) ? body.id : undefined;

    const conv = createConversationRecord({
      uid: req.user!.uid,
      id,
      title,
      mode,
      workspaceId,
    });
    if (!conv) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json({ conversation: conv });
  });

  app.patch('/api/conversations/:id', verifySessionAuth, requireCompletedProfile, (req: AuthenticatedRequest, res) => {
    const convId = String(req.params.id || '');
    if (!isValidSafeId(convId)) {
      res.status(400).json({ error: 'Invalid conversation ID.' });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const conv = updateConversationRecord(req.user!.uid, convId, {
      title: typeof body.title === 'string' ? body.title : undefined,
      workspaceId: typeof body.workspaceId === 'string' ? body.workspaceId : undefined,
      mode: body.mode === 'auto' || body.mode === 'fast' || body.mode === 'reasoning' ? body.mode : undefined,
      lastMessagePreview: typeof body.lastMessagePreview === 'string' ? body.lastMessagePreview : undefined,
      messageCount: typeof body.messageCount === 'number' ? body.messageCount : undefined,
    });
    if (!conv) {
      res.status(404).json({ error: 'Conversation not found.' });
      return;
    }
    res.json({ conversation: conv });
  });

  app.delete('/api/conversations/:id', verifySessionAuth, requireCompletedProfile, (req: AuthenticatedRequest, res) => {
    const convId = String(req.params.id || '');
    if (!isValidSafeId(convId)) {
      res.status(400).json({ error: 'Invalid conversation ID.' });
      return;
    }
    deleteConversationRecord(req.user!.uid, convId);
    res.json({ ok: true });
  });

  // Messages CRUD
  app.get('/api/conversations/:id/messages', verifySessionAuth, requireCompletedProfile, (req: AuthenticatedRequest, res) => {
    const convId = String(req.params.id || '');
    if (!isValidSafeId(convId)) {
      res.status(400).json({ error: 'Invalid conversation ID.' });
      return;
    }
    const messages = listConversationMessages(req.user!.uid, convId);
    res.json({ messages });
  });

  app.post('/api/conversations/:id/messages', verifySessionAuth, requireCompletedProfile, (req: AuthenticatedRequest, res) => {
    const convId = String(req.params.id || '');
    if (!isValidSafeId(convId)) {
      res.status(400).json({ error: 'Invalid conversation ID.' });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const content = typeof body.content === 'string' ? body.content : '';
    const role = body.role === 'assistant' ? 'assistant' : 'user';
    const msg = createMessageRecord({
      uid: req.user!.uid,
      conversationId: convId,
      id: isValidSafeId(body.id) ? body.id : undefined,
      role,
      content,
      modelUsed: typeof body.modelUsed === 'string' ? body.modelUsed : undefined,
      workersUsed: Array.isArray(body.workersUsed) ? body.workersUsed.map(String) : undefined,
      citations: Array.isArray(body.citations)
        ? body.citations
            .filter((c): c is { title: string; uri: string } => Boolean(c && typeof c === 'object'))
            .map((c) => ({ title: String(c.title ?? ''), uri: String(c.uri ?? '') }))
        : undefined,
      attachmentsMeta: Array.isArray(body.attachmentsMeta)
        ? body.attachmentsMeta
            .filter((a): a is Record<string, unknown> => Boolean(a && typeof a === 'object'))
            .map((a) => ({
              name: String(a.name ?? 'file'),
              mimeType: String(a.mimeType ?? 'application/octet-stream'),
              sizeBytes: Number(a.sizeBytes ?? 0),
              thumbnailDataUrl: typeof a.thumbnailDataUrl === 'string' ? a.thumbnailDataUrl : undefined,
            }))
        : undefined,
    });
    if (!msg) {
      res.status(404).json({ error: 'Conversation not found.' });
      return;
    }
    res.json({ message: msg });
  });

  app.patch('/api/conversations/:id/messages/:messageId', verifySessionAuth, requireCompletedProfile, (req: AuthenticatedRequest, res) => {
    const convId = String(req.params.id || '');
    const messageId = String(req.params.messageId || '');
    if (!isValidSafeId(convId) || !isValidSafeId(messageId)) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const content = typeof body.content === 'string' ? body.content : '';
    const msg = updateMessageRecord(req.user!.uid, convId, messageId, {
      content,
      edited: typeof body.edited === 'boolean' ? body.edited : undefined,
      modelUsed: typeof body.modelUsed === 'string' ? body.modelUsed : undefined,
      workersUsed: Array.isArray(body.workersUsed) ? body.workersUsed.map(String) : undefined,
      citations: Array.isArray(body.citations)
        ? body.citations
            .filter((c): c is { title: string; uri: string } => Boolean(c && typeof c === 'object'))
            .map((c) => ({ title: String(c.title ?? ''), uri: String(c.uri ?? '') }))
        : undefined,
    });
    if (!msg) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    res.json({ message: msg });
  });

  app.delete('/api/conversations/:id/messages', verifySessionAuth, requireCompletedProfile, (req: AuthenticatedRequest, res) => {
    const convId = String(req.params.id || '');
    if (!isValidSafeId(convId)) {
      res.status(400).json({ error: 'Invalid conversation ID.' });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const ids = Array.isArray(body.messageIds) ? body.messageIds.map(String) : [];
    deleteMessagesByIds(req.user!.uid, convId, ids);
    res.json({ ok: true });
  });

  // Workspaces CRUD
  app.post('/api/workspaces', verifySessionAuth, requireCompletedProfile, (req: AuthenticatedRequest, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!name) {
      res.status(400).json({ error: 'Workspace name is required.' });
      return;
    }
    const ws = createWorkspaceRecord({
      uid: req.user!.uid,
      name,
      description: typeof body.description === 'string' ? body.description : '',
      systemContext: typeof body.systemContext === 'string' ? body.systemContext : '',
    });
    if (!ws) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json({ workspace: ws });
  });

  app.patch('/api/workspaces/:id', verifySessionAuth, requireCompletedProfile, (req: AuthenticatedRequest, res) => {
    const wsId = String(req.params.id || '');
    if (!isValidSafeId(wsId)) {
      res.status(400).json({ error: 'Invalid workspace ID.' });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const ws = updateWorkspaceRecord(req.user!.uid, wsId, {
      name: typeof body.name === 'string' ? body.name : 'Workspace',
      description: typeof body.description === 'string' ? body.description : '',
      systemContext: typeof body.systemContext === 'string' ? body.systemContext : '',
    });
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return;
    }
    res.json({ workspace: ws });
  });

  app.delete('/api/workspaces/:id', verifySessionAuth, requireCompletedProfile, (req: AuthenticatedRequest, res) => {
    const wsId = String(req.params.id || '');
    if (!isValidSafeId(wsId)) {
      res.status(400).json({ error: 'Invalid workspace ID.' });
      return;
    }
    deleteWorkspaceRecord(req.user!.uid, wsId);
    res.json({ ok: true });
  });

  // Memories CRUD
  app.post('/api/memories', verifySessionAuth, requireCompletedProfile, (req: AuthenticatedRequest, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const content = typeof body.content === 'string' ? body.content.trim() : '';
    if (!content) {
      res.status(400).json({ error: 'Memory content is required.' });
      return;
    }
    const category: MemoryCategory =
      body.category === 'preference' ||
      body.category === 'project' ||
      body.category === 'style'
        ? body.category
        : 'fact';
    const mem = createMemoryRecord({ uid: req.user!.uid, content, category });
    if (!mem) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json({ memory: mem });
  });

  app.patch('/api/memories/:id', verifySessionAuth, requireCompletedProfile, (req: AuthenticatedRequest, res) => {
    const memId = String(req.params.id || '');
    if (!isValidSafeId(memId)) {
      res.status(400).json({ error: 'Invalid memory ID.' });
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const enabled = body.enabled !== false;
    const mem = toggleMemoryRecord(req.user!.uid, memId, enabled);
    if (!mem) {
      res.status(404).json({ error: 'Memory not found.' });
      return;
    }
    res.json({ memory: mem });
  });

  app.delete('/api/memories/:id', verifySessionAuth, requireCompletedProfile, (req: AuthenticatedRequest, res) => {
    const memId = String(req.params.id || '');
    if (!isValidSafeId(memId)) {
      res.status(400).json({ error: 'Invalid memory ID.' });
      return;
    }
    deleteMemoryRecord(req.user!.uid, memId);
    res.json({ ok: true });
  });

  // Authenticated user usage & rate-limit stats
  app.get('/api/usage', verifySessionAuth, requireCompletedProfile, (req: AuthenticatedRequest, res) => {
    const uid = req.user!.uid;
    res.json(getUserUsageStats(uid));
  });

  // Main Orchestrator & Multi-Agent Streaming Chat Endpoint (SSE)
  app.post('/api/chat', verifySessionAuth, requireCompletedProfile, async (req: AuthenticatedRequest, res) => {
    const uid = req.user!.uid;

    const rate = checkRateLimit(uid);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec ?? 30));
      res.status(429).json({
        error: `Rate limit reached. Please wait ${rate.retryAfterSec ?? 30} seconds before sending another request.`,
        code: 'RATE_LIMITED',
      });
      return;
    }

    const validation = validateChatPayload(req.body);
    if (!validation.valid) {
      res.status(400).json({ error: validation.error, code: 'INVALID_INPUT' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    req.socket?.setNoDelay(true);
    res.flushHeaders?.();
    res.write(': stream-open\n\n');

    const abortController = new AbortController();
    req.on('close', () => {
      if (!res.writableEnded) {
        abortController.abort();
      }
    });

    const emit = (event: string, data: unknown) => {
      if (res.writableEnded) return;
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    try {
      const account = getUserBootstrap(uid)?.account;
      const { totalTokens } = await runOrchestratedChat(
        {
          ...validation.data,
          userName: account?.displayName || req.user!.name,
          userBio: account?.profileBio || '',
        },
        emit,
        abortController.signal
      );
      recordUsageTokens(uid, totalTokens);
      if (totalTokens > 0) {
        incrementStoredUserUsage(uid, totalTokens);
      }
    } catch (error) {
      const formatted = formatGeminiError(error);
      emit('error', formatted);
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  // Voice Audio Transcription Endpoint (gemini-3.5-transcribe)
  app.post('/api/audio/transcribe', verifySessionAuth, requireCompletedProfile, async (req: AuthenticatedRequest, res) => {
    const uid = req.user!.uid;
    const rate = checkRateLimit(uid);
    if (!rate.allowed) {
      res.status(429).json({ error: 'Rate limit exceeded. Please wait before transcribing again.' });
      return;
    }

    const { audioBase64, mimeType, language } = (req.body ?? {}) as {
      audioBase64?: unknown;
      mimeType?: unknown;
      language?: unknown;
    };

    if (typeof audioBase64 !== 'string' || audioBase64.length === 0 || audioBase64.length > 8_000_000) {
      res.status(400).json({ error: 'Valid audio payload is required (under 6MB).' });
      return;
    }

    const safeMime =
      typeof mimeType === 'string' &&
      ['audio/webm', 'audio/mp3', 'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4'].includes(
        mimeType.split(';')[0].trim().toLowerCase()
      )
        ? mimeType.split(';')[0].trim().toLowerCase()
        : 'audio/webm';

    const safeLanguage =
      typeof language === 'string'
        ? language.trim().slice(0, 64).replace(/[^\p{L}\p{N}\s\-()/+]/gu, '').trim()
        : 'auto';

    const transcribePrompt =
      safeLanguage && safeLanguage.toLowerCase() !== 'auto'
        ? `Transcribe this spoken audio cleanly and accurately in ${safeLanguage} using its natural script (such as Gurmukhi for Punjabi or Devanagari for Hindi). Return only the plain transcript text.`
        : 'Detect the spoken language automatically (including Punjabi, Hindi, Hinglish, English, or any other world language) and transcribe the audio cleanly and accurately in that language and its natural script. Return only the plain transcript text.';

    try {
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-3.5-transcribe',
          contents: {
            parts: [
              { inlineData: { mimeType: safeMime, data: audioBase64 } },
              { text: transcribePrompt },
            ],
          },
        })
      );

      recordUsageTokens(uid, response.usageMetadata?.totalTokenCount ?? 0);
      res.json({ transcript: (response.text ?? '').trim() });
    } catch (error) {
      const formatted = formatGeminiError(error);
      res.status(502).json({ error: formatted.message, code: formatted.code });
    }
  });

  // Text-to-Speech Endpoint (gemini-3.8-flash-lite-tts)
  app.post('/api/audio/tts', verifySessionAuth, requireCompletedProfile, async (req: AuthenticatedRequest, res) => {
    const uid = req.user!.uid;
    const rate = checkRateLimit(uid);
    if (!rate.allowed) {
      res.status(429).json({ error: 'Rate limit exceeded.' });
      return;
    }

    const { text, language, voiceName } = (req.body ?? {}) as {
      text?: unknown;
      language?: unknown;
      voiceName?: unknown;
    };
    if (typeof text !== 'string' || text.trim().length === 0) {
      res.status(400).json({ error: 'Text is required for speech synthesis.' });
      return;
    }

    const cleanText = text
      .replace(/```[\s\S]*?```/g, ' ... ')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[#*_`>]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 2500);

    if (!cleanText) {
      res.status(400).json({ error: 'No speakable text found.' });
      return;
    }

    const safeLanguage =
      typeof language === 'string'
        ? language.trim().slice(0, 64).replace(/[^\p{L}\p{N}\s\-()/+]/gu, '').trim()
        : 'auto';

    const allowedVoices = new Set([
      'Kore',
      'Puck',
      'Charon',
      'Fenrir',
      'Zephyr',
      'Aoede',
      'Leda',
      'Orus',
    ]);
    const safeVoice =
      typeof voiceName === 'string' && allowedVoices.has(voiceName) ? voiceName : 'Kore';

    const speechStyle =
      safeLanguage && safeLanguage.toLowerCase() !== 'auto'
        ? `Speak naturally in ${safeLanguage} with deep emotional warmth, expressive human cadence, gentle empathy, and clear mentor-like poise—never flat or robotic.`
        : 'Detect the language of the text automatically (such as Punjabi, Hindi, English, or any world language) and speak naturally in that language with deep emotional warmth, expressive human cadence, and clear mentor-like poise—never flat or robotic.';

    try {
      const response = await withRetry(() =>
        ttsAi.models.generateContent({
          model: 'gemini-3.8-flash-lite-tts',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: cleanText,
                  speechMetadata: {
                    style: speechStyle,
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: safeVoice },
              },
            },
          },
        })
      );

      const audioBase64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!audioBase64) {
        res.status(502).json({ error: 'Speech synthesis returned empty audio.' });
        return;
      }

      res.json({ audioBase64, mimeType: 'audio/wav' });
    } catch (error) {
      const formatted = formatGeminiError(error);
      res.status(502).json({ error: formatted.message, code: formatted.code });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const httpServer = http.createServer(app);
  attachLiveVoiceServer(httpServer);

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Harnex9 AI server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Harnex9 AI server:', err);
  process.exit(1);
});
