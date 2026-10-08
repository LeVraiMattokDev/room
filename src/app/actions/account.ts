'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createSession, destroyAllSessions, destroySession, getViewer } from '@/lib/auth/session';
import { rateLimit } from '@/lib/ratelimit';
import { changePassword, changeUsername, deleteAccount } from '@/lib/services/accounts';
import { AppError } from '@/lib/services/errors';
import { deleteUserFiles } from '@/lib/services/uploads';
import type { FormState } from './auth';

const str = (f: FormData, k: string) => String(f.get(k) ?? '');

export async function usernameAction(_: FormState, form: FormData): Promise<FormState> {
  const v = await getViewer();
  if (!v) redirect('/login');
  if (!(await rateLimit(`rename:${v.user.id}`, 10, 3600))) return { error: 'rate' };
  try {
    await changeUsername(v.user.id, str(form, 'username'));
  } catch (e) {
    if (e instanceof AppError) return { error: e.code };
    throw e;
  }
  revalidatePath('/account');
  return { ok: 'saved' };
}

export async function passwordAction(_: FormState, form: FormData): Promise<FormState> {
  const v = await getViewer();
  if (!v) redirect('/login');
  if (!(await rateLimit(`password:${v.user.id}`, 10, 3600))) return { error: 'rate' };
  try {
    await changePassword(v.user.id, str(form, 'current'), str(form, 'next'));
  } catch (e) {
    if (e instanceof AppError) return { error: e.code };
    throw e;
  }
  // sign out other devices, keep this one
  await destroyAllSessions(v.user.id);
  await createSession(v.user.id);
  return { ok: 'saved' };
}

export async function deleteAccountAction(_: FormState, form: FormData): Promise<FormState> {
  const v = await getViewer();
  if (!v) redirect('/login');
  if (str(form, 'confirm').trim().toLowerCase() !== v.user.username) return { error: 'confirm' };
  if (v.plan.source === 'stripe') return { error: 'activeSubscription' };
  await deleteAccount(v.user.id);
  await deleteUserFiles(v.user.id);
  await destroySession();
  redirect('/');
}
