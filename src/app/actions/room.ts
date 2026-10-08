'use server';

import { revalidatePath } from 'next/cache';
import { getViewer, loadViewer } from '@/lib/auth/session';
import { rateLimit } from '@/lib/ratelimit';
import { AppError } from '@/lib/services/errors';
import { getRoomById, referencedUploads, saveRoom } from '@/lib/services/rooms';
import { cleanupOrphans } from '@/lib/services/uploads';

export type SaveResult = { ok: true } | { ok: false; error: string; detail?: string };

export async function saveRoomAction(roomId: string, data: unknown): Promise<SaveResult> {
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: 'unauthorized' };
  if (!(await rateLimit(`save:${viewer.user.id}`, 60, 60))) return { ok: false, error: 'rate' };
  const room = await getRoomById(roomId);
  if (!room) return { ok: false, error: 'notFound' };
  // Room+ of the owner decides what may be added (matters when an admin edits someone else's room)
  const ownerPlus = room.userId === viewer.user.id ? viewer.plan.plus : !!(await loadViewer(room.userId))?.plan.plus;
  try {
    const saved = await saveRoom({ id: viewer.user.id, isAdmin: viewer.isAdmin, plus: viewer.plan.plus }, roomId, data, ownerPlus);
    await cleanupOrphans(room.userId, referencedUploads(saved)).catch((e) => console.error('[cleanup]', e));
    const owner = room.userId === viewer.user.id ? viewer.user.username : (await loadViewer(room.userId))?.user.username;
    if (owner) revalidatePath(`/${owner}`);
    return { ok: true };
  } catch (e) {
    if (e instanceof AppError) return { ok: false, error: e.code, detail: e.message };
    console.error(e);
    return { ok: false, error: 'generic' };
  }
}
