import { PixelCanvas, mix } from '../../pixel/canvas';
import type { Palette } from '../../pixel/palette';

export { PixelCanvas, mix };

/** Shaded box: light top/left edge, dark bottom/right edge. */
export function bevel(c: PixelCanvas, x: number, y: number, w: number, h: number, base: string, light: string, dark: string) {
  c.rect(x, y, w, h, base);
  c.hline(x, y, w, light).vline(x, y, h, light);
  c.hline(x + 1, y + h - 1, w - 1, dark).vline(x + w - 1, y + 1, h - 1, dark);
}

/** Soft contact shadow on the floor under an object. */
export function floorShadow(c: PixelCanvas, x: number, y: number, w: number, p: Palette) {
  c.hline(x + 1, y, w - 2, p.wood0);
  c.dither(x - 1, y, w + 2, 1, p.wood0);
}

/** Generic little steam puff column for mugs/teapots. */
export function steamFrames(p: Palette, w = 7, h = 10): PixelCanvas[] {
  const shapes = [
    ['..#....', '...#...', '...#...', '..#....', '..#....', '...#...', '....#..', '....#..', '...#...', '..#....'],
    ['....#..', '...#...', '...#...', '....#..', '....#..', '...#...', '..#....', '..#....', '...#...', '....#..'],
  ];
  return shapes.map((rows, i) => {
    const c = new PixelCanvas(w, h);
    c.sprite(rows, 0, 0, { '#': i === 0 ? p.mist + '66' : p.haze + '55' });
    return c;
  });
}

export function steam(p: Palette, delay = 0) {
  const [a, b] = steamFrames(p);
  return [
    { kind: 'rise' as const, canvas: a, duration: 4.5, dy: -6, delay },
    { kind: 'rise' as const, canvas: b, duration: 4.5, dy: -6, delay: delay - 2.25 },
  ];
}

/** Book spine palette, picked per seed. */
export function bookColours(p: Palette): [string, string][] {
  return [
    [p.fab1, p.fab2],
    [p.rust, p.clay],
    [p.leaf2, p.leaf3],
    [p.night5, p.dusk1],
    [p.terraDim, p.terra],
    [p.redDim, p.red],
    [p.steel1, p.steel2],
    [p.paperShade, p.paper],
    [p.cyanDim, p.screen2],
  ];
}

/** Add a 1px outline (4-neighbourhood) around every filled pixel, into empty cells only. */
export function addOutline(c: PixelCanvas, colour: string, opts: { skipBottom?: boolean } = {}) {
  const marks: [number, number][] = [];
  for (let y = 0; y < c.h; y++)
    for (let x = 0; x < c.w; x++) {
      if (c.get(x, y)) continue;
      if (c.get(x - 1, y) || c.get(x + 1, y) || c.get(x, y + 1) || (!opts.skipBottom && c.get(x, y - 1))) marks.push([x, y]);
    }
  for (const [x, y] of marks) c.px(x, y, colour);
  return c;
}

/** Thick polyline (square brush). */
export function stroke(c: PixelCanvas, pts: [number, number][], colour: string, size = 2) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let k = 0; k <= n; k++) {
      const x = Math.round(x0 + ((x1 - x0) * k) / n);
      const y = Math.round(y0 + ((y1 - y0) * k) / n);
      c.rect(x, y, size, size, colour);
    }
  }
}

/** Shade the right part and light the left rim of a filled silhouette. */
export function shadeVolume(c: PixelCanvas, base: string, light: string, dark: string, splitX: number) {
  for (let y = 0; y < c.h; y++)
    for (let x = 0; x < c.w; x++) {
      if (c.get(x, y) !== base) continue;
      if (!c.get(x - 1, y) || !c.get(x, y - 1)) c.px(x, y, light);
      else if (x >= splitX && (!c.get(x + 1, y) || !c.get(x + 2, y) || (x + y) % 2 === 0)) c.px(x, y, dark);
    }
}
