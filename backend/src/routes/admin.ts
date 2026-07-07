import { Router, Response } from 'express';
import { AuthRequest, authenticateAdmin, requireRole } from '../middleware/auth';
import { collections } from '../services/database';
import { createTenant, createApiKey } from '../models';
import { getCacheStats } from '../services/cache';

const router = Router();

router.use(authenticateAdmin, requireRole('superadmin', 'admin'));

router.get('/tenants', async (req: AuthRequest, res: Response) => {
  try {
    const { limit = '50', offset = '0', status, plan } = req.query;

    let query: any = collections.tenants();
    if (status) query = query.where('status', '==', status);
    if (plan) query = query.where('plan', '==', plan);

    const snapshot = await query
      .orderBy('createdAt', 'desc')
      .limit(parseInt(limit as string))
      .offset(parseInt(offset as string))
      .get();

    const tenants = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      config: undefined,
    }));

    const totalSnapshot = await collections.tenants().get();
    const total = totalSnapshot.size;

    res.json({ tenants, total, limit: parseInt(limit as string), offset: parseInt(offset as string) });
  } catch (error) {
    console.error('List tenants error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

router.get('/tenants/:id', async (req: AuthRequest, res: Response) => {
  try {
    const doc = await collections.tenant(req.params.id).get();
    if (!doc.exists) {
      res.status(404).json({ error: 'Tenant not found.' });
      return;
    }

    const keysSnapshot = await collections.apiKeys()
      .where('tenantId', '==', req.params.id)
      .get();
    const apiKeys = keysSnapshot.docs.map(d => ({ id: d.id, ...d.data() }));

    res.json({ tenant: { id: doc.id, ...doc.data() }, apiKeys });
  } catch (error) {
    console.error('Get tenant error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

router.post('/tenants', async (req: AuthRequest, res: Response) => {
  try {
    const { name, email, company, plan = 'free', config: tenantConfig } = req.body;

    if (!name || !email) {
      res.status(400).json({ error: 'Name and email required.' });
      return;
    }

    const existingSnapshot = await collections.tenants()
      .where('email', '==', email.toLowerCase().trim())
      .limit(1)
      .get();

    if (!existingSnapshot.empty) {
      res.status(409).json({ error: 'A tenant with this email already exists.' });
      return;
    }

    const tenant = createTenant({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      company: company?.trim(),
      plan,
      config: tenantConfig,
    });

    await collections.tenant(tenant.id).set({
      ...tenant,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const apiKey = createApiKey(tenant.id, 'Default API Key');
    await collections.apiKeys().doc(apiKey.id).set({
      ...apiKey,
      createdAt: new Date(),
    });

    res.status(201).json({
      tenant: { id: tenant.id, name: tenant.name, email: tenant.email, plan: tenant.plan },
      api_key: apiKey.key,
    });
  } catch (error) {
    console.error('Create tenant error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

router.put('/tenants/:id', async (req: AuthRequest, res: Response) => {
  try {
    const doc = await collections.tenant(req.params.id).get();
    if (!doc.exists) {
      res.status(404).json({ error: 'Tenant not found.' });
      return;
    }

    const updates: any = { updatedAt: new Date() };
    const allowedFields = ['name', 'company', 'plan', 'status'];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    }

    if (req.body.config) {
      updates.config = req.body.config;
    }

    await collections.tenant(req.params.id).update(updates);
    res.json({ message: 'Tenant updated successfully.' });
  } catch (error) {
    console.error('Update tenant error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

router.delete('/tenants/:id', async (req: AuthRequest, res: Response) => {
  try {
    const doc = await collections.tenant(req.params.id).get();
    if (!doc.exists) {
      res.status(404).json({ error: 'Tenant not found.' });
      return;
    }

    await collections.tenant(req.params.id).update({
      status: 'suspended',
      updatedAt: new Date(),
    });

    const keysSnapshot = await collections.apiKeys()
      .where('tenantId', '==', req.params.id)
      .get();
    const batch = collections.tenant(req.params.id).firestore.batch();
    for (const keyDoc of keysSnapshot.docs) {
      batch.update(keyDoc.ref, { active: false });
    }
    await batch.commit();

    res.json({ message: 'Tenant suspended successfully.' });
  } catch (error) {
    console.error('Delete tenant error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

router.get('/usage', async (req: AuthRequest, res: Response) => {
  try {
    const { days = '7', tenantId } = req.query;
    const numDays = parseInt(days as string);

    const dates: string[] = [];
    for (let i = 0; i < numDays; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dates.push(d.toISOString().split('T')[0]);
    }

    let totalRequests = 0;
    let totalTokens = 0;
    let avgLatency = 0;
    let count = 0;

    if (tenantId) {
      for (const date of dates) {
        const doc = await collections.usageDay(tenantId as string, date).get();
        if (doc.exists) {
          const data = doc.data()!;
          totalRequests += data.total || 0;
          totalTokens += data.tokensUsed || 0;
          avgLatency += (data.avgResponseTime || 0);
          count++;
        }
      }
    } else {
      const tenantsSnapshot = await collections.tenants().get();
      for (const tenantDoc of tenantsSnapshot.docs) {
        for (const date of dates) {
          const doc = await collections.usageDay(tenantDoc.id, date).get();
          if (doc.exists) {
            const data = doc.data()!;
            totalRequests += data.total || 0;
            totalTokens += data.tokensUsed || 0;
          }
        }
      }
    }

    res.json({
      total_requests: totalRequests,
      total_tokens: totalTokens,
      avg_response_time: count > 0 ? Math.round(avgLatency / count) : 0,
      days: numDays,
      daily_breakdown_available: true,
    });
  } catch (error) {
    console.error('Usage stats error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

router.get('/stats', async (req: AuthRequest, res: Response) => {
  try {
    const tenantsSnapshot = await collections.tenants().get();
    const totalTenants = tenantsSnapshot.size;

    let activeTenants = 0;
    let freeTenants = 0;
    let proTenants = 0;
    let enterpriseTenants = 0;

    for (const doc of tenantsSnapshot.docs) {
      const data = doc.data();
      if (data.status === 'active') activeTenants++;
      if (data.plan === 'free') freeTenants++;
      if (data.plan === 'pro') proTenants++;
      if (data.plan === 'enterprise') enterpriseTenants++;
    }

    const cacheStats = await getCacheStats();

    res.json({
      tenants: { total: totalTenants, active: activeTenants },
      plans: { free: freeTenants, pro: proTenants, enterprise: enterpriseTenants },
      cache: cacheStats,
      uptime: process.uptime(),
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

router.get('/api-keys/:tenantId', async (req: AuthRequest, res: Response) => {
  try {
    const snapshot = await collections.apiKeys()
      .where('tenantId', '==', req.params.tenantId)
      .get();

    const keys = snapshot.docs.map(d => ({
      id: d.id,
      ...d.data(),
      key: d.data().key.slice(0, 12) + '...' + d.data().key.slice(-4),
    }));

    res.json({ api_keys: keys });
  } catch (error) {
    console.error('List API keys error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

router.post('/api-keys/:tenantId', async (req: AuthRequest, res: Response) => {
  try {
    const { name } = req.body;
    const apiKey = createApiKey(req.params.tenantId, name || 'API Key');

    await collections.apiKeys().doc(apiKey.id).set({
      ...apiKey,
      createdAt: new Date(),
    });

    res.status(201).json({ api_key: apiKey.key, id: apiKey.id, name: apiKey.name });
  } catch (error) {
    console.error('Create API key error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

router.delete('/api-keys/:tenantId/:keyId', async (req: AuthRequest, res: Response) => {
  try {
    await collections.apiKey(req.params.keyId).update({ active: false });
    res.json({ message: 'API key revoked.' });
  } catch (error) {
    console.error('Revoke API key error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

export default router;
