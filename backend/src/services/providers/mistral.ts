import { config } from '../../config';

interface MistralResponse {
  choices?: Array<{ message?: { content: string } }>;
  usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number };
  model?: string;
}

export async function callMistral(
  prompt: string,
  model: string = 'mistral-large-latest',
  systemPrompt?: string,
  apiKey?: string
): Promise<{ content: string; model: string; usage: { prompt: number; completion: number; total: number } }> {
  apiKey = apiKey || config.providers.mistral.apiKey;
  if (!apiKey) throw new Error('MISTRAL_API_KEY not configured');

  const messages: { role: string; content: string }[] = [];
  if (systemPrompt) messages.push({ role: 'system', content: systemPrompt });
  messages.push({ role: 'user', content: prompt });

  const response = await fetch('https://api.mistral.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.7,
      max_tokens: 4096,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    if (response.status === 429) throw new Error(`MISTRAL_RATE_LIMIT: ${errorBody}`);
    if (response.status === 401) throw new Error(`MISTRAL_AUTH_ERROR: ${errorBody}`);
    throw new Error(`MISTRAL_ERROR ${response.status}: ${errorBody}`);
  }

  const data: MistralResponse = await response.json();
  return {
    content: data.choices?.[0]?.message?.content || '',
    model: data.model || model,
    usage: {
      prompt: data.usage?.prompt_tokens || 0,
      completion: data.usage?.completion_tokens || 0,
      total: data.usage?.total_tokens || 0,
    },
  };
}
