// Dev helper: render a room to PNG (static frame) for quick visual checks.
// Usage: npx tsx scripts/preview.ts [theme] [out.png] [scale]
import sharp from 'sharp';
import { buildScene } from '../src/lib/room/scene';
import { toSvgString } from '../src/lib/room/svgtree';
import { SAMPLE_ROOM } from '../src/lib/room/sample';

const theme = process.argv[2] ?? SAMPLE_ROOM.theme;
const out = process.argv[3] ?? 'preview.png';
const scale = Number(process.argv[4] ?? 4);
const svg = toSvgString(buildScene({ ...SAMPLE_ROOM, theme }, { lang: 'en', interactive: false }));
const t0 = Date.now();
await sharp(Buffer.from(svg), { density: 72 })
  .resize(320 * scale, 180 * scale, { kernel: 'nearest' })
  .png()
  .toFile(out);
console.log(`wrote ${out} (${svg.length} bytes svg, ${Date.now() - t0}ms)`);
