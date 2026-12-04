import express from 'express';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import JSZip from 'jszip';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

const PORT = 3000;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function collectAndroidFiles(dir: string, baseDir: string): Array<{ path: string; content: string }> {
  const results: Array<{ path: string; content: string }> = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectAndroidFiles(full, baseDir));
    } else {
      const rel = path.relative(baseDir, full).replace(/\\/g, '/');
      results.push({ path: rel, content: fs.readFileSync(full, 'utf8') });
    }
  }
  return results.sort((a, b) => a.path.localeCompare(b.path));
}

app.get('/api/android-files', (_req, res) => {
  const androidRoot = path.resolve(__dirname, 'android');
  const files = collectAndroidFiles(androidRoot, androidRoot);
  res.json({ count: files.length, files });
});

app.get('/api/android-project.zip', async (_req, res) => {
  try {
    const androidRoot = path.resolve(__dirname, 'android');
    const files = collectAndroidFiles(androidRoot, androidRoot);
    const zip = new JSZip();
    for (const file of files) {
      zip.file(`FitPlannerAI-Android/${file.path}`, file.content);
    }
    const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="FitPlannerAI-Android-Kotlin.zip"');
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to bundle Android project' });
  }
});

app.post('/api/coach', async (req, res) => {
  const { message, context } = req.body ?? {};
  if (!message || typeof message !== 'string') {
    res.status(400).json({ error: 'Message is required.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured in Secrets.',
      offlineFallbackRecommended: true,
    });
    return;
  }

  try {
    const systemInstruction = [
      'You are FitPlanner AI Coach, a knowledgeable, grounded personal workout planner and exercise-science coach.',
      'Strictly follow these safety rules:',
      '1. Never invent, guess, or fabricate user body measurements, weights, or workout logs. Only reference data explicitly provided in the user context JSON.',
      '2. Never diagnose medical conditions or injuries. If pain or injury is mentioned, advise stopping the aggravating movement and consulting a qualified physician or physical therapist.',
      '3. Never guarantee specific fat-loss or muscle-gain numbers or timelines.',
      '4. Emphasize warm-ups, cooldowns, form mastery before progression, and recovery days.',
      '5. Keep responses concise, structured, and immediately actionable.',
    ].join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Athlete Context JSON:\n${JSON.stringify(context ?? {}, null, 2)}\n\nQuestion:\n${message}`,
      config: {
        systemInstruction,
      },
    });

    const reply = response.text?.trim();
    if (!reply) {
      res.status(502).json({ error: 'Empty response from Gemini Coach.' });
      return;
    }
    res.json({ reply });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to contact Gemini Coach.';
    const status = msg.includes('403') || msg.includes('PERMISSION_DENIED') ? 403 : 500;
    res.status(status).json({ error: msg });
  }
});

app.post('/api/coach/plan', async (req, res) => {
  const { profile, availableExerciseIds } = req.body ?? {};
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({ error: 'GEMINI_API_KEY is not configured in Secrets.' });
    return;
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Generate a safe 7-day weekly workout plan JSON for this profile:\n${JSON.stringify(profile ?? {})}\n\nAllowed exercise IDs:\n${JSON.stringify(availableExerciseIds ?? [])}\n\nRules:\n- Respect workoutDays (1=Mon..7=Sun) and mark non-workout days with isRecoveryDay=true.\n- Avoid training the exact same primary muscle group on consecutive active days.\n- Only pick exercise IDs from the provided list.`,
      config: {
        systemInstruction: 'You are an exercise-science workout architect. Return strictly valid JSON matching the schema.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              dayOfWeek: { type: Type.INTEGER },
              title: { type: Type.STRING },
              category: { type: Type.STRING },
              muscleGroups: { type: Type.ARRAY, items: { type: Type.STRING } },
              difficulty: { type: Type.STRING },
              durationMinutes: { type: Type.INTEGER },
              isRecoveryDay: { type: Type.BOOLEAN },
              exerciseIds: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
          },
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '[]').trim());
    res.json({ days: parsed });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to generate AI weekly plan.';
    res.status(500).json({ error: msg });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FitPlanner AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
