import { useState, type ReactNode } from 'react';

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="lesson-section">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

export function WorkedExample({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="panel worked">
      <button className="worked-toggle" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="tag">Worked example</span> {title} <span className="chev">{open ? '▾' : '▸'}</span>
      </button>
      {open && <div className="worked-body">{children}</div>}
    </div>
  );
}

export function Callout({
  kind = 'note',
  title,
  children,
}: {
  kind?: 'note' | 'assumption' | 'insight';
  title?: string;
  children: ReactNode;
}) {
  const label = title ?? { note: 'Note', assumption: 'Simplifying assumption', insight: 'Key insight' }[kind];
  return (
    <aside className={`callout callout-${kind}`}>
      <strong>{label}</strong>
      <div>{children}</div>
    </aside>
  );
}

/** Two-column key/value table for derived quantities. */
export function KV({ rows }: { rows: [ReactNode, ReactNode, ReactNode?][] }) {
  return (
    <table className="kv">
      <tbody>
        {rows.map(([k, v, note], i) => (
          <tr key={i}>
            <th>{k}</th>
            <td>{v}</td>
            {note !== undefined && <td className="muted">{note}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
