'use client';

import { useMemo, useRef, useState, type ReactElement } from 'react';
import { backdropDefs, buildBackdrop } from '@/lib/room/backdrop';
import { getObjectDef } from '@/lib/room/registry';
import { KeyframeBag, ROOM_CSS, getArt, objectLights, objectNode, sortObjects, vignette } from '@/lib/room/scene';
import { getTheme } from '@/lib/room/themes';
import { GRID, ROOM_H, ROOM_W, type Lang, type PlacedObject, type RoomData } from '@/lib/room/types';
import { renderTree } from '../room/SvgTree';

const EDITOR_CSS = `
.rm-obj{cursor:grab}
.rm-obj.is-sel .rm-outline{opacity:1}
.rm-obj.is-sel .rm-art{filter:brightness(1.12)}
.is-dragging .rm-obj{cursor:grabbing}
.rm-hidden .rm-art{opacity:.45}
`;

interface Props {
  room: RoomData;
  selected: string | null;
  lang: Lang;
  hiddenIds: Set<string>;
  onSelect: (id: string | null) => void;
  onMove: (id: string, x: number, y: number) => void;
  onDragStart: () => void;
}

const snap = (v: number) => Math.round(v / GRID) * GRID;

export function EditorStage({ room, selected, lang, hiddenIds, onSelect, onMove, onDragStart }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: string; dx: number; dy: number; w: number; h: number; started: boolean } | null>(null);
  /** Panning the zoomed stage by dragging on empty space. */
  const pan = useRef<{ x: number; left: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const kf = useRef(new KeyframeBag()).current;
  const cache = useRef(new WeakMap<PlacedObject, { theme: string; el: ReactElement; lights: ReactElement[] }>()).current;

  const theme = getTheme(room.theme);
  const statics = useMemo(() => {
    const b = buildBackdrop(theme);
    return {
      defs: renderTree(backdropDefs(), 'defs'),
      far: renderTree(b.far, 'far'),
      glass: renderTree(b.glass, 'glass'),
      wall: renderTree(b.wall, 'wall'),
      vignette: renderTree(vignette(theme.palette), 'vignette'),
    };
  }, [theme]);

  // Object elements are cached by object identity: moving one object only rebuilds that one.
  const layers = { wall: [] as ReactElement[], floor: [] as ReactElement[], front: [] as ReactElement[] };
  const lights = { wall: [] as ReactElement[], floor: [] as ReactElement[], front: [] as ReactElement[] };
  for (const o of sortObjects(room.objects, theme)) {
    const def = getObjectDef(o.type);
    if (!def) continue;
    let hit = cache.get(o);
    if (!hit || hit.theme !== theme.id) {
      const node = objectNode(o, theme, kf, { interactive: true, lang, editor: true });
      if (!node) continue;
      hit = {
        theme: theme.id,
        el: renderTree(node, 0),
        lights: objectLights(o, theme).map((l, i) => renderTree(l, i)),
      };
      cache.set(o, hit);
    }
    const cls = [o.id === selected ? 'is-sel' : '', hiddenIds.has(o.id) ? 'rm-hidden' : ''].join(' ');
    layers[def.layer].push(
      <g key={o.id} className={cls}>
        {hit.el}
      </g>,
    );
    lights[def.layer].push(<g key={o.id}>{hit.lights}</g>);
  }

  const toSvg = (e: React.PointerEvent) => {
    const svg = svgRef.current!;
    const p = svg.createSVGPoint();
    p.x = e.clientX;
    p.y = e.clientY;
    return p.matrixTransform(svg.getScreenCTM()!.inverse());
  };

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const el = (e.target as Element).closest('.rm-obj') as SVGGElement | null;
    const id = el?.dataset.id;
    if (!id) {
      onSelect(null);
      const box = svgRef.current?.parentElement;
      if (box && box.scrollWidth > box.clientWidth) {
        pan.current = { x: e.clientX, left: box.scrollLeft };
        svgRef.current?.setPointerCapture(e.pointerId);
      }
      return;
    }
    const o = room.objects.find((x) => x.id === id);
    if (!o) return;
    onSelect(id);
    const art = getArt(o, theme);
    const pt = toSvg(e);
    drag.current = { id, dx: pt.x - o.x, dy: pt.y - o.y, w: art?.w ?? 10, h: art?.h ?? 10, started: false };
    svgRef.current?.setPointerCapture(e.pointerId);
    e.preventDefault();
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (pan.current) {
      const box = svgRef.current?.parentElement;
      if (box) box.scrollLeft = pan.current.left - (e.clientX - pan.current.x);
      return;
    }
    const d = drag.current;
    if (!d) return;
    const pt = toSvg(e);
    const x = Math.max(-d.w + 8, Math.min(ROOM_W - 8, snap(pt.x - d.dx)));
    const y = Math.max(-d.h + 8, Math.min(ROOM_H - 4, snap(pt.y - d.dy)));
    if (!d.started) {
      d.started = true;
      setDragging(true);
      onDragStart();
    }
    onMove(d.id, x, y);
  };

  const end = (e: React.PointerEvent<SVGSVGElement>) => {
    if (pan.current) {
      pan.current = null;
      svgRef.current?.releasePointerCapture(e.pointerId);
      return;
    }
    if (!drag.current) return;
    svgRef.current?.releasePointerCapture(e.pointerId);
    drag.current = null;
    setDragging(false);
  };

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${ROOM_W} ${ROOM_H}`}
      shapeRendering="crispEdges"
      className={`rm-svg editor-svg${dragging ? ' is-dragging' : ''}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <style dangerouslySetInnerHTML={{ __html: ROOM_CSS + EDITOR_CSS + kf.css() }} />
      {statics.defs}
      {statics.far}
      {statics.glass}
      <g className="rm-layer" data-depth="wall">
        {statics.wall}
        {layers.wall}
        <g className="rm-lights">{lights.wall}</g>
      </g>
      <g className="rm-layer" data-depth="floor">
        {layers.floor}
        <g className="rm-lights">{lights.floor}</g>
      </g>
      <g className="rm-layer" data-depth="front">
        {layers.front}
        <g className="rm-lights">{lights.front}</g>
      </g>
      {statics.vignette}
      {dragging && (
        <g pointerEvents="none">
          <defs>
            <pattern id="ed-grid" width="8" height="8" patternUnits="userSpaceOnUse">
              <path d="M0 0h8v1H0zM0 0h1v8H0z" fill="#ffd88a" fillOpacity="0.07" />
            </pattern>
          </defs>
          <rect width={ROOM_W} height={ROOM_H} fill="url(#ed-grid)" />
          <rect y={138} width={ROOM_W} height={1} fill="#ffd88a" fillOpacity="0.25" />
        </g>
      )}
    </svg>
  );
}

/** Small preview of an object's art, for the catalog. */
export function ObjectThumb({ type, variant, themeId, size = 56 }: { type: string; variant?: string; themeId: string; size?: number }) {
  const theme = getTheme(themeId);
  const def = getObjectDef(type);
  const el = useMemo(() => {
    if (!def) return null;
    const o: PlacedObject = { id: 'thumb', type, variant: variant ?? def.variants[0].id, x: 0, y: 0 };
    const art = getArt(o, theme);
    if (!art) return null;
    return { art, node: renderTree({ tag: 'g', children: art.base.toPaths().map((r) => ({ tag: 'path', attrs: { d: r.d, fill: r.fill, 'fill-opacity': r.opacity } })) }) };
  }, [def, type, variant, theme]);
  if (!el) return null;
  const { art } = el;
  const pad = 2;
  const box = Math.max(art.w, art.h) + pad * 2;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`${(art.w - box) / 2} ${(art.h - box) / 2} ${box} ${box}`}
      shapeRendering="crispEdges"
      aria-hidden
    >
      {el.node}
    </svg>
  );
}
