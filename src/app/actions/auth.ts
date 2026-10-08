'use server';

import { redirect } from 'next/navigation';
import { createSession, destroySession } from '@/lib/auth/session';
import { getLang } from '@/lib/i18n/server';
import { rateLimit } from '@/lib/ratelimit';
import { clientIp } from '@/lib/request';
import { authenticate, consumeResetToken, createAccount, isUsernameAvailable } from '@/lib/services/accounts';
import { AppError } from '@/lib/services/errors';

export type FormState = { error?: string; ok?: string; fields?: Record<string, string> } | null;

const str = (f: FormData, k: string) => String(f.get(k) ?? '');

export async function signupAction(_: FormState, form: FormData): Promise<FormState> {
  const email = str(form, 'email');
  const username = str(form, 'username');
  const password = str(form, 'password');
  const fields = { email, username };
  // honeypot: bots fill every field
  if (str(form, 'website')) return { error: 'generic', fields };
  if (str(form, 'accept') !== '1') return { error: 'mustAccept', fields };
  const ip = await clientIp();
  if (!(await rateLimit(`signup:${ip}`, 5, 3600))) return { error: 'rate', fields };
  try {
    const user = await createAccount({ email, password, username, lang: await getLang() });
    await createSession(user.id);
  } catch (e) {
    if (e instanceof AppError) return { error: e.code, fields };
    console.error(e);
    return { error: 'generic', fields };
  }
  redirect('/edit');
}

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  const email = str(form, 'email').trim().toLowerCase();
  const password = str(form, 'password');
  const ip = await clientIp();
  const okIp = await rateLimit(`login:ip:${ip}`, 20, 900);
  const okEmail = await rateLimit(`login:email:${email}`, 8, 900);
  if (!okIp || !okEmail) return { error: 'rate', fields: { email } };
  const user = await authenticate(email, password);
  if (!user) return { error: 'invalid', fields: { email } };
  await createSession(user.id);
  const next = str(form, 'next');
  redirect(next.startsWith('/') && !next.startsWith('//') ? next : '/edit');
}

export async function logoutAction() {
  await destroySession();
  redirect('/');
}

export async function resetAction(_: FormState, form: FormData): Promise<FormState> {
  const ip = await clientIp();
  if (!(await rateLimit(`reset:${ip}`, 10, 3600))) return { error: 'rate' };
  try {
    await consumeResetToken(str(form, 'token'), str(form, 'password'));
  } catch (e) {
    if (e instanceof AppError) return { error: e.code };
    throw e;
  }
  return { ok: 'resetDone' };
}

/** Live availability check while typing a username. */
export async function checkUsernameAction(username: string) {
  const ip = await clientIp();
  if (!(await rateLimit(`uname:${ip}`, 60, 60))) return 'rate' as const;
  return isUsernameAvailable(username);
}
