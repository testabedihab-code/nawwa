# Nawwa Code (نوا كود)

**Multi-Tenant AI Aggregation Platform** — Unify 6+ free AI APIs under a single endpoint for your B2B customers.

## Architecture Overview

```
┌─────────────┐     ┌──────────────────────────────────────┐     ┌──────────────┐
│  Client App │────▶│        Nawwa Code API Gateway        │────▶│   Groq API   │
│  (Your B2B  │     │  POST /v1/chat                       │     │  Cerebras    │
│   Customer) │     │  - Smart Routing Engine              │     │  Gemini      │
└─────────────┘     │  - Failover Cascade                  │     │  Mistral     │
                    │  - Caching (Redis/Upstash)           │     │  OpenRouter  │
┌─────────────┐     │  - RAG (Document Search)             │     │  HuggingFace │
│   Admins    │────▶│  - Rate Limiting                     │     └──────────────┘
│  Dashboard  │     │  - Multi-Tenant Isolation            │
│  (React)    │     └──────────────────────────────────────┘
└─────────────┘                    │
                                   ▼
                          ┌────────────────┐
                          │   Firestore    │
                          │  (Tenants,     │
                          │   Usage, Docs) │
                          └────────────────┘
```

## Folder Structure

```
nawwa-code/
├── backend/                    # Node.js/Express API
│   ├── src/
│   │   ├── config/            # Environment config
│   │   ├── middleware/        # Auth, rate-limit, tenant, sanitize
│   │   ├── routes/            # chat, auth, admin, client, webhook
│   │   ├── services/          # router, cache, rag, billing, database
│   │   │   └── providers/     # groq, cerebras, gemini, mistral, etc.
│   │   ├── models/            # Data models & defaults
│   │   ├── utils/             # prompt analyzer, token counter
│   │   └── index.ts           # Express entry point
│   ├── Dockerfile
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/                   # React + Vite + Tailwind
│   ├── src/
│   │   ├── pages/
│   │   │   ├── admin/         # Dashboard, Tenants, Usage
│   │   │   └── client/        # Dashboard, Documents, Settings, Keys
│   │   ├── components/        # Layouts
│   │   ├── lib/               # API client
│   │   └── styles/            # Tailwind CSS
│   ├── Dockerfile
│   ├── package.json
│   └── vite.config.ts
│
├── shared/                     # Shared TypeScript types
│   └── types.ts
│
├── docker/
│   └── docker-compose.yml      # Production deployment
│
├── .env.example
└── README.md
```

---

## 1. Quick Start (Local Development)

### Prerequisites

- Node.js 20+
- npm
- (Optional) Redis — for caching

### Step 1: Clone & Install

```bash
cd backend && npm install
cd ../frontend && npm install
cd ..
```

### Step 2: Configure Environment

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env` and fill in your API keys:

| Variable | Description | Free Tier Signup |
|---|---|---|
| `FIREBASE_PROJECT_ID` | Firebase project ID | [firebase.google.com](https://firebase.google.com) |
| `GROQ_API_KEY` | Groq API key | [console.groq.com](https://console.groq.com) |
| `GEMINI_API_KEY` | Google Gemini API key | [aistudio.google.com](https://aistudio.google.com) |
| `REDIS_URL` | Upstash Redis URL | [upstash.com](https://upstash.com) |

### Step 3: Start Backend

```bash
cd backend
npm run dev
# API runs at http://localhost:3000
```

### Step 4: Start Frontend

```bash
cd frontend
npm run dev
# Dashboard at http://localhost:5173
```

### Step 5: Initial Setup

1. Open `http://localhost:5173/setup`
2. Create your admin account
3. Login at `http://localhost:5173/login`
4. Create your first tenant and get an API key
5. Test the API:

```bash
curl -X POST http://localhost:3000/v1/chat \
  -H "x-api-key: nw-xxxx-xxxxxxxx" \
  -H "Content-Type: application/json" \
  -d '{"question": "Hello, how are you?"}'
```

---

## 2. API Reference

### `POST /v1/chat`

Send a question to the unified AI endpoint.

**Headers:**
| Header | Required | Description |
|---|---|---|
| `x-api-key` | Yes | Your Nawwa Code API key |
| `Content-Type` | Yes | `application/json` |

**Request Body:**
```json
{
  "question": "What is quantum computing?",
  "context": "Optional background context",
  "model_preference": "tier1",
  "stream": false
}
```

**Response:**
```json
{
  "answer": "Quantum computing uses qubits...",
  "model_used": "llama3.3-70b-versatile",
  "provider": "groq",
  "tokens": {
    "prompt": 45,
    "completion": 120,
    "total": 165
  },
  "cached": false,
  "latency": 1234,
  "failover_chain": ["groq:llama3.3-70b-versatile:success"]
}
```

### `GET /v1/chat/models`

List available models for your API key.

### `GET /health`

Health check endpoint.

### Admin API (requires JWT token)

| Route | Method | Description |
|---|---|---|
| `/api/auth/admin/login` | POST | Login |
| `/api/auth/admin/setup` | POST | First-time setup |
| `/api/admin/tenants` | GET | List tenants |
| `/api/admin/tenants` | POST | Create tenant |
| `/api/admin/tenants/:id` | GET | Tenant details |
| `/api/admin/tenants/:id` | PUT | Update tenant |
| `/api/admin/tenants/:id` | DELETE | Suspend tenant |
| `/api/admin/usage` | GET | Usage analytics |
| `/api/admin/stats` | GET | System stats |

### Client API (requires x-api-key)

| Route | Method | Description |
|---|---|---|
| `/api/client/usage` | GET | Your usage stats |
| `/api/client/config` | GET | Your configuration |
| `/api/client/config` | PUT | Update config |
| `/api/client/api-keys` | GET | List API keys |
| `/api/client/api-keys` | POST | Create API key |
| `/api/client/documents` | GET | List documents |
| `/api/client/documents` | POST | Upload document |
| `/api/client/documents/:id` | DELETE | Delete document |

---

## 3. Smart Routing Engine

The platform analyzes each question and routes it to the best available AI model:

| Tier | Models | Failover Order | Best For |
|---|---|---|---|
| **Tier 1** | Groq Llama 3.3 70B → Cerebras → Gemini Pro | Complex reasoning, code, long answers |
| **Tier 2** | Groq Llama 3.1 8B → Mistral Large | General purpose, medium complexity |
| **Tier 3** | Groq Allam 2 7B → Gemini Flash → Hugging Face | Simple queries, high speed |

If a provider fails (rate limit, auth error, downtime), the system automatically tries the next provider in the cascade.

---

## 4. Deployment (Zero Cost)

### Option A: Railway (Recommended)

1. Fork this repo to GitHub
2. Go to [railway.app](https://railway.app) → New Project → Deploy from GitHub
3. Add environment variables from `.env.example`
4. Add a Redis plugin (free tier: 5MB)
5. Deploy!

Railway provides **$5 free credit/month** — enough for months of light usage.

### Option B: Render

1. Push to GitHub
2. [render.com](https://render.com) → Web Service → Connect repo
3. Use Docker runtime
4. Add environment variables
5. Add Redis via [Upstash](https://upstash.com) (free: 256MB)

### Option C: Traditional VPS (Docker)

```bash
cd docker
docker-compose up -d
```

---

## 5. Free Tier Services Used

| Service | Free Tier | Purpose |
|---|---|---|
| **Groq** | 30 req/min, 1440/day | Primary AI provider |
| **Google Gemini** | 60 req/min | AI + Embeddings |
| **Cerebras** | Free tier | AI fallback |
| **Mistral AI** | Free tier (1M tokens) | AI fallback |
| **OpenRouter** | Free tier | Additional models |
| **Hugging Face** | Free inference | Final fallback |
| **Firebase** | Spark plan (free) | Database |
| **Upstash Redis** | 256MB free | Caching |
| **Railway** | $5 free credit | Hosting |
| **Stripe** | Free (pay per transaction) | Billing |

---

## 6. Environment Variables

See `backend/.env.example` for all variables. Key ones:

```
# Required
FIREBASE_PROJECT_ID=your-project
GROQ_API_KEY=gsk_...
GEMINI_API_KEY=AIza...
JWT_SECRET=your-secret-key

# Optional (for caching)
REDIS_URL=redis://default:password@upstash...

# Optional (for billing)
STRIPE_SECRET_KEY=sk_test_...

# Rate Limits
FREE_TIER_DAILY_LIMIT=100
PRO_TIER_DAILY_LIMIT=1000
ENTERPRISE_TIER_DAILY_LIMIT=10000
```

---

## 7. Database Schema (Firestore)

```
tenants/{tenantId}
  ├── name, email, company, plan, status
  ├── config: { apiKeys, branding, systemPrompt, rateLimits, ragEnabled, allowedModels }
  ├── usage: { totalRequests, todayRequests, lastResetDate }
  ├── documents/{docId}
  │   ├── filename, originalName, mimeType, size
  │   ├── status (processing|ready|failed)
  │   ├── chunks: [{ text, embedding, index }]
  │   └── uploadedAt
  └── usage/{date}
      ├── total, byProvider, byModel
      ├── tokensUsed, avgResponseTime
      └── requestCount

api_keys/{keyId}
  ├── tenantId, key, name, active
  ├── createdAt, lastUsed

admins/{adminId}
  ├── email, passwordHash, name, role
  ├── createdAt
```

---

## 8. Security

- **API Keys** — Hashed in transit, stored in Firestore (never exposed)
- **Rate Limiting** — Per-tenant (daily + per-minute) + global
- **Input Sanitization** — Blocks prompt injection, SQL injection, XSS
- **Helmet** — HTTP security headers
- **CORS** — Restricted to your frontend URL in production
- **JWT Auth** — Secure admin dashboard access
- **Environment Variables** — All secrets via `.env` (never in code)

---

## 9. Billing (Optional)

The platform includes Stripe integration for subscription billing:

- **Free**: 100 requests/day
- **Pro**: 1,000 requests/day ($29/mo suggested)
- **Enterprise**: 10,000 requests/day ($99/mo suggested)

Set `STRIPE_SECRET_KEY` and configure price IDs to enable billing.

---

## 10. Tech Stack

| Layer | Technology |
|---|---|
| Backend | Node.js, Express, TypeScript |
| Frontend | React 18, Vite, Tailwind CSS |
| Database | Firestore (Firebase) |
| Cache | Redis (Upstash) |
| AI | Groq, Cerebras, Gemini, Mistral, OpenRouter, Hugging Face |
| Auth | JWT + API Keys |
| Billing | Stripe |
| Deployment | Docker, Railway/Render |

---

## 11. License

MIT — Built for the Nawwa Code platform.
