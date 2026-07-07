import { config } from '../../config';

interface GeminiResponse {
  candidates: {
    content: { parts: { text: string }[] };
    finishReason: string;
  }[];
  usageMetadata: {
    promptTokenCount: number;
    candidatesTokenCount: number;
    totalTokenCount: number;
  };
}

export async function callGemini(
  prompt: string,
  model: string = 'gemini-2.0-flash',
  systemPrompt?: string,
  apiKey?: string
): Promise<{ content: string; model: string; usage: { prompt: number; completion: number; total: number } }> {
  apiKey = apiKey || config.providers.gemini.apiKey;
  if (!apiKey) throw new Error('GEMINI_API_KEY not configured');

  const contents: { role: string; parts: { text: string }[] }[] = [];
  if (systemPrompt) {
    contents.push({ role: 'user', parts: [{ text: `[System Instructions]: ${systemPrompt}\n\n---\n\n` }] });
  }
  contents.push({ role: 'user', parts: [{ text: prompt }] });

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents,
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 4096,
        },
      }),
    }
  );

  if (!response.ok) {
    const errorBody = await response.text();
    if (response.status === 429) throw new Error(`GEMINI_RATE_LIMIT: ${errorBody}`);
    if (response.status === 403) throw new Error(`GEMINI_AUTH_ERROR: ${errorBody}`);
    throw new Error(`GEMINI_ERROR ${response.status}: ${errorBody}`);
  }

  const data: GeminiResponse = await response.json();
  return {
    content: data.candidates?.[0]?.content?.parts?.[0]?.text || '',
    model,
    usage: {
      prompt: data.usageMetadata?.promptTokenCount || 0,
      completion: data.usageMetadata?.candidatesTokenCount || 0,
      total: data.usageMetadata?.totalTokenCount || 0,
    },
  };
}

export async function callGeminiEmbedding(text: string): Promise<number[]> {
  const apiKey = config.providers.gemini.apiKey;
  if (!apiKey) throw new Error('GEMINI_API_KEY not configured');

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'models/text-embedding-004',
        content: { parts: [{ text }] },
      }),
    }
  );

  if (!response.ok) {
    throw new Error(`GEMINI_EMBEDDING_ERROR: ${await response.text()}`);
  }

  const data = await response.json();
  return data.embedding?.values || [];
}
