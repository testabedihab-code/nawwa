import { analyzePrompt } from '../utils/promptAnalyzer';
import { callGroq } from './providers/groq';
import { callCerebras } from './providers/cerebras';
import { callGemini } from './providers/gemini';
import { callMistral } from './providers/mistral';
import { callOpenRouter } from './providers/openrouter';
import { callHuggingFace } from './providers/huggingface';
import type { ModelTier } from '../../shared/types';

interface RouterConfig {
  question: string;
  systemPrompt?: string;
  context?: string;
  modelPreference?: ModelTier;
  allowedTiers?: ModelTier[];
  apiKeys?: Record<string, string | undefined>;
}

interface RouterResult {
  answer: string;
  model_used: string;
  provider: string;
  tokens: { prompt: number; completion: number; total: number };
  attempts: number;
  failoverChain: string[];
}

interface ProviderCall {
  provider: string;
  model: string;
  callFn: () => Promise<{ content: string; model: string; usage: { prompt: number; completion: number; total: number } }>;
}

const TIER_PROVIDERS: Record<ModelTier, ProviderCall[]> = {
  tier1: [
    {
      provider: 'groq',
      model: 'llama-3.3-70b-versatile',
      callFn: () => { throw new Error('Placeholder'); },
    },
    {
      provider: 'cerebras',
      model: 'llama-3.3-70b',
      callFn: () => { throw new Error('Placeholder'); },
    },
    {
      provider: 'gemini',
      model: 'gemini-2.0-flash',
      callFn: () => { throw new Error('Placeholder'); },
    },
  ],
  tier2: [
    {
      provider: 'groq',
      model: 'llama-3.1-8b-instant',
      callFn: () => { throw new Error('Placeholder'); },
    },
    {
      provider: 'mistral',
      model: 'mistral-large-latest',
      callFn: () => { throw new Error('Placeholder'); },
    },
    {
      provider: 'openrouter',
      model: 'openai/gpt-4o-mini',
      callFn: () => { throw new Error('Placeholder'); },
    },
  ],
  tier3: [
    {
      provider: 'groq',
      model: 'gemma2-9b-it',
      callFn: () => { throw new Error('Placeholder'); },
    },
    {
      provider: 'gemini',
      model: 'gemini-2.0-flash',
      callFn: () => { throw new Error('Placeholder'); },
    },
    {
      provider: 'huggingface',
      model: 'mistralai/Mistral-7B-Instruct-v0.3',
      callFn: () => { throw new Error('Placeholder'); },
    },
  ],
};

export async function smartRoute(config: RouterConfig): Promise<RouterResult> {
  const analysis = analyzePrompt(config.question + (config.context || ''));
  const failoverChain: string[] = [];

  const tiersToTry: ModelTier[] = config.allowedTiers || ['tier1', 'tier2', 'tier3'];
  const sortedTiers = tiersToTry.sort((a, b) => {
    const order = { tier1: 0, tier2: 1, tier3: 2 };
    return order[a] - order[b];
  });

  if (config.modelPreference) {
    sortedTiers.unshift(config.modelPreference);
  }

  const fullPrompt = config.context
    ? `Context:\n${config.context}\n\nQuestion:\n${config.question}`
    : config.question;

  let attempts = 0;

  for (const tier of sortedTiers) {
    const providers = TIER_PROVIDERS[tier];
    if (!providers) continue;

    for (const providerDef of providers) {
      attempts++;

      const providerKey = config.apiKeys?.[providerDef.provider];
      if (providerKey === undefined || providerKey === '') {
        failoverChain.push(`${providerDef.provider}:no-key`);
        continue;
      }

      try {
        const startTime = Date.now();
        const result = await callProvider(providerDef, fullPrompt, config.systemPrompt, providerKey);
        const latency = Date.now() - startTime;

        failoverChain.push(`${providerDef.provider}:${providerDef.model}:success`);

        return {
          answer: result.content,
          model_used: providerDef.model,
          provider: providerDef.provider,
          tokens: result.usage,
          attempts,
          failoverChain,
        };
      } catch (error: any) {
        const errorMsg = error.message || 'Unknown error';
        failoverChain.push(`${providerDef.provider}:${providerDef.model}:${errorMsg.slice(0, 50)}`);

        if (errorMsg.includes('RATE_LIMIT') || errorMsg.includes('429')) {
          await sleep(1000);
          continue;
        }

        if (errorMsg.includes('AUTH_ERROR') || errorMsg.includes('401')) {
          continue;
        }

        if (errorMsg.includes('not configured') || errorMsg.includes('no-key')) {
          continue;
        }

        continue;
      }
    }
  }

  throw new Error(`All providers failed. Failover chain: ${failoverChain.join(' -> ')}`);
}

async function callProvider(
  providerDef: ProviderCall,
  prompt: string,
  systemPrompt?: string,
  apiKey?: string
): Promise<{ content: string; model: string; usage: { prompt: number; completion: number; total: number } }> {
  switch (providerDef.provider) {
    case 'groq':
      return callGroq(prompt, providerDef.model, systemPrompt, apiKey);
    case 'cerebras':
      return callCerebras(prompt, providerDef.model, systemPrompt, apiKey);
    case 'gemini':
      return callGemini(prompt, providerDef.model, systemPrompt, apiKey);
    case 'mistral':
      return callMistral(prompt, providerDef.model, systemPrompt, apiKey);
    case 'openrouter':
      return callOpenRouter(prompt, providerDef.model, systemPrompt, apiKey);
    case 'huggingface':
      return callHuggingFace(prompt, providerDef.model, systemPrompt, apiKey);
    default:
      throw new Error(`Unknown provider: ${providerDef.provider}`);
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
