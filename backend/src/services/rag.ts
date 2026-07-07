import { collections, extractTextFromFile, chunkText, generateEmbedding, findRelevantDocuments } from './database';
import { config } from '../config';
import { createDocument } from '../models';

export async function processDocumentUpload(
  tenantId: string,
  file: Express.Multer.File
): Promise<any> {
  const maxSize = config.rag.maxDocumentSizeMB * 1024 * 1024;
  if (file.size > maxSize) {
    throw new Error(`Document too large. Maximum size is ${config.rag.maxDocumentSizeMB}MB.`);
  }

  const existingDocs = await collections.documents(tenantId)
    .where('status', '==', 'ready')
    .get();
  if (existingDocs.size >= config.rag.maxDocumentsPerTenant) {
    throw new Error(`Maximum ${config.rag.maxDocumentsPerTenant} documents allowed.`);
  }

  const docRecord = createDocument(
    tenantId,
    file.filename || file.originalname,
    file.originalname,
    file.mimetype,
    file.size
  );

  await collections.documents(tenantId).doc(docRecord.id).set({
    ...docRecord,
    createdAt: new Date(),
  });

  try {
    const text = await extractTextFromFile(file.buffer, file.mimetype);

    if (!text || text.trim().length < 10) {
      await collections.documents(tenantId).doc(docRecord.id).update({ status: 'failed' });
      throw new Error('Could not extract meaningful text from document.');
    }

    const chunks = await chunkText(text, config.rag.chunkSize, config.rag.chunkOverlap);

    const chunkData = [];
    for (let i = 0; i < chunks.length; i++) {
      try {
        const embedding = await generateEmbedding(chunks[i]);
        chunkData.push({
          index: i,
          text: chunks[i],
          embedding,
        });
      } catch (err) {
        chunkData.push({
          index: i,
          text: chunks[i],
          embedding: null,
        });
      }
    }

    await collections.documents(tenantId).doc(docRecord.id).update({
      status: 'ready',
      chunks: chunkData,
      chunkCount: chunkData.length,
    });

    return { id: docRecord.id, filename: docRecord.originalName, chunks: chunkData.length, status: 'ready' };
  } catch (error: any) {
    await collections.documents(tenantId).doc(docRecord.id).update({ status: 'failed' });
    throw error;
  }
}

export async function searchDocuments(
  tenantId: string,
  query: string,
  topK: number = 3
): Promise<{ text: string; score: number }[]> {
  const tenantDoc = await collections.tenant(tenantId).get();
  const tenant = tenantDoc.data() as any;

  if (!tenant?.config?.ragEnabled) {
    return [];
  }

  const docsSnapshot = await collections.documents(tenantId)
    .where('status', '==', 'ready')
    .get();

  if (docsSnapshot.empty) {
    return [];
  }

  return findRelevantDocuments(tenantId, query, topK);
}

export async function getDocumentContext(
  tenantId: string,
  query: string,
  maxChars: number = 3000
): Promise<string> {
  const results = await searchDocuments(tenantId, query, 3);

  if (results.length === 0) return '';

  let context = 'Relevant documents:\n\n';
  let totalChars = 0;

  for (const result of results) {
    const snippet = result.text.slice(0, maxChars / results.length);
    if (totalChars + snippet.length > maxChars) break;
    context += `[Relevance: ${(result.score * 100).toFixed(0)}%]\n${snippet}\n\n`;
    totalChars += snippet.length;
  }

  return context;
}
