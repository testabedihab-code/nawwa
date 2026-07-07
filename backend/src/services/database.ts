import admin from 'firebase-admin';
import { config } from '../config';
import type { Tenant, ApiKey, DocumentRecord, AdminUser } from '../../shared/types';
import { createLocalFirestore, LocalFieldValue } from './localDb';

// Loosely typed so the local dev shim is drop-in compatible with Firestore.
let db: any;
let usingLocal = false;

function hasValidFirebaseCreds(): boolean {
  return Boolean(
    config.firebase.projectId
    && config.firebase.privateKey
    && !config.firebase.privateKey.includes('YOUR_KEY')
    && !config.firebase.projectId.includes('your-')
  );
}

export function initDatabase(): any {
  if (hasValidFirebaseCreds()) {
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: config.firebase.projectId,
          privateKey: config.firebase.privateKey?.replace(/\\n/g, '\n'),
          clientEmail: config.firebase.clientEmail,
        }),
      });
    }
    db = admin.firestore();
    usingLocal = false;
  } else {
    // No cloud credentials → use the local file-backed database (dev mode).
    db = createLocalFirestore();
    usingLocal = true;
    console.log('[database] Using local file-backed database (backend/.data/db.json).');
    console.log('[database] Set FIREBASE_* credentials in .env to use Firestore.');
  }
  return db;
}

export function getDb(): any {
  if (!db) return initDatabase();
  return db;
}

/** FieldValue that works with whichever backend is active (Firestore or local). */
export const FieldValue = {
  increment: (n: number) =>
    usingLocal ? LocalFieldValue.increment(n) : admin.firestore.FieldValue.increment(n),
  serverTimestamp: () =>
    usingLocal ? LocalFieldValue.serverTimestamp() : admin.firestore.FieldValue.serverTimestamp(),
  arrayUnion: (...els: any[]) =>
    usingLocal ? LocalFieldValue.arrayUnion(...els) : admin.firestore.FieldValue.arrayUnion(...els),
  arrayRemove: (...els: any[]) =>
    usingLocal ? LocalFieldValue.arrayRemove(...els) : admin.firestore.FieldValue.arrayRemove(...els),
  delete: () => (usingLocal ? LocalFieldValue.delete() : admin.firestore.FieldValue.delete()),
};

export const collections = {
  tenants: () => getDb().collection('tenants'),
  tenant: (id: string) => getDb().collection('tenants').doc(id),
  apiKeys: () => getDb().collection('api_keys'),
  apiKey: (id: string) => getDb().collection('api_keys').doc(id),
  documents: (tenantId: string) => getDb().collection('tenants').doc(tenantId).collection('documents'),
  document: (tenantId: string, docId: string) =>
    getDb().collection('tenants').doc(tenantId).collection('documents').doc(docId),
  usage: (tenantId: string) => getDb().collection('tenants').doc(tenantId).collection('usage'),
  usageDay: (tenantId: string, date: string) =>
    getDb().collection('tenants').doc(tenantId).collection('usage').doc(date),
  admins: () => getDb().collection('admins'),
  admin: (id: string) => getDb().collection('admins').doc(id),
};

export async function getTenantByApiKey(apiKey: string): Promise<Tenant | null> {
  const snapshot = await collections.apiKeys()
    .where('key', '==', apiKey)
    .where('active', '==', true)
    .limit(1)
    .get();

  if (snapshot.empty) return null;

  const keyDoc = snapshot.docs[0];
  const tenantId = keyDoc.data().tenantId;
  const tenantDoc = await collections.tenant(tenantId).get();

  if (!tenantDoc.exists) return null;

  const tenant = { id: tenantDoc.id, ...tenantDoc.data() } as Tenant;
  if (tenant.status === 'suspended') return null;

  return tenant;
}

export async function getAdminByEmail(email: string): Promise<AdminUser | null> {
  const snapshot = await collections.admins()
    .where('email', '==', email.toLowerCase())
    .limit(1)
    .get();

  if (snapshot.empty) return null;
  return { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as AdminUser;
}

export async function updateTenantUsage(
  tenantId: string,
  provider: string,
  model: string,
  tokensUsed: number,
  responseTime: number
): Promise<void> {
  const today = new Date().toISOString().split('T')[0];
  const usageRef = collections.usageDay(tenantId, today);

  await getDb().runTransaction(async (transaction) => {
    const doc = await transaction.get(usageRef);
    const data = doc.data() || {
      date: today,
      total: 0,
      byProvider: {},
      byModel: {},
      tokensUsed: 0,
      totalResponseTime: 0,
      requestCount: 0,
    };

    data.total += 1;
    data.byProvider[provider] = (data.byProvider[provider] || 0) + 1;
    data.byModel[model] = (data.byModel[model] || 0) + 1;
    data.tokensUsed += tokensUsed;
    data.totalResponseTime = (data.totalResponseTime || 0) + responseTime;
    data.requestCount = (data.requestCount || 0) + 1;
    data.avgResponseTime = Math.round(data.totalResponseTime / data.requestCount);

    transaction.set(usageRef, data, { merge: true });
  });

  const tenantRef = collections.tenant(tenantId);
  await tenantRef.update({
    'usage.totalRequests': FieldValue.increment(1),
    'usage.todayRequests': FieldValue.increment(1),
    'usage.lastResetDate': today,
    updatedAt: new Date(),
  });
}

export async function resetDailyUsageIfNeeded(tenantId: string): Promise<void> {
  const tenantDoc = await collections.tenant(tenantId).get();
  if (!tenantDoc.exists) return;

  const tenant = tenantDoc.data() as Tenant;
  const today = new Date().toISOString().split('T')[0];

  if (tenant.usage?.lastResetDate !== today) {
    await collections.tenant(tenantId).update({
      'usage.todayRequests': 0,
      'usage.lastResetDate': today,
    });
  }
}

const TEXT_EXTRACTION_LIMIT = 100000;

export async function extractTextFromFile(
  buffer: Buffer,
  mimeType: string
): Promise<string> {
  switch (mimeType) {
    case 'application/pdf': {
      const pdfParse = require('pdf-parse');
      const data = await pdfParse(buffer);
      return data.text.slice(0, TEXT_EXTRACTION_LIMIT);
    }
    case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': {
      const mammoth = require('mammoth');
      const result = await mammoth.extractRawText({ buffer });
      return result.value.slice(0, TEXT_EXTRACTION_LIMIT);
    }
    case 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
    case 'application/vnd.ms-excel': {
      const xlsx = require('xlsx');
      const workbook = xlsx.read(buffer, { type: 'buffer' });
      const text = workbook.SheetNames
        .map((name: string) => xlsx.utils.sheet_to_csv(workbook.Sheets[name]))
        .join('\n');
      return text.slice(0, TEXT_EXTRACTION_LIMIT);
    }
    case 'text/plain':
    default: {
      return buffer.toString('utf-8').slice(0, TEXT_EXTRACTION_LIMIT);
    }
  }
}

export async function chunkText(text: string, chunkSize = 500, overlap = 50): Promise<string[]> {
  const chunks: string[] = [];
  const sentences = text.match(/[^.!?\n]+[.!?\n]+/g) || [text];

  let currentChunk = '';
  for (const sentence of sentences) {
    if ((currentChunk + sentence).length > chunkSize && currentChunk) {
      chunks.push(currentChunk.trim());
      currentChunk = currentChunk.slice(-overlap) + sentence;
    } else {
      currentChunk += sentence;
    }
  }
  if (currentChunk.trim()) chunks.push(currentChunk.trim());
  return chunks;
}

export async function generateEmbedding(text: string): Promise<number[]> {
  const { GoogleGenerativeAI } = require('@langchain/google-genai');
  const model = new GoogleGenerativeAI({ apiKey: config.providers.gemini.apiKey });
  const result = await model.generateEmbeddings([text.slice(0, 8000)]);
  return result[0].embedding;
}

export async function findRelevantDocuments(
  tenantId: string,
  query: string,
  topK = 3
): Promise<{ text: string; score: number }[]> {
  const queryEmbedding = await generateEmbedding(query);
  const snapshot = await collections.documents(tenantId)
    .where('status', '==', 'ready')
    .get();

  const results: { text: string; score: number; chunk: string }[] = [];

  for (const doc of snapshot.docs) {
    const data = doc.data();
    const chunks = data.chunks || [];
    if (!chunks.length) continue;

    const response = await fetch(`${config.providers.gemini.apiKey}`);
    for (const chunk of chunks) {
      if (!chunk.embedding || !chunk.text) continue;
      const score = cosineSimilarity(queryEmbedding, chunk.embedding);
      results.push({ text: chunk.text, score, chunk: chunk.text });
    }
  }

  return results
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .map(r => ({ text: r.text, score: r.score }));
}

function cosineSimilarity(a: number[], b: number[]): number {
  const dotProduct = a.reduce((sum, val, i) => sum + val * b[i], 0);
  const magA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
  const magB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0));
  return magA && magB ? dotProduct / (magA * magB) : 0;
}
