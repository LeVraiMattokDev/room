import { PixelCanvas, rng, mix, withAlpha } from '../pixel/canvas';
import type { Palette } from '../pixel/palette';
import { ROOM_W, ROOM_H, FLOOR_Y, type ThemeDef } from './types';
import { canvasNode, g, type SNode } from './svgtree';

/** Fixed window geometry (part of the room shell, not movable). */
export const WINDOW = { x: 102, y: 18, w: 116, h: 82 };
const F = 4; // frame thickness
export const GLASS = { x: WINDOW.x + F, y: WINDOW.y + F, w: WINDOW.w - 2 * F, h: WINDOW.h - 2 * F };
/** The far layer is wider than the glass so parallax can reveal more city. */
const FAR = { x: GLASS.x - 10, y: GLASS.y - 4, w: GLASS.w + 20, h: GLASS.h + 8 };
const MULL_X = GLASS.x + Math.floor(GLASS.w / 2) - 1;
const MULL_Y = GLASS.y + 30;
const SILL_Y = WINDOW.y + WINDOW.h;
const RAIL_Y = 106;

// ───────────────────────────── far layer: sky + city ─────────────────────────────

function drawSky(c: PixelCanvas, p: Palette) {
  const bands: [number, string][] = [
    [0, p.sky0],
    [16, p.sky1],
    [32, p.sky2],
    [48, p.sky3],
    [60, p.skyGlow],
  ];
  for (let i = 0; i < bands.length; i++) {
    const [y0, col] = bands[i];
    const y1 = i + 1 < bands.length ? bands[i + 1][0] : c.h;
    c.rect(0, y0, c.w, y1 - y0, col);
    if (i + 1 < bands.length) {
      // soft dithered transition into the next band
      c.sparse(0, y1 - 4, c.w, 2, bands[i + 1][1], i);
      c.dither(0, y1 - 2, c.w, 2, bands[i + 1][1], i);
    }
  }
}

function drawStars(c: PixelCanvas, p: Palette, r: () => number, twinkle: PixelCanvas) {
  for (let i = 0; i < 34; i++) {
    const x = Math.floor(r() * c.w);
    const y = Math.floor(r() * 44);
    const bright = r() < 0.3;
    c.px(x, y, bright ? p.star : mix(p.star, p.sky1, 0.55));
    if (bright && r() < 0.5) twinkle.px(x, y, p.star).px(x - 1, y, withAlpha(p.star, 0.5)).px(x + 1, y, withAlpha(p.star, 0.5));
  }
}

function drawMoon(c: PixelCanvas, p: Palette, cx: number, cy: number) {
  // halo rings
  for (let y = -14; y <= 14; y++)
    for (let x = -14; x <= 14; x++) {
      const d = Math.sqrt(x * x + y * y);
      const X = cx + x, Y = cy + y;
      const base = c.get(X, Y);
      if (!base) continue;
      if (d <= 9.5) c.px(X, Y, mix(base, p.haze, 0.22));
      else if (d <= 12 && (X + Y) % 2 === 0) c.px(X, Y, mix(base, p.haze, 0.14));
      else if (d <= 14 && (X + Y) % 4 === 0) c.px(X, Y, mix(base, p.haze, 0.1));
    }
  c.disc(cx, cy, 6, p.moon);
  // crescent shading on the left, crater dots
  for (let y = -6; y <= 6; y++)
    for (let x = -6; x <= -2; x++) {
      if (x * x + y * y <= 42 && (x + 3) * (x + 3) + y * y > 20) c.px(cx + x, cy + y, p.moonShade);
    }
  c.px(cx + 2, cy - 2, p.moonShade).px(cx + 3, cy - 2, p.moonShade);
  c.px(cx - 1, cy + 3, p.moonShade);
  c.px(cx + 3, cy + 2, p.moonShade);
}

interface CityOut {
  lit: PixelCanvas; // windows that slowly breathe
  beacon: PixelCanvas; // antenna light
  neon: PixelCanvas; // neon sign
}

function drawCity(c: PixelCanvas, p: Palette, r: () => number): CityOut {
  const lit = new PixelCanvas(c.w, c.h);
  const beacon = new PixelCanvas(c.w, c.h);
  const neon = new PixelCanvas(c.w, c.h);
  const H = c.h;

  // Back row — hazy silhouettes with a few dim windows
  let x = -4;
  while (x < c.w) {
    const w = 8 + Math.floor(r() * 10);
    const top = 44 + Math.floor(r() * 16);
    c.rect(x, top, w, H - top, p.city1);
    // stepped roof
    if (r() < 0.4) c.rect(x + 2, top - 3, w - 4, 3, p.city1);
    for (let wy = top + 3; wy < H - 6; wy += 3)
      for (let wx = x + 2; wx < x + w - 1; wx += 2) if (r() < 0.08) c.px(wx, wy, p.winWarmDim);
    x += w + Math.floor(r() * 2);
  }

  // Front row — darker, taller, more windows
  x = -2;
  let neonDone = false;
  let antennaDone = false;
  while (x < c.w) {
    const w = 12 + Math.floor(r() * 12);
    const top = 50 + Math.floor(r() * 18);
    c.rect(x, top, w, H - top, p.city0);
    // roof edge highlight from the sky glow
    c.hline(x, top, w, mix(p.city0, p.skyGlow, 0.35));
    // windows
    for (let wy = top + 3; wy < H - 4; wy += 4)
      for (let wx = x + 2; wx < x + w - 2; wx += 3) {
        const v = r();
        if (v < 0.18) {
          const col = r() < 0.8 ? p.winWarm : p.winCool;
          c.px(wx, wy, col).px(wx + 1, wy, col);
          c.px(wx, wy + 1, mix(col, p.city0, 0.45)).px(wx + 1, wy + 1, mix(col, p.city0, 0.45));
          if (r() < 0.25) {
            lit.px(wx, wy, p.glow).px(wx + 1, wy, p.glow);
          }
        } else if (v < 0.24) {
          c.px(wx, wy, p.winWarmDim);
        }
      }
    // rooftop props
    if (!antennaDone && w > 14 && top < 60 && x > 30) {
      const ax = x + Math.floor(w / 2);
      c.vline(ax, top - 10, 10, p.city0);
      c.hline(ax - 2, top - 6, 5, p.city0);
      beacon.px(ax, top - 11, p.red).px(ax - 1, top - 11, withAlpha(p.red, 0.4)).px(ax + 1, top - 11, withAlpha(p.red, 0.4));
      c.px(ax, top - 11, p.redDim);
      antennaDone = true;
    } else if (r() < 0.35) {
      // water tower
      const tx = x + 3;
      c.rect(tx, top - 7, 6, 5, p.city0);
      c.hline(tx - 1, top - 8, 8, p.city0);
      c.vline(tx + 1, top - 2, 2, p.city0).vline(tx + 4, top - 2, 2, p.city0);
    }
    if (!neonDone && x > 60 && w >= 14) {
      // a single soft pink vertical sign
      const nx = x + w - 4;
      const ny = top + 6;
      c.rect(nx, ny, 3, 12, p.void);
      for (let k = 0; k < 4; k++) {
        neon.px(nx + 1, ny + 1 + k * 3, p.pink).px(nx + 1, ny + 2 + k * 3, p.pinkDim);
      }
      // glow onto the facade
      c.dither(nx - 2, ny - 1, 2, 14, mix(p.city0, p.pinkDim, 0.35));
      c.dither(nx + 3, ny - 1, 2, 14, mix(p.city0, p.pinkDim, 0.35), 1);
      neonDone = true;
    }
    x += w;
  }
  // street haze at the bottom
  c.dither(0, H - 6, c.w, 2, mix(p.city0, p.skyGlow, 0.3));
  c.rect(0, H - 4, c.w, 4, p.city0);
  return { lit, beacon, neon };
}

/** A vertically periodic tile (period h) drawn twice, for seamless looping. */
function loopTile(w: number, h: number, draw: (c: PixelCanvas, y: number) => void) {
  const c = new PixelCanvas(w, h * 2);
  for (const off of [-h, 0, h]) draw(c, off);
  return c;
}

function rainTile(w: number, h: number, colour: string, count: number, len: number, seed: number) {
  const r = rng(seed);
  const drops = Array.from({ length: count }, () => ({
    x: Math.floor(r() * w),
    y: Math.floor(r() * h),
    l: len + Math.floor(r() * 2),
  }));
  return loopTile(w, h, (c, off) => drops.forEach((d) => c.vline(d.x, d.y + off, d.l, colour)));
}

function snowTile(w: number, h: number, colour: string, count: number, seed: number) {
  const r = rng(seed);
  const flakes = Array.from({ length: count }, () => ({
    x: Math.floor(r() * w),
    y: Math.floor(r() * h),
    big: r() < 0.25,
  }));
  return loopTile(w, h, (c, off) =>
    flakes.forEach((f) => {
      c.px(f.x, f.y + off, colour);
      if (f.big) c.px(f.x + 1, f.y + off, colour).px(f.x, f.y + off + 1, colour).px(f.x + 1, f.y + off + 1, colour);
    }),
  );
}

// ───────────────────────────── wall layer ─────────────────────────────

function drawWall(c: PixelCanvas, t: ThemeDef, r: () => number) {
  const p = t.palette;
  c.rect(0, 0, ROOM_W, FLOOR_Y, p.night2);

  // wallpaper
  if (t.wall === 'stripes') {
    for (let x = 4; x < ROOM_W; x += 12) {
      c.dither(x, 6, 1, RAIL_Y - 6, p.night3);
      c.vline(x + 1, 6, RAIL_Y - 6, mix(p.night2, p.night3, 0.5));
      c.dither(x + 2, 6, 1, RAIL_Y - 6, p.night3, 1);
    }
  } else if (t.wall === 'brick') {
    for (let y = 6, row = 0; y < RAIL_Y; y += 5, row++) {
      c.hline(0, y, ROOM_W, p.night1);
      for (let x = row % 2 ? 0 : 7; x < ROOM_W; x += 14) c.vline(x, y + 1, 4, p.night1);
      for (let x = 0; x < ROOM_W; x += 1) if (r() < 0.04) c.px(x, y + 2 + Math.floor(r() * 2), p.night3);
    }
  }

  // ceiling + crown moulding
  c.rect(0, 0, ROOM_W, 3, p.night1);
  c.hline(0, 3, ROOM_W, p.ink);
  c.hline(0, 4, ROOM_W, p.night4);
  c.hline(0, 5, ROOM_W, p.night3);
  c.dither(0, 6, ROOM_W, 1, p.night1);

  // wainscoting
  c.rect(0, RAIL_Y, ROOM_W, FLOOR_Y - RAIL_Y, p.night3);
  c.hline(0, RAIL_Y - 1, ROOM_W, p.night1);
  c.hline(0, RAIL_Y, ROOM_W, p.night5);
  c.hline(0, RAIL_Y + 1, ROOM_W, p.night4);
  c.hline(0, RAIL_Y + 2, ROOM_W, p.night1);
  for (let x = 4; x < ROOM_W - 8; x += 26) {
    const y = RAIL_Y + 7, w = 20, h = FLOOR_Y - 6 - y - 4;
    c.hline(x, y, w, p.night1).vline(x, y, h, p.night1);
    c.hline(x + 1, y + h - 1, w - 1, p.night4).vline(x + w - 1, y + 1, h - 1, p.night4);
  }

  // baseboard
  c.hline(0, FLOOR_Y - 6, ROOM_W, p.night4);
  c.rect(0, FLOOR_Y - 5, ROOM_W, 4, p.night3);
  c.hline(0, FLOOR_Y - 5, ROOM_W, p.night5);
  c.hline(0, FLOOR_Y - 1, ROOM_W, p.night1);

  // floor boards (rows grow toward the viewer)
  const rows = [3, 4, 5, 6, 7, 8, 9];
  let y = FLOOR_Y;
  rows.forEach((h, i) => {
    const base = i % 2 ? p.wood1 : mix(p.wood1, p.wood2, 0.35);
    c.rect(0, y, ROOM_W, h, base);
    c.hline(0, y, ROOM_W, p.wood0);
    if (h > 4) c.dither(0, y + 1, ROOM_W, 1, p.wood2, i);
    // grain
    for (let k = 0; k < ROOM_W / 6; k++) {
      const gx = Math.floor(r() * ROOM_W), gy = y + 2 + Math.floor(r() * Math.max(1, h - 3));
      c.hline(gx, gy, 2 + Math.floor(r() * 5), p.wood0 === base ? p.wood1 : mix(base, p.wood0, 0.5));
    }
    // staggered seams
    let sx = Math.floor(r() * 40);
    while (sx < ROOM_W) {
      c.vline(sx, y + 1, h - 1, p.wood0);
      c.vline(sx + 1, y + 1, h - 1, mix(base, p.wood3, 0.3));
      sx += 34 + Math.floor(r() * 30);
    }
    y += h;
  });
  // floor darkens at the front edge
  c.dither(0, ROOM_H - 3, ROOM_W, 3, p.wood0);
}

function drawWindowFrame(c: PixelCanvas, p: Palette) {
  const { x, y, w, h } = WINDOW;
  // outer casing shadow on the wall
  c.rect(x - 2, y - 2, w + 4, h + 4, p.night1);
  // frame
  c.rect(x, y, w, h, p.night5);
  c.hline(x, y, w, p.dusk1).vline(x, y, h, p.dusk1);
  c.hline(x + 1, y + h - 1, w - 1, p.night3).vline(x + w - 1, y + 1, h - 1, p.night3);
  // inner lip shadow
  c.box(GLASS.x - 1, GLASS.y - 1, GLASS.w + 2, GLASS.h + 2, p.night3);
  // glass hole
  c.rect(GLASS.x, GLASS.y, GLASS.w, GLASS.h, null);
  // mullions (2px)
  c.rect(MULL_X, GLASS.y, 2, GLASS.h, p.night5);
  c.vline(MULL_X, GLASS.y, GLASS.h, p.dusk1);
  c.rect(GLASS.x, MULL_Y, GLASS.w, 2, p.night5);
  c.hline(GLASS.x, MULL_Y, GLASS.w, p.dusk1);
  c.hline(GLASS.x, MULL_Y + 2, GLASS.w, withAlpha(p.void, 0.45));
  // latch
  c.rect(MULL_X - 1, MULL_Y - 2, 4, 2, p.steel2);
  c.px(MULL_X, MULL_Y - 2, p.steel4);

  // sill
  c.rect(x - 6, SILL_Y, w + 12, 4, p.night4);
  c.hline(x - 6, SILL_Y, w + 12, p.dusk2);
  c.hline(x - 6, SILL_Y + 1, w + 12, p.dusk1);
  c.hline(x - 6, SILL_Y + 3, w + 12, p.night3);
  c.hline(x - 4, SILL_Y + 4, w + 8, p.night1);
  c.dither(x - 4, SILL_Y + 5, w + 8, 1, p.night1);
}

function drawCurtains(c: PixelCanvas, p: Palette) {
  const rodY = WINDOW.y - 7;
  const left = WINDOW.x - 16;
  const right = WINDOW.x + WINDOW.w - 6;
  const bottom = SILL_Y + 12;
  // rod + finials
  c.hline(left - 4, rodY, WINDOW.w + 46, p.steel2);
  c.hline(left - 4, rodY + 1, WINDOW.w + 46, p.steel0);
  c.rect(left - 7, rodY - 1, 3, 3, p.steel3);
  c.rect(right + 22, rodY - 1, 3, 3, p.steel3);
  c.px(left - 6, rodY - 1, p.steel4).px(right + 23, rodY - 1, p.steel4);

  const panel = (x0: number, w: number, mirror: boolean) => {
    for (let i = 0; i < w; i++) {
      const fold = (i + (mirror ? 1 : 0)) % 5;
      const col = fold === 0 ? p.fab0 : fold === 1 ? p.fab2 : fold === 4 ? p.fab0 : p.fab1;
      // panels flare a bit toward the bottom
      const len = bottom - rodY - (fold === 1 ? 0 : 1) + (i % 3 === 0 ? 1 : 0);
      c.vline(x0 + i, rodY + 2, len, col);
    }
    // rings
    for (let i = 1; i < w; i += 5) c.px(x0 + i, rodY + 1, p.steel3);
    // inner edge shadow onto the window
    const edge = mirror ? x0 - 1 : x0 + w;
    c.dither(edge, rodY + 3, 1, bottom - rodY - 4, withAlpha(p.void, 0.5));
    // hem
    c.hline(x0, bottom + 1, w, p.fab0);
  };
  panel(left, 22, false);
  panel(right, 22, true);
}

/** Cool moonlight spilling through the window onto the floor. */
function drawMoonlight(c: PixelCanvas, p: Palette) {
  const col = withAlpha(p.haze, 0.06);
  const colStrong = withAlpha(p.haze, 0.09);
  for (let y = FLOOR_Y + 1; y < ROOM_H; y++) {
    const t = (y - FLOOR_Y) / (ROOM_H - FLOOR_Y);
    const x0 = Math.round(GLASS.x - 8 + t * 22);
    const w = Math.round(GLASS.w + t * 34);
    const mullion = Math.round(x0 + w / 2);
    for (let x = x0; x < x0 + w; x++) {
      if (Math.abs(x - mullion) <= 1) continue;
      c.px(x, y, (x + y) % 2 === 0 ? colStrong : col);
    }
  }
  // soft spill on the wainscot under the sill
  c.dither(GLASS.x, SILL_Y + 6, GLASS.w, RAIL_Y - SILL_Y - 6, withAlpha(p.haze, 0.06));
}

/** Gentle reflection + static droplets on the glass. */
function drawGlass(c: PixelCanvas, p: Palette, r: () => number, weather: ThemeDef['weather']) {
  const sheen = withAlpha(p.mist, 0.07);
  for (let k = 0; k < 3; k++) {
    const sx = GLASS.x + 8 + k * 6;
    for (let i = 0; i < 30; i++) c.px(sx + i, GLASS.y + 30 - i, sheen);
  }
  for (let i = 0; i < 18; i++) c.px(GLASS.x + 70 + i, GLASS.y + 70 - i, sheen);
  if (weather === 'rain') {
    for (let i = 0; i < 38; i++) {
      const x = GLASS.x + Math.floor(r() * GLASS.w);
      const y = GLASS.y + Math.floor(r() * GLASS.h);
      c.px(x, y, withAlpha(p.haze, 0.55));
      if (r() < 0.4) c.px(x, y + 1, withAlpha(p.lilac, 0.4));
    }
  }
  if (weather === 'snow') {
    // frost in the corners
    for (const [cx, cy] of [[GLASS.x, GLASS.y + GLASS.h - 1], [GLASS.x + GLASS.w - 1, GLASS.y + GLASS.h - 1]] as const) {
      for (let y = -10; y <= 0; y++)
        for (let x = -10; x <= 10; x++) {
          const X = cx + x, Y = cy + y;
          if (X < GLASS.x || X >= GLASS.x + GLASS.w) continue;
          const d = Math.sqrt(x * x + y * y * 2);
          if (d < 6 || (d < 10 && r() < 0.35)) c.px(X, Y, withAlpha(p.mist, 0.35));
        }
    }
  }
}

function drips(p: Palette, r: () => number): SNode[] {
  const out: SNode[] = [];
  for (let i = 0; i < 5; i++) {
    const pane = i % 4;
    const px0 = pane % 2 === 0 ? GLASS.x + 4 : MULL_X + 6;
    const x = px0 + Math.floor(r() * 44);
    const y0 = pane < 2 ? GLASS.y + 2 : MULL_Y + 4;
    const travel = pane < 2 ? MULL_Y - y0 - 4 : GLASS.y + GLASS.h - y0 - 4;
    const d = new PixelCanvas(3, 6);
    d.vline(1, 0, 3, withAlpha(p.lilac, 0.25));
    d.px(1, 3, withAlpha(p.haze, 0.55)).px(1, 4, withAlpha(p.mist, 0.8)).px(0, 4, withAlpha(p.haze, 0.35)).px(2, 4, withAlpha(p.haze, 0.35));
    d.px(1, 5, withAlpha(p.lilac, 0.5));
    out.push(
      g({ transform: `translate(${x} ${y0})` }, [
        canvasNode(d, {
          class: 'rm-drip',
          style: `--dy:${travel}px;animation-duration:${9 + Math.floor(r() * 9)}s;animation-delay:-${Math.floor(r() * 12)}s`,
        }),
      ]),
    );
  }
  return out;
}

/** A looping tile: translated up by one period, then animated down by one period. */
export function fallNode(tile: PixelCanvas, h: number, seconds: number, opacity: number): SNode {
  return g({ transform: `translate(0 ${-h})`, opacity }, [
    canvasNode(tile, { class: 'rm-fall', style: `--h:${h}px;animation-duration:${seconds}s` }),
  ]);
}

// ───────────────────────────── public API ─────────────────────────────

export interface Backdrop {
  far: SNode;
  wall: SNode;
  /** Glass details: above the far layer, below the frame. */
  glass: SNode;
}

const cache = new Map<string, Backdrop>();

export function buildBackdrop(t: ThemeDef): Backdrop {
  const hit = cache.get(t.id);
  if (hit) return hit;
  const p = t.palette;
  const r = rng(1337);

  // far
  const far = new PixelCanvas(FAR.w, FAR.h);
  drawSky(far, p);
  const twinkle = new PixelCanvas(FAR.w, FAR.h);
  drawStars(far, p, r, twinkle);
  drawMoon(far, p, FAR.w - 34, 18);
  const city = drawCity(far, p, r);

  const clouds = new PixelCanvas(FAR.w * 2, 30);
  const cr = rng(7);
  const puffs = Array.from({ length: 5 }, () => ({
    x: Math.floor(cr() * FAR.w),
    y: 8 + Math.floor(cr() * 16),
    rx: 10 + Math.floor(cr() * 12),
    ry: 2 + Math.floor(cr() * 2),
  }));
  for (const pf of puffs) {
    for (const off of [0, FAR.w]) {
      // layered, dithered wisps: dense core, sparse edges
      for (let y = -pf.ry; y <= pf.ry; y++)
        for (let x = -pf.rx; x <= pf.rx; x++) {
          const d = (x * x) / (pf.rx * pf.rx) + (y * y) / (pf.ry * pf.ry);
          const X = pf.x + x + off, Y = pf.y + y;
          if (d < 0.35) clouds.px(X, Y, withAlpha(p.dusk1, 0.32));
          else if (d < 0.75 && (X + Y) % 2 === 0) clouds.px(X, Y, withAlpha(p.dusk1, 0.26));
          else if (d < 1 && (X + 2 * Y) % 4 === 0) clouds.px(X, Y, withAlpha(p.night5, 0.3));
        }
      // moonlit upper rim
      clouds.hline(pf.x - Math.floor(pf.rx / 2) + off, pf.y - pf.ry, pf.rx, withAlpha(p.haze, 0.18));
    }
  }
  const weatherNodes: SNode[] = [];
  if (t.weather === 'rain') {
    const back = rainTile(FAR.w, FAR.h, p.lilac, 46, 3, 11);
    const front = rainTile(FAR.w, FAR.h, p.haze, 26, 4, 12);
    weatherNodes.push(
      fallNode(back, FAR.h, 2.6, 0.35),
      fallNode(front, FAR.h, 1.7, 0.42),
    );
  } else if (t.weather === 'snow') {
    const back = snowTile(FAR.w, FAR.h, p.haze, 40, 21);
    const front = snowTile(FAR.w, FAR.h, p.mist, 22, 22);
    weatherNodes.push(
      fallNode(back, FAR.h, 16, 0.55),
      fallNode(front, FAR.h, 10, 0.8),
    );
  }

  const farNode = g({ 'clip-path': 'url(#rm-glass)' }, [
    g({ class: 'rm-layer', 'data-depth': 'far' }, [
      g({ transform: `translate(${FAR.x} ${FAR.y})` }, [
        canvasNode(far),
        canvasNode(twinkle, { class: 'rm-breathe', style: 'animation-duration:5s;--lo:0.15;--hi:1' }),
        g({ transform: 'translate(0 2)' }, [canvasNode(clouds, { class: 'rm-drift', style: `--dx:${-FAR.w}px;animation-duration:140s` })]),
        canvasNode(city.lit, { class: 'rm-breathe', style: 'animation-duration:9s;--lo:0;--hi:0.7' }),
        canvasNode(city.beacon, { class: 'rm-breathe', style: 'animation-duration:3.2s;--lo:0.2;--hi:1' }),
        canvasNode(city.neon, { class: 'rm-breathe', style: 'animation-duration:6s;--lo:0.65;--hi:1' }),
        ...weatherNodes,
      ]),
    ]),
  ]);

  // glass details (static droplets + sliding drips), clipped to glass
  const glassC = new PixelCanvas(ROOM_W, ROOM_H);
  drawGlass(glassC, p, r, t.weather);
  const glassNode = g({ 'clip-path': 'url(#rm-glass)' }, [
    canvasNode(glassC),
    ...(t.weather === 'rain' ? drips(p, r) : []),
  ]);

  // wall shell
  const wall = new PixelCanvas(ROOM_W, ROOM_H);
  drawWall(wall, t, r);
  drawWindowFrame(wall, p);
  const moon = new PixelCanvas(ROOM_W, ROOM_H);
  drawMoonlight(moon, p);
  const curtains = new PixelCanvas(ROOM_W, ROOM_H);
  drawCurtains(curtains, p);

  const wallNode = g({}, [canvasNode(wall), canvasNode(moon), canvasNode(curtains)]);

  const out = { far: farNode, wall: wallNode, glass: glassNode };
  cache.set(t.id, out);
  return out;
}

/** <defs> the scene needs (clip paths). */
export function backdropDefs(): SNode {
  return {
    tag: 'defs',
    children: [
      {
        tag: 'clipPath',
        attrs: { id: 'rm-glass' },
        children: [{ tag: 'rect', attrs: { x: GLASS.x, y: GLASS.y, width: GLASS.w, height: GLASS.h } }],
      },
    ],
  };
}
