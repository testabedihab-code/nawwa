import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth';
import { getTenantByApiKey } from '../services/database';

export async function resolveTenant(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  if (!req.apiKey) {
    next();
    return;
  }

  try {
    const tenant = await getTenantByApiKey(req.apiKey);

    if (!tenant) {
      res.status(401).json({ error: 'Invalid or inactive API key.' });
      return;
    }

    req.tenantId = tenant.id;
    req.tenant = tenant;
    next();
  } catch (error) {
    console.error('Tenant resolution error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
}
