import { desc, eq } from 'drizzle-orm';
import type { MetadataRoute } from 'next';
import { db } from '@/lib/db';
import { rooms, users } from '@/lib/db/schema';
import { appUrl } from '@/lib/env';

// rendered on request (needs the database), cached by crawlers
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = appUrl();
  const rows = await db()
    .select({ username: users.username, updatedAt: rooms.updatedAt })
    .from(rooms)
    .innerJoin(users, eq(users.id, rooms.userId))
    .orderBy(desc(rooms.updatedAt))
    .limit(5000)
    .catch(() => []);
  return [
    { url: `${base}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/demo`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${base}/pricing`, changeFrequency: 'monthly', priority: 0.6 },
    ...rows.map((r) => ({ url: `${base}/${r.username}`, lastModified: r.updatedAt, changeFrequency: 'weekly' as const, priority: 0.5 })),
  ];
}
