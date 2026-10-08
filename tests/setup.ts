import path from 'node:path';
import { sql } from 'drizzle-orm';
import { beforeAll, beforeEach } from 'vitest';
import { setDb, type DB } from '../src/lib/db';
import * as schema from '../src/lib/db/schema';

/**
 * Tests run on an in-memory PGlite by default. Set TEST_DATABASE_URL to run the
 * same suite against a real (throwaway!) Postgres, which also exercises the
 * postgres-js driver used in production.
 */
const migrationsFolder = path.resolve(import.meta.dirname, '../drizzle');
let d: DB;

beforeAll(async () => {
  const url = process.env.TEST_DATABASE_URL;
  if (url) {
    const { default: postgres } = await import('postgres');
    const { drizzle } = await import('drizzle-orm/postgres-js');
    const { migrate } = await import('drizzle-orm/postgres-js/migrator');
    const client = postgres(url, { max: 4, onnotice: () => {} });
    await client.unsafe('drop schema if exists public cascade; drop schema if exists drizzle cascade; create schema public;');
    const pg = drizzle(client, { schema });
    await migrate(pg, { migrationsFolder });
    d = pg as unknown as DB;
  } else {
    const { PGlite } = await import('@electric-sql/pglite');
    const { drizzle } = await import('drizzle-orm/pglite');
    const { migrate } = await import('drizzle-orm/pglite/migrator');
    const lite = drizzle(new PGlite(), { schema });
    await migrate(lite, { migrationsFolder });
    d = lite as unknown as DB;
  }
  setDb(d);
});

beforeEach(async () => {
  await d.execute(sql`
    truncate users, sessions, password_resets, rooms, uploads, subscriptions, stripe_events,
             rate_limits, visit_days, visit_hashes, object_clicks cascade
  `);
});
