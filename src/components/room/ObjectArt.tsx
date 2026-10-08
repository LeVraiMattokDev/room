import { getObjectDef } from '@/lib/room/registry';
import { getArt } from '@/lib/room/scene';
import { getTheme } from '@/lib/room/themes';

/** Server-rendered static art of one object (catalog, landing page). */
export function ObjectArt({ type, variant, size = 96, theme = 'lofi-night', content }: { type: string; variant?: string; size?: number; theme?: string; content?: unknown }) {
  const def = getObjectDef(type);
  if (!def) return null;
  const art = getArt({ id: 'art', type, variant: variant ?? def.variants[0].id, x: 0, y: 0, content }, getTheme(theme));
  if (!art) return null;
  const box = Math.max(art.w, art.h) + 4;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`${(art.w - box) / 2} ${(art.h - box) / 2} ${box} ${box}`}
      shapeRendering="crispEdges"
      aria-hidden
    >
      {art.base.toPaths().map((p, i) => (
        <path key={i} d={p.d} fill={p.fill} fillOpacity={p.opacity} />
      ))}
    </svg>
  );
}
