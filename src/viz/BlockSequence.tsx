import { blockColor, textOn } from '../theme/colors';

/** A row of numbered, color-coded data blocks. `null` entries are empty slots. */
export function BlockSequence({
  label,
  blocks,
  highlight,
  dimAfter,
  caption,
  compact,
}: {
  label: string;
  blocks: (number | null)[];
  /** Position (index) to outline. */
  highlight?: number;
  /** Positions > dimAfter are drawn faded (not yet sent/received). */
  dimAfter?: number;
  caption?: string;
  compact?: boolean;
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
          return (
            <div
              key={pos}
              className={`block ${highlight === pos ? 'hl' : ''} ${faded ? 'faded' : ''}`}
              style={{ background: col, color: textOn(col) }}
              title={`Position ${pos}: data block ${b}`}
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
