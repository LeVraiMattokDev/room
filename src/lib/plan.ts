import type { Subscription, User } from './db/schema';

/** Stripe statuses that keep Room+ active. past_due = grace period while Stripe retries the card. */
const ACTIVE = new Set(['active', 'trialing', 'past_due']);

export type PlanSource = 'stripe' | 'gift' | null;

export interface PlanState {
  plus: boolean;
  source: PlanSource;
  /** When the gift ends, or when the current paid period ends. */
  until: Date | null;
  cancelAtPeriodEnd: boolean;
  pastDue: boolean;
}

export function planState(
  user: Pick<User, 'plusUntil'>,
  subs: Pick<Subscription, 'status' | 'currentPeriodEnd' | 'cancelAtPeriodEnd'>[],
  now = new Date(),
): PlanState {
  const sub = subs.find((s) => ACTIVE.has(s.status));
  if (sub) {
    return {
      plus: true,
      source: 'stripe',
      until: sub.currentPeriodEnd,
      cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
      pastDue: sub.status === 'past_due',
    };
  }
  if (user.plusUntil && user.plusUntil > now) {
    return { plus: true, source: 'gift', until: user.plusUntil, cancelAtPeriodEnd: false, pastDue: false };
  }
  return { plus: false, source: null, until: null, cancelAtPeriodEnd: false, pastDue: false };
}

export const UPLOAD_QUOTA = { free: 20, plus: 200 } as const;
