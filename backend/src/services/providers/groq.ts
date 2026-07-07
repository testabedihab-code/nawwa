import { config } from '../../config';

interface GroqResponse {
  id: string;
  choices: { message: { content: string }; finish_reason: string }[];
  usage: { prompt_tokens: number; completion_tokens: number; total_tokens: number };
  model: string;
}

export async function callGroq(
  prompt: string,
  model: string = 'llama-3.3-70b-versatile',
  systemPrompt?: string,
  apiKey?: string,
  stream: boolean = false
): Promise<{ content: string; model: string; usage: { prompt: number; completion: number; total: number } }> {
  apiKey = apiKey || config.providers.groq.apiKey;
  if (!apiKey) throw new Error('GROQ_API_KEY not configured');

  const messages: { role: string; content: string }[] = [];
  if (systemPrompt) messages.push({ role: 'system', content: systemPrompt });
  messages.push({ role: 'user', content: prompt });

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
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
      stream: false,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    if (response.status === 429) throw new Error(`GROQ_RATE_LIMIT: ${errorBody}`);
    if (response.status === 401) throw new Error(`GROQ_AUTH_ERROR: ${errorBody}`);
    throw new Error(`GROQ_ERROR ${response.status}: ${errorBody}`);
  }

  const data: GroqResponse = await response.json();
  return {
    content: data.choices[0]?.message?.content || '',
    model: data.model || model,
    usage: {
      prompt: data.usage?.prompt_tokens || 0,
      completion: data.usage?.completion_tokens || 0,
      total: data.usage?.total_tokens || 0,
    },
  };
}

export async function streamGroq(
  prompt: string,
  model: string = 'llama-3.3-70b-versatile',
  systemPrompt?: string
): Promise<Response> {
  const apiKey = config.providers.groq.apiKey;
  if (!apiKey) throw new Error('GROQ_API_KEY not configured');

  const messages: { role: string; content: string }[] = [];
  if (systemPrompt) messages.push({ role: 'system', content: systemPrompt });
  messages.push({ role: 'user', content: prompt });

  return fetch('https://api.groq.com/openai/v1/chat/completions', {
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
      stream: true,
    }),
  });
}
