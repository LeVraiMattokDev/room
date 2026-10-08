import { randomUUID } from 'node:crypto';
import { mkdir, rm, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { and, count, eq, lt } from 'drizzle-orm';
import sharp, { type Metadata } from 'sharp';
import { db } from '../db';
import { uploads } from '../db/schema';
import { MICRO_H, MICRO_W, type Photo } from '../room/content';
import { AppError } from './errors';

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const ALLOWED = new Set(['jpeg', 'png', 'webp', 'gif', 'avif', 'heif']);

export function uploadDir(): string {
  return path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR ?? './data/uploads');
}

const toHex = (r: number, g: number, b: number) => '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');

/**
 * Validate, resize and store an image. The real format is detected from the
 * bytes (never trusted from the filename or MIME type); metadata is stripped.
 */
export async function storeImage(userId: string, buf: Buffer, quota: number): Promise<Photo> {
  if (buf.length === 0 || buf.length > MAX_UPLOAD_BYTES) throw new AppError('tooLarge');
  const [{ n }] = await db().select({ n: count() }).from(uploads).where(eq(uploads.userId, userId));
  if (n >= quota) throw new AppError('quota');

  let meta: Metadata;
  try {
    meta = await sharp(buf, { limitInputPixels: 40_000_000 }).metadata();
  } catch {
    throw new AppError('notImage');
  }
  if (!meta.format || !ALLOWED.has(meta.format)) throw new AppError('notImage');

  const base = sharp(buf, { limitInputPixels: 40_000_000, animated: false }).rotate();
  const full = await base.clone().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
  const thumb = await base.clone().resize({ width: 480, height: 480, fit: 'cover' }).webp({ quality: 72 }).toBuffer();
  const micro = await base.clone().resize(MICRO_W, MICRO_H, { fit: 'cover' }).removeAlpha().raw().toBuffer();

  const id = randomUUID();
  const dir = path.join(/*turbopackIgnore: true*/ uploadDir(), userId);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, `${id}.webp`), full.data);
  await writeFile(path.join(dir, `${id}-t.webp`), thumb);

  const src = `/u/${userId}/${id}.webp`;
  const thumbSrc = `/u/${userId}/${id}-t.webp`;
  await db().insert(uploads).values({ id, userId, src, thumb: thumbSrc, bytes: full.data.length + thumb.length });

  const px: string[] = [];
  for (let i = 0; i < MICRO_W * MICRO_H; i++) px.push(toHex(micro[i * 3], micro[i * 3 + 1], micro[i * 3 + 2]));
  return { id, src, thumb: thumbSrc, w: full.info.width, h: full.info.height, micro: px };
}

/** Delete uploads no longer referenced by the room (older than 1h, so in-progress edits are safe). */
export async function cleanupOrphans(userId: string, referenced: Set<string>) {
  const old = await db()
    .select()
    .from(uploads)
    .where(and(eq(uploads.userId, userId), lt(uploads.createdAt, new Date(Date.now() - 3600e3))));
  for (const u of old) {
    if (referenced.has(u.src)) continue;
    await db().delete(uploads).where(eq(uploads.id, u.id));
    for (const p of [u.src, u.thumb]) await unlink(path.join(/*turbopackIgnore: true*/ uploadDir(), p.replace(/^\/u\//, ''))).catch(() => {});
  }
}

export async function deleteUserFiles(userId: string) {
  if (!/^[0-9a-f-]{36}$/.test(userId)) return;
  await rm(path.join(/*turbopackIgnore: true*/ uploadDir(), userId), { recursive: true, force: true });
}
