import { Router, Response } from 'express';
import multer from 'multer';
import { AuthRequest, authenticateApiKey } from '../middleware/auth';
import { resolveTenant } from '../middleware/tenant';
import { collections } from '../services/database';
import { processDocumentUpload } from '../services/rag';
import { createApiKey } from '../models';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = [
      'application/pdf',
      'text/plain',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
    ];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file type. Allowed: PDF, TXT, DOCX, XLSX, XLS.'));
    }
  },
});

const router = Router();

router.use(authenticateApiKey, resolveTenant);

router.get('/usage', async (req: AuthRequest, res: Response) => {
  try {
    const tenant = req.tenant!;
    const { plan, usage, config: tenantConfig } = tenant;

    const today = new Date().toISOString().split('T')[0];
    const dailyLimit = plan === 'free' ? 100 : plan === 'pro' ? 1000 : 10000;
    const used = usage?.todayRequests || 0;

    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekDates: string[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekAgo);
      d.setDate(d.getDate() + i);
      weekDates.push(d.toISOString().split('T')[0]);
    }

    const dailyHistory: any[] = [];
    for (const date of weekDates) {
      const doc = await collections.usageDay(req.tenantId!, date).get();
      dailyHistory.push({
        date,
        requests: doc.exists ? doc.data()!.total || 0 : 0,
      });
    }

    res.json({
      plan,
      usage: {
        today: used,
        limit: dailyLimit,
        remaining: Math.max(0, dailyLimit - used),
        percent_used: Math.round((used / dailyLimit) * 100),
      },
      daily_history: dailyHistory,
      rag_enabled: tenantConfig?.ragEnabled || false,
    });
  } catch (error) {
    console.error('Client usage error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

router.get('/config', async (req: AuthRequest, res: Response) => {
  try {
    const tenant = req.tenant!;
    res.json({
      branding: tenant.config?.branding || {},
      system_prompt: tenant.config?.systemPrompt || '',
      rag_enabled: tenant.config?.ragEnabled || false,
      allowed_models: tenant.config?.allowedModels || ['tier1', 'tier2', 'tier3'],
    });
  } catch (error) {
    console.error('Get config error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

router.put('/config', async (req: AuthRequest, res: Response) => {
  try {
    const updates: any = {};
    const { branding, system_prompt, rag_enabled, allowed_models } = req.body;

    if (branding) updates['config.branding'] = branding;
    if (system_prompt !== undefined) {
      if (system_prompt.length > 2000) {
        res.status(400).json({ error: 'System prompt too long. Maximum 2000 characters.' });
        return;
      }
      updates['config.systemPrompt'] = system_prompt;
    }
    if (rag_enabled !== undefined) updates['config.ragEnabled'] = rag_enabled;
    if (allowed_models) updates['config.allowedModels'] = allowed_models;

    updates.updatedAt = new Date();

    await collections.tenant(req.tenantId!).update(updates);
    res.json({ message: 'Configuration updated successfully.' });
  } catch (error) {
    console.error('Update config error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

router.get('/api-keys', async (req: AuthRequest, res: Response) => {
  try {
    const snapshot = await collections.apiKeys()
      .where('tenantId', '==', req.tenantId!)
      .get();

    const keys = snapshot.docs.map(d => ({
      id: d.id,
      name: d.data().name,
      key: d.data().key.slice(0, 12) + '...' + d.data().key.slice(-4),
      created_at: d.data().createdAt,
      last_used: d.data().lastUsed,
      active: d.data().active,
    }));

    res.json({ api_keys: keys });
  } catch (error) {
    console.error('List keys error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

router.post('/api-keys', async (req: AuthRequest, res: Response) => {
  try {
    const { name } = req.body;
    const apiKey = createApiKey(req.tenantId!, name || 'New Key');

    await collections.apiKeys().doc(apiKey.id).set({
      ...apiKey,
      createdAt: new Date(),
    });

    res.status(201).json({ api_key: apiKey.key, id: apiKey.id, name: apiKey.name });
  } catch (error) {
    console.error('Create key error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

router.delete('/api-keys/:keyId', async (req: AuthRequest, res: Response) => {
  try {
    const keyDoc = await collections.apiKey(req.params.keyId).get();
    if (!keyDoc.exists || keyDoc.data()!.tenantId !== req.tenantId) {
      res.status(404).json({ error: 'API key not found.' });
      return;
    }

    await keyDoc.ref.update({ active: false });
    res.json({ message: 'API key revoked.' });
  } catch (error) {
    console.error('Revoke key error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

router.get('/documents', async (req: AuthRequest, res: Response) => {
  try {
    const snapshot = await collections.documents(req.tenantId!)
      .orderBy('uploadedAt', 'desc')
      .get();

    const documents = snapshot.docs.map(d => ({
      id: d.id,
      filename: d.data().originalName,
      mime_type: d.data().mimeType,
      size: d.data().size,
      uploaded_at: d.data().uploadedAt,
      status: d.data().status,
      chunks: d.data().chunkCount || 0,
    }));

    res.json({ documents });
  } catch (error) {
    console.error('List documents error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

router.post('/documents', upload.single('file'), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No file uploaded.' });
      return;
    }

    const file = req.file as Express.Multer.File;
    const result = await processDocumentUpload(req.tenantId!, file);

    res.status(201).json({
      message: 'Document uploaded and processed.',
      document: result,
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Document processing failed.' });
  }
});

router.delete('/documents/:docId', async (req: AuthRequest, res: Response) => {
  try {
    const docRef = collections.document(req.tenantId!, req.params.docId);
    const doc = await docRef.get();

    if (!doc.exists) {
      res.status(404).json({ error: 'Document not found.' });
      return;
    }

    await docRef.delete();
    res.json({ message: 'Document deleted.' });
  } catch (error) {
    console.error('Delete document error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

router.post('/documents/:docId/search', async (req: AuthRequest, res: Response) => {
  try {
    const { query } = req.body;
    if (!query) {
      res.status(400).json({ error: 'Query required.' });
      return;
    }

    const { findRelevantDocuments } = await import('../services/database');
    const results = await findRelevantDocuments(req.tenantId!, query, 5);

    res.json({ results });
  } catch (error) {
    console.error('Search documents error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

export default router;
