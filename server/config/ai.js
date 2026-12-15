import { GoogleGenAI } from '@google/genai';
import Groq from 'groq-sdk';

/*
 * One place for the AI providers used by the chatbot and visual search.
 *
 * Model names retire often, so the "-latest" aliases come first: Google keeps
 * them pointed at a live model. Override either list without a code change via
 * GEMINI_MODELS / GROQ_MODELS (comma separated) in the server environment.
 */
const fromEnv = (name, fallback) => {
  const v = (process.env[name] || '').split(',').map((s) => s.trim()).filter(Boolean);
  return v.length ? v : fallback;
};

const GEMINI_MODELS = () => fromEnv('GEMINI_MODELS', [
  'gemini-flash-latest',
  'gemini-2.5-flash',
  'gemini-flash-lite-latest',
  'gemini-2.5-flash-lite',
]);

const GROQ_MODELS = () => fromEnv('GROQ_MODELS', [
  'llama-3.3-70b-versatile',
  'llama-3.1-8b-instant',
]);

const isAuthError = (err) => [401, 403].includes(err?.status) || /api key/i.test(err?.message || '');

async function tryGroq({ system, messages, temperature, maxTokens }) {
  if (!process.env.GROQ_API_KEY) return null;
  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
  for (const model of GROQ_MODELS()) {
    try {
      const completion = await groq.chat.completions.create({
        model,
        messages: [
          { role: 'system', content: system },
          ...messages.map((m) => ({ role: m.role === 'model' ? 'assistant' : m.role, content: m.text })),
        ],
        temperature,
        max_tokens: maxTokens,
      });
      const text = completion.choices?.[0]?.message?.content;
      if (text) return { text, provider: `groq:${model}` };
    } catch (err) {
      console.warn(`[AI] Groq ${model}: ${err.message}`);
      if (isAuthError(err)) return null;
    }
  }
  return null;
}

async function tryGemini({ system, messages, image, temperature, json }) {
  if (!process.env.GEMINI_API_KEY) return null;
  // A busy model can hang; give up on it after 25s and try the next one.
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY, httpOptions: { timeout: 25_000 } });
  // Gemini requires the conversation to open with a user turn (the widget's greeting is a model turn).
  const firstUser = messages.findIndex((m) => m.role === 'user');
  messages = firstUser > 0 ? messages.slice(firstUser) : messages;
  const contents = messages.map((m, i) => {
    const parts = [{ text: m.text }];
    if (image && i === messages.length - 1) parts.push({ inlineData: { data: image.base64, mimeType: image.mimeType } });
    return { role: m.role === 'user' ? 'user' : 'model', parts };
  });

  for (const model of GEMINI_MODELS()) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction: system,
          temperature,
          ...(json ? { responseMimeType: 'application/json' } : {}),
        },
      });
      if (response?.text) return { text: response.text, provider: `gemini:${model}` };
    } catch (err) {
      console.warn(`[AI] Gemini ${model}: ${err.message?.slice(0, 160)}`);
      if (isAuthError(err)) return null;
    }
  }
  return null;
}

/**
 * Ask the first provider that answers.
 * messages: [{ role: 'user' | 'model', text }]
 * image (optional): { base64, mimeType } attached to the last message; Groq is skipped then.
 * Returns { text, provider } or null when every provider failed.
 */
export async function generate({ system, messages, image, temperature = 0.4, maxTokens = 1024, json = false }) {
  const order = image ? [tryGemini] : [tryGroq, tryGemini];
  for (const fn of order) {
    const res = await fn({ system, messages, image, temperature, maxTokens, json });
    if (res) {
      console.log(`[AI] javob: ${res.provider}`);
      return res;
    }
  }
  return null;
}
