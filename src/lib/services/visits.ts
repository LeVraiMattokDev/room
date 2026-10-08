import { and, desc, eq, gte, lt, sql } from 'drizzle-orm';
import { sha256 } from '../crypto';
import { db } from '../db';
import { objectClicks, visitDays, visitHashes } from '../db/schema';

const BOT_RE = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|discord|telegram|whatsapp|curl|wget|python|headless/i;

export function isBot(ua: string | null): boolean {
  return !ua || BOT_RE.test(ua);
}

const today = () => new Date().toISOString().slice(0, 10);

/** Count a view. Visitors are counted once per day via a salted hash that is purged after 2 days. */
export async function recordView(userId: string, ip: string, ua: string) {
  const day = today();
  const hash = sha256(`${process.env.SESSION_SECRET ?? ''}|${userId}|${day}|${ip}|${ua}`).slice(0, 32);
  const fresh = await db().insert(visitHashes).values({ userId, day, hash }).onConflictDoNothing().returning();
  const unique = fresh.length ? 1 : 0;
  await db()
    .insert(visitDays)
    .values({ userId, day, views: 1, uniques: unique })
    .onConflictDoUpdate({
      target: [visitDays.userId, visitDays.day],
      set: { views: sql`${visitDays.views} + 1`, uniques: sql`${visitDays.uniques} + ${unique}` },
    });
  if (Math.random() < 0.02) {
    const cutoff = new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10);
    await db().delete(visitHashes).where(lt(visitHashes.day, cutoff));
  }
}

export async function recordClick(userId: string, objectType: string) {
  const day = today();
  await db()
    .insert(objectClicks)
    .values({ userId, day, objectType, count: 1 })
    .onConflictDoUpdate({
      target: [objectClicks.userId, objectClicks.day, objectClicks.objectType],
      set: { count: sql`${objectClicks.count} + 1` },
    });
}

export interface Stats {
  days: { day: string; views: number; uniques: number }[];
  totals: { views: number; uniques: number };
  clicks: { objectType: string; count: number }[];
}

export async function getStats(userId: string, nDays = 30): Promise<Stats> {
  const start = new Date(Date.now() - (nDays - 1) * 864e5).toISOString().slice(0, 10);
  const rows = await db()
    .select({ day: visitDays.day, views: visitDays.views, uniques: visitDays.uniques })
    .from(visitDays)
    .where(and(eq(visitDays.userId, userId), gte(visitDays.day, start)));
  const byDay = new Map(rows.map((r) => [r.day, r]));
  const days = Array.from({ length: nDays }, (_, i) => {
    const d = new Date(Date.now() - (nDays - 1 - i) * 864e5).toISOString().slice(0, 10);
    return byDay.get(d) ?? { day: d, views: 0, uniques: 0 };
  });
  const clicks = await db()
    .select({ objectType: objectClicks.objectType, count: sql<number>`sum(${objectClicks.count})::int` })
    .from(objectClicks)
    .where(and(eq(objectClicks.userId, userId), gte(objectClicks.day, start)))
    .groupBy(objectClicks.objectType)
    .orderBy(desc(sql`sum(${objectClicks.count})`));
  return {
    days,
    totals: days.reduce((a, d) => ({ views: a.views + d.views, uniques: a.uniques + d.uniques }), { views: 0, uniques: 0 }),
    clicks,
  };
}
