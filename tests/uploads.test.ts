import { mkdtemp, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MICRO_H, MICRO_W } from '../src/lib/room/content';
import { storeImage } from '../src/lib/services/uploads';
import { makeUser } from './helpers';

let dir: string;
beforeAll(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), 'room-uploads-'));
  process.env.UPLOAD_DIR = dir;
});
afterAll(() => rm(dir, { recursive: true, force: true }));

const png = (w: number, h: number) =>
  sharp({ create: { width: w, height: h, channels: 3, background: { r: 240, g: 160, b: 70 } } }).png().toBuffer();

describe('photo uploads', () => {
  it('resizes, converts to webp and computes the pixel thumbnail', async () => {
    const u = await makeUser();
    const photo = await storeImage(u.id, await png(3000, 2000), 20);
    expect(photo.src).toMatch(new RegExp(`^/u/${u.id}/[0-9a-f-]+\\.webp$`));
    expect(Math.max(photo.w, photo.h)).toBe(1600);
    expect(photo.micro).toHaveLength(MICRO_W * MICRO_H);
    expect(photo.micro![0]).toMatch(/^#[0-9a-f]{6}$/);
    expect(await readdir(path.join(dir, u.id))).toHaveLength(2);
  });

  it('rejects files that are not images, whatever their name', async () => {
    const u = await makeUser();
    await expect(storeImage(u.id, Buffer.from('<svg onload="alert(1)"></svg>'), 20)).rejects.toMatchObject({ code: 'notImage' });
    await expect(storeImage(u.id, Buffer.from('MZ\x90\x00 not an image'), 20)).rejects.toMatchObject({ code: 'notImage' });
  });

  it('rejects oversized files and enforces the quota', async () => {
    const u = await makeUser();
    await expect(storeImage(u.id, Buffer.alloc(11 * 1024 * 1024), 20)).rejects.toMatchObject({ code: 'tooLarge' });
    await storeImage(u.id, await png(10, 10), 1);
    await expect(storeImage(u.id, await png(10, 10), 1)).rejects.toMatchObject({ code: 'quota' });
  });
});
