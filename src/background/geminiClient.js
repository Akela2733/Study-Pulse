import { GEMINI_MODELS } from '../shared/constants.js';
import { getLocal, recordUsage } from '../shared/storage.js';

const REQUEST_TIMEOUT_MS = 25000;

export async function getApiKey() {
  const { gemini_api_key } = await getLocal(['gemini_api_key']);
  const apiKey = gemini_api_key?.trim();
  if (!apiKey) throw new Error('Add your Gemini API key in Settings before using AI features.');
  return apiKey;
}

function buildJsonConfig({ schema, thinkingBudget }, minimal = false) {
  if (minimal) {
    return {
      temperature: 0.2,
      responseMimeType: 'application/json',
    };
  }
  const cfg = { responseMimeType: 'application/json' };
  if (schema) cfg.responseSchema = schema;
  if (thinkingBudget) cfg.thinkingConfig = { thinkingBudget };
  return cfg;
}

export function parseJsonSafe(rawText) {
  const cleaned = rawText
    .replace(/```json/gi, '')
    .replace(/```/g, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch (err) {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    const arrStart = cleaned.indexOf('[');
    const arrEnd = cleaned.lastIndexOf(']');
    if (arrStart !== -1 && arrEnd > arrStart) {
      return JSON.parse(cleaned.slice(arrStart, arrEnd + 1));
    }
    throw err;
  }
}

async function postGenerateContent(model, apiKey, body) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!resp.ok) {
      const errData = await resp.json().catch(() => ({}));
      const err = new Error(errData.error?.message || `Gemini API error (${resp.status})`);
      err.status = resp.status;
      throw err;
    }

    const data = await resp.json();
    const parts = data.candidates?.[0]?.content?.parts || [];
    const text = parts
      .filter((p) => !p.thought && typeof p.text === 'string')
      .map((p) => p.text)
      .join('');

    if (!text) {
      throw new Error('No response returned from Gemini AI model.');
    }
    return text;
  } finally {
    clearTimeout(timer);
  }
}

export async function callGeminiJson({
  apiKey,
  parts,
  contents,
  schema,
  thinkingBudget,
  tag = 'Gemini',
  trackUsage = true,
}) {
  const key = apiKey || (await getApiKey());
  const requestContents = contents || [{ parts }];
  let lastError = null;

  for (const model of GEMINI_MODELS) {
    try {
      const text = await postGenerateContent(model, key, {
        contents: requestContents,
        generationConfig: buildJsonConfig({ schema, thinkingBudget }, false),
      });
      const parsed = parseJsonSafe(text);
      console.log(`[${tag}] Answered by ${model}`);
      if (trackUsage) recordUsage(1).catch(() => {});
      return parsed;
    } catch (err) {
      lastError = err;
      if (err.status === 400) {
        try {
          const text = await postGenerateContent(model, key, {
            contents: requestContents,
            generationConfig: buildJsonConfig({}, true),
          });
          const parsed = parseJsonSafe(text);
          console.log(`[${tag}] Answered by ${model} (minimal config)`);
          if (trackUsage) recordUsage(1).catch(() => {});
          return parsed;
        } catch (minimalErr) {
          lastError = minimalErr;
        }
      }
      console.warn(`[${tag}] Model ${model} failed, trying fallback:`, lastError?.message || lastError);
    }
  }

  throw lastError || new Error('Failed to get a response from the Gemini API.');
}

export async function callGeminiText({
  apiKey,
  parts,
  contents,
  systemInstruction,
  temperature = 0.4,
  tag = 'GeminiChat',
  trackUsage = true,
}) {
  const key = apiKey || (await getApiKey());
  const requestContents = contents || [{ parts }];
  const body = {
    contents: requestContents,
    generationConfig: { temperature },
  };
  if (systemInstruction) {
    body.systemInstruction = { parts: [{ text: systemInstruction }] };
  }

  let lastError = null;
  for (const model of GEMINI_MODELS) {
    try {
      const text = await postGenerateContent(model, key, body);
      console.log(`[${tag}] Answered by ${model}`);
      if (trackUsage) recordUsage(1).catch(() => {});
      return text;
    } catch (err) {
      lastError = err;
      if (err.status === 400 && systemInstruction) {
        try {
          const fallbackBody = {
            contents: requestContents,
            generationConfig: { temperature },
          };
          const text = await postGenerateContent(model, key, fallbackBody);
          if (trackUsage) recordUsage(1).catch(() => {});
          return text;
        } catch (innerErr) {
          lastError = innerErr;
        }
      }
      console.warn(`[${tag}] Model ${model} failed, trying fallback:`, lastError?.message || lastError);
    }
  }
  throw lastError || new Error('Failed to get a response from the Gemini API.');
}
