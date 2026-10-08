import { rng } from '../../pixel/canvas';
import type { Palette } from '../../pixel/palette';
import type { Anim, Light, ObjectDef } from '../types';
import { PixelCanvas, bevel, floorShadow, mix, steam } from './helpers';

const W = 86;
const H = 62;
const TOP = 32; // desk surface

function drawDesk(c: PixelCanvas, p: Palette) {
  // top
  c.hline(0, TOP, W, p.wood4);
  c.rect(0, TOP + 1, W, 2, p.wood3);
  c.hline(0, TOP + 3, W, p.wood2);
  c.hline(2, TOP + 4, W - 4, p.wood0);
  c.px(0, TOP + 3, p.wood1).px(W - 1, TOP + 3, p.wood1);
  // left leg
  bevel(c, 3, TOP + 4, 4, H - TOP - 5, p.wood2, p.wood3, p.wood1);
  // crossbar + under-desk shadow
  c.dither(7, TOP + 5, 49, 2, p.wood0);
  c.rect(7, H - 12, 49, 2, p.wood1);
  c.hline(7, H - 12, 49, p.wood2);
  // drawer unit
  bevel(c, 56, TOP + 4, 27, H - TOP - 5, p.wood2, p.wood3, p.wood1);
  for (let i = 0; i < 3; i++) {
    const y = TOP + 6 + i * 7;
    c.box(58, y, 23, 6, p.wood1);
    c.hline(59, y + 1, 21, p.wood3);
    c.rect(68, y + 3, 3, 1, p.steel3);
    c.px(68, y + 3, p.steel4);
  }
  floorShadow(c, 1, H - 1, W - 2, p);
}

function drawMug(c: PixelCanvas, p: Palette, x: number, y: number) {
  // y = top of mug; sits on the desk surface
  c.rect(x, y, 5, 6, p.clay);
  c.vline(x, y, 6, p.orange);
  c.vline(x + 4, y + 1, 5, p.rust);
  c.hline(x, y, 5, p.terraDim);
  c.hline(x + 1, y, 3, p.ember); // coffee
  c.px(x + 5, y + 1, p.rust).px(x + 6, y + 2, p.rust).px(x + 6, y + 3, p.rust).px(x + 5, y + 4, p.rust);
}

function drawBooksStack(c: PixelCanvas, p: Palette, x: number, y: number) {
  // y = surface
  c.rect(x, y - 3, 16, 3, p.fab1);
  c.hline(x, y - 3, 16, p.fab2);
  c.vline(x + 15, y - 3, 3, p.fab0);
  c.hline(x + 1, y - 2, 13, p.paper);
  c.rect(x + 2, y - 6, 13, 3, p.rust);
  c.hline(x + 2, y - 6, 13, p.clay);
  c.hline(x + 3, y - 5, 10, p.paperShade);
  c.rect(x + 1, y - 8, 11, 2, p.leaf2);
  c.hline(x + 1, y - 8, 11, p.leaf3);
  // succulent on top
  c.rect(x + 4, y - 12, 5, 4, p.terra);
  c.hline(x + 4, y - 12, 5, p.clay);
  c.vline(x + 8, y - 11, 3, p.terraDim);
  c.sprite(['.#.#.', '#####', '.###.'], x + 4, y - 15, { '#': p.leaf3 });
  c.px(x + 6, y - 15, p.leaf4).px(x + 5, y - 14, p.leaf4);
}

function codeScreen(p: Palette, w: number, h: number, seed: number) {
  // Returns base screen + frames (lines appearing, blinking cursor)
  const r = rng(seed);
  const base = new PixelCanvas(w, h);
  base.rect(0, 0, w, h, p.screen0);
  for (let y = 1; y < h; y += 2) base.dither(0, y, w, 1, p.screen1 + '55');
  const lines: { y: number; x: number; parts: [number, string][] }[] = [];
  for (let y = 2; y < h - 2; y += 2) {
    const indent = [1, 1, 3, 3, 5][Math.floor(r() * 5)];
    const parts: [number, string][] = [];
    let len = 0;
    const max = w - indent - 3;
    while (len < max * (0.4 + r() * 0.5)) {
      const l = 2 + Math.floor(r() * 5);
      const col = r() < 0.15 ? p.pink : r() < 0.35 ? p.gold : r() < 0.6 ? p.screen3 : p.screen2;
      parts.push([l, col]);
      len += l + 1;
    }
    lines.push({ y, x: indent, parts });
  }
  const drawLine = (c: PixelCanvas, i: number) => {
    const L = lines[i];
    let x = L.x;
    for (const [l, col] of L.parts) {
      if (x + l >= w - 1) break;
      c.hline(x, L.y, l, col);
      x += l + 1;
    }
    return x;
  };
  const shown = lines.length - 2;
  let endX = 1;
  for (let i = 0; i < shown; i++) endX = drawLine(base, i);
  // glare
  base.px(1, 1, p.mist + '88').px(2, 1, p.mist + '44').px(1, 2, p.mist + '44');

  const typing1 = new PixelCanvas(w, h);
  drawLine(typing1, shown);
  const typing2 = new PixelCanvas(w, h);
  drawLine(typing2, shown);
  drawLine(typing2, shown + 1);
  const cursorA = new PixelCanvas(w, h);
  cursorA.rect(Math.min(endX, w - 3), lines[shown - 1].y - 1, 2, 2, p.screen3);
  const cursorB = new PixelCanvas(w, h);
  const anims: Anim[] = [
    // cursor blinks, then two more lines are "typed", then it resets
    { kind: 'frames', frames: [cursorA, cursorB], duration: 1.2 },
    { kind: 'frames', frames: [new PixelCanvas(w, h), typing1, typing2], sequence: [0, 0, 0, 1, 1, 2, 2, 2], duration: 12 },
  ];
  return { base, anims };
}

function offset(anims: Anim[], x: number, y: number, w: number, h: number): Anim[] {
  // Anim canvases are drawn in object space; re-home the screen-local ones.
  return anims.map((a) => {
    const move = (src: PixelCanvas) => new PixelCanvas(w, h).blit(src, x, y);
    if (a.kind === 'frames') return { ...a, frames: a.frames.map(move) };
    if (a.kind === 'breathe' || a.kind === 'rise') return { ...a, canvas: move(a.canvas) };
    return a;
  });
}

function crt(p: Palette, seed: number) {
  const c = new PixelCanvas(W, H);
  drawDesk(c, p);
  const body = mix(p.paperShade, p.night4, 0.5);
  const light = mix(p.paper, p.night4, 0.42);
  const dark = mix(p.paperShade, p.night2, 0.62);
  // monitor
  c.rect(12, 3, 35, 27, body);
  c.hline(12, 3, 35, light).vline(12, 3, 27, light);
  c.vline(46, 4, 26, dark).hline(13, 29, 34, dark);
  c.rect(15, 26, 29, 1, dark); // chin line
  c.px(42, 27, p.cyan).px(41, 27, mix(body, p.cyan, 0.4));
  c.hline(16, 27, 6, dark);
  // bezel
  c.box(15, 5, 29, 21, dark);
  // stand
  c.rect(24, 30, 11, 1, dark);
  c.rect(21, 31, 17, 1, body);
  const scr = codeScreen(p, 27, 19, seed);
  c.blit(scr.base, 16, 6);
  // keyboard
  c.rect(15, 29, 26, 3, p.steel1);
  c.hline(15, 29, 26, p.steel3);
  for (let x = 16; x < 40; x += 2) c.px(x, 30, p.steel2);
  c.hline(15, 31, 26, p.steel0);
  // mouse
  c.rect(43, 30, 3, 2, p.steel2);
  c.px(43, 30, p.steel3);
  drawMug(c, p, 49, TOP - 6);
  drawBooksStack(c, p, 63, TOP);
  return {
    c,
    anims: [...offset(scr.anims, 16, 6, W, H), ...steam(p).map((s) => ({ ...s, canvas: new PixelCanvas(W, H).blit(s.canvas, 48, TOP - 17) }))],
    lights: [
      { x: 29, y: 15, r: 34, color: 'screen3', strength: 0.16 },
    ] as Light[],
  };
}

function laptop(p: Palette, seed: number) {
  const c = new PixelCanvas(W, H);
  drawDesk(c, p);
  // lid
  c.rect(16, 12, 30, 19, p.steel1);
  c.hline(16, 12, 30, p.steel2);
  c.vline(16, 12, 19, p.steel2);
  const scr = codeScreen(p, 26, 15, seed);
  c.blit(scr.base, 18, 14);
  // base
  c.rect(13, 30, 36, 2, p.steel2);
  c.hline(13, 30, 36, p.steel3);
  c.hline(14, 31, 34, p.steel1);
  c.rect(27, 30, 8, 1, p.steel4);
  // stickers on desk: notebook + pen
  c.rect(1, 29, 10, 3, p.paper);
  c.hline(1, 29, 10, p.cream);
  c.hline(2, 30, 7, p.paperShade);
  c.line(3, 28, 9, 27, p.pinkDim);
  drawMug(c, p, 51, TOP - 6);
  drawBooksStack(c, p, 63, TOP);
  return {
    c,
    anims: [...offset(scr.anims, 18, 14, W, H), ...steam(p).map((s) => ({ ...s, canvas: new PixelCanvas(W, H).blit(s.canvas, 50, TOP - 17) }))],
    lights: [{ x: 31, y: 20, r: 30, color: 'screen3', strength: 0.15 }] as Light[],
  };
}

function battlestation(p: Palette, seed: number) {
  const c = new PixelCanvas(W, H);
  drawDesk(c, p);
  // two monitors
  for (const [x, s] of [[4, seed], [40, seed + 1]] as const) {
    c.rect(x, 6, 34, 22, p.steel0);
    c.box(x, 6, 34, 22, p.steel1);
    c.hline(x, 6, 34, p.steel2);
    const scr = codeScreen(p, 30, 18, s);
    c.blit(scr.base, x + 2, 8);
    c.rect(x + 15, 28, 4, 3, p.steel1);
    c.rect(x + 11, 31, 12, 1, p.steel2);
  }
  // keyboard with RGB underglow
  c.rect(22, 29, 30, 3, p.steel0);
  c.hline(22, 29, 30, p.steel2);
  for (let x = 23; x < 51; x += 2) c.px(x, 30, p.steel1);
  // headphones on hook
  c.sprite(['.####.', '#....#', '#....#', '##..##', '##..##'], 76, 22, { '#': p.steel1 });
  c.px(77, 25, p.pinkDim).px(81, 25, p.pinkDim);
  const glow = new PixelCanvas(W, H);
  glow.hline(8, TOP + 5, 46, p.pink);
  glow.dither(8, TOP + 6, 46, 1, p.pinkDim);
  glow.hline(23, 31, 28, p.cyan + '88');
  const scr1 = codeScreen(p, 30, 18, seed + 7);
  return {
    c,
    anims: [
      ...offset(scr1.anims, 6, 8, W, H),
      { kind: 'breathe', canvas: glow, duration: 5, min: 0.45, max: 1 } as Anim,
    ],
    lights: [
      { x: 30, y: 16, r: 38, color: 'screen3', strength: 0.18 },
      { x: 30, y: TOP + 8, r: 26, color: 'pink', strength: 0.14 },
    ] as Light[],
  };
}

export const computer: ObjectDef = {
  type: 'computer',
  name: { en: 'Desk & computer', fr: 'Bureau & ordinateur' },
  label: { en: 'Projects', fr: 'Projets' },
  category: 'projects',
  layer: 'floor',
  max: 1,
  variants: [
    { id: 'crt', name: { en: 'Retro CRT', fr: 'Écran cathodique' } },
    { id: 'laptop', name: { en: 'Laptop', fr: 'Portable' } },
    { id: 'battlestation', name: { en: 'Battlestation', fr: 'Setup double écran' }, premium: true },
  ],
  draw({ p, variant, seed }) {
    const r = variant === 'laptop' ? laptop(p, seed) : variant === 'battlestation' ? battlestation(p, seed) : crt(p, seed);
    return { w: W, h: H, base: r.c, anims: r.anims as Anim[], lights: r.lights };
  },
};

