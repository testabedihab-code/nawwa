import { Router, Response } from 'express';
import { AuthRequest, authenticateApiKey } from '../middleware/auth';
import { resolveTenant } from '../middleware/tenant';
import { tenantRateLimiter } from '../middleware/rateLimit';
import { sanitizeInput } from '../middleware/sanitize';
import { smartRoute } from '../services/router';
import { getCachedResponse, setCachedResponse } from '../services/cache';
import { getDocumentContext } from '../services/rag';
import { updateTenantUsage } from '../services/database';
import { config } from '../config';

const router = Router();

router.post(
  '/',
  authenticateApiKey,
  resolveTenant,
  tenantRateLimiter,
  sanitizeInput,
  async (req: AuthRequest, res: Response) => {
    const startTime = Date.now();

    try {
      const { question, context: userContext, model_preference, stream } = req.body;
      const tenant = req.tenant!;
      const tenantId = req.tenantId!;

      if (!question || typeof question !== 'string' || question.trim().length === 0) {
        res.status(400).json({ error: 'Missing or invalid "question" field.' });
        return;
      }

      if (question.length > 10000) {
        res.status(400).json({ error: 'Question too long. Maximum 10000 characters.' });
        return;
      }

      const cacheKey = `${tenantId}:${question}:${userContext || ''}`;

      if (!stream) {
        const cached = await getCachedResponse(tenantId, question, userContext);
        if (cached) {
          res.json({
            ...cached,
            cached: true,
            latency: Date.now() - startTime,
          });
          return;
        }
      }

      let ragContext = '';
      if (tenant.config?.ragEnabled) {
        ragContext = await getDocumentContext(tenantId, question);
      }

      const fullContext = [userContext, ragContext].filter(Boolean).join('\n\n');

      const apiKeys = tenant.config?.useGlobalKeys !== false
        ? {
            groq: config.providers.groq.apiKey,
            cerebras: config.providers.cerebras.apiKey,
            gemini: config.providers.gemini.apiKey,
            mistral: config.providers.mistral.apiKey,
            openrouter: config.providers.openrouter.apiKey,
            huggingface: config.providers.huggingface.apiKey,
          }
        : {
            groq: tenant.config?.apiKeys?.groq,
            cerebras: tenant.config?.apiKeys?.cerebras,
            gemini: tenant.config?.apiKeys?.gemini,
            mistral: tenant.config?.apiKeys?.mistral,
            openrouter: tenant.config?.apiKeys?.openrouter,
            huggingface: tenant.config?.apiKeys?.huggingface,
          };

      const result = await smartRoute({
        question,
        systemPrompt: tenant.config?.systemPrompt,
        context: fullContext || undefined,
        modelPreference: model_preference,
        allowedTiers: tenant.config?.allowedModels,
        apiKeys,
      });

      await updateTenantUsage(
        tenantId,
        result.provider,
        result.model_used,
        result.tokens.total,
        Date.now() - startTime
      );

      if (!stream) {
        await setCachedResponse(tenantId, question, userContext, {
          answer: result.answer,
          model_used: result.model_used,
          tokens: result.tokens.total,
        });
      }

      const response = {
        answer: result.answer,
        model_used: result.model_used,
        provider: result.provider,
        tokens: result.tokens,
        cached: false,
        latency: Date.now() - startTime,
        failover_chain: result.failoverChain,
      };

      res.json(response);
    } catch (error: any) {
      const elapsed = Date.now() - startTime;

      if (error.message?.includes('All providers failed')) {
        res.status(503).json({
          error: 'All AI providers are currently unavailable. Please try again later.',
          details: error.message,
          latency: elapsed,
        });
        return;
      }

      console.error('Chat error:', error);
      res.status(500).json({
        error: 'An unexpected error occurred.',
        latency: elapsed,
      });
    }
  }
);

router.get('/models', authenticateApiKey, resolveTenant, async (req: AuthRequest, res: Response) => {
  const tenant = req.tenant!;
  const models = [
    { id: 'llama3.3-70b-versatile', provider: 'groq', tier: 'tier1', description: 'Best quality, suitable for complex tasks' },
    { id: 'gemini-1.5-pro', provider: 'gemini', tier: 'tier1', description: 'Google\'s best model for complex reasoning' },
    { id: 'llama3.1-8b-instant', provider: 'groq', tier: 'tier2', description: 'Fast, good for medium complexity' },
    { id: 'mistral-large-latest', provider: 'mistral', tier: 'tier2', description: 'Strong general purpose model' },
    { id: 'gemini-1.5-flash', provider: 'gemini', tier: 'tier3', description: 'Fastest, good for simple queries' },
  ];

  res.json({
    available_models: models,
    allowed_tiers: tenant.config?.allowedModels || ['tier1', 'tier2', 'tier3'],
    default_tier: 'tier1',
    rag_enabled: tenant.config?.ragEnabled || false,
  });
});

export default router;
