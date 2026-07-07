import { config } from '../config';
import { collections } from './database';

interface SubscriptionData {
  tenantId: string;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  plan: 'free' | 'pro' | 'enterprise';
  status: 'active' | 'past_due' | 'canceled' | 'trialing';
  currentPeriodStart?: Date;
  currentPeriodEnd?: Date;
  trialEnd?: Date;
  canceledAt?: Date;
}

export async function getTenantPlan(tenantId: string): Promise<SubscriptionData | null> {
  const doc = await collections.tenant(tenantId).collection('subscription').doc('current').get();
  if (!doc.exists) return null;
  return doc.data() as SubscriptionData;
}

export async function updateSubscription(tenantId: string, data: Partial<SubscriptionData>): Promise<void> {
  await collections.tenant(tenantId).collection('subscription').doc('current').set(data, { merge: true });
}

export async function calculateDailyLimit(tenantId: string): Promise<number> {
  const tenantDoc = await collections.tenant(tenantId).get();
  if (!tenantDoc.exists) return config.rateLimits.tiers.free;

  const tenant = tenantDoc.data() as any;
  const plan = tenant.plan || 'free';
  return config.rateLimits.tiers[plan as keyof typeof config.rateLimits.tiers] || config.rateLimits.tiers.free;
}

export async function createStripeCheckoutSession(
  tenantId: string,
  plan: 'pro' | 'enterprise',
  successUrl: string,
  cancelUrl: string
): Promise<string> {
  const stripe = require('stripe')(config.stripe.secretKey);

  const priceId = plan === 'pro' ? config.stripe.prices.pro : config.stripe.prices.enterprise;

  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    payment_method_types: ['card'],
    line_items: [{ price: priceId, quantity: 1 }],
    client_reference_id: tenantId,
    success_url: successUrl,
    cancel_url: cancelUrl,
    metadata: { tenantId, plan },
  });

  return session.url;
}

export async function handleStripeWebhook(payload: Buffer, signature: string): Promise<void> {
  const stripe = require('stripe')(config.stripe.secretKey);

  let event;
  try {
    event = stripe.webhooks.constructEvent(payload, signature, config.stripe.webhookSecret);
  } catch {
    throw new Error('Webhook signature verification failed.');
  }

  const session = event.data.object;

  switch (event.type) {
    case 'checkout.session.completed': {
      const tenantId = session.client_reference_id || session.metadata?.tenantId;
      const plan = session.metadata?.plan || 'pro';
      if (tenantId) {
        await updateSubscription(tenantId, {
          stripeCustomerId: session.customer,
          stripeSubscriptionId: session.subscription,
          plan,
          status: 'active',
          currentPeriodStart: new Date(session.created * 1000),
          currentPeriodEnd: new Date((session.created + 2592000) * 1000),
        });
        await collections.tenant(tenantId).update({ plan });
      }
      break;
    }

    case 'invoice.payment_failed': {
      const subscriptionId = session.subscription;
      const subsSnapshot = await collections.tenant('_').collection('subscription')
        .where('stripeSubscriptionId', '==', subscriptionId)
        .get();
      for (const doc of subsSnapshot.docs) {
        await doc.ref.update({ status: 'past_due' });
      }
      break;
    }

    case 'customer.subscription.deleted': {
      const subId = session.id;
      const subsSnapshot = await collections.tenant('_').collection('subscription')
        .where('stripeSubscriptionId', '==', subId)
        .get();
      for (const doc of subsSnapshot.docs) {
        const tenantId = doc.id.split('/')[0];
        await doc.ref.update({ status: 'canceled', canceledAt: new Date() });
        await collections.tenant(tenantId).update({ plan: 'free' });
      }
      break;
    }
  }
}
