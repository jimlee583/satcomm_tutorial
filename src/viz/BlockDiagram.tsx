import type { KeyboardEvent } from 'react';

export interface DNode {
  id: string;
  label: string;
  sub?: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  /** Hover tooltip. */
  tip?: string;
}

export interface DEdge {
  from: string;
  to: string;
  label?: string;
}

export interface DGroup {
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

const W = 118;
const H = 50;

/**
 * Clickable SVG processing-chain diagram. Nodes are positioned in viewBox
 * units; edges route from the right side of one node to the left side of the
 * next (with an elbow if they are on different rows).
 */
export function BlockDiagram({
  nodes,
  edges,
  groups = [],
  width,
  height,
  active,
  onSelect,
  dim,
  ariaLabel,
}: {
  nodes: DNode[];
  edges: DEdge[];
  groups?: DGroup[];
  width: number;
  height: number;
  active?: string | null;
  onSelect?: (id: string) => void;
  dim?: ReadonlySet<string>;
  ariaLabel: string;
}) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const box = (n: DNode) => ({ w: n.w ?? W, h: n.h ?? H });

  const onKey = (e: KeyboardEvent, id: string) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect?.(id);
    }
  };

  return (
    <div className="diagram">
      <svg viewBox={`0 0 ${width} ${height}`} role="group" aria-label={ariaLabel}>
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--muted)" />
          </marker>
        </defs>
        {groups.map((g) => (
          <g key={g.label}>
            <rect className="dgroup" x={g.x} y={g.y} width={g.w} height={g.h} rx={10} />
            <text className="dgroup-label" x={g.x + 10} y={g.y + 16}>
              {g.label}
            </text>
          </g>
        ))}
        {edges.map((e, i) => {
          const a = byId.get(e.from);
          const b = byId.get(e.to);
          if (!a || !b) return null;
          const ab = box(a);
          const bb = box(b);
          let d: string;
          let lx: number;
          let ly: number;
          const ay = a.y + ab.h / 2;
          const by = b.y + bb.h / 2;
          if (Math.abs(a.x - b.x) < 1 && b.y > a.y) {
            // stacked: straight down
            const x = a.x + ab.w / 2;
            d = `M ${x} ${a.y + ab.h} L ${x} ${b.y - 2}`;
            lx = x + 6;
            ly = (a.y + ab.h + b.y) / 2;
          } else if (b.x >= a.x + ab.w) {
            // forward: right side of a → left side of b, orthogonal H-V-H route
            const x1 = a.x + ab.w;
            const x2 = b.x - 2;
            const mx = (x1 + b.x) / 2;
            d = Math.abs(ay - by) < 1 ? `M ${x1} ${ay} L ${x2} ${by}` : `M ${x1} ${ay} L ${mx} ${ay} L ${mx} ${by} L ${x2} ${by}`;
            lx = mx;
            ly = Math.min(ay, by) - 6;
          } else if (Math.abs(ay - by) < 1 && b.x + bb.w <= a.x) {
            // backward on the same row: left side of a → right side of b
            d = `M ${a.x} ${ay} L ${b.x + bb.w + 2} ${by}`;
            lx = (a.x + b.x + bb.w) / 2;
            ly = ay - 6;
          } else {
            // wrap to a lower row: bottom of a, across, into the top of b
            const x1 = a.x + ab.w / 2;
            const y1 = a.y + ab.h;
            const x2 = b.x + bb.w / 2;
            const y2 = b.y;
            const my = (y1 + y2) / 2;
            d = `M ${x1} ${y1} L ${x1} ${my} L ${x2} ${my} L ${x2} ${y2 - 2}`;
            lx = (x1 + x2) / 2;
            ly = my - 5;
          }
          const faded = dim && (dim.has(e.from) || dim.has(e.to));
          return (
            <g key={i} opacity={faded ? 0.3 : 1}>
              <path className="dwire" d={d} markerEnd="url(#arrow)" />
              {e.label && (
                <text className="dlabel" x={lx} y={ly} textAnchor="middle">
                  {e.label}
                </text>
              )}
            </g>
          );
        })}
        {nodes.map((n) => {
          const { w, h } = box(n);
          const cls = `dblock ${active === n.id ? 'active' : ''} ${dim?.has(n.id) ? 'dim' : ''}`;
          return (
            <g
              key={n.id}
              className={cls}
              tabIndex={onSelect ? 0 : -1}
              role={onSelect ? 'button' : undefined}
              aria-pressed={onSelect ? active === n.id : undefined}
              aria-label={n.label}
              onClick={() => onSelect?.(n.id)}
              onKeyDown={(e) => onKey(e, n.id)}
            >
              {n.tip && <title>{n.tip}</title>}
              <rect x={n.x} y={n.y} width={w} height={h} rx={8} />
              <text x={n.x + w / 2} y={n.y + (n.sub ? h / 2 - 3 : h / 2 + 4)} textAnchor="middle">
                {n.label}
              </text>
              {n.sub && (
                <text className="sub" x={n.x + w / 2} y={n.y + h / 2 + 12} textAnchor="middle">
                  {n.sub}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
