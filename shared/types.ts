export interface Tenant {
  id: string;
  name: string;
  email: string;
  company: string;
  plan: 'free' | 'pro' | 'enterprise';
  status: 'active' | 'suspended' | 'trial';
  createdAt: Date;
  updatedAt: Date;
  config: TenantConfig;
  usage: UsageRecord;
}

export interface TenantConfig {
  useGlobalKeys: boolean;
  apiKeys: ProviderApiKeys;
  branding: Branding;
  systemPrompt: string;
  rateLimits: RateLimits;
  ragEnabled: boolean;
  allowedModels: ModelTier[];
}

export interface ProviderApiKeys {
  groq?: string;
  cerebras?: string;
  gemini?: string;
  mistral?: string;
  openrouter?: string;
  huggingface?: string;
}

export interface Branding {
  logo?: string;
  primaryColor: string;
  secondaryColor: string;
  companyName: string;
}

export interface RateLimits {
  requestsPerDay: number;
  requestsPerMinute: number;
  concurrentRequests: number;
}

export type ModelTier = 'tier1' | 'tier2' | 'tier3';

export interface UsageRecord {
  totalRequests: number;
  todayRequests: number;
  lastResetDate: string;
  dailyUsage: { [date: string]: DailyUsage };
}

export interface DailyUsage {
  date: string;
  total: number;
  byProvider: { [provider: string]: number };
  byModel: { [model: string]: number };
  tokensUsed: number;
  avgResponseTime: number;
}

export interface ChatRequest {
  question: string;
  context?: string;
  model_preference?: ModelTier;
  stream?: boolean;
}

export interface ChatResponse {
  answer: string;
  model_used: string;
  provider: string;
  tokens: {
    prompt: number;
    completion: number;
    total: number;
  };
  cached: boolean;
  latency: number;
}

export interface DocumentRecord {
  id: string;
  tenantId: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  uploadedAt: Date;
  chunks: number;
  status: 'processing' | 'ready' | 'failed';
}

export interface ApiKey {
  id: string;
  tenantId: string;
  key: string;
  name: string;
  createdAt: Date;
  lastUsed?: Date;
  active: boolean;
}

export interface AdminUser {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  role: 'superadmin' | 'admin';
  createdAt: Date;
}

export interface AIModel {
  name: string;
  provider: string;
  tier: ModelTier;
  maxTokens: number;
  supportsStreaming: boolean;
  contextWindow: number;
  costPer1KTokens: number;
}
