import { eq } from 'drizzle-orm';
import { db } from '../db';
import { subscriptions } from '../db/schema';
import type { AboutContent } from '../room/content';
import { getObjectDef } from '../room/registry';
import type { RoomData } from '../room/types';
import { visibleRoom } from '../room/visibility';
import { planState } from '../plan';
import { getRoomByUsername } from './rooms';

/** Everything the public page needs, with premium items filtered for free owners. */
export async function loadPublicRoom(username: string) {
  const found = await getRoomByUsername(username);
  if (!found) return null;
  const subs = await db().select().from(subscriptions).where(eq(subscriptions.userId, found.user.id));
  const plan = planState(found.user, subs);
  const room: RoomData = visibleRoom({ theme: found.room.theme, objects: found.room.objects }, plan.plus);
  const about = room.objects.find((o) => getObjectDef(o.type)?.category === 'about')?.content as AboutContent | undefined;
  return {
    user: found.user,
    plus: plan.plus,
    room,
    name: about?.name?.trim() || found.user.username,
    tagline: about?.tagline?.trim() || '',
    bio: about?.text?.trim() || '',
    updatedAt: found.room.updatedAt,
  };
}
