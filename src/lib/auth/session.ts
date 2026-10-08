import 'server-only';
import { and, eq, gt, lt } from 'drizzle-orm';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { randomToken, sha256 } from '../crypto';
import { db } from '../db';
import { sessions, subscriptions, users, type User } from '../db/schema';
import { planState, type PlanState } from '../plan';

export const SESSION_COOKIE = 'room_session';
const SESSION_DAYS = 30;

export async function createSession(userId: string) {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 864e5);
  await db().insert(sessions).values({ id: sha256(token), userId, expiresAt });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  });
  // opportunistic cleanup
  await db().delete(sessions).where(lt(sessions.expiresAt, new Date()));
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db().delete(sessions).where(eq(sessions.id, sha256(token)));
  jar.delete(SESSION_COOKIE);
}

/** Log out everywhere (after a password change). */
export async function destroyAllSessions(userId: string) {
  await db().delete(sessions).where(eq(sessions.userId, userId));
}

export interface Viewer {
  user: User;
  plan: PlanState;
  isAdmin: boolean;
}

export function isAdminEmail(email: string): boolean {
  const list = (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.toLowerCase());
}

export async function loadViewer(userId: string): Promise<Viewer | null> {
  const [user] = await db().select().from(users).where(eq(users.id, userId));
  if (!user) return null;
  const subs = await db().select().from(subscriptions).where(eq(subscriptions.userId, userId));
  return { user, plan: planState(user, subs), isAdmin: user.isAdmin || isAdminEmail(user.email) };
}

/** Current user for this request (memoised per request). */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const [s] = await db()
    .select({ userId: sessions.userId })
    .from(sessions)
    .where(and(eq(sessions.id, sha256(token)), gt(sessions.expiresAt, new Date())));
  if (!s) return null;
  return loadViewer(s.userId);
});

export async function requireViewer(): Promise<Viewer> {
  const v = await getViewer();
  if (!v) redirect('/login');
  return v;
}

export async function requireAdmin(): Promise<Viewer> {
  const v = await requireViewer();
  if (!v.isAdmin) redirect('/');
  return v;
}
