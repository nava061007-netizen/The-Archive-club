import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { INTRO_VOICE_SCRIPT, MISSION_VOICE_SCRIPTS } from './src/game/voice-scripts.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const voiceCache = new Map<number, { audioBase64: string; mimeType: string }>();
let introVoiceCache: { audioBase64: string; mimeType: string } | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/briefing-voice', async (req, res) => {
    const rawStageId = Number(req.body?.stageId);
    const stageId = Number.isInteger(rawStageId) ? rawStageId : 0;
    const script = MISSION_VOICE_SCRIPTS[stageId];

    if (!script) {
      res.status(400).json({ error: 'Invalid mission stageId.' });
      return;
    }

    const cached = voiceCache.get(stageId);
    if (cached) {
      res.json(cached);
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Studio voice narration requires GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: script.ttsScript,
                speechMetadata: {
                  style: script.voiceStyle,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: 'Charon',
              },
            },
          },
        },
      });

      const part = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      const base64Audio = part?.data;
      if (!base64Audio) {
        res.status(502).json({ error: 'Voice generator returned empty audio data.' });
        return;
      }

      const payload = {
        audioBase64: base64Audio,
        mimeType: part?.mimeType || 'audio/wav',
      };
      voiceCache.set(stageId, payload);
      res.json(payload);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate dubbed voice.';
      const status =
        /403|PERMISSION_DENIED/i.test(message)
          ? 403
          : /429|RESOURCE_EXHAUSTED/i.test(message)
            ? 429
            : /400|INVALID/i.test(message)
              ? 400
              : 500;
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/intro-voice', async (_req, res) => {
    if (introVoiceCache) {
      res.json(introVoiceCache);
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Studio voice narration requires GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: INTRO_VOICE_SCRIPT.ttsScript,
                speechMetadata: {
                  style: INTRO_VOICE_SCRIPT.voiceStyle,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: 'Charon',
              },
            },
          },
        },
      });

      const part = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      const base64Audio = part?.data;
      if (!base64Audio) {
        res.status(502).json({ error: 'Voice generator returned empty audio data.' });
        return;
      }

      const payload = {
        audioBase64: base64Audio,
        mimeType: part?.mimeType || 'audio/wav',
      };
      introVoiceCache = payload;
      res.json(payload);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate intro audio cover.';
      const status =
        /403|PERMISSION_DENIED/i.test(message)
          ? 403
          : /429|RESOURCE_EXHAUSTED/i.test(message)
            ? 429
            : /400|INVALID/i.test(message)
              ? 400
              : 500;
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`The Archive Club server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
