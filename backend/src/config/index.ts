import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  apiUrl: process.env.API_URL || 'http://localhost:3000',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',

  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID,
    privateKey: process.env.FIREBASE_PRIVATE_KEY,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  },

  supabase: {
    url: process.env.SUPABASE_URL,
    anonKey: process.env.SUPABASE_ANON_KEY,
    serviceKey: process.env.SUPABASE_SERVICE_KEY,
    databaseUrl: process.env.DATABASE_URL,
  },

  redis: {
    url: process.env.REDIS_URL || '',
    token: process.env.REDIS_TOKEN || '',
  },

  jwt: {
    secret: process.env.JWT_SECRET || 'dev-secret-change-in-production',
    expiry: process.env.JWT_EXPIRY || '24h',
  },

  admin: {
    email: process.env.ADMIN_EMAIL || 'admin@nawwa-code.com',
    password: process.env.ADMIN_PASSWORD || 'changeme123',
  },

  providers: {
    groq: { apiKey: process.env.GROQ_API_KEY },
    cerebras: { apiKey: process.env.CEREBRAS_API_KEY },
    gemini: { apiKey: process.env.GEMINI_API_KEY },
    mistral: { apiKey: process.env.MISTRAL_API_KEY },
    openrouter: { apiKey: process.env.OPENROUTER_API_KEY },
    huggingface: { apiKey: process.env.HUGGINGFACE_API_KEY },
  },

  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY,
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
    prices: {
      free: process.env.STRIPE_FREE_PRICE_ID,
      pro: process.env.STRIPE_PRO_PRICE_ID,
      enterprise: process.env.STRIPE_ENTERPRISE_PRICE_ID,
    },
  },

  rateLimits: {
    windowMs: parseInt(process.env.DEFAULT_RATE_LIMIT_WINDOW_MS || '60000', 10),
    max: parseInt(process.env.DEFAULT_RATE_LIMIT_MAX || '60', 10),
    tiers: {
      free: parseInt(process.env.FREE_TIER_DAILY_LIMIT || '100', 10),
      pro: parseInt(process.env.PRO_TIER_DAILY_LIMIT || '1000', 10),
      enterprise: parseInt(process.env.ENTERPRISE_TIER_DAILY_LIMIT || '10000', 10),
    },
  },

  rag: {
    maxDocumentSizeMB: parseInt(process.env.MAX_DOCUMENT_SIZE_MB || '10', 10),
    maxDocumentsPerTenant: parseInt(process.env.MAX_DOCUMENTS_PER_TENANT || '50', 10),
    embeddingModel: process.env.EMBEDDING_MODEL || 'text-embedding-ada-002',
    chunkSize: parseInt(process.env.CHUNK_SIZE || '500', 10),
    chunkOverlap: parseInt(process.env.CHUNK_OVERLAP || '50', 10),
  },
};

export const isProduction = config.nodeEnv === 'production';
