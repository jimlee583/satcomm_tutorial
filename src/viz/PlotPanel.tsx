import type { ReactNode } from 'react';

export type PlotKind = 'conceptual' | 'quantitative';

const BADGE_TEXT: Record<PlotKind, string> = {
  conceptual: 'Conceptual: illustrative, not to scale',
  quantitative: 'Quantitative: axes computed from current parameters',
};

export function PlotBadge({ kind }: { kind: PlotKind }) {
  return (
    <span className={`badge badge-${kind}`} title={BADGE_TEXT[kind]}>
      {kind === 'conceptual' ? 'Conceptual' : 'Quantitative'}
    </span>
  );
}

/** Card wrapper every visualization sits in: title, Conceptual/Quantitative badge, caption. */
export function PlotPanel({
  title,
  kind,
  caption,
  actions,
  children,
}: {
  title: string;
  kind: PlotKind;
  caption?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <figure className="panel plot-panel">
      <header className="panel-header">
        <h3>{title}</h3>
        <div className="panel-actions">
          {actions}
          <PlotBadge kind={kind} />
        </div>
      </header>
      <div className="plot-body">{children}</div>
      {caption && <figcaption className="caption">{caption}</figcaption>}
    </figure>
  );
}
