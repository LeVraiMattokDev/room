import { sql } from 'drizzle-orm';
import { db } from './db';
import { rateLimits } from './db/schema';

/**
 * Fixed-window rate limiter stored in Postgres (single server, no Redis needed).
 * Returns true when the action is allowed.
 */
export async function rateLimit(key: string, limit: number, windowSec: number): Promise<boolean> {
  const now = new Date();
  // raw Dates are not serialisable inside sql`` fragments with postgres-js: pass ISO strings
  const nowIso = now.toISOString();
  const cutoff = new Date(now.getTime() - windowSec * 1000).toISOString();
  const [row] = await db()
    .insert(rateLimits)
    .values({ key, windowStart: now, count: 1 })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${rateLimits.windowStart} < ${cutoff}::timestamptz then 1 else ${rateLimits.count} + 1 end`,
        windowStart: sql`case when ${rateLimits.windowStart} < ${cutoff}::timestamptz then ${nowIso}::timestamptz else ${rateLimits.windowStart} end`,
      },
    })
    .returning({ count: rateLimits.count });
  return row.count <= limit;
}

/** Occasionally purge stale windows. */
export async function purgeRateLimits() {
  await db().delete(rateLimits).where(sql`${rateLimits.windowStart} < now() - interval '1 day'`);
}
