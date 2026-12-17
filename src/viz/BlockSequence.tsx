import { blockColor, textOn } from '../theme/colors';

/** A row of numbered, color-coded data blocks. `null` entries are empty slots. */
export function BlockSequence({
  label,
  blocks,
  highlight,
  dimAfter,
  caption,
  compact,
  marked,
}: {
  label: string;
  blocks: (number | null)[];
  /** Position (index) to outline. */
  highlight?: number;
  /** Positions > dimAfter are drawn faded (not yet sent/received). */
  dimAfter?: number;
  caption?: string;
  compact?: boolean;
  /** Positions to draw as corrupted (e.g. hit by a jammer burst). */
  marked?: ReadonlySet<number>;
}) {
  return (
    <div className="blockseq">
      <div className="blockseq-label">
        {label}
        {caption && <span className="muted"> · {caption}</span>}
      </div>
      <div className={`blockseq-row ${compact ? 'compact' : ''}`}>
        {blocks.map((b, pos) => {
          const faded = dimAfter !== undefined && pos > dimAfter;
          if (b === null) {
            return (
              <div
                key={pos}
                className={`block empty ${highlight === pos ? 'hl' : ''}`}
                title={`Position ${pos}: empty`}
              >
                <span className="pos">{pos}</span>
              </div>
            );
          }
          const col = blockColor(b);
          const bad = marked?.has(pos);
          return (
            <div
              key={pos}
              className={`block ${highlight === pos ? 'hl' : ''} ${faded ? 'faded' : ''} ${bad ? 'bad' : ''}`}
              style={{ background: col, color: textOn(col) }}
              title={`Position ${pos}: data block ${b}${bad ? ' (corrupted)' : ''}`}
            >
              {b}
              <span className="pos">{pos}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
