// Dev helper: render every theme with premium objects, for visual review.
// Usage: npx tsx scripts/showcase.ts <outdir>
import sharp from 'sharp';
import { buildScene } from '../src/lib/room/scene';
import { toSvgString } from '../src/lib/room/svgtree';
import { THEMES } from '../src/lib/room/themes';
import type { RoomData } from '../src/lib/room/types';

const out = process.argv[2] ?? '.';
const room = (theme: string): RoomData => ({
  theme,
  objects: [
    { id: 'rug', type: 'rug', variant: 'stripes', x: 110, y: 160 },
    { id: 'neon', type: 'neon-sign', variant: 'pink', x: 20, y: 20, content: { text: 'stay up' } },
    { id: 'hang', type: 'hanging-plant', variant: 'pothos', x: 232, y: 6 },
    { id: 'frames', type: 'frames', variant: 'gallery', x: 262, y: 30 },
    { id: 'poster', type: 'poster', variant: 'retro', x: 50, y: 50, content: { name: 'Neo' } },
    { id: 'phone', type: 'phone', variant: 'smartphone', x: 30, y: 96 },
    { id: 'arcade', type: 'arcade', variant: 'cyan', x: 6, y: 92 },
    { id: 'desk', type: 'computer', variant: 'battlestation', x: 118, y: 94 },
    { id: 'lava', type: 'lamp', variant: 'lava', x: 186, y: 98 },
    { id: 'aq', type: 'aquarium', variant: 'tropical', x: 230, y: 112 },
    { id: 'guitar', type: 'guitar', variant: 'electric', x: 276, y: 102 },
    { id: 'cat', type: 'cat', variant: 'white-sleep', x: 160, y: 160 },
    { id: 'snake', type: 'plant', variant: 'snake', x: 298, y: 122 },
    { id: 'low', type: 'bookshelf', variant: 'low', x: 40, y: 116 },
    { id: 'lamp2', type: 'lamp', variant: 'desk', x: 50, y: 102 },
    { id: 'cat2', type: 'cat', variant: 'orange', x: 76, y: 136 },
  ],
});
for (const t of THEMES) {
  const svg = toSvgString(buildScene(room(t.id), { lang: 'en', interactive: false }));
  await sharp(Buffer.from(svg)).resize(1280, 720, { kernel: 'nearest' }).png().toFile(`${out}/${t.id}.png`);
  console.log(t.id);
}
