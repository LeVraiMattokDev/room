import { withAlpha } from '../../pixel/canvas';
import { drawText, fitText, textWidth } from '../../pixel/font';
import type { Palette } from '../../pixel/palette';
import { MICRO_H, MICRO_W, type AboutContent, type Photo } from '../content';
import type { ObjectArt, ObjectDef } from '../types';
import { PixelCanvas, mix } from './helpers';

// ───────────────────────────── photos ─────────────────────────────

/** Placeholder pictures for frames without a photo yet. */
function defaultPicture(c: PixelCanvas, p: Palette, x: number, y: number, w: number, h: number, i: number) {
  const k = i % 3;
  if (k === 0) {
    // night mountains + moon
    c.rect(x, y, w, h, p.sky2);
    c.rect(x, y + Math.floor(h * 0.55), w, h - Math.floor(h * 0.55), p.night4);
    for (let j = 0; j < w; j++) {
      const m = Math.round(h * 0.55 - Math.abs(((j * 2) % (w + 4)) - w / 2) * 0.45);
      c.vline(x + j, y + Math.max(1, m), h - Math.max(1, m), j % 5 === 0 ? p.night5 : p.night3);
    }
    c.disc(x + w - 4, y + 3, 1, p.moon);
  } else if (k === 1) {
    // sunset over the sea
    const hz = Math.floor(h * 0.55);
    for (let j = 0; j < hz; j++) c.hline(x, y + j, w, mix(p.pink, p.amber, j / hz));
    c.disc(x + Math.floor(w / 2), y + hz, Math.max(2, Math.floor(w / 5)), p.gold);
    c.rect(x, y + hz, w, h - hz, p.dusk1);
    for (let j = hz + 1; j < h; j += 2) c.hline(x + 2 + (j % 3), y + j, Math.floor(w / 3), p.amber);
  } else {
    // flowers / plant
    c.rect(x, y, w, h, p.cream);
    c.rect(x, y + h - 3, w, 3, p.paperShade);
    c.vline(x + Math.floor(w / 2), y + 3, h - 5, p.leaf3);
    c.disc(x + Math.floor(w / 2), y + 3, 2, p.pink);
    c.px(x + Math.floor(w / 2), y + 3, p.gold);
    c.px(x + Math.floor(w / 2) - 2, y + 6, p.leaf4).px(x + Math.floor(w / 2) + 1, y + 8, p.leaf4);
  }
}

/** Draw a photo's micro thumbnail (cover-cropped, nearest neighbour, night-tinted). */
function drawPhoto(c: PixelCanvas, p: Palette, x: number, y: number, w: number, h: number, photo: Photo | undefined, i: number) {
  if (!photo?.micro) return defaultPicture(c, p, x, y, w, h, i);
  const scale = Math.max(w / MICRO_W, h / MICRO_H);
  const ox = (MICRO_W * scale - w) / 2;
  const oy = (MICRO_H * scale - h) / 2;
  for (let ty = 0; ty < h; ty++)
    for (let tx = 0; tx < w; tx++) {
      const sx = Math.min(MICRO_W - 1, Math.floor((tx + ox) / scale));
      const sy = Math.min(MICRO_H - 1, Math.floor((ty + oy) / scale));
      c.px(x + tx, y + ty, mix(photo.micro[sy * MICRO_W + sx], p.night2, 0.2));
    }
}

function photosOf(content: unknown): Photo[] {
  const c = content as { photos?: Photo[] } | undefined;
  return Array.isArray(c?.photos) ? c!.photos : [];
}

function polaroids(p: Palette, photos: Photo[]): ObjectArt {
  const W = 62, H = 30;
  const c = new PixelCanvas(W, H);
  const sag = (x: number) => Math.round(2 + 3 * Math.sin((Math.PI * x) / (W - 1)));
  for (let x = 0; x < W; x++) c.px(x, sag(x), p.paperShade);
  c.rect(0, 1, 2, 3, p.steel2).rect(W - 2, 1, 2, 3, p.steel2);
  [4, 24, 44].forEach((x, i) => {
    const y = sag(x + 7) + 2 + (i === 1 ? 1 : 0);
    // shadow on the wall
    c.rect(x + 1, y + 1, 14, 18, withAlpha(p.void, 0.4));
    c.rect(x, y, 14, 18, p.paper);
    c.hline(x, y, 14, p.cream);
    c.vline(x + 13, y + 1, 17, p.paperShade);
    c.hline(x + 1, y + 17, 13, p.paperShade);
    drawPhoto(c, p, x + 1, y + 1, 12, 11, photos[i], i);
    // little handwritten scribble
    c.hline(x + 3, y + 14, 5, withAlpha(p.night4, 0.7));
    // peg
    c.rect(x + 6, y - 2, 2, 4, p.wood4);
    c.px(x + 6, y - 2, p.wood3);
  });
  return { w: W, h: H, base: c };
}

function gallery(p: Palette, photos: Photo[]): ObjectArt {
  const W = 48, H = 32;
  const c = new PixelCanvas(W, H);
  const frame = (x: number, y: number, w: number, h: number, col: string, hi: string, mat: boolean, i: number) => {
    c.rect(x + 1, y + 1, w, h, withAlpha(p.void, 0.45));
    c.rect(x, y, w, h, col);
    c.hline(x, y, w, hi).vline(x, y, h, hi);
    const inset = mat ? 4 : 2;
    if (mat) c.rect(x + 2, y + 2, w - 4, h - 4, p.paper);
    drawPhoto(c, p, x + inset, y + inset, w - inset * 2, h - inset * 2, photos[i], i);
  };
  frame(0, 2, 28, 24, p.wood1, p.wood3, true, 0);
  frame(31, 0, 16, 14, p.gold, p.glow, false, 1);
  frame(31, 17, 16, 14, p.steel1, p.steel3, false, 2);
  return { w: W, h: H, base: c };
}

function single(p: Palette, photos: Photo[]): ObjectArt {
  const W = 40, H = 30;
  const c = new PixelCanvas(W, H);
  c.rect(1, 1, W - 1, H - 1, withAlpha(p.void, 0.45));
  c.rect(0, 0, W - 1, H - 1, p.ink);
  c.hline(0, 0, W - 1, p.night4).vline(0, 0, H - 1, p.night4);
  c.rect(2, 2, W - 5, H - 5, p.cream);
  drawPhoto(c, p, 5, 5, W - 11, H - 11, photos[0], 0);
  return { w: W, h: H, base: c };
}

export const frames: ObjectDef = {
  type: 'frames',
  name: { en: 'Photos', fr: 'Photos' },
  label: { en: 'Photos', fr: 'Photos' },
  category: 'photos',
  layer: 'wall',
  artUsesContent: true,
  variants: [
    { id: 'polaroids', name: { en: 'Polaroid string', fr: 'Fil de polaroids' } },
    { id: 'gallery', name: { en: 'Gallery wall', fr: 'Mur de cadres' } },
    { id: 'single', name: { en: 'Big frame', fr: 'Grand cadre' } },
  ],
  draw({ p, variant, content }) {
    const ph = photosOf(content);
    return variant === 'gallery' ? gallery(p, ph) : variant === 'single' ? single(p, ph) : polaroids(p, ph);
  },
};

// ───────────────────────────── poster ─────────────────────────────

function posterArt(p: Palette, variant: string, name: string): ObjectArt {
  const W = 32, H = 44;
  const c = new PixelCanvas(W, H);
  c.rect(1, 1, W - 1, H - 1, withAlpha(p.void, 0.4));
  const label = fitText(name || 'HELLO', W - 6);
  const tx = Math.floor((W - 1 - textWidth(label)) / 2);
  if (variant === 'retro') {
    c.rect(0, 0, W - 1, H - 1, p.night1);
    // sun with slits
    for (let y = 6; y < 24; y++) {
      const half = Math.round(Math.sqrt(Math.max(0, 81 - (y - 15) ** 2)));
      if (y > 15 && y % 3 === 0) continue;
      c.hline(15 - half, y, half * 2 + 1, mix(p.gold, p.pink, (y - 6) / 18));
    }
    // grid floor
    c.rect(1, 25, W - 3, 12, p.void);
    for (let y = 26; y < 37; y += 3) c.hline(1, y, W - 3, p.pinkDim);
    for (let x = -12; x <= 12; x += 4) c.line(15 + x, 25, 15 + x * 2, 36, p.pinkDim);
    drawText(c, label, tx, 38, p.cyan);
  } else if (variant === 'gig') {
    c.rect(0, 0, W - 1, H - 1, p.cream);
    c.rect(2, 2, W - 5, 22, p.clay);
    for (let i = 0; i < 4; i++) c.rect(2, 4 + i * 6, W - 5, 2, i % 2 ? p.amber : p.pink);
    c.disc(15, 14, 5, p.night2);
    c.disc(15, 14, 1, p.cream);
    drawText(c, label, tx, 28, p.night2);
    c.hline(4, 36, W - 9, p.clay);
    c.hline(8, 39, W - 17, p.paperShade);
  } else {
    // moon over mountains
    c.rect(0, 0, W - 1, H - 1, p.night3);
    c.rect(2, 2, W - 5, 32, p.sky1);
    for (let i = 0; i < 12; i++) c.px(3 + ((i * 7) % 25), 3 + ((i * 5) % 12), p.star);
    c.disc(19, 12, 6, p.amber);
    c.disc(19, 12, 4, p.gold);
    for (let x = 2; x < W - 3; x++) {
      const m = 26 - Math.abs(((x * 3) % 22) - 11) * 0.7;
      c.vline(x, Math.round(m), 34 - Math.round(m), x % 4 ? p.night4 : p.night5);
    }
    drawText(c, label, tx, 37, p.gold);
  }
  // tape
  c.rect(0, 0, 4, 2, withAlpha(p.paper, 0.6)).rect(W - 5, 0, 4, 2, withAlpha(p.paper, 0.6));
  return { w: W, h: H, base: c };
}

export const poster: ObjectDef = {
  type: 'poster',
  name: { en: 'Poster', fr: 'Poster' },
  label: { en: 'About me', fr: 'À propos' },
  category: 'about',
  layer: 'wall',
  artUsesContent: true,
  max: 1,
  variants: [
    { id: 'moon', name: { en: 'Moonrise', fr: 'Lever de lune' } },
    { id: 'gig', name: { en: 'Gig poster', fr: 'Affiche de concert' } },
    { id: 'retro', name: { en: 'Retrowave', fr: 'Rétro' } },
  ],
  draw({ p, variant, content }) {
    const name = (content as AboutContent | undefined)?.name ?? '';
    return posterArt(p, variant, name);
  },
};

// ───────────────────────────── phone ─────────────────────────────

function rotaryPhone(p: Palette): ObjectArt {
  const W = 20, H = 38;
  const c = new PixelCanvas(W, H);
  const body = mix(p.pinkDim, p.night3, 0.3);
  const bodyL = mix(p.pinkDim, p.pink, 0.35);
  const bodyD = mix(p.pinkDim, p.night1, 0.55);
  // wall plate shadow + base
  c.rect(6, 1, 13, 20, withAlpha(p.void, 0.4));
  c.rect(5, 0, 13, 20, body);
  c.hline(5, 0, 13, bodyL).vline(5, 0, 20, bodyL);
  c.vline(17, 1, 19, bodyD).hline(6, 19, 12, bodyD);
  // dial
  c.disc(11, 10, 4, p.cream);
  c.disc(11, 10, 1, body);
  for (const [dx, dy] of [[-3, 0], [-2, -2], [0, -3], [2, -2], [3, 0], [2, 2], [-2, 2]]) c.px(11 + dx, 10 + dy, bodyD);
  // handset on the side hook
  c.rect(1, 2, 4, 3, body);
  c.rect(2, 5, 2, 10, body);
  c.rect(1, 15, 4, 3, body);
  c.vline(1, 2, 3, bodyL).vline(1, 15, 3, bodyL).vline(2, 5, 10, bodyL);
  c.hline(1, 17, 4, bodyD);
  // coiled cord
  // the cord loops down from the handset and back up into the base
  const cord: [number, number][] = [];
  for (let t = 0; t <= 1; t += 0.02) {
    const x = 2.5 + t * 10 + Math.sin(t * Math.PI) * 1;
    const y = 18 + Math.sin(t * Math.PI) * 17 - t * 1;
    cord.push([Math.round(x + Math.sin(t * 40) * 0.9), Math.round(y)]);
  }
  for (let i = 0; i < cord.length - 1; i++) c.line(cord[i][0], cord[i][1], cord[i + 1][0], cord[i + 1][1], i % 3 ? bodyD : body);
  return { w: W, h: H, base: c };
}

function smartphone(p: Palette): ObjectArt {
  const W = 22, H = 22;
  const c = new PixelCanvas(W, H);
  // little wall shelf
  c.rect(0, 17, W, 2, p.wood3);
  c.hline(0, 17, W, p.wood4);
  c.rect(2, 19, 2, 2, p.wood1).rect(W - 4, 19, 2, 2, p.wood1);
  c.dither(1, 19, W - 2, 1, withAlpha(p.void, 0.5));
  // phone on a stand
  c.rect(6, 1, 10, 16, p.steel0);
  c.box(6, 1, 10, 16, p.steel1);
  c.rect(7, 3, 8, 12, p.screen1);
  c.rect(4, 15, 14, 2, p.steel1);
  // tiny app icons
  const icons = [p.pink, p.amber, p.cyan, p.leaf4, p.lilac, p.gold];
  icons.forEach((col, i) => c.rect(8 + (i % 3) * 2, 5 + Math.floor(i / 3) * 3, 1, 2, col));
  c.hline(8, 12, 6, p.screen3);
  const glow = new PixelCanvas(W, H);
  glow.rect(7, 3, 8, 12, withAlpha(p.screen3, 0.35));
  // little hand-lettered note
  c.rect(17, 9, 4, 6, p.gold);
  c.hline(18, 11, 2, p.clay);
  return {
    w: W, h: H, base: c,
    anims: [{ kind: 'breathe', canvas: glow, duration: 5, min: 0, max: 0.6 }],
    lights: [{ x: 11, y: 8, r: 18, color: 'screen3', strength: 0.1 }],
  };
}

export const phone: ObjectDef = {
  type: 'phone',
  name: { en: 'Phone', fr: 'Téléphone' },
  label: { en: 'Socials & contact', fr: 'Réseaux & contact' },
  category: 'social',
  layer: 'wall',
  max: 1,
  variants: [
    { id: 'rotary', name: { en: 'Rotary wall phone', fr: 'Téléphone mural' } },
    { id: 'smartphone', name: { en: 'Smartphone shelf', fr: 'Smartphone sur étagère' } },
  ],
  draw({ p, variant }) {
    return variant === 'smartphone' ? smartphone(p) : rotaryPhone(p);
  },
};

// ───────────────────────────── neon sign (Room+) ─────────────────────────────

function neonSign(p: Palette, variant: string, text: string): ObjectArt {
  const label = fitText(text.trim() || 'HELLO', 60);
  const tw = textWidth(label);
  const W = tw * 2 + 12, H = 22;
  const c = new PixelCanvas(W, H);
  const tube = variant === 'cyan' ? p.cyan : p.pink;
  const dim = variant === 'cyan' ? p.cyanDim : p.pinkDim;
  // dark acrylic backboard + screws
  c.rect(1, 1, W - 2, H - 2, withAlpha(p.void, 0.55));
  c.box(1, 1, W - 2, H - 2, withAlpha(p.steel2, 0.35));
  c.px(3, 3, p.steel3).px(W - 4, 3, p.steel3).px(3, H - 4, p.steel3).px(W - 4, H - 4, p.steel3);
  // tubes off (static) — lit layer animates
  const glyphs = new PixelCanvas(tw, 5);
  drawText(glyphs, label, 0, 0, '#ffffff');
  const lit = new PixelCanvas(W, H);
  for (let y = 0; y < 5; y++)
    for (let x = 0; x < tw; x++) {
      if (!glyphs.get(x, y)) continue;
      const X = 6 + x * 2, Y = 6 + y * 2;
      c.rect(X, Y, 2, 2, dim);
      lit.rect(X, Y, 2, 2, tube);
      lit.px(X, Y, mix(tube, p.cream, 0.6));
    }
  // halo
  const halo = new PixelCanvas(W, H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (lit.get(x, y)) continue;
      const near = lit.get(x - 1, y) || lit.get(x + 1, y) || lit.get(x, y - 1) || lit.get(x, y + 1);
      if (near && (x + y) % 2 === 0) halo.px(x, y, withAlpha(tube, 0.45));
    }
  lit.blit(halo, 0, 0);
  return {
    w: W, h: H, base: c,
    anims: [{ kind: 'breathe', canvas: lit, duration: 4.5, min: 0.78, max: 1 }],
    lights: [{ x: Math.floor(W / 2), y: 11, r: Math.max(30, Math.floor(W / 1.5)), color: variant === 'cyan' ? 'cyan' : 'pink', strength: 0.16 }],
  };
}

export const neon: ObjectDef = {
  type: 'neon-sign',
  name: { en: 'Neon sign', fr: 'Enseigne néon' },
  label: { en: 'Neon', fr: 'Néon' },
  category: 'decor',
  layer: 'wall',
  premium: true,
  artUsesContent: true,
  hasText: true,
  variants: [
    { id: 'pink', name: { en: 'Pink', fr: 'Rose' } },
    { id: 'cyan', name: { en: 'Cyan', fr: 'Cyan' } },
  ],
  draw({ p, variant, content }) {
    return neonSign(p, variant, (content as { text?: string } | undefined)?.text ?? '');
  },
};
