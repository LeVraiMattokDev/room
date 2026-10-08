import { PixelCanvas, seedOf, withAlpha } from '../pixel/canvas';
import type { Palette } from '../pixel/palette';
import { buildBackdrop, backdropDefs } from './backdrop';
import { getObjectDef } from './registry';
import { getTheme } from './themes';
import { canvasNode, g, type SNode } from './svgtree';
import { ROOM_W, ROOM_H, type Anim, type Lang, type Light, type ObjectArt, type PlacedObject, type RoomData, type ThemeDef } from './types';

// ───────────────────────────── object art cache ─────────────────────────────

const artCache = new Map<string, ObjectArt>();

/** Content can change the art (e.g. photos in frames), so it is part of the key. */
export function getArt(o: PlacedObject, t: ThemeDef): ObjectArt | null {
  const def = getObjectDef(o.type);
  if (!def) return null;
  const variant = def.variants.some((v) => v.id === o.variant) ? o.variant : def.variants[0].id;
  const contentKey = def.artUsesContent ? JSON.stringify(o.content ?? null) : '';
  const key = `${t.id}|${o.type}|${variant}|${contentKey}`;
  const hit = artCache.get(key);
  if (hit) return hit;
  const art = def.draw({ p: t.palette, variant, content: o.content, seed: seedOf(o.type + variant) });
  if (artCache.size > 600) artCache.clear();
  artCache.set(key, art);
  return art;
}

// ───────────────────────────── animation nodes ─────────────────────────────

/** Extra @keyframes needed by frame sequences, collected per scene render. */
export class KeyframeBag {
  private rules = new Map<string, string>();
  frames(sequence: number[], frame: number): string {
    const name = `rm-k${seedOf(sequence.join(',') + ':' + frame).toString(36)}`;
    if (!this.rules.has(name)) {
      const n = sequence.length;
      const stops: string[] = [];
      sequence.forEach((f, i) => {
        const a = ((i / n) * 100).toFixed(3);
        stops.push(`${a}%{opacity:${f === frame ? 1 : 0}}`);
      });
      stops.push(`100%{opacity:${sequence[0] === frame ? 1 : 0}}`);
      this.rules.set(name, `@keyframes ${name}{${stops.join('')}}`);
    }
    return name;
  }
  css(): string {
    return [...this.rules.values()].join('');
  }
}

function animNodes(anims: Anim[] | undefined, kf: KeyframeBag): SNode[] {
  if (!anims) return [];
  const out: SNode[] = [];
  for (const a of anims) {
    const delay = a.kind !== 'fall' && a.delay ? `animation-delay:${a.delay}s;` : '';
    if (a.kind === 'frames') {
      const seq = a.sequence ?? a.frames.map((_, i) => i);
      a.frames.forEach((f, i) => {
        if (f.isEmpty()) return;
        const name = kf.frames(seq, i);
        out.push(
          canvasNode(f, {
            class: 'rm-frame',
            opacity: seq[0] === i ? undefined : 0,
            style: `animation-name:${name};animation-duration:${a.duration}s;${delay}`,
          }),
        );
      });
    } else if (a.kind === 'breathe') {
      out.push(canvasNode(a.canvas, { class: 'rm-breathe', style: `--lo:${a.min};--hi:${a.max};animation-duration:${a.duration}s;${delay}` }));
    } else if (a.kind === 'rise') {
      out.push(canvasNode(a.canvas, { class: 'rm-rise', opacity: 0, style: `--dy:${a.dy}px;animation-duration:${a.duration}s;${delay}` }));
    } else if (a.kind === 'fall') {
      out.push(
        g({ transform: `translate(0 ${-a.h})`, opacity: a.opacity }, [
          canvasNode(a.canvas, { class: 'rm-fall', style: `--h:${a.h}px;animation-duration:${a.duration}s` }),
        ]),
      );
    }
  }
  return out;
}

// ───────────────────────────── lights + vignette ─────────────────────────────

const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const lightCache = new Map<string, PixelCanvas>();

/** A dithered, banded radial light — reads as a soft glow but stays pixel-true. */
export function lightCanvas(r: number, colour: string, strength: number): PixelCanvas {
  const key = `${r}|${colour}|${strength}`;
  const hit = lightCache.get(key);
  if (hit) return hit;
  const size = r * 2 + 1;
  const c = new PixelCanvas(size, size);
  const LEVELS = 6;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const d = Math.sqrt((x - r) ** 2 + (y - r) ** 2) / r;
      if (d >= 1) continue;
      const v = (1 - d) ** 1.8 * LEVELS;
      const lvl = Math.floor(v + BAYER4[y % 4][x % 4] / 16);
      if (lvl <= 0) continue;
      c.px(x, y, withAlpha(colour, (Math.min(lvl, LEVELS) / LEVELS) * strength));
    }
  lightCache.set(key, c);
  return c;
}

function lightNode(l: Light, ox: number, oy: number, p: Palette): SNode {
  const c = lightCanvas(l.r, p[l.color], l.strength);
  return canvasNode(c, {
    transform: `translate(${ox + l.x - l.r} ${oy + l.y - l.r})`,
    class: l.flicker ? 'rm-flicker' : undefined,
  });
}

let vignetteCache: { key: string; node: SNode } | null = null;

export function vignette(p: Palette): SNode {
  if (vignetteCache?.key === p.void) return vignetteCache.node;
  const c = new PixelCanvas(ROOM_W, ROOM_H);
  for (let y = 0; y < ROOM_H; y++)
    for (let x = 0; x < ROOM_W; x++) {
      const dx = (x - ROOM_W / 2) / (ROOM_W / 2);
      const dy = (y - ROOM_H * 0.45) / (ROOM_H * 0.62);
      const d = Math.sqrt(dx * dx + dy * dy);
      const v = Math.max(0, d - 0.62) / 0.5; // 0 → 1 toward corners
      const lvl = Math.floor(v * 5 + BAYER4[y % 4][x % 4] / 16);
      if (lvl > 0) c.px(x, y, withAlpha(p.void, Math.min(lvl, 5) * 0.11));
    }
  const node = canvasNode(c, { class: 'rm-vignette' });
  vignetteCache = { key: p.void, node };
  return node;
}

// ───────────────────────────── object nodes ─────────────────────────────

export interface ObjectNodeOpts {
  interactive: boolean;
  lang: Lang;
  /** Editor: everything is selectable, including decor. */
  editor?: boolean;
}

export function objectLabel(o: PlacedObject, lang: Lang): string {
  const def = getObjectDef(o.type);
  return o.label?.trim() || def?.label[lang] || o.type;
}

export function objectNode(o: PlacedObject, t: ThemeDef, kf: KeyframeBag, opts: ObjectNodeOpts): SNode | null {
  const def = getObjectDef(o.type);
  const art = getArt(o, t);
  if (!def || !art) return null;
  const isInteractive = opts.editor || (opts.interactive && def.category !== 'decor');
  const inner: SNode[] = [];
  if (isInteractive) {
    inner.push({
      tag: 'path',
      attrs: { d: art.base.outlinePath(), fill: t.palette.outline, class: 'rm-outline' },
    });
  }
  inner.push(canvasNode(art.base, { class: 'rm-art' }));
  inner.push(...animNodes(art.anims, kf));
  const body = o.flip ? g({ transform: `translate(${art.w} 0) scale(-1 1)` }, inner) : g({}, inner);
  return g(
    {
      transform: `translate(${o.x} ${o.y})`,
      class: isInteractive ? 'rm-obj' : 'rm-deco',
      'data-id': o.id,
      tabindex: isInteractive && !opts.editor ? 0 : undefined,
      role: isInteractive && !opts.editor ? 'button' : undefined,
      'aria-label': isInteractive ? objectLabel(o, opts.lang) : undefined,
    },
    [body],
  );
}

export function objectLights(o: PlacedObject, t: ThemeDef): SNode[] {
  const art = getArt(o, t);
  if (!art?.lights) return [];
  return art.lights.map((l) => {
    const lx = o.flip ? art.w - 1 - l.x : l.x;
    return lightNode({ ...l, x: lx }, o.x, o.y, t.palette);
  });
}

/** Painter's order: higher bottom edge = further back. */
export function sortObjects(objects: PlacedObject[], t: ThemeDef): PlacedObject[] {
  return [...objects].sort((a, b) => {
    const ga = getObjectDef(a.type)?.ground ? 0 : 1;
    const gb = getObjectDef(b.type)?.ground ? 0 : 1;
    if (ga !== gb) return ga - gb;
    const ha = getArt(a, t)?.h ?? 0;
    const hb = getArt(b, t)?.h ?? 0;
    return a.y + ha - (b.y + hb);
  });
}

// ───────────────────────────── whole scene ─────────────────────────────

export interface SceneOpts {
  lang: Lang;
  interactive: boolean;
}

export function buildScene(room: RoomData, opts: SceneOpts): SNode {
  const t = getTheme(room.theme);
  const back = buildBackdrop(t);
  const kf = new KeyframeBag();
  const byLayer = { wall: [] as PlacedObject[], floor: [] as PlacedObject[], front: [] as PlacedObject[] };
  for (const o of room.objects) {
    const def = getObjectDef(o.type);
    if (def) byLayer[def.layer].push(o);
  }
  const nodeOpts = { interactive: opts.interactive, lang: opts.lang };
  const layer = (name: keyof typeof byLayer) => sortObjects(byLayer[name], t).map((o) => objectNode(o, t, kf, nodeOpts));
  const lights = (name: keyof typeof byLayer) => byLayer[name].flatMap((o) => objectLights(o, t));

  const wallNodes = layer('wall');
  const floorNodes = layer('floor');
  const frontNodes = layer('front');

  const scene = g({}, [
    backdropDefs(),
    back.far,
    back.glass,
    g({ class: 'rm-layer', 'data-depth': 'wall' }, [
      back.wall,
      ...wallNodes,
      g({ class: 'rm-lights' }, lights('wall')),
    ]),
    g({ class: 'rm-layer', 'data-depth': 'floor' }, [
      ...floorNodes,
      g({ class: 'rm-lights' }, lights('floor')),
    ]),
    g({ class: 'rm-layer', 'data-depth': 'front' }, [
      ...frontNodes,
      g({ class: 'rm-lights' }, lights('front')),
    ]),
    vignette(t.palette),
  ]);
  return {
    tag: 'svg',
    attrs: {
      xmlns: 'http://www.w3.org/2000/svg',
      viewBox: `0 0 ${ROOM_W} ${ROOM_H}`,
      'shape-rendering': 'crispEdges',
      class: 'rm-svg',
    },
    children: [{ tag: 'style', text: ROOM_CSS + kf.css() }, ...(scene.children ?? [])],
  };
}

// ───────────────────────────── CSS ─────────────────────────────

/**
 * Scene stylesheet. All motion is slow; everything stops under
 * prefers-reduced-motion. Parallax reads --px/--py (−1…1) set by the client.
 */
export const ROOM_CSS = `
.rm-svg{shape-rendering:crispEdges;--px:0;--py:0}
.rm-layer{will-change:transform}
.rm-layer[data-depth=far]{transform:translate(calc(var(--px)*2.5px),calc(var(--py)*1.5px))}
.rm-layer[data-depth=floor]{transform:translate(calc(var(--px)*-1.5px),calc(var(--py)*-0.75px))}
.rm-layer[data-depth=front]{transform:translate(calc(var(--px)*-4px),calc(var(--py)*-2px))}
.rm-lights{mix-blend-mode:screen;pointer-events:none}
.rm-vignette{pointer-events:none}
.rm-fall{animation:rm-fall linear infinite}
@keyframes rm-fall{from{transform:translateY(0)}to{transform:translateY(var(--h))}}
.rm-drift{animation:rm-drift linear infinite}
@keyframes rm-drift{from{transform:translateX(0)}to{transform:translateX(var(--dx))}}
.rm-breathe{animation:rm-breathe ease-in-out infinite alternate}
@keyframes rm-breathe{from{opacity:var(--lo)}to{opacity:var(--hi)}}
.rm-flicker{animation:rm-flicker 7s linear infinite}
@keyframes rm-flicker{0%,100%{opacity:1}8%{opacity:.93}10%{opacity:1}46%{opacity:.97}48%{opacity:.9}51%{opacity:1}77%{opacity:.95}}
.rm-drip{animation:rm-drip linear infinite}
@keyframes rm-drip{0%{transform:translateY(0);opacity:0}6%{opacity:1}88%{opacity:1}100%{transform:translateY(var(--dy));opacity:0}}
.rm-rise{animation:rm-rise ease-out infinite}
@keyframes rm-rise{0%{transform:translateY(0);opacity:0}25%{opacity:.85}100%{transform:translateY(var(--dy));opacity:0}}
.rm-frame{animation-iteration-count:infinite;animation-timing-function:step-end}
.rm-outline{opacity:0;transition:opacity .35s ease;pointer-events:none}
.rm-art{transition:filter .35s ease}
.rm-obj{cursor:pointer;outline:none}
.rm-obj:hover .rm-outline,.rm-obj:focus-visible .rm-outline,.rm-obj.is-hot .rm-outline{opacity:.9}
.rm-obj:hover .rm-art,.rm-obj:focus-visible .rm-art,.rm-obj.is-hot .rm-art{filter:brightness(1.18) saturate(1.1)}
@media (prefers-reduced-motion:reduce){
.rm-svg *{animation:none!important;transition:none!important}
.rm-layer{transform:none!important}
}
`;
