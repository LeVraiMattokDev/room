import { rng, withAlpha } from '../../pixel/canvas';
import type { Palette } from '../../pixel/palette';
import type { Light, ObjectArt, ObjectDef } from '../types';
import { PixelCanvas, addOutline, floorShadow, mix, shadeVolume, stroke } from './helpers';

// ───────────────────────────── Lamp ─────────────────────────────

function floorLamp(p: Palette): ObjectArt {
  const W = 18, H = 68;
  const c = new PixelCanvas(W, H);
  // shade: trapezoid lit from inside
  for (let y = 0; y < 14; y++) {
    const half = 4 + Math.floor(y / 3);
    const x0 = 9 - half, x1 = 9 + half;
    for (let x = x0; x < x1; x++) {
      const edge = x === x0 || x === x1 - 1;
      const t = (x - x0) / (x1 - x0);
      let col = t < 0.25 ? p.amber : t > 0.72 ? p.orange : p.gold;
      if (edge) col = t < 0.5 ? p.orange : p.clay;
      c.px(x, y, col);
    }
  }
  c.hline(5, 0, 8, p.clay);
  c.hline(1, 13, 16, p.glow);
  c.hline(1, 14, 16, p.cream);
  // seams on the fabric
  c.vline(7, 2, 10, mix(p.gold, p.amber, 0.6));
  c.vline(11, 2, 10, mix(p.gold, p.orange, 0.5));
  // bulb glimpse + pole
  c.rect(7, 15, 4, 2, p.cream);
  c.rect(8, 17, 2, H - 21, p.steel2);
  c.vline(8, 17, H - 21, p.steel3);
  c.rect(7, 40, 4, 2, p.steel1); // knob
  // base
  c.rect(4, H - 4, 10, 2, p.steel1);
  c.hline(4, H - 4, 10, p.steel3);
  c.rect(3, H - 2, 12, 1, p.steel0);
  floorShadow(c, 2, H - 1, 14, p);
  // light pooling on the pole (warm)
  c.vline(9, 17, 10, p.amber);
  const glow = new PixelCanvas(W, H);
  glow.hline(2, 13, 14, p.cream);
  glow.rect(6, 15, 6, 2, p.cream);
  return {
    w: W,
    h: H,
    base: c,
    anims: [{ kind: 'breathe', canvas: glow, duration: 6, min: 0.6, max: 1 }],
    lights: [
      { x: 9, y: 14, r: 72, color: 'amber', strength: 0.32, flicker: true },
      { x: 9, y: 15, r: 22, color: 'glow', strength: 0.32, flicker: true },
    ],
  };
}

function deskLamp(p: Palette): ObjectArt {
  const W = 14, H = 16;
  const c = new PixelCanvas(W, H);
  // mushroom dome
  for (let y = 0; y < 7; y++) {
    const half = [3, 5, 6, 6, 7, 7, 7][y];
    for (let x = 7 - half; x < 7 + half; x++) {
      const t = (x - (7 - half)) / (2 * half);
      c.px(x, y, y === 6 ? p.cream : t < 0.3 ? p.gold : t > 0.7 ? p.orange : p.amber);
    }
  }
  c.hline(4, 0, 6, p.clay);
  c.px(4, 2, p.glow).px(3, 3, p.glow);
  c.rect(6, 7, 2, 6, p.steel2);
  c.vline(6, 7, 6, p.steel3);
  c.rect(3, 13, 8, 2, p.steel1);
  c.hline(3, 13, 8, p.steel3);
  c.hline(2, 15, 10, p.steel0);
  return {
    w: W, h: H, base: c,
    lights: [
      { x: 7, y: 6, r: 44, color: 'amber', strength: 0.3, flicker: true },
      { x: 7, y: 6, r: 12, color: 'glow', strength: 0.3 },
    ],
  };
}

function lavaLamp(p: Palette): ObjectArt {
  const W = 12, H = 28;
  const c = new PixelCanvas(W, H);
  // cap
  c.rect(4, 0, 4, 3, p.steel2);
  c.hline(4, 0, 4, p.steel3);
  // glass (tapered)
  const glass = (y: number) => {
    const t = (y - 3) / 16;
    const half = Math.round(2 + t * 2);
    return [6 - half, 6 + half] as const;
  };
  for (let y = 3; y < 19; y++) {
    const [x0, x1] = glass(y);
    for (let x = x0; x < x1; x++) c.px(x, y, x === x0 ? mix(p.pink, p.cream, 0.4) : p.pinkDim);
  }
  // base cone
  for (let y = 19; y < H - 1; y++) {
    const half = 4 - Math.floor((y - 19) / 3);
    c.hline(6 - Math.max(half, 2) - 1, y, (Math.max(half, 2) + 1) * 2, p.steel1);
  }
  c.hline(1, 19, 10, p.steel3);
  c.hline(2, H - 1, 8, p.steel0);
  // blobs: 4 frames rising
  const frames = [0, 1, 2, 3].map((f) => {
    const b = new PixelCanvas(W, H);
    const blobs = [
      { y: 16 - f * 3, r: 1 },
      { y: 9 + ((f * 2) % 6), r: 1 },
      { y: 5 + f, r: 0 },
    ];
    for (const bl of blobs) {
      if (bl.y < 4 || bl.y > 17) continue;
      const [x0, x1] = glass(bl.y);
      const cx = Math.floor((x0 + x1) / 2) - (f % 2);
      b.rect(cx - bl.r, bl.y - bl.r, bl.r * 2 + 2, bl.r * 2 + 1, p.pink);
      b.px(cx - bl.r, bl.y - bl.r, p.cream);
    }
    b.hline(glass(17)[0], 17, glass(17)[1] - glass(17)[0], p.pink);
    return b;
  });
  return {
    w: W, h: H, base: c,
    anims: [{ kind: 'frames', frames, duration: 4.8 }],
    lights: [{ x: 6, y: 11, r: 30, color: 'pink', strength: 0.22 }],
  };
}

export const lamp: ObjectDef = {
  type: 'lamp',
  name: { en: 'Lamp', fr: 'Lampe' },
  label: { en: 'Lamp', fr: 'Lampe' },
  category: 'decor',
  layer: 'floor',
  variants: [
    { id: 'floor', name: { en: 'Floor lamp', fr: 'Lampadaire' } },
    { id: 'desk', name: { en: 'Mushroom lamp', fr: 'Lampe champignon' } },
    { id: 'lava', name: { en: 'Lava lamp', fr: 'Lampe à lave' }, premium: true },
  ],
  draw({ p, variant }) {
    return variant === 'desk' ? deskLamp(p) : variant === 'lava' ? lavaLamp(p) : floorLamp(p);
  },
};

// ───────────────────────────── Plants ─────────────────────────────

function pot(c: PixelCanvas, p: Palette, x: number, y: number, w: number, h: number) {
  c.rect(x - 1, y, w + 2, 2, p.terra);
  c.hline(x - 1, y, w + 2, p.clay);
  for (let j = 2; j < h; j++) {
    const inset = Math.floor(j / 4);
    c.hline(x + inset, y + j, w - inset * 2, p.terraDim);
    c.px(x + inset, y + j, p.terra);
    c.px(x + inset + 1, y + j, p.terra);
  }
  c.dither(x + 1, y + 2, w - 2, 1, p.ember);
}

/** A monstera leaf: heart-ish, pointed toward `dir`, with splits cut from the edge toward the midrib. */
function leaf(c: PixelCanvas, p: Palette, cx: number, cy: number, rx: number, ry: number, holes: boolean, dir: number) {
  for (let y = -ry; y <= ry; y++)
    for (let x = -rx; x <= rx; x++) {
      // taper toward the tip: the far side narrows faster
      const along = (x * dir + rx) / (2 * rx); // 0 at the stem side, 1 at the tip
      const half = ry * Math.sin(Math.PI * Math.min(1, along * 0.95 + 0.05)) + 0.4;
      if (Math.abs(y) > half) continue;
      const top = y < 0;
      c.px(cx + x, cy + y, top ? p.leaf3 : p.leaf2);
    }
  // light rim on the top edge
  for (let x = -rx; x <= rx; x++)
    for (let y = -ry; y <= 0; y++) {
      const col = c.get(cx + x, cy + y);
      if ((col === p.leaf3 || col === p.leaf2) && !c.get(cx + x, cy + y - 1)) {
        c.px(cx + x, cy + y, p.leaf4);
        break;
      }
    }
  // midrib
  for (let x = -rx + 1; x < rx; x++) c.px(cx + x, cy, p.leaf1);
  if (holes) {
    // two splits from the lower edge, one from the upper edge
    for (const [sx, sy, dy] of [[-1, ry, -1], [2 * dir, ry, -1], [1 * dir, -ry, 1]] as const) {
      for (let k = 0; k < ry; k++) c.px(cx + sx, cy + sy + dy * k, null);
    }
  }
}

function monstera(p: Palette, seed: number): ObjectArt {
  const W = 32, H = 42;
  const r = rng(seed);
  const stems: [number, number, number, number, number][] = [
    // centre x, centre y, rx, ry, dir
    [8, 12, 7, 4, -1],
    [24, 9, 7, 4, 1],
    [14, 4, 6, 3, -1],
    [25, 20, 6, 3, 1],
    [6, 22, 6, 3, -1],
    [18, 14, 5, 3, 1],
  ];
  const holes = stems.map(() => r() < 0.7);
  const drawPlant = (sway: number) => {
    const c = new PixelCanvas(W, H);
    for (const [x, y, rx, , d] of stems) c.line(16, 30, x - d * Math.floor(rx / 2), y + 1, p.leaf1);
    stems.forEach(([x, y, rx, ry, d], i) => leaf(c, p, x + (i < 2 ? sway * d : 0), y, rx, ry, holes[i], d));
    addOutline(c, p.leaf0);
    return c;
  };
  const c = drawPlant(0);
  pot(c, p, 10, 30, 12, 11);
  floorShadow(c, 9, H - 1, 14, p);
  const swayed = drawPlant(1);
  // only keep the swaying leaves' difference so the frame overlays cleanly
  const b = new PixelCanvas(W, H);
  for (let y = 0; y < 30; y++) for (let x = 0; x < W; x++) if (swayed.get(x, y) !== c.get(x, y)) b.px(x, y, swayed.get(x, y) ?? null);
  return { w: W, h: H, base: c, anims: [{ kind: 'frames', frames: [new PixelCanvas(W, H), b], sequence: [0, 0, 1, 1, 0, 0, 0], duration: 9 }] };
}

function snakePlant(p: Palette): ObjectArt {
  const W = 16, H = 34;
  const c = new PixelCanvas(W, H);
  const blades: [number, number, number][] = [
    [3, 8, 2], [6, 2, 2], [9, 5, 2], [12, 10, 2], [7, 12, 1],
  ];
  for (const [x, top, w] of blades) {
    for (let y = top; y < 24; y++) {
      const t = (y - top) / (24 - top);
      const bw = Math.max(1, Math.round(w * (0.6 + t)));
      c.hline(x - Math.floor(bw / 2), y, bw + 1, p.leaf2);
      if ((y + x) % 4 === 0) c.px(x, y, p.leaf4);
      c.px(x - Math.floor(bw / 2), y, p.leaf3);
    }
    c.px(x, top - 1, p.leaf3);
  }
  // yellow-ish margins
  for (let y = 4; y < 24; y += 3) c.px(7, y, mix(p.leaf4, p.gold, 0.4));
  pot(c, p, 3, 23, 10, 10);
  // pot is a different colour: cream ceramic
  c.recolor(p.terra, p.paperShade).recolor(p.clay, p.paper).recolor(p.terraDim, mix(p.paperShade, p.night3, 0.4));
  floorShadow(c, 2, H - 1, 12, p);
  return { w: W, h: H, base: c };
}

function succulent(p: Palette): ObjectArt {
  const W = 11, H = 10;
  const c = new PixelCanvas(W, H);
  c.sprite(
    ['...a.a.a...', '..aabbbaa..', '.abbcbcbba.', 'abbcbbbcbba', '.abbbbbbba.'],
    0, 0, { a: p.leaf4, b: p.leaf3, c: p.leaf2 },
  );
  c.px(5, 0, mix(p.pink, p.leaf4, 0.3));
  pot(c, p, 2, 5, 7, 5);
  return { w: W, h: H, base: c };
}

export const plant: ObjectDef = {
  type: 'plant',
  name: { en: 'Plant', fr: 'Plante' },
  label: { en: 'Plant', fr: 'Plante' },
  category: 'decor',
  layer: 'floor',
  variants: [
    { id: 'monstera', name: { en: 'Monstera', fr: 'Monstera' } },
    { id: 'snake', name: { en: 'Snake plant', fr: 'Sansevieria' } },
    { id: 'succulent', name: { en: 'Succulent', fr: 'Succulente' } },
  ],
  draw({ p, variant, seed }) {
    return variant === 'snake' ? snakePlant(p) : variant === 'succulent' ? succulent(p) : monstera(p, seed);
  },
};

function hangingPlant(p: Palette): ObjectArt {
  const W = 22, H = 40;
  const c = new PixelCanvas(W, H);
  // hook + macramé
  c.px(11, 0, p.steel3);
  c.line(11, 1, 5, 14, p.paperShade);
  c.line(11, 1, 17, 14, p.paperShade);
  c.line(11, 1, 11, 14, p.paperShade);
  c.px(11, 7, p.paper).px(8, 8, p.paper).px(14, 8, p.paper);
  // bowl
  for (let y = 14; y < 20; y++) {
    const inset = Math.floor((y - 14) / 2);
    c.hline(5 + inset, y, 13 - inset * 2, y === 14 ? p.paper : p.paperShade);
    c.px(5 + inset, y, p.paper);
  }
  // trailing vines
  const vines: [number, number][][] = [
    [[6, 15], [4, 22], [5, 30], [3, 37]],
    [[10, 18], [9, 26], [10, 32]],
    [[16, 15], [18, 22], [17, 29], [19, 34]],
  ];
  for (const v of vines) {
    for (let i = 0; i < v.length - 1; i++) c.line(v[i][0], v[i][1], v[i + 1][0], v[i + 1][1], p.leaf1);
    for (const [x, y] of v.slice(1)) c.sprite(['.a.', 'aba', '.a.'], x - 1, y - 1, { a: p.leaf3, b: p.leaf4 });
  }
  c.sprite(['.aa.aa.', 'abbabba', '.aaaaa.'], 7, 11, { a: p.leaf3, b: p.leaf4 });
  return { w: W, h: H, base: c };
}

export const hangingPlantDef: ObjectDef = {
  type: 'hanging-plant',
  name: { en: 'Hanging plant', fr: 'Plante suspendue' },
  label: { en: 'Plant', fr: 'Plante' },
  category: 'decor',
  layer: 'wall',
  variants: [{ id: 'pothos', name: { en: 'Pothos', fr: 'Pothos' } }],
  draw({ p }) {
    return hangingPlant(p);
  },
};

// ───────────────────────────── Cat ─────────────────────────────

interface CatColours { o: string; b: string; d: string; h: string; chest?: string; eye: string }

function catColours(p: Palette, v: string): CatColours {
  if (v === 'orange') return { o: p.ember, b: p.orange, d: p.clay, h: p.gold, chest: p.cream, eye: p.leaf4 };
  if (v === 'grey') return { o: p.night1, b: p.steel2, d: p.steel1, h: p.steel3, chest: p.steel4, eye: p.gold };
  if (v === 'white') return { o: p.night3, b: p.haze, d: p.lilac, h: p.mist, eye: p.cyan };
  return { o: p.void, b: p.night1, d: p.ink, h: p.night4, eye: p.gold };
}

function sittingCat(p: Palette, v: string): ObjectArt {
  const W = 22, H = 20;
  const k = catColours(p, v);
  const body = new PixelCanvas(W, H);
  // head
  body.ellipse(9, 6, 5, 4, k.b);
  // ears
  body.sprite(['#.........#', '##.......##', '###.....###'], 4, 0, { '#': k.b });
  // body + haunch
  body.ellipse(10, 14, 6, 5, k.b);
  body.rect(4, 16, 13, 3, k.b);
  shadeVolume(body, k.b, k.h, k.d, 12);
  if (k.chest) body.ellipse(9, 13, 2, 3, k.chest);
  // inner ears
  body.px(5, 1, p.pinkDim).px(13, 1, p.pinkDim).px(5, 2, p.pinkDim).px(13, 2, p.pinkDim);
  // paws
  body.rect(6, 18, 3, 1, k.h).rect(10, 18, 3, 1, k.h);
  body.px(9, 18, k.d);
  addOutline(body, k.o);
  // face
  body.px(9, 8, p.pinkDim);
  body.px(8, 9, k.d).px(10, 9, k.d);
  // whiskers
  body.px(2, 7, withAlpha(p.haze, 0.5)).px(16, 7, withAlpha(p.haze, 0.5));
  body.px(2, 9, withAlpha(p.haze, 0.4)).px(16, 9, withAlpha(p.haze, 0.4));
  floorShadow(body, 4, H - 1, 14, p);

  const eyesOpen = new PixelCanvas(W, H);
  eyesOpen.rect(6, 6, 2, 2, k.eye).rect(11, 6, 2, 2, k.eye);
  eyesOpen.px(7, 6, p.void).px(12, 6, p.void);
  eyesOpen.px(6, 6, withAlpha(p.cream, 0.9)).px(11, 6, withAlpha(p.cream, 0.9));
  const eyesShut = new PixelCanvas(W, H);
  eyesShut.hline(6, 7, 2, k.o).hline(11, 7, 2, k.o);

  const tail = (pts: [number, number][]) => {
    const t = new PixelCanvas(W, H);
    stroke(t, pts, k.b, 2);
    shadeVolume(t, k.b, k.h, k.d, 99);
    addOutline(t, k.o);
    // don't draw over the body
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (body.get(x, y) && body.get(x, y) !== k.o) t.px(x, y, null);
    return t;
  };
  const t0 = tail([[15, 17], [18, 16], [19, 13], [19, 10], [18, 8]]);
  const t1 = tail([[15, 17], [18, 16], [19, 13], [20, 10], [20, 7]]);
  const t2 = tail([[15, 17], [18, 16], [19, 13], [18, 10], [17, 8]]);

  return {
    w: W, h: H, base: body,
    anims: [
      { kind: 'frames', frames: [eyesOpen, eyesShut], sequence: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1], duration: 11 },
      { kind: 'frames', frames: [t0, t1, t2], sequence: [0, 0, 0, 1, 1, 0, 2, 2, 0, 0, 0, 0], duration: 7.5 },
    ],
  };
}

function sleepingCat(p: Palette, v: string): ObjectArt {
  const W = 26, H = 14;
  const k = catColours(p, v);
  const draw = (breath: number) => {
    const c = new PixelCanvas(W, H);
    c.ellipse(13, 9 - breath, 9, 4 + breath, k.b);
    c.rect(4, 10, 18, 3, k.b);
    // head tucked on the left
    c.ellipse(6, 8, 4, 3, k.b);
    c.sprite(['#...#', '##.##'], 3, 4, { '#': k.b });
    shadeVolume(c, k.b, k.h, k.d, 14);
    // tail wrapping the front
    stroke(c, [[21, 11], [16, 12], [9, 12]], k.d, 1);
    addOutline(c, k.o);
    c.hline(4, 8, 2, k.o).hline(8, 8, 1, k.o); // closed eyes
    c.px(4, 5, p.pinkDim).px(7, 5, p.pinkDim);
    return c;
  };
  const base = draw(0);
  floorShadow(base, 3, H - 1, 21, p);
  const inhale = draw(1);
  return {
    w: W, h: H, base,
    anims: [
      { kind: 'frames', frames: [new PixelCanvas(W, H), inhale], sequence: [0, 0, 1, 1], duration: 4.4 },
      { kind: 'rise', canvas: (() => { const z = new PixelCanvas(W, H); z.sprite(['##.', '.#.', '.##'], 9, 0, { '#': withAlpha(p.haze, 0.8) }); return z; })(), duration: 5, dy: -8 },
      { kind: 'rise', canvas: (() => { const z = new PixelCanvas(W, H); z.sprite(['##', '##'], 12, 0, { '#': withAlpha(p.haze, 0.5) }); return z; })(), duration: 5, dy: -8, delay: -2.5 },
    ],
  };
}

export const cat: ObjectDef = {
  type: 'cat',
  name: { en: 'Cat', fr: 'Chat' },
  label: { en: 'Cat', fr: 'Chat' },
  category: 'decor',
  layer: 'floor',
  variants: [
    { id: 'black', name: { en: 'Black cat', fr: 'Chat noir' } },
    { id: 'orange', name: { en: 'Orange cat', fr: 'Chat roux' } },
    { id: 'grey', name: { en: 'Grey cat', fr: 'Chat gris' } },
    { id: 'white-sleep', name: { en: 'Sleepy white cat', fr: 'Chat blanc endormi' } },
    { id: 'black-sleep', name: { en: 'Sleepy black cat', fr: 'Chat noir endormi' } },
  ],
  draw({ p, variant }) {
    if (variant.endsWith('-sleep')) return sleepingCat(p, variant.replace('-sleep', ''));
    return sittingCat(p, variant);
  },
};

// ───────────────────────────── Fairy lights ─────────────────────────────

function fairyLights(p: Palette, v: string): ObjectArt {
  const W = 110, H = 16;
  const c = new PixelCanvas(W, H);
  const sag = (x: number) => Math.round(2 + 9 * Math.sin((Math.PI * x) / (W - 1)));
  for (let x = 0; x < W; x++) c.px(x, sag(x), p.night5);
  c.rect(0, 0, 2, 3, p.steel2).rect(W - 2, 0, 2, 3, p.steel2);
  const colours = v === 'pastel' ? [p.pink, p.cyan, p.gold] : [p.gold, p.amber, p.glow];
  const groupA = new PixelCanvas(W, H);
  const groupB = new PixelCanvas(W, H);
  const lights: Light[] = [];
  let i = 0;
  for (let x = 5; x < W - 3; x += 7, i++) {
    const y = sag(x) + 1;
    const col = colours[i % colours.length];
    c.px(x, y, p.steel1); // socket
    c.rect(x, y + 1, 1, 2, mix(col, p.night2, 0.45));
    const g = i % 2 ? groupB : groupA;
    g.rect(x, y + 1, 1, 2, col);
    g.px(x - 1, y + 2, withAlpha(col, 0.35)).px(x + 1, y + 2, withAlpha(col, 0.35)).px(x, y + 3, withAlpha(col, 0.4));
    if (i % 4 === 1) lights.push({ x, y: y + 2, r: 16, color: v === 'pastel' ? 'pink' : 'amber', strength: 0.12 });
  }
  return {
    w: W, h: H, base: c,
    anims: [
      { kind: 'breathe', canvas: groupA, duration: 3.6, min: 0.35, max: 1 },
      { kind: 'breathe', canvas: groupB, duration: 3.6, min: 0.35, max: 1, delay: -1.8 },
    ],
    lights,
  };
}

export const fairy: ObjectDef = {
  type: 'fairy-lights',
  name: { en: 'String lights', fr: 'Guirlande lumineuse' },
  label: { en: 'Lights', fr: 'Guirlande' },
  category: 'decor',
  layer: 'wall',
  variants: [
    { id: 'warm', name: { en: 'Warm', fr: 'Chaude' } },
    { id: 'pastel', name: { en: 'Pastel', fr: 'Pastel' } },
  ],
  draw({ p, variant }) {
    return fairyLights(p, variant);
  },
};

// ───────────────────────────── Rug ─────────────────────────────

function rug(p: Palette, v: string): ObjectArt {
  const W = 90, H = 14;
  const c = new PixelCanvas(W, H);
  if (v === 'round') {
    c.ellipse(45, 7, 44, 6, p.fab0);
    c.ellipse(45, 7, 40, 5, p.rust);
    c.ellipse(45, 7, 34, 4, p.fab1);
    c.ellipse(45, 7, 26, 3, p.terraDim);
    c.ellipse(45, 7, 14, 1, p.fab2);
  } else {
    c.rect(2, 1, W - 4, H - 2, p.fab1);
    for (let y = 2; y < H - 2; y += 3) c.hline(4, y, W - 8, y % 2 ? p.rust : p.terraDim);
    c.box(3, 2, W - 6, H - 4, p.fab2);
    // fringe
    for (let x = 4; x < W - 4; x += 2) c.px(x, 0, p.paperShade).px(x, H - 1, p.paperShade);
  }
  // lamp-side darkening at the back edge
  c.dither(0, 0, W, 2, withAlpha(p.void, 0.35));
  return { w: W, h: H, base: c };
}

export const rugDef: ObjectDef = {
  type: 'rug',
  name: { en: 'Rug', fr: 'Tapis' },
  label: { en: 'Rug', fr: 'Tapis' },
  category: 'decor',
  layer: 'floor',
  ground: true,
  variants: [
    { id: 'round', name: { en: 'Round', fr: 'Rond' } },
    { id: 'stripes', name: { en: 'Kilim', fr: 'Kilim' } },
  ],
  draw({ p, variant }) {
    return rug(p, variant);
  },
};

