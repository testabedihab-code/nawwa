import { config } from '../../config';

export async function callHuggingFace(
  prompt: string,
  model: string = 'mistralai/Mistral-7B-Instruct-v0.3',
  systemPrompt?: string,
  apiKey?: string
): Promise<{ content: string; model: string; usage: { prompt: number; completion: number; total: number } }> {
  apiKey = apiKey || config.providers.huggingface.apiKey;
  if (!apiKey) throw new Error('HUGGINGFACE_API_KEY not configured');

  const fullPrompt = systemPrompt
    ? `[INST] ${systemPrompt}\n\n${prompt} [/INST]`
    : `[INST] ${prompt} [/INST]`;

  const response = await fetch(
    `https://api-inference.huggingface.co/models/${model}`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        inputs: fullPrompt,
        parameters: {
          max_new_tokens: 4096,
          temperature: 0.7,
          return_full_text: false,
        },
      }),
    }
  );

  if (!response.ok) {
    const errorBody = await response.text();
    if (response.status === 429) throw new Error(`HUGGINGFACE_RATE_LIMIT: ${errorBody}`);
    if (response.status === 503) throw new Error(`HUGGINGFACE_LOADING: Model is loading, try again later`);
    throw new Error(`HUGGINGFACE_ERROR ${response.status}: ${errorBody}`);
  }

  const data = await response.json();

  let content = '';
  if (Array.isArray(data)) {
    content = data[0]?.generated_text || '';
  } else if (data.generated_text) {
    content = data.generated_text;
  }

  return {
    content,
    model,
    usage: {
      prompt: fullPrompt.length,
      completion: content.length,
      total: fullPrompt.length + content.length,
    },
  };
}
