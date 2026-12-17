import type { ReactNode } from 'react';

/** Inline glossary term with a hover/focus explanation. */
export function Term({ tip, children }: { tip: string; children: ReactNode }) {
  return (
    <span className="term" tabIndex={0} data-tip={tip} aria-label={tip}>
      {children}
    </span>
  );
}
