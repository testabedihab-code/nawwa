import { Router, Request, Response } from 'express';
import { handleStripeWebhook } from '../services/billing';

const router = Router();

router.post('/stripe', async (req: Request, res: Response) => {
  try {
    const signature = req.headers['stripe-signature'] as string;
    if (!signature) {
      res.status(400).json({ error: 'Missing Stripe signature.' });
      return;
    }

    await handleStripeWebhook(req.body, signature);
    res.json({ received: true });
  } catch (error: any) {
    console.error('Webhook error:', error);
    res.status(400).json({ error: error.message });
  }
});

export default router;
