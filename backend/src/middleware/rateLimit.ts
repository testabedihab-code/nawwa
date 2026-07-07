import { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import { config } from '../config';
import { collections, resetDailyUsageIfNeeded } from '../services/database';

const store = new Map<string, { count: number; resetTime: number }>();

const cleanInterval = setInterval(() => {
  const now = Date.now();
  for (const [key, value] of store) {
    if (value.resetTime < now) store.delete(key);
  }
}, 60000);

if (cleanInterval.unref) cleanInterval.unref();

export const globalRateLimiter = rateLimit({
  windowMs: config.rateLimits.windowMs,
  max: config.rateLimits.max,
  message: { error: 'Too many requests. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

export async function tenantRateLimiter(req: Request, res: Response, next: NextFunction): Promise<void> {
  const tenantId = (req as any).tenantId;
  if (!tenantId) {
    next();
    return;
  }

  try {
    await resetDailyUsageIfNeeded(tenantId);

    const tenantDoc = await collections.tenant(tenantId).get();
    if (!tenantDoc.exists) {
      res.status(404).json({ error: 'Tenant not found' });
      return;
    }

    const tenant = tenantDoc.data() as any;
    const plan = tenant.plan || 'free';
    const dailyLimit = config.rateLimits.tiers[plan as keyof typeof config.rateLimits.tiers] || config.rateLimits.tiers.free;

    if (tenant.usage?.todayRequests >= dailyLimit) {
      res.status(429).json({
        error: 'Daily request limit reached.',
        limit: dailyLimit,
        reset: 'Midnight UTC',
        plan,
      });
      return;
    }

    const minuteLimit = tenant.config?.rateLimits?.requestsPerMinute || 10;
    const key = `minute:${tenantId}`;
    const now = Date.now();
    const windowStart = now - 60000;

    const entry = store.get(key);
    if (entry && entry.resetTime > now) {
      const windowCount = entry.count;
      if (windowCount >= minuteLimit) {
        res.status(429).json({
          error: 'Rate limit exceeded. Please slow down.',
          retryAfter: Math.ceil((entry.resetTime - now) / 1000),
        });
        return;
      }
      entry.count++;
      store.set(key, entry);
    } else {
      store.set(key, { count: 1, resetTime: now + 60000 });
    }

    next();
  } catch (error) {
    console.error('Rate limiter error:', error);
    next();
  }
}
