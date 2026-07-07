import { config } from '../../config';

export async function callOpenRouter(
  prompt: string,
  model: string = 'openai/gpt-4o-mini',
  systemPrompt?: string,
  apiKey?: string
): Promise<{ content: string; model: string; usage: { prompt: number; completion: number; total: number } }> {
  apiKey = apiKey || config.providers.openrouter.apiKey;
  if (!apiKey) throw new Error('OPENROUTER_API_KEY not configured');

  const messages: { role: string; content: string }[] = [];
  if (systemPrompt) messages.push({ role: 'system', content: systemPrompt });
  messages.push({ role: 'user', content: prompt });

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': config.apiUrl,
      'X-Title': 'Nawwa Code',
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
    if (response.status === 429) throw new Error(`OPENROUTER_RATE_LIMIT: ${errorBody}`);
    throw new Error(`OPENROUTER_ERROR ${response.status}: ${errorBody}`);
  }

  const data = await response.json();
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
