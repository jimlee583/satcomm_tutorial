import katex from 'katex';
import 'katex/dist/katex.min.css';
import { useMemo } from 'react';

/** KaTeX-rendered equation. `block` renders display-style on its own line. */
export function Eq({ tex, block = false }: { tex: string; block?: boolean }) {
  const html = useMemo(
    () => katex.renderToString(tex, { displayMode: block, throwOnError: false, strict: false }),
    [tex, block],
  );
  return block ? (
    <div className="eq-block" dangerouslySetInnerHTML={{ __html: html }} />
  ) : (
    <span className="eq-inline" dangerouslySetInnerHTML={{ __html: html }} />
  );
}
