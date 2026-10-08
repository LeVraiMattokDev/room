import Stripe from 'stripe';
import { eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';
import { db } from '../src/lib/db';
import { subscriptions, users } from '../src/lib/db/schema';
import { planState } from '../src/lib/plan';
import { handleStripeEvent, verifyAndHandle } from '../src/lib/services/billing';
import { makeUser } from './helpers';

let seq = 0;
const now = () => Math.floor(Date.now() / 1000);

function subEvent(type: string, userId: string, over: Partial<{ status: string; cancel: boolean; periodEnd: number; created: number; customer: string }> = {}) {
  seq++;
  return {
    id: `evt_${seq}`,
    object: 'event',
    type,
    created: over.created ?? now() + seq,
    data: {
      object: {
        id: 'sub_123',
        object: 'subscription',
        customer: over.customer ?? 'cus_123',
        status: over.status ?? 'active',
        cancel_at_period_end: over.cancel ?? false,
        metadata: { userId },
        items: {
          data: [{ current_period_end: over.periodEnd ?? now() + 30 * 86400, price: { id: 'price_month', recurring: { interval: 'month' } } }],
        },
      },
    },
  } as unknown as Stripe.Event;
}

function invoiceEvent(type: string) {
  seq++;
  return {
    id: `evt_${seq}`,
    object: 'event',
    type,
    created: now() + seq,
    data: { object: { id: `in_${seq}`, object: 'invoice', parent: { subscription_details: { subscription: 'sub_123' } } } },
  } as unknown as Stripe.Event;
}

async function plan(userId: string) {
  const [u] = await db().select().from(users).where(eq(users.id, userId));
  const subs = await db().select().from(subscriptions).where(eq(subscriptions.userId, userId));
  return planState(u, subs);
}

describe('Stripe webhooks', () => {
  it('activates Room+ on subscription creation and links the customer', async () => {
    const u = await makeUser();
    expect((await plan(u.id)).plus).toBe(false);
    expect(await handleStripeEvent(subEvent('customer.subscription.created', u.id))).toBe('ok');
    const p = await plan(u.id);
    expect(p).toMatchObject({ plus: true, source: 'stripe', pastDue: false });
    const [row] = await db().select().from(users).where(eq(users.id, u.id));
    expect(row.stripeCustomerId).toBe('cus_123');
  });

  it('renewal moves the period end forward', async () => {
    const u = await makeUser();
    await handleStripeEvent(subEvent('customer.subscription.created', u.id));
    const next = now() + 60 * 86400;
    await handleStripeEvent(subEvent('customer.subscription.updated', u.id, { periodEnd: next }));
    await handleStripeEvent(invoiceEvent('invoice.paid'));
    expect((await plan(u.id)).until?.getTime()).toBe(next * 1000);
  });

  it('keeps Room+ during a failed payment (past_due), then removes it when Stripe gives up', async () => {
    const u = await makeUser();
    await handleStripeEvent(subEvent('customer.subscription.created', u.id));
    await handleStripeEvent(invoiceEvent('invoice.payment_failed'));
    await handleStripeEvent(subEvent('customer.subscription.updated', u.id, { status: 'past_due' }));
    expect(await plan(u.id)).toMatchObject({ plus: true, pastDue: true });
    const [sub] = await db().select().from(subscriptions);
    expect(sub.paymentFailedAt).not.toBeNull();
    await handleStripeEvent(subEvent('customer.subscription.updated', u.id, { status: 'unpaid' }));
    expect((await plan(u.id)).plus).toBe(false);
  });

  it('cancellation at period end keeps Room+ until deletion', async () => {
    const u = await makeUser();
    await handleStripeEvent(subEvent('customer.subscription.created', u.id));
    await handleStripeEvent(subEvent('customer.subscription.updated', u.id, { cancel: true }));
    expect(await plan(u.id)).toMatchObject({ plus: true, cancelAtPeriodEnd: true });
    await handleStripeEvent(subEvent('customer.subscription.deleted', u.id, { status: 'canceled' }));
    expect((await plan(u.id)).plus).toBe(false);
  });

  it('ignores a delivery it has already processed', async () => {
    const u = await makeUser();
    const e = subEvent('customer.subscription.created', u.id);
    expect(await handleStripeEvent(e)).toBe('ok');
    expect(await handleStripeEvent(e)).toBe('duplicate');
  });

  it('ignores events that arrive out of order', async () => {
    const u = await makeUser();
    const t = now();
    await handleStripeEvent(subEvent('customer.subscription.deleted', u.id, { status: 'canceled', created: t + 100 }));
    // an older "active" update arriving late must not resurrect the subscription
    await handleStripeEvent(subEvent('customer.subscription.updated', u.id, { status: 'active', created: t + 50 }));
    expect((await plan(u.id)).plus).toBe(false);
  });

  it('ignores subscriptions for unknown users without failing', async () => {
    expect(await handleStripeEvent(subEvent('customer.subscription.created', '00000000-0000-0000-0000-000000000000', { customer: 'cus_x' }))).toBe('unknown-user');
  });
});

describe('webhook signature', () => {
  const secret = 'whsec_test_secret';
  beforeAll(() => {
    process.env.STRIPE_SECRET_KEY = 'sk_test_dummy';
    process.env.STRIPE_WEBHOOK_SECRET = secret;
  });

  it('accepts a correctly signed payload', async () => {
    const u = await makeUser();
    const payload = JSON.stringify(subEvent('customer.subscription.created', u.id));
    const header = new Stripe('sk_test_dummy').webhooks.generateTestHeaderString({ payload, secret });
    expect(await verifyAndHandle(payload, header)).toBe('ok');
  });

  it('rejects a forged or missing signature', async () => {
    const u = await makeUser();
    const payload = JSON.stringify(subEvent('customer.subscription.created', u.id));
    const forged = new Stripe('sk_test_dummy').webhooks.generateTestHeaderString({ payload, secret: 'whsec_wrong' });
    await expect(verifyAndHandle(payload, forged)).rejects.toMatchObject({ code: 'badSignature' });
    await expect(verifyAndHandle(payload, null)).rejects.toMatchObject({ code: 'badSignature' });
    expect((await plan(u.id)).plus).toBe(false);
  });
});
