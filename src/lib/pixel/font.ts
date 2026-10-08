import { PixelCanvas, type Px } from './canvas';

/**
 * A tiny 5px-tall pixel font (uppercase, digits, a little punctuation).
 * Used for in-scene text (labels, neon signs, OG image) so it stays crisp
 * and aligned to the art grid. Lowercase is mapped to uppercase and accents
 * are stripped.
 */
const G: Record<string, string[]> = {
  A: ['.#.', '#.#', '###', '#.#', '#.#'],
  B: ['##.', '#.#', '##.', '#.#', '##.'],
  C: ['.##', '#..', '#..', '#..', '.##'],
  D: ['##.', '#.#', '#.#', '#.#', '##.'],
  E: ['###', '#..', '##.', '#..', '###'],
  F: ['###', '#..', '##.', '#..', '#..'],
  G: ['.##', '#..', '#.#', '#.#', '.##'],
  H: ['#.#', '#.#', '###', '#.#', '#.#'],
  I: ['###', '.#.', '.#.', '.#.', '###'],
  J: ['..#', '..#', '..#', '#.#', '.#.'],
  K: ['#.#', '#.#', '##.', '#.#', '#.#'],
  L: ['#..', '#..', '#..', '#..', '###'],
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'],
  N: ['#..#', '##.#', '#.##', '#..#', '#..#'],
  O: ['.#.', '#.#', '#.#', '#.#', '.#.'],
  P: ['##.', '#.#', '##.', '#..', '#..'],
  Q: ['.#.', '#.#', '#.#', '#.#', '.##'],
  R: ['##.', '#.#', '##.', '#.#', '#.#'],
  S: ['.##', '#..', '.#.', '..#', '##.'],
  T: ['###', '.#.', '.#.', '.#.', '.#.'],
  U: ['#.#', '#.#', '#.#', '#.#', '###'],
  V: ['#.#', '#.#', '#.#', '#.#', '.#.'],
  W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'],
  X: ['#.#', '#.#', '.#.', '#.#', '#.#'],
  Y: ['#.#', '#.#', '.#.', '.#.', '.#.'],
  Z: ['###', '..#', '.#.', '#..', '###'],
  '0': ['###', '#.#', '#.#', '#.#', '###'],
  '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '2': ['##.', '..#', '.#.', '#..', '###'],
  '3': ['##.', '..#', '.#.', '..#', '##.'],
  '4': ['#.#', '#.#', '###', '..#', '..#'],
  '5': ['###', '#..', '##.', '..#', '##.'],
  '6': ['.##', '#..', '###', '#.#', '###'],
  '7': ['###', '..#', '.#.', '.#.', '.#.'],
  '8': ['###', '#.#', '###', '#.#', '###'],
  '9': ['###', '#.#', '###', '..#', '##.'],
  ' ': ['..', '..', '..', '..', '..'],
  '.': ['.', '.', '.', '.', '#'],
  ',': ['..', '..', '..', '.#', '#.'],
  ':': ['.', '#', '.', '#', '.'],
  '!': ['#', '#', '#', '.', '#'],
  '?': ['##.', '..#', '.#.', '...', '.#.'],
  '-': ['...', '...', '###', '...', '...'],
  '_': ['...', '...', '...', '...', '###'],
  '+': ['...', '.#.', '###', '.#.', '...'],
  '/': ['..#', '..#', '.#.', '#..', '#..'],
  "'": ['#', '#', '.', '.', '.'],
  '&': ['.#.', '#.#', '.#.', '#.#', '.##'],
  '@': ['.##.', '#..#', '#.##', '#...', '.##.'],
  '#': ['#.#', '###', '#.#', '###', '#.#'],
  '*': ['...', '#.#', '.#.', '#.#', '...'],
  '<': ['..#', '.#.', '#..', '.#.', '..#'],
  '>': ['#..', '.#.', '..#', '.#.', '#..'],
  '♥': ['.....', '##.##', '#####', '.###.', '..#..'],
};

export const FONT_H = 5;

export function normalizeText(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .split('')
    .map((ch) => (G[ch] ? ch : ch === '<3' ? '♥' : '?'))
    .join('');
}

function glyph(ch: string): string[] {
  return G[ch] ?? G['?'];
}

export function textWidth(s: string, spacing = 1): number {
  const t = normalizeText(s);
  let w = 0;
  for (const ch of t) w += glyph(ch)[0].length + spacing;
  return Math.max(0, w - spacing);
}

/** Draw text into a canvas at (x,y) top-left. Returns width drawn. */
export function drawText(c: PixelCanvas, s: string, x: number, y: number, colour: Px, spacing = 1): number {
  const t = normalizeText(s);
  let cx = x;
  for (const ch of t) {
    const g = glyph(ch);
    c.sprite(g, cx, y, { '#': colour });
    cx += g[0].length + spacing;
  }
  return cx - x - spacing;
}

/** Truncate text so it fits `maxW` pixels, adding an ellipsis-ish '..'. */
export function fitText(s: string, maxW: number): string {
  if (textWidth(s) <= maxW) return s;
  let t = normalizeText(s);
  while (t.length > 1 && textWidth(t + '..') > maxW) t = t.slice(0, -1);
  return t + '..';
}
