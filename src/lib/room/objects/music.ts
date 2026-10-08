import { withAlpha } from '../../pixel/canvas';
import type { Palette } from '../../pixel/palette';
import type { Anim, ObjectArt, ObjectDef } from '../types';
import { PixelCanvas, bevel, bookColours, floorShadow, mix } from './helpers';

/** A record seen from slightly above: a flat ellipse with grooves and label. */
function record(c: PixelCanvas, p: Palette, cx: number, cy: number, rx: number, ry: number, label: string) {
  c.ellipse(cx, cy, rx, ry, p.void);
  c.ellipse(cx, cy, rx - 2, ry - 1, p.ink);
  for (let x = -rx + 3; x <= rx - 3; x += 3) c.px(cx + x, cy - ry + 2, p.night2);
  c.ellipse(cx, cy, 3, 1, label);
  c.px(cx, cy, p.void);
}

function spinFrames(p: Palette, W: number, H: number, cx: number, cy: number, rx: number, ry: number): PixelCanvas[] {
  // a highlight travelling around the grooves gives the illusion of rotation
  const n = 8;
  return Array.from({ length: n }, (_, i) => {
    const f = new PixelCanvas(W, H);
    const a = (i / n) * Math.PI * 2;
    for (const k of [0.55, 0.8]) {
      const x = Math.round(cx + Math.cos(a) * rx * k);
      const y = Math.round(cy + Math.sin(a) * ry * k);
      f.px(x, y, withAlpha(p.lilac, 0.8)).px(x + 1, y, withAlpha(p.lilac, 0.4));
    }
    const lx = Math.round(cx + Math.cos(a + Math.PI) * 2);
    f.px(lx, cy, withAlpha(p.cream, 0.7));
    return f;
  });
}

function notes(p: Palette, W: number, H: number, x: number, y: number, col: string): PixelCanvas {
  const c = new PixelCanvas(W, H);
  c.sprite(['.##', '.#.', '.#.', '##.', '##.'], x, y, { '#': col });
  return c;
}

function cabinetPlayer(p: Palette): ObjectArt {
  const W = 48, H = 42;
  const c = new PixelCanvas(W, H);
  // cabinet
  bevel(c, 1, 15, 46, 25, p.wood2, p.wood4, p.wood1);
  c.hline(1, 15, 46, p.wood4);
  c.hline(1, 16, 46, p.wood3);
  // left cubby with records
  c.rect(4, 19, 19, 18, p.wood0);
  const cols = bookColours(p);
  for (let x = 5, i = 0; x < 22; x += 2, i++) {
    const [a, b] = cols[(i * 5) % cols.length];
    c.vline(x, 20 + (i % 3 === 0 ? 1 : 0), 17 - (i % 3 === 0 ? 1 : 0), a);
    c.vline(x + 1, 20, 17, i % 2 ? b : a);
  }
  // right speaker grille
  c.rect(26, 19, 18, 18, p.night2);
  for (let y = 20; y < 36; y += 2) for (let x = 27; x < 43; x += 2) c.px(x, y, p.night1);
  c.disc(35, 27, 5, p.steel0);
  c.disc(35, 27, 3, p.steel1);
  c.px(35, 27, p.steel3).px(34, 26, p.steel2);
  // legs
  c.rect(3, 40, 2, 1, p.wood1).rect(43, 40, 2, 1, p.wood1);
  floorShadow(c, 2, H - 1, 44, p);
  // turntable plinth (seen from slightly above): walnut top, dark front
  c.rect(3, 1, 40, 11, p.wood3);
  c.hline(3, 1, 40, p.wood4);
  c.vline(3, 1, 11, p.wood4);
  c.rect(3, 11, 40, 4, p.wood1);
  c.hline(3, 11, 40, p.wood2);
  c.px(38, 13, p.amber).px(35, 13, p.steel3).px(32, 13, p.steel3);
  // platter rim
  c.ellipse(18, 7, 14, 5, p.steel2);
  c.hline(6, 11, 25, p.steel1);
  record(c, p, 18, 6, 13, 4, p.amber);
  // tonearm
  c.rect(37, 2, 3, 3, p.steel3);
  c.px(38, 2, p.steel4);
  c.line(38, 4, 31, 8, p.steel4);
  c.rect(29, 8, 2, 2, p.steel2);
  const spin = spinFrames(p, W, H, 18, 6, 13, 4);
  return {
    w: W, h: H, base: c,
    anims: [
      { kind: 'frames', frames: spin, duration: 1.6 },
      { kind: 'rise', canvas: notes(p, W, H, 22, 0, withAlpha(p.gold, 0.8)), duration: 6, dy: -12 },
      { kind: 'rise', canvas: notes(p, W, H, 12, 1, withAlpha(p.pink, 0.7)), duration: 6, dy: -14, delay: -3 },
    ] as Anim[],
  };
}

function suitcasePlayer(p: Palette): ObjectArt {
  const W = 40, H = 36;
  const c = new PixelCanvas(W, H);
  // wooden crate full of records
  bevel(c, 2, 16, 36, 19, p.wood3, p.wood4, p.wood1);
  for (let y = 21; y < 33; y += 5) c.hline(3, y, 34, p.wood2);
  c.rect(5, 13, 30, 3, p.wood0);
  const cols = bookColours(p);
  for (let x = 6, i = 0; x < 34; x += 3, i++) c.rect(x, 10 + (i % 2), 2, 6 - (i % 2), cols[(i * 3) % cols.length][1]);
  floorShadow(c, 2, H - 1, 36, p);
  // suitcase player on top of records
  c.rect(4, 2, 32, 9, p.redDim);
  c.rect(5, 3, 30, 7, p.red);
  c.hline(4, 2, 32, mix(p.red, p.cream, 0.3));
  c.rect(4, 10, 32, 2, p.rust);
  c.px(33, 4, p.cream).px(33, 6, p.gold);
  record(c, p, 16, 6, 9, 3, p.gold);
  c.line(29, 3, 24, 7, p.steel4);
  c.rect(28, 2, 2, 2, p.steel3);
  const spin = spinFrames(p, W, H, 16, 6, 9, 3);
  return {
    w: W, h: H, base: c,
    anims: [
      { kind: 'frames', frames: spin, duration: 1.6 },
      { kind: 'rise', canvas: notes(p, W, H, 20, 0, withAlpha(p.gold, 0.8)), duration: 6, dy: -12 },
    ] as Anim[],
  };
}

export const vinyl: ObjectDef = {
  type: 'vinyl',
  name: { en: 'Record player', fr: 'Platine vinyle' },
  label: { en: 'Music', fr: 'Musique' },
  category: 'music',
  layer: 'floor',
  max: 1,
  variants: [
    { id: 'cabinet', name: { en: 'Hi-fi cabinet', fr: 'Meuble hi-fi' } },
    { id: 'suitcase', name: { en: 'Suitcase player', fr: 'Platine valise' } },
  ],
  draw({ p, variant }) {
    return variant === 'suitcase' ? suitcasePlayer(p) : cabinetPlayer(p);
  },
};

// ───────────────────────────── Guitar (Room+) ─────────────────────────────

function guitar(p: Palette, v: string): ObjectArt {
  const W = 18, H = 52;
  const c = new PixelCanvas(W, H);
  const body = v === 'electric' ? p.red : p.amber;
  const bodyD = v === 'electric' ? p.redDim : p.orange;
  const bodyL = v === 'electric' ? mix(p.red, p.pink, 0.5) : p.gold;
  // stand
  c.line(4, H - 2, 9, 30, p.steel1);
  c.line(14, H - 2, 9, 30, p.steel1);
  c.hline(3, H - 2, 13, p.steel2);
  // body (two bouts)
  c.ellipse(9, 38, 7, 8, body);
  c.ellipse(9, 28, 5, 5, body);
  for (let y = 18; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (c.get(x, y) !== body) continue;
      if (!c.get(x - 1, y) || !c.get(x, y - 1)) c.px(x, y, bodyL);
      else if (!c.get(x + 1, y) || !c.get(x + 1, y + 1)) c.px(x, y, bodyD);
    }
  if (v === 'electric') {
    c.rect(7, 32, 5, 2, p.steel4).rect(7, 37, 5, 2, p.steel4);
    c.rect(11, 41, 3, 1, p.steel3);
  } else {
    c.disc(9, 31, 2, p.void);
    c.rect(6, 40, 7, 2, p.wood1);
  }
  // neck + headstock
  c.rect(8, 4, 3, 22, p.wood2);
  c.vline(8, 4, 22, p.wood3);
  for (let y = 8; y < 24; y += 3) c.hline(8, y, 3, p.steel3);
  c.rect(7, 0, 5, 5, p.wood1);
  c.px(6, 1, p.steel3).px(12, 1, p.steel3).px(6, 3, p.steel3).px(12, 3, p.steel3);
  // strings shimmer
  const shine = new PixelCanvas(W, H);
  for (let y = 6; y < 40; y += 2) shine.px(9, y, withAlpha(p.cream, 0.5));
  floorShadow(c, 2, H - 1, 14, p);
  return { w: W, h: H, base: c, anims: [{ kind: 'breathe', canvas: shine, duration: 4, min: 0, max: 0.8 }] };
}

export const guitarDef: ObjectDef = {
  type: 'guitar',
  name: { en: 'Guitar', fr: 'Guitare' },
  label: { en: 'Music', fr: 'Musique' },
  category: 'music',
  layer: 'floor',
  premium: true,
  variants: [
    { id: 'acoustic', name: { en: 'Acoustic', fr: 'Acoustique' } },
    { id: 'electric', name: { en: 'Electric', fr: 'Électrique' } },
  ],
  draw({ p, variant }) {
    return guitar(p, variant);
  },
};
