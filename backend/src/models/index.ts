import { v4 as uuidv4 } from 'uuid';
import type {
  Tenant, TenantConfig, ApiKey, DocumentRecord,
  AdminUser, UsageRecord, DailyUsage, AIModel
} from '../../shared/types';

export const defaultConfig: TenantConfig = {
  useGlobalKeys: true,
  apiKeys: {},
  branding: {
    primaryColor: '#2563eb',
    secondaryColor: '#1e40af',
    companyName: 'My Company',
  },
  systemPrompt: 'You are a helpful AI assistant powered by Nawwa Code. Provide accurate, concise answers.',
  rateLimits: {
    requestsPerDay: 100,
    requestsPerMinute: 10,
    concurrentRequests: 5,
  },
  ragEnabled: false,
  allowedModels: ['tier1', 'tier2', 'tier3'],
};

export function createTenant(data: Partial<Tenant>): Tenant {
  return {
    id: data.id || uuidv4(),
    name: data.name || '',
    email: data.email || '',
    company: data.company || '',
    plan: data.plan || 'free',
    status: data.status || 'active',
    createdAt: data.createdAt || new Date(),
    updatedAt: new Date(),
    config: { ...defaultConfig, ...data.config },
    usage: data.usage || createEmptyUsage(),
  };
}

export function createEmptyUsage(): UsageRecord {
  const today = new Date().toISOString().split('T')[0];
  return {
    totalRequests: 0,
    todayRequests: 0,
    lastResetDate: today,
    dailyUsage: {},
  };
}

export function createDailyUsage(): DailyUsage {
  return {
    date: new Date().toISOString().split('T')[0],
    total: 0,
    byProvider: {},
    byModel: {},
    tokensUsed: 0,
    avgResponseTime: 0,
  };
}

export function createApiKey(tenantId: string, name: string): ApiKey {
  const key = `nw-${tenantId.slice(0, 8)}-${uuidv4().replace(/-/g, '').slice(0, 24)}`;
  return {
    id: uuidv4(),
    tenantId,
    key,
    name,
    createdAt: new Date(),
    active: true,
  };
}

export function createDocument(tenantId: string, filename: string, originalName: string, mimeType: string, size: number): DocumentRecord {
  return {
    id: uuidv4(),
    tenantId,
    filename,
    originalName,
    mimeType,
    size,
    uploadedAt: new Date(),
    chunks: 0,
    status: 'processing',
  };
}

export function createAdminUser(email: string, passwordHash: string, name: string): AdminUser {
  return {
    id: uuidv4(),
    email,
    passwordHash,
    name,
    role: 'admin',
    createdAt: new Date(),
  };
}

export const aiModels: AIModel[] = [
  { name: 'llama3.3-70b', provider: 'groq', tier: 'tier1', maxTokens: 8192, supportsStreaming: true, contextWindow: 128000, costPer1KTokens: 0 },
  { name: 'cerebras-llama3.1-70b', provider: 'cerebras', tier: 'tier1', maxTokens: 8192, supportsStreaming: true, contextWindow: 128000, costPer1KTokens: 0 },
  { name: 'gemini-1.5-pro', provider: 'gemini', tier: 'tier1', maxTokens: 8192, supportsStreaming: true, contextWindow: 128000, costPer1KTokens: 0 },
  { name: 'llama3.1-8b', provider: 'groq', tier: 'tier2', maxTokens: 8192, supportsStreaming: true, contextWindow: 128000, costPer1KTokens: 0 },
  { name: 'mistral-large', provider: 'mistral', tier: 'tier2', maxTokens: 8192, supportsStreaming: true, contextWindow: 128000, costPer1KTokens: 0 },
  { name: 'allam-2-7b', provider: 'groq', tier: 'tier3', maxTokens: 4096, supportsStreaming: true, contextWindow: 32000, costPer1KTokens: 0 },
  { name: 'gemini-1.5-flash', provider: 'gemini', tier: 'tier3', maxTokens: 8192, supportsStreaming: true, contextWindow: 128000, costPer1KTokens: 0 },
  { name: 'huggingface-mistral-7b', provider: 'huggingface', tier: 'tier3', maxTokens: 4096, supportsStreaming: true, contextWindow: 32000, costPer1KTokens: 0 },
];
