// Generates the demo room's "photos" from the app's own pixel scenes.
// Usage: npx tsx scripts/demo-assets.ts   → public/demo/*.webp + src/lib/room/demo-photos.json
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { MICRO_H, MICRO_W } from '../src/lib/room/content';
import { SAMPLE_ROOM } from '../src/lib/room/sample';
import { buildScene } from '../src/lib/room/scene';
import { toSvgString } from '../src/lib/room/svgtree';

const shots = [
  { theme: 'lofi-night', crop: [106, 22, 108, 74], caption: 'Rain over the old town' },
  { theme: 'golden-hour', crop: [106, 22, 108, 74], caption: 'Last light from the 6th floor' },
  { theme: 'snow-night', crop: [106, 22, 108, 74], caption: 'First snow, 2 a.m.' },
  { theme: 'lofi-night', crop: [110, 86, 96, 64], caption: 'Desk at midnight' },
  { theme: 'neon-alley', crop: [228, 52, 92, 70], caption: 'Corner of my room' },
] as const;

await mkdir('public/demo', { recursive: true });
const photos = [];
for (const [i, s] of shots.entries()) {
  const svg = toSvgString(buildScene({ ...SAMPLE_ROOM, theme: s.theme }, { lang: 'en', interactive: false }));
  const [x, y, w, h] = s.crop;
  const base = sharp(Buffer.from(svg)).extract({ left: x, top: y, width: w, height: h });
  const raw = await base.clone().png().toBuffer();
  const full = await sharp(raw).resize(w * 8, h * 8, { kernel: 'nearest' }).webp({ quality: 85 }).toBuffer({ resolveWithObject: true });
  const thumb = await sharp(raw).resize(480, 480, { kernel: 'nearest', fit: 'cover' }).webp({ quality: 80 }).toBuffer();
  const micro = await sharp(raw).resize(MICRO_W, MICRO_H, { fit: 'cover' }).removeAlpha().raw().toBuffer();
  await writeFile(`public/demo/photo-${i + 1}.webp`, full.data);
  await writeFile(`public/demo/photo-${i + 1}-t.webp`, thumb);
  const px: string[] = [];
  for (let k = 0; k < MICRO_W * MICRO_H; k++) px.push('#' + [micro[k * 3], micro[k * 3 + 1], micro[k * 3 + 2]].map((v) => v.toString(16).padStart(2, '0')).join(''));
  photos.push({ id: `demo-${i + 1}`, src: `/demo/photo-${i + 1}.webp`, thumb: `/demo/photo-${i + 1}-t.webp`, w: full.info.width, h: full.info.height, micro: px, caption: s.caption });
}
await writeFile('src/lib/room/demo-photos.json', JSON.stringify(photos));
console.log(`${photos.length} demo photos written`);
