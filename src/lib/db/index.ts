import { drizzle } from 'drizzle-orm/postgres-js';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import postgres from 'postgres';
import * as schema from './schema';

export type DB = PgDatabase<PgQueryResultHKT, typeof schema>;

let instance: DB | null = null;

/** The app database. Tests swap it for an in-memory PGlite via setDb(). */
export function db(): DB {
  if (!instance) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL is not set');
    const g = globalThis as unknown as { __roomSql?: ReturnType<typeof postgres> };
    // reuse the pool across dev hot reloads
    g.__roomSql ??= postgres(url, { max: 10 });
    instance = drizzle(g.__roomSql, { schema }) as unknown as DB;
  }
  return instance;
}

export function setDb(d: DB) {
  instance = d;
}

export { schema };
