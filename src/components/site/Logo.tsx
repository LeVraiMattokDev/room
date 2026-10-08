import { PixelCanvas } from '@/lib/pixel/canvas';
import { drawText, textWidth } from '@/lib/pixel/font';

/** Pixel wordmark: a tiny lit window + "ROOM". */
function logoPaths() {
  const tw = textWidth('ROOM');
  const c = new PixelCanvas(tw + 10, 7);
  // window
  c.box(0, 0, 7, 7, '#f0a64b');
  c.rect(1, 1, 5, 5, '#ffcc6a');
  c.vline(3, 1, 5, '#f0a64b');
  c.hline(1, 3, 5, '#f0a64b');
  drawText(c, 'ROOM', 10, 1, '#efe8f7');
  return { w: c.w, h: c.h, paths: c.toPaths() };
}

const LOGO = logoPaths();

export function Logo({ scale = 4 }: { scale?: number }) {
  return (
    <svg
      width={LOGO.w * scale}
      height={LOGO.h * scale}
      viewBox={`0 0 ${LOGO.w} ${LOGO.h}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label="Room"
    >
      {LOGO.paths.map((p, i) => (
        <path key={i} d={p.d} fill={p.fill} />
      ))}
    </svg>
  );
}
