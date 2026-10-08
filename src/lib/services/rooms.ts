import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db';
import { rooms, users, type Room, type User } from '../db/schema';
import { CONTENT_SCHEMAS, emptyContent, signSchema } from '../room/content';
import { getObjectDef } from '../room/registry';
import { SAMPLE_ROOM } from '../room/sample';
import { DEFAULT_THEME, THEMES, getTheme } from '../room/themes';
import { ROOM_H, ROOM_W, type PlacedObject, type RoomData } from '../room/types';
import { AppError } from './errors';

export const MAX_OBJECTS = 60;

/** A new user's room: the demo layout with empty objects and their name on the poster. */
export function starterRoom(username: string): RoomData {
  return {
    theme: DEFAULT_THEME,
    objects: SAMPLE_ROOM.objects.map((o) => {
      const def = getObjectDef(o.type)!;
      if (def.category === 'about') return { ...o, content: { name: username } };
      return { ...o, content: emptyContent(def.category) };
    }),
  };
}

const placedSchema = z.object({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,40}$/),
  type: z.string().max(40),
  variant: z.string().max(40),
  x: z.number().int().min(-60).max(ROOM_W),
  y: z.number().int().min(-60).max(ROOM_H),
  flip: z.boolean().optional(),
  label: z.string().trim().max(40).optional(),
  content: z.unknown().optional(),
});

const roomSchema = z.object({
  theme: z.string().max(40),
  objects: z.array(placedSchema).max(MAX_OBJECTS),
});

/**
 * Validate a room sent by the editor. Unknown types/variants are rejected,
 * content is validated per category, and photo paths must belong to the owner.
 */
export function validateRoom(input: unknown, ownerId: string): RoomData {
  const parsed = roomSchema.safeParse(input);
  if (!parsed.success) throw new AppError('invalidRoom', parsed.error.message);
  const { theme, objects } = parsed.data;
  if (!THEMES.some((t) => t.id === theme)) throw new AppError('invalidRoom', 'unknown theme');

  const ids = new Set<string>();
  const counts = new Map<string, number>();
  const out: PlacedObject[] = [];
  for (const o of objects) {
    const def = getObjectDef(o.type);
    if (!def) throw new AppError('invalidRoom', `unknown object ${o.type}`);
    if (!def.variants.some((v) => v.id === o.variant)) throw new AppError('invalidRoom', `unknown variant ${o.variant}`);
    if (ids.has(o.id)) throw new AppError('invalidRoom', 'duplicate id');
    ids.add(o.id);
    const n = (counts.get(o.type) ?? 0) + 1;
    counts.set(o.type, n);
    if (def.max && n > def.max) throw new AppError('invalidRoom', `too many ${o.type}`);

    let content: unknown = undefined;
    if (def.hasText) {
      const r = signSchema.safeParse(o.content ?? { text: '' });
      if (!r.success) throw new AppError('invalidRoom', 'invalid sign text');
      content = r.data;
    } else if (def.category !== 'decor') {
      const schema = CONTENT_SCHEMAS[def.category];
      const r = schema.safeParse(o.content ?? emptyContent(def.category));
      if (!r.success) throw new AppError('invalidContent', `${o.type}: ${r.error.issues[0]?.message ?? 'invalid'}`);
      content = r.data;
      assertOwnedUploads(content, ownerId);
    }
    out.push({
      id: o.id,
      type: o.type,
      variant: o.variant,
      x: o.x,
      y: o.y,
      ...(o.flip ? { flip: true } : {}),
      ...(o.label ? { label: o.label } : {}),
      ...(content !== undefined ? { content } : {}),
    });
  }
  return { theme, objects: out };
}

function assertOwnedUploads(content: unknown, ownerId: string) {
  const prefix = `/u/${ownerId}/`;
  const walk = (v: unknown) => {
    if (!v || typeof v !== 'object') return;
    if (Array.isArray(v)) return v.forEach(walk);
    for (const [k, val] of Object.entries(v)) {
      if ((k === 'src' || k === 'thumb') && typeof val === 'string' && !val.startsWith(prefix)) {
        throw new AppError('invalidContent', 'foreign upload');
      }
      walk(val);
    }
  };
  walk(content);
}

/** Every upload path referenced by a room (for orphan cleanup). */
export function referencedUploads(room: RoomData): Set<string> {
  const out = new Set<string>();
  const walk = (v: unknown) => {
    if (!v || typeof v !== 'object') return;
    if (Array.isArray(v)) return v.forEach(walk);
    for (const [k, val] of Object.entries(v)) {
      if ((k === 'src' || k === 'thumb') && typeof val === 'string') out.add(val);
      walk(val);
    }
  };
  room.objects.forEach((o) => walk(o.content));
  return out;
}

const premiumKey = (o: PlacedObject) => `${o.id}|${o.type}|${o.variant}`;

function isPremiumObject(o: PlacedObject): boolean {
  const def = getObjectDef(o.type);
  return !!def?.premium || !!def?.variants.find((v) => v.id === o.variant)?.premium;
}

/**
 * Without Room+, a user may keep premium things already in their room (they are
 * hidden from visitors) but may not add new ones.
 */
export function assertPremiumAllowed(prev: RoomData, next: RoomData, plus: boolean) {
  if (plus) return;
  if (getTheme(next.theme).premium && next.theme !== prev.theme) throw new AppError('premium', 'theme');
  const existing = new Set(prev.objects.filter(isPremiumObject).map(premiumKey));
  for (const o of next.objects) {
    if (isPremiumObject(o) && !existing.has(premiumKey(o))) throw new AppError('premium', o.type);
  }
}

export interface EditActor {
  id: string;
  isAdmin: boolean;
  plus: boolean;
}

/** Only the owner (or an admin) may edit a room. */
export function canEditRoom(actor: EditActor | null, room: Pick<Room, 'userId'>): boolean {
  return !!actor && (actor.id === room.userId || actor.isAdmin);
}

export async function getRoomById(id: string): Promise<Room | null> {
  const [r] = await db().select().from(rooms).where(eq(rooms.id, id));
  return r ?? null;
}

export async function getRoomForUser(userId: string): Promise<Room | null> {
  const [r] = await db().select().from(rooms).where(eq(rooms.userId, userId));
  return r ?? null;
}

export async function getRoomByUsername(username: string): Promise<{ user: User; room: Room } | null> {
  const [row] = await db()
    .select({ user: users, room: rooms })
    .from(users)
    .innerJoin(rooms, eq(rooms.userId, users.id))
    .where(eq(users.username, username.toLowerCase()));
  return row ?? null;
}

/**
 * Save a room. `ownerPlus` is the Room+ state of the room's owner, which decides
 * whether new premium items are allowed.
 */
export async function saveRoom(actor: EditActor | null, roomId: string, input: unknown, ownerPlus: boolean): Promise<RoomData> {
  if (!actor) throw new AppError('unauthorized');
  const room = await getRoomById(roomId);
  if (!room) throw new AppError('notFound');
  if (!canEditRoom(actor, room)) throw new AppError('forbidden');
  const next = validateRoom(input, room.userId);
  assertPremiumAllowed({ theme: room.theme, objects: room.objects }, next, ownerPlus);
  await db().update(rooms).set({ theme: next.theme, objects: next.objects, updatedAt: new Date() }).where(eq(rooms.id, roomId));
  return next;
}
