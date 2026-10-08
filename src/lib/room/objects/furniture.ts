import { rng, withAlpha } from '../../pixel/canvas';
import { drawText, textWidth } from '../../pixel/font';
import type { Palette } from '../../pixel/palette';
import type { Anim, Light, ObjectArt, ObjectDef } from '../types';
import { PixelCanvas, bevel, bookColours, floorShadow, mix } from './helpers';

/** A row of books standing on a shelf between x0 and x1, bottoms at baseY. */
function books(c: PixelCanvas, p: Palette, x0: number, x1: number, baseY: number, maxH: number, r: () => number) {
  const cols = bookColours(p);
  let x = x0;
  while (x < x1 - 2) {
    const w = 2 + Math.floor(r() * 3);
    if (x + w > x1) break;
    const h = Math.max(6, maxH - Math.floor(r() * 5));
    const [dark, light] = cols[Math.floor(r() * cols.length)];
    c.rect(x, baseY - h, w, h, dark);
    c.vline(x, baseY - h, h, light);
    if (h > 8 && r() < 0.6) c.hline(x, baseY - h + 2, w, mix(light, p.cream, 0.3));
    if (r() < 0.4) c.hline(x, baseY - 3, w, mix(dark, p.void, 0.3));
    x += w;
    if (r() < 0.12) x += 1;
  }
  // one leaning book at the end of the row when there is room
  if (x1 - x >= 4) {
    const [dark, light] = cols[Math.floor(r() * cols.length)];
    const h = Math.min(maxH - 1, 9);
    for (let k = 0; k < h; k++) {
      const lx = x + Math.floor((k * 3) / h);
      c.px(lx + 2, baseY - 1 - k, k % 3 === 0 ? light : dark);
      c.px(lx + 1, baseY - 1 - k, dark);
    }
  }
}

function candle(p: Palette, W: number, H: number, x: number, y: number) {
  // y = top of wax
  const base = new PixelCanvas(W, H);
  base.rect(x, y, 3, 5, p.cream);
  base.vline(x + 2, y + 1, 4, p.paperShade);
  base.px(x + 1, y - 1, p.void);
  const flame = (shape: string[]) => {
    const f = new PixelCanvas(W, H);
    f.sprite(shape, x, y - 4, { o: p.orange, g: p.gold, w: p.glow });
    return f;
  };
  const frames = [
    flame(['.o.', '.g.', 'ogo', '.w.']),
    flame(['..o', '.g.', 'ogo', '.w.']),
    flame(['.o.', '.go', '.g.', '.w.']),
  ];
  return { base, frames };
}

function tallShelf(p: Palette, seed: number): ObjectArt {
  const W = 38, H = 76;
  const c = new PixelCanvas(W, H);
  const r = rng(seed);
  // carcass
  c.rect(1, 2, W - 2, H - 3, p.wood0);
  for (let x = 4; x < W - 3; x += 6) c.dither(x, 4, 1, H - 10, p.wood1);
  c.rect(0, 0, W, 3, p.wood3);
  c.hline(0, 0, W, p.wood4);
  c.hline(0, 3, W, p.wood1);
  bevel(c, 0, 3, 3, H - 4, p.wood2, p.wood3, p.wood1);
  bevel(c, W - 3, 3, 3, H - 4, p.wood2, p.wood3, p.wood1);
  const shelves = [21, 39, 57];
  for (const y of shelves) {
    c.hline(3, y, W - 6, p.wood4);
    c.hline(3, y + 1, W - 6, p.wood2);
    c.dither(3, y + 2, W - 6, 1, p.void);
  }
  c.rect(3, H - 6, W - 6, 5, p.wood2);
  c.hline(3, H - 6, W - 6, p.wood3);
  floorShadow(c, 0, H - 1, W, p);

  // shelf 1: books + succulent
  books(c, p, 4, 24, 21, 15, r);
  c.rect(27, 15, 6, 6, p.terra);
  c.hline(27, 15, 6, p.clay);
  c.sprite(['.a.a.', 'aabaa', '.aba.'], 27, 12, { a: p.leaf3, b: p.leaf4 });
  // shelf 2: candle + books
  const cd = candle(p, W, H, 6, 34);
  c.blit(cd.base, 0, 0);
  books(c, p, 12, 34, 39, 14, r);
  // shelf 3: horizontal stack + framed photo
  c.rect(4, 54, 14, 3, p.fab1);
  c.hline(4, 54, 14, p.fab2);
  c.rect(5, 51, 12, 3, p.leaf2);
  c.hline(5, 51, 12, p.leaf3);
  c.rect(6, 48, 10, 3, p.rust);
  c.hline(6, 48, 10, p.clay);
  c.rect(22, 45, 11, 12, p.gold);
  c.rect(23, 46, 9, 10, p.night4);
  c.disc(27, 49, 1, p.moon);
  c.rect(23, 52, 9, 4, p.night5);
  // bottom: wicker baskets
  for (const bx of [4, 20]) {
    c.rect(bx, 61, 14, 9, p.terra);
    c.hline(bx, 61, 14, p.clay);
    for (let y = 63; y < 70; y += 2) c.dither(bx, y, 14, 1, p.terraDim, y);
  }
  return {
    w: W, h: H, base: c,
    anims: [{ kind: 'frames', frames: cd.frames, sequence: [0, 1, 0, 2, 0, 0, 1, 2], duration: 2.4 }],
    lights: [{ x: 7, y: 31, r: 24, color: 'amber', strength: 0.28, flicker: true }],
  };
}

function lowShelf(p: Palette, seed: number): ObjectArt {
  const W = 48, H = 40;
  const c = new PixelCanvas(W, H);
  const r = rng(seed);
  c.rect(1, 12, W - 2, H - 13, p.wood0);
  c.rect(0, 10, W, 3, p.wood3);
  c.hline(0, 10, W, p.wood4);
  bevel(c, 0, 12, 3, H - 13, p.wood2, p.wood3, p.wood1);
  bevel(c, W - 3, 12, 3, H - 13, p.wood2, p.wood3, p.wood1);
  c.rect(23, 13, 2, H - 14, p.wood2);
  c.hline(3, 25, W - 6, p.wood4);
  c.hline(3, 26, W - 6, p.wood2);
  c.rect(3, H - 4, W - 6, 3, p.wood2);
  floorShadow(c, 0, H - 1, W, p);
  books(c, p, 4, 22, 25, 11, r);
  books(c, p, 26, 44, 25, 11, r);
  books(c, p, 4, 22, H - 4, 10, r);
  c.rect(27, 28, 16, 8, p.terra);
  c.hline(27, 28, 16, p.clay);
  c.dither(27, 30, 16, 6, p.terraDim);
  // items on top: stack of books + candle
  c.rect(4, 6, 14, 4, p.dusk1);
  c.hline(4, 6, 14, p.lilac);
  c.rect(5, 3, 12, 3, p.rust);
  c.hline(5, 3, 12, p.clay);
  const cd = candle(p, W, H, 36, 5);
  c.blit(cd.base, 0, 0);
  return {
    w: W, h: H, base: c,
    anims: [{ kind: 'frames', frames: cd.frames, sequence: [0, 1, 0, 2, 0, 0, 1, 2], duration: 2.4 }],
    lights: [{ x: 37, y: 2, r: 24, color: 'amber', strength: 0.28, flicker: true }],
  };
}

export const bookshelf: ObjectDef = {
  type: 'bookshelf',
  name: { en: 'Bookshelf', fr: 'Étagère' },
  label: { en: 'Links', fr: 'Liens' },
  category: 'links',
  layer: 'floor',
  variants: [
    { id: 'tall', name: { en: 'Tall bookcase', fr: 'Grande bibliothèque' } },
    { id: 'low', name: { en: 'Low shelf', fr: 'Étagère basse' } },
  ],
  draw({ p, variant, seed }) {
    return variant === 'low' ? lowShelf(p, seed) : tallShelf(p, seed);
  },
};

// ───────────────────────────── Arcade cabinet (Room+) ─────────────────────────────

function arcade(p: Palette, variant: string): ObjectArt {
  const W = 28, H = 62;
  const c = new PixelCanvas(W, H);
  const body = variant === 'cyan' ? p.fab0 : p.night3;
  const side = variant === 'cyan' ? p.cyanDim : p.pinkDim;
  const accent = variant === 'cyan' ? p.cyan : p.pink;
  // cabinet silhouette
  c.rect(2, 0, 24, 12, body); // marquee box
  c.rect(1, 12, 26, 26, body); // screen box
  c.rect(0, 38, 28, 6, body); // control panel overhang
  c.rect(2, 44, 24, H - 45, body);
  c.vline(1, 12, 26, side).vline(26, 12, 26, side);
  c.vline(2, 0, 12, side).vline(25, 0, 12, side);
  c.vline(2, 44, H - 45, side).vline(25, 44, H - 45, side);
  // marquee
  c.rect(4, 2, 20, 8, p.void);
  const label = 'PLAY';
  c.rect(5, 3, 18, 6, mix(accent, p.void, 0.6));
  const marquee = new PixelCanvas(W, H);
  marquee.rect(5, 3, 18, 6, mix(accent, p.void, 0.25));
  drawText(marquee, label, 4 + Math.floor((20 - textWidth(label)) / 2), 3, p.cream);
  // screen
  c.rect(4, 14, 20, 20, p.steel0);
  c.rect(5, 15, 18, 17, p.screen0);
  const game = [0, 1, 2, 3].map((f) => {
    const g = new PixelCanvas(W, H);
    // invaders marching
    for (let i = 0; i < 4; i++) {
      const ix = 6 + i * 4 + (f % 2 ? 1 : 0);
      g.sprite(f % 2 ? ['#.#', '.#.'] : ['.#.', '#.#'], ix, 17 + (f > 1 ? 1 : 0), { '#': i % 2 ? p.pink : p.cyan });
    }
    // ship + shot
    const sx = 10 + (f === 1 ? 2 : f === 2 ? 4 : f === 3 ? 2 : 0);
    g.sprite(['.#.', '###'], sx, 29, { '#': p.gold });
    g.vline(sx + 1, 23 + (f % 2) * 2, 2, p.cream);
    return g;
  });
  // controls
  c.hline(0, 38, 28, mix(body, p.cream, 0.2));
  c.rect(5, 36, 1, 3, p.steel3);
  c.rect(4, 35, 3, 2, p.red);
  c.disc(15, 40, 1, p.pink).disc(20, 40, 1, p.cyan);
  // coin door
  c.rect(9, 48, 10, 10, mix(body, p.void, 0.4));
  c.rect(11, 50, 2, 3, p.orange).rect(15, 50, 2, 3, p.orange);
  c.hline(2, H - 2, 24, p.void);
  floorShadow(c, 1, H - 1, 26, p);
  return {
    w: W, h: H, base: c,
    anims: [
      { kind: 'frames', frames: game, duration: 2 },
      { kind: 'breathe', canvas: marquee, duration: 3, min: 0.7, max: 1 },
    ] as Anim[],
    lights: [
      { x: 14, y: 22, r: 30, color: 'screen3', strength: 0.16 },
      { x: 14, y: 5, r: 22, color: variant === 'cyan' ? 'cyan' : 'pink', strength: 0.14 },
    ] as Light[],
  };
}

export const arcadeDef: ObjectDef = {
  type: 'arcade',
  name: { en: 'Arcade cabinet', fr: "Borne d'arcade" },
  label: { en: 'Games & links', fr: 'Jeux & liens' },
  category: 'links',
  layer: 'floor',
  premium: true,
  variants: [
    { id: 'pink', name: { en: 'Sunset', fr: 'Coucher de soleil' } },
    { id: 'cyan', name: { en: 'Ocean', fr: 'Océan' } },
  ],
  draw({ p, variant }) {
    return arcade(p, variant);
  },
};

// ───────────────────────────── Aquarium (Room+) ─────────────────────────────

function aquarium(p: Palette): ObjectArt {
  const W = 42, H = 44;
  const c = new PixelCanvas(W, H);
  // stand
  bevel(c, 2, 26, 38, 17, p.wood2, p.wood3, p.wood1);
  c.box(5, 29, 15, 11, p.wood1).box(22, 29, 15, 11, p.wood1);
  c.px(18, 34, p.steel3).px(23, 34, p.steel3);
  floorShadow(c, 1, H - 1, 40, p);
  // tank
  c.rect(3, 4, 36, 22, p.steel1);
  c.rect(4, 5, 34, 20, p.screen1);
  for (let y = 5; y < 25; y++) c.dither(4, y, 34, 1, mix(p.screen1, p.screen0, Math.max(0, (y - 5) / 20)), y);
  c.rect(4, 5, 34, 2, mix(p.screen2, p.cream, 0.2)); // lit surface
  // gravel + plants + rock
  c.rect(4, 22, 34, 3, p.terra);
  c.dither(4, 22, 34, 3, p.paperShade);
  for (const [x, h] of [[7, 12], [10, 8], [32, 14], [35, 9]] as const)
    for (let k = 0; k < h; k++) c.px(x + (k % 4 < 2 ? 0 : 1), 22 - k, k % 3 ? p.leaf3 : p.leaf4);
  c.ellipse(24, 21, 4, 2, p.steel2);
  c.hline(22, 19, 4, p.steel3);
  // lid with light
  c.rect(2, 2, 38, 3, p.steel0);
  c.hline(2, 2, 38, p.steel2);
  // glass glare
  c.vline(36, 7, 12, withAlpha(p.mist, 0.25));
  const fish = (f: number) => {
    const g = new PixelCanvas(W, H);
    const fx = 8 + f * 4;
    g.sprite(['.oo.o', 'oooo.', '.oo.o'], fx, 10 + (f % 2), { o: p.orange });
    g.px(fx + 1, 10 + (f % 2), p.void);
    const gx = 30 - f * 3;
    g.sprite(['c.cc.', '.cccc', 'c.cc.'], gx, 15 - (f % 2), { c: p.cyan });
    g.px(gx + 3, 15 - (f % 2), p.void);
    return g;
  };
  const bubbles = new PixelCanvas(W, H);
  bubbles.px(26, 18, withAlpha(p.mist, 0.8)).px(27, 15, withAlpha(p.mist, 0.6)).px(26, 12, withAlpha(p.mist, 0.5));
  return {
    w: W, h: H, base: c,
    anims: [
      { kind: 'frames', frames: [fish(0), fish(1), fish(2), fish(3), fish(4)], sequence: [0, 1, 2, 3, 4, 3, 2, 1], duration: 9 },
      { kind: 'rise', canvas: bubbles, duration: 3.5, dy: -6 },
    ],
    lights: [{ x: 21, y: 12, r: 36, color: 'screen3', strength: 0.18 }],
  };
}

export const aquariumDef: ObjectDef = {
  type: 'aquarium',
  name: { en: 'Aquarium', fr: 'Aquarium' },
  label: { en: 'Aquarium', fr: 'Aquarium' },
  category: 'decor',
  layer: 'floor',
  premium: true,
  variants: [{ id: 'tropical', name: { en: 'Tropical', fr: 'Tropical' } }],
  draw({ p }) {
    return aquarium(p);
  },
};
