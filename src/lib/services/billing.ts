import { eq, sql } from 'drizzle-orm';
import type Stripe from 'stripe';
import { db, type DB } from '../db';
import { stripeEvents, subscriptions, users } from '../db/schema';
import { AppError } from './errors';

// ───────────────────────────── Stripe client ─────────────────────────────

let client: Stripe | null = null;

export async function stripe(): Promise<Stripe> {
  if (client) return client;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new AppError('stripeNotConfigured');
  const { default: StripeCtor } = await import('stripe');
  client = new StripeCtor(key);
  return client;
}

export function stripeConfigured(): boolean {
  return !!(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_MONTHLY && process.env.STRIPE_PRICE_YEARLY);
}

export function priceFor(interval: 'month' | 'year'): string {
  const id = interval === 'year' ? process.env.STRIPE_PRICE_YEARLY : process.env.STRIPE_PRICE_MONTHLY;
  if (!id) throw new AppError('stripeNotConfigured');
  return id;
}

// ───────────────────────────── webhooks ─────────────────────────────

const id = (v: string | { id: string } | null | undefined) => (typeof v === 'string' ? v : v?.id ?? null);

/** Since the 2025-03 API, the period lives on subscription items; older payloads have it on the subscription. */
function periodEnd(sub: Stripe.Subscription): Date | null {
  const fromItem = sub.items?.data?.[0]?.current_period_end;
  const legacy = (sub as unknown as { current_period_end?: number }).current_period_end;
  const ts = fromItem ?? legacy;
  return ts ? new Date(ts * 1000) : null;
}

function invoiceSubscriptionId(inv: Stripe.Invoice): string | null {
  const parent = (inv as unknown as { parent?: { subscription_details?: { subscription?: string | { id: string } } } }).parent;
  const legacy = (inv as unknown as { subscription?: string | { id: string } }).subscription;
  return id(parent?.subscription_details?.subscription ?? legacy ?? null);
}

async function userIdFor(tx: DB, opts: { metadataUserId?: string | null; customerId?: string | null }): Promise<string | null> {
  if (opts.customerId) {
    const [u] = await tx.select({ id: users.id }).from(users).where(eq(users.stripeCustomerId, opts.customerId));
    if (u) return u.id;
  }
  if (opts.metadataUserId) {
    const [u] = await tx.select({ id: users.id }).from(users).where(eq(users.id, opts.metadataUserId));
    if (u) {
      // remember the customer for later events and the billing portal
      if (opts.customerId) await tx.update(users).set({ stripeCustomerId: opts.customerId }).where(eq(users.id, u.id));
      return u.id;
    }
  }
  return null;
}

async function upsertSubscription(tx: DB, sub: Stripe.Subscription, eventAt: Date, forceStatus?: string) {
  const customerId = id(sub.customer);
  const userId = await userIdFor(tx, { metadataUserId: sub.metadata?.userId, customerId });
  if (!userId) return 'unknown-user';
  const item = sub.items?.data?.[0];
  const values = {
    id: sub.id,
    userId,
    status: forceStatus ?? sub.status,
    priceId: item?.price?.id ?? null,
    interval: item?.price?.recurring?.interval ?? null,
    currentPeriodEnd: periodEnd(sub),
    cancelAtPeriodEnd: !!sub.cancel_at_period_end,
    lastEventAt: eventAt,
  };
  await tx
    .insert(subscriptions)
    .values(values)
    .onConflictDoUpdate({
      target: subscriptions.id,
      set: values,
      // ignore events older than the last one applied (Stripe does not guarantee ordering)
      setWhere: sql`${subscriptions.lastEventAt} <= ${eventAt.toISOString()}::timestamptz`,
    });
  return 'ok';
}

export type HandleResult = 'ok' | 'duplicate' | 'ignored' | 'unknown-user';

/**
 * Apply a verified Stripe event. Idempotent: each event id is recorded in the
 * same transaction as its effects, so a retried delivery is a no-op and a
 * failed one is retried by Stripe.
 */
export async function handleStripeEvent(event: Stripe.Event): Promise<HandleResult> {
  return db().transaction(async (tx) => {
    const inserted = await tx.insert(stripeEvents).values({ id: event.id, type: event.type }).onConflictDoNothing().returning();
    if (!inserted.length) return 'duplicate';
    const at = new Date(event.created * 1000);

    switch (event.type) {
      case 'checkout.session.completed': {
        const s = event.data.object as Stripe.Checkout.Session;
        await userIdFor(tx, { metadataUserId: s.client_reference_id, customerId: id(s.customer) });
        return 'ok';
      }
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.resumed':
      case 'customer.subscription.paused':
        return upsertSubscription(tx, event.data.object as Stripe.Subscription, at);
      case 'customer.subscription.deleted':
        return upsertSubscription(tx, event.data.object as Stripe.Subscription, at, 'canceled');
      case 'invoice.paid': {
        const subId = invoiceSubscriptionId(event.data.object as Stripe.Invoice);
        if (subId) await tx.update(subscriptions).set({ paymentFailedAt: null }).where(eq(subscriptions.id, subId));
        return 'ok';
      }
      case 'invoice.payment_failed': {
        const subId = invoiceSubscriptionId(event.data.object as Stripe.Invoice);
        if (subId) await tx.update(subscriptions).set({ paymentFailedAt: at }).where(eq(subscriptions.id, subId));
        return 'ok';
      }
      default:
        return 'ignored';
    }
  });
}

/** Verify the signature, then handle. Throws on a bad signature. */
export async function verifyAndHandle(payload: string, signature: string | null): Promise<HandleResult> {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) throw new AppError('stripeNotConfigured');
  if (!signature) throw new AppError('badSignature');
  const s = await stripe();
  let event: Stripe.Event;
  try {
    event = s.webhooks.constructEvent(payload, signature, secret);
  } catch {
    throw new AppError('badSignature');
  }
  return handleStripeEvent(event);
}

// ───────────────────────────── checkout & portal ─────────────────────────────

export async function ensureCustomer(user: { id: string; email: string; stripeCustomerId: string | null }): Promise<string> {
  if (user.stripeCustomerId) return user.stripeCustomerId;
  const s = await stripe();
  const customer = await s.customers.create({ email: user.email, metadata: { userId: user.id } });
  await db().update(users).set({ stripeCustomerId: customer.id }).where(eq(users.id, user.id));
  return customer.id;
}

// ───────────────────────────── manual Room+ (admin gift) ─────────────────────────────

/**
 * Give Room+ until a date, without Stripe. Only admins may do it; the date must
 * be in the future and within 10 years.
 */
export async function grantPlus(actor: { isAdmin: boolean } | null, userId: string, until: Date, now = new Date()) {
  if (!actor?.isAdmin) throw new AppError('forbidden');
  if (Number.isNaN(until.getTime()) || until <= now) throw new AppError('invalidDate');
  if (until.getTime() - now.getTime() > 10 * 365 * 864e5) throw new AppError('invalidDate');
  const [u] = await db().update(users).set({ plusUntil: until }).where(eq(users.id, userId)).returning({ id: users.id });
  if (!u) throw new AppError('notFound');
}

export async function revokePlus(actor: { isAdmin: boolean } | null, userId: string) {
  if (!actor?.isAdmin) throw new AppError('forbidden');
  await db().update(users).set({ plusUntil: null }).where(eq(users.id, userId));
}
