'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth/session';
import { appUrl } from '@/lib/env';
import { createResetToken } from '@/lib/services/accounts';
import { grantPlus, revokePlus } from '@/lib/services/billing';
import { AppError } from '@/lib/services/errors';

export type AdminState = { ok?: string; error?: string; link?: string } | null;

export async function grantAction(_: AdminState, form: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const userId = String(form.get('userId') ?? '');
  // date input gives YYYY-MM-DD; Room+ lasts until the end of that day (Europe/Zurich is close enough to UTC+1/2)
  const until = new Date(`${String(form.get('until') ?? '')}T23:59:59`);
  try {
    await grantPlus(admin, userId, until);
  } catch (e) {
    if (e instanceof AppError) return { error: e.code };
    throw e;
  }
  revalidatePath('/admin');
  return { ok: 'granted' };
}

export async function revokeAction(form: FormData) {
  const admin = await requireAdmin();
  await revokePlus(admin, String(form.get('userId') ?? ''));
  revalidatePath('/admin');
}

export async function resetLinkAction(_: AdminState, form: FormData): Promise<AdminState> {
  await requireAdmin();
  const token = await createResetToken(String(form.get('userId') ?? ''));
  return { link: `${appUrl()}/reset/${token}` };
}
