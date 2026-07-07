import { Router, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { config } from '../config';
import { collections, getTenantByApiKey } from '../services/database';
import { AuthRequest, authenticateAdmin } from '../middleware/auth';
import { createAdminUser, createApiKey, createTenant } from '../models';

const router = Router();

router.post('/admin/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password required.' });
      return;
    }

    const snapshot = await collections.admins()
      .where('email', '==', email.toLowerCase().trim())
      .limit(1)
      .get();

    if (snapshot.empty) {
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }

    const admin = snapshot.docs[0];
    const adminData = admin.data();

    const passwordHash = crypto.createHash('sha256').update(password).digest('hex');
    if (passwordHash !== adminData.passwordHash) {
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }

    const token = jwt.sign(
      { id: admin.id, email: adminData.email, role: adminData.role, name: adminData.name },
      config.jwt.secret,
      { expiresIn: config.jwt.expiry as any }
    );

    res.json({
      token,
      user: {
        id: admin.id,
        email: adminData.email,
        name: adminData.name,
        role: adminData.role,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

router.post('/admin/setup', async (req: Request, res: Response) => {
  try {
    const existingAdmins = await collections.admins().limit(1).get();
    if (!existingAdmins.empty) {
      res.status(400).json({ error: 'Admin already exists. Login instead.' });
      return;
    }

    const { email, password, name } = req.body;
    if (!email || !password || !name) {
      res.status(400).json({ error: 'Email, password, and name required.' });
      return;
    }

    const passwordHash = crypto.createHash('sha256').update(password).digest('hex');
    const admin = createAdminUser(email.toLowerCase().trim(), passwordHash, name.trim());
    admin.role = 'superadmin';

    await collections.admins().doc(admin.id).set({
      ...admin,
      createdAt: new Date(),
    });

    res.status(201).json({ message: 'Admin created successfully.', id: admin.id });
  } catch (error) {
    console.error('Setup error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

router.get('/admin/me', authenticateAdmin, (req: AuthRequest, res: Response) => {
  res.json({ user: req.adminUser });
});

router.post('/client/validate-key', async (req: Request, res: Response) => {
  try {
    const { apiKey } = req.body;
    if (!apiKey) {
      res.status(400).json({ error: 'API key required.' });
      return;
    }

    const tenant = await getTenantByApiKey(apiKey);
    if (!tenant) {
      res.status(401).json({ error: 'Invalid API key.' });
      return;
    }

    res.json({
      valid: true,
      tenant_id: tenant.id,
      tenant_name: tenant.name,
      plan: tenant.plan,
    });
  } catch (error) {
    console.error('Key validation error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

export default router;
