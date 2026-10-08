/**
 * PixelCanvas — a tiny raster we draw pixel art into, then export as
 * crisp SVG paths (one <path> per colour, horizontal runs merged).
 *
 * 1 canvas cell = 1 SVG user unit = 1 art pixel. All coordinates are integers.
 */

export type Px = string | null; // hex colour ("#rrggbb" or "#rrggbbaa") or transparent

export interface PathRun {
  fill: string;
  opacity?: number;
  d: string;
}

export class PixelCanvas {
  readonly w: number;
  readonly h: number;
  private data: Px[];
  private cachePaths: PathRun[] | null = null;
  private cacheOutline: string | null = null;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.data = new Array(w * h).fill(null);
  }

  get(x: number, y: number): Px {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
    return this.data[y * this.w + x];
  }

  px(x: number, y: number, c: Px): this {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this;
    this.data[y * this.w + x] = c;
    this.cachePaths = null;
    this.cacheOutline = null;
    return this;
  }

  rect(x: number, y: number, w: number, h: number, c: Px): this {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c);
    return this;
  }

  hline(x: number, y: number, w: number, c: Px): this {
    return this.rect(x, y, w, 1, c);
  }

  vline(x: number, y: number, h: number, c: Px): this {
    return this.rect(x, y, 1, h, c);
  }

  /** Rectangle outline. */
  box(x: number, y: number, w: number, h: number, c: Px): this {
    this.hline(x, y, w, c).hline(x, y + h - 1, w, c);
    this.vline(x, y, h, c).vline(x + w - 1, y, h, c);
    return this;
  }

  /** Bresenham line. */
  line(x0: number, y0: number, x1: number, y1: number, c: Px): this {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
    const dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.px(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
    return this;
  }

  /** Filled pixel disc (midpoint style, symmetric). */
  disc(cx: number, cy: number, r: number, c: Px): this {
    const r2 = (r + 0.5) * (r + 0.5);
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) if (x * x + y * y <= r2) this.px(cx + x, cy + y, c);
    return this;
  }

  /** Filled ellipse with integer radii. */
  ellipse(cx: number, cy: number, rx: number, ry: number, c: Px): this {
    for (let y = -ry; y <= ry; y++)
      for (let x = -rx; x <= rx; x++) {
        const v = (x * x) / ((rx + 0.5) * (rx + 0.5)) + (y * y) / ((ry + 0.5) * (ry + 0.5));
        if (v <= 1) this.px(cx + x, cy + y, c);
      }
    return this;
  }

  /** Ordered 2x2 checker dither fill. `phase` shifts the checker. */
  dither(x: number, y: number, w: number, h: number, c: Px, phase = 0): this {
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) if ((x + i + y + j + phase) % 2 === 0) this.px(x + i, y + j, c);
    return this;
  }

  /** Sparse dither (1 in 4). */
  sparse(x: number, y: number, w: number, h: number, c: Px, phase = 0): this {
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const X = x + i, Y = y + j;
        if (Y % 2 === 0 && (X + (Y % 4 === 0 ? 0 : 2) + phase) % 4 === 0) this.px(X, Y, c);
      }
    return this;
  }

  /**
   * Stamp an ASCII sprite. Each char maps through `legend` to a colour;
   * '.' and ' ' are transparent unless mapped explicitly.
   */
  sprite(rows: readonly string[], x: number, y: number, legend: Record<string, Px>, flip = false): this {
    rows.forEach((row, j) => {
      const len = row.length;
      for (let i = 0; i < len; i++) {
        const ch = row[i];
        if (!(ch in legend)) continue;
        const c = legend[ch];
        if (c === undefined) continue;
        this.px(x + (flip ? len - 1 - i : i), y + j, c);
      }
    });
    return this;
  }

  /** Copy another canvas on top (non-null pixels only). */
  blit(src: PixelCanvas, x: number, y: number): this {
    for (let j = 0; j < src.h; j++)
      for (let i = 0; i < src.w; i++) {
        const c = src.get(i, j);
        if (c) this.px(x + i, y + j, c);
      }
    return this;
  }

  /** Replace every pixel of colour `from` by `to` inside a region (or whole canvas). */
  recolor(from: string, to: Px, region?: [number, number, number, number]): this {
    const [rx, ry, rw, rh] = region ?? [0, 0, this.w, this.h];
    for (let y = ry; y < ry + rh; y++)
      for (let x = rx; x < rx + rw; x++) if (this.get(x, y) === from) this.px(x, y, to);
    return this;
  }

  isEmpty(): boolean {
    return this.data.every((c) => c === null);
  }

  /** Paths grouped by colour — horizontal runs, identical runs merged vertically. */
  toPaths(): PathRun[] {
    if (this.cachePaths) return this.cachePaths;
    this.cachePaths = this.computePaths();
    return this.cachePaths;
  }

  private computePaths(): PathRun[] {
    type Run = { x: number; y: number; w: number; h: number };
    const byColour = new Map<string, Run[]>();
    // Horizontal runs per row, tracked to merge vertically.
    const open = new Map<string, Run>(); // key: colour|x|w -> run continuing from previous row
    for (let y = 0; y < this.h; y++) {
      const seen = new Set<string>();
      let x = 0;
      while (x < this.w) {
        const c = this.data[y * this.w + x];
        if (!c) { x++; continue; }
        let x2 = x + 1;
        while (x2 < this.w && this.data[y * this.w + x2] === c) x2++;
        const key = `${c}|${x}|${x2 - x}`;
        const prev = open.get(key);
        if (prev && prev.y + prev.h === y) {
          prev.h++;
        } else {
          const run = { x, y, w: x2 - x, h: 1 };
          open.set(key, run);
          if (!byColour.has(c)) byColour.set(c, []);
          byColour.get(c)!.push(run);
        }
        seen.add(key);
        x = x2;
      }
      for (const k of open.keys()) if (!seen.has(k)) open.delete(k);
    }
    const out: PathRun[] = [];
    for (const [c, runs] of byColour) {
      const d = runs.map((r) => `M${r.x} ${r.y}h${r.w}v${r.h}h${-r.w}z`).join('');
      out.push({ ...splitAlpha(c), d });
    }
    return out;
  }

  /** Cells adjacent (4-neighbourhood) to the sprite but outside it — for hover outlines. */
  outlinePath(): string {
    if (this.cacheOutline !== null) return this.cacheOutline;
    const parts: string[] = [];
    for (let y = -1; y <= this.h; y++) {
      let runStart = -2;
      for (let x = -1; x <= this.w + 1; x++) {
        const on =
          x <= this.w &&
          !this.get(x, y) &&
          (!!this.get(x - 1, y) || !!this.get(x + 1, y) || !!this.get(x, y - 1) || !!this.get(x, y + 1));
        if (on && runStart === -2) runStart = x;
        if (!on && runStart !== -2) {
          parts.push(`M${runStart} ${y}h${x - runStart}v1h${runStart - x}z`);
          runStart = -2;
        }
      }
    }
    this.cacheOutline = parts.join('');
    return this.cacheOutline;
  }
}

export function splitAlpha(c: string): { fill: string; opacity?: number } {
  if (c.length === 9) {
    const a = parseInt(c.slice(7, 9), 16) / 255;
    return { fill: c.slice(0, 7), opacity: Math.round(a * 1000) / 1000 };
  }
  return { fill: c };
}

/** Deterministic PRNG (mulberry32) so scenes are stable between renders. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Hash a string to a 32-bit seed. */
export function seedOf(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Mix two hex colours (t=0 → a, t=1 → b). */
export function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1, 7), 16), pb = parseInt(b.slice(1, 7), 16);
  const ch = (p: number, s: number) => (p >> s) & 255;
  const m = (s: number) => Math.round(ch(pa, s) + (ch(pb, s) - ch(pa, s)) * t);
  return '#' + ((1 << 24) | (m(16) << 16) | (m(8) << 8) | m(0)).toString(16).slice(1);
}

export function withAlpha(c: string, a: number): string {
  return c.slice(0, 7) + Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, '0');
}
