import Redis from 'ioredis';
import { config } from '../config';

let redis: Redis | null = null;
let cacheDisabled = false;
let loggedCacheError = false;

// After this many connection failures we stop trying (and stop the log spam)
// until the process restarts. Keeps the API alive when Redis is unreachable.
const MAX_CACHE_FAILURES = 5;
let failureCount = 0;

function attachHandlers(client: Redis): Redis {
  // Without an 'error' listener, ioredis emits an unhandled 'error' event,
  // which Node throws as an uncaught exception and CRASHES the process.
  client.on('error', (err: Error) => {
    failureCount++;
    if (!loggedCacheError) {
      console.warn(`[cache] Redis unavailable, running without cache: ${err.message}`);
      loggedCacheError = true;
    }
    if (failureCount >= MAX_CACHE_FAILURES && !cacheDisabled) {
      cacheDisabled = true;
      console.warn(`[cache] Disabling cache after ${failureCount} failures. Restart to re-enable.`);
      try { client.disconnect(); } catch { /* ignore */ }
    }
  });
  client.on('ready', () => {
    failureCount = 0;
    cacheDisabled = false;
  });
  return client;
}

export function initCache(): Redis | null {
  // No Redis URL configured -> run without a cache (no connection attempts).
  if (!config.redis.url) {
    cacheDisabled = true;
    console.warn('[cache] REDIS_URL not set — running without cache.');
    return null;
  }
  if (!redis) {
    redis = attachHandlers(new Redis(config.redis.url, {
      maxRetriesPerRequest: 2,
      connectTimeout: 3000,
      retryStrategy: (times) => (times > MAX_CACHE_FAILURES ? null : Math.min(times * 100, 2000)),
      lazyConnect: true,
      enableOfflineQueue: false,
    }));
  }
  return redis;
}

export function getCache(): Redis | null {
  if (cacheDisabled) return null;
  return redis;
}

function buildCacheKey(tenantId: string, question: string, context?: string): string {
  const normalized = question.toLowerCase().trim().slice(0, 200);
  const ctxHash = context ? Buffer.from(context).toString('base64').slice(0, 20) : '';
  return `nawwa:cache:${tenantId}:${Buffer.from(normalized).toString('base64').slice(0, 40)}${ctxHash}`;
}

export async function getCachedResponse(
  tenantId: string,
  question: string,
  context?: string
): Promise<{ answer: string; model_used: string; tokens: number } | null> {
  try {
    const client = getCache();
    if (!client) return null;

    const key = buildCacheKey(tenantId, question, context);
    const cached = await client.get(key);
    if (!cached) return null;

    return JSON.parse(cached);
  } catch {
    return null;
  }
}

export async function setCachedResponse(
  tenantId: string,
  question: string,
  context: string | undefined,
  response: { answer: string; model_used: string; tokens: number }
): Promise<void> {
  try {
    const client = getCache();
    if (!client) return;

    const key = buildCacheKey(tenantId, question, context);
    await client.setex(key, 86400, JSON.stringify(response));
  } catch {
    // Cache failure is non-critical
  }
}

export async function invalidateTenantCache(tenantId: string): Promise<void> {
  try {
    const client = getCache();
    if (!client) return;

    const pattern = `nawwa:cache:${tenantId}:*`;
    const stream = client.scanStream({ match: pattern, count: 100 });
    const pipeline = client.pipeline();

    stream.on('data', (keys: string[]) => {
      for (const key of keys) pipeline.del(key);
    });

    await new Promise<void>((resolve, reject) => {
      stream.on('end', () => pipeline.exec().then(() => resolve()).catch(reject));
      stream.on('error', reject);
    });
  } catch {
    // Non-critical
  }
}

export async function getCacheStats(): Promise<{ keys: number; memory: string }> {
  try {
    const client = getCache();
    if (!client) return { keys: 0, memory: '0' };

    const [keys, info] = await Promise.all([
      client.dbsize(),
      client.info('memory'),
    ]);

    const memMatch = info.match(/used_memory_human:([^\r\n]+)/);
    return { keys, memory: memMatch?.[1]?.trim() || '0' };
  } catch {
    return { keys: 0, memory: '0' };
  }
}
