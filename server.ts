import 'dotenv/config';
import http from 'http';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { verifyFirebaseAuth, type AuthenticatedRequest } from './server/auth.ts';
import {
  checkRateLimit,
  getUserUsageStats,
  recordUsageTokens,
  validateChatPayload,
} from './server/security.ts';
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
    res.json({ ok: true, service: 'novyx-ai' });
  });

  // Authenticated user usage & rate-limit stats
  app.get('/api/usage', verifyFirebaseAuth, (req: AuthenticatedRequest, res) => {
    const uid = req.user!.uid;
    res.json(getUserUsageStats(uid));
  });

  // Main Orchestrator & Multi-Agent Streaming Chat Endpoint (SSE)
  app.post('/api/chat', verifyFirebaseAuth, async (req: AuthenticatedRequest, res) => {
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
      const { totalTokens } = await runOrchestratedChat(
        validation.data,
        emit,
        abortController.signal
      );
      recordUsageTokens(uid, totalTokens);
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
  app.post('/api/audio/transcribe', verifyFirebaseAuth, async (req: AuthenticatedRequest, res) => {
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
  app.post('/api/audio/tts', verifyFirebaseAuth, async (req: AuthenticatedRequest, res) => {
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
        ? `Speak naturally and clearly in ${safeLanguage} with warm, grounded human emotion, authentic pronunciation, and natural conversational rhythm.`
        : 'Detect the language of the text automatically (such as Punjabi, Hindi, English, or any world language) and speak naturally in that language with warm, grounded human emotion and clear pronunciation.';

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
    console.log(`NOVYX AI server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start NOVYX AI server:', err);
  process.exit(1);
});
