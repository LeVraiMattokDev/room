import type { Stats } from '@/lib/services/visits';

/** 30-day bar chart, drawn as pixel bars (each bar 6 units wide, 1 gap). */
export function StatsChart({ stats, labels }: { stats: Stats; labels: { views: string; visitors: string } }) {
  const H = 60;
  const max = Math.max(1, ...stats.days.map((d) => d.views));
  const W = stats.days.length * 7;
  return (
    <figure className="stats-chart">
      <svg viewBox={`0 0 ${W} ${H + 1}`} preserveAspectRatio="none" shapeRendering="crispEdges" role="img" aria-label={`${labels.views}: ${stats.totals.views}`}>
        <rect x="0" y={H} width={W} height="1" fill="var(--line)" />
        {stats.days.map((d, i) => {
          const h = Math.round((d.views / max) * (H - 2));
          const u = Math.round((d.uniques / max) * (H - 2));
          return (
            <g key={d.day}>
              <title>{`${d.day} · ${labels.views} ${d.views} · ${labels.visitors} ${d.uniques}`}</title>
              <rect x={i * 7} y={H - h} width="6" height={h} fill="var(--line-strong)" />
              <rect x={i * 7} y={H - u} width="6" height={u} fill="var(--accent)" />
            </g>
          );
        })}
      </svg>
      <figcaption className="stats-legend">
        <span><i style={{ background: 'var(--accent)' }} /> {labels.visitors}</span>
        <span><i style={{ background: 'var(--line-strong)' }} /> {labels.views}</span>
      </figcaption>
    </figure>
  );
}
