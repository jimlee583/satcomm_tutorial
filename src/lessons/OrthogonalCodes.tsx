import { useAnimation } from '../state/useAnimation';
import { latinSquareHops, linearCongruenceSlot } from '../sim/multiuser';
import { textOn, userColor } from '../theme/colors';
import { PlotPanel } from '../viz/PlotPanel';
import { TransportControls } from '../components/TransportControls';
import { Callout, Section } from '../components/Cards';
import { Eq } from '../components/Equation';
import { Term } from '../components/Term';

const N = 5;
const BASE = [3, 0, 4, 1, 2];
const LATIN = latinSquareHops(BASE, 3, N);
const LINEAR_USERS = [
  { a: 1, b: 0 },
  { a: 2, b: 0 },
  { a: 1, b: 2 },
];
const LINEAR = LINEAR_USERS.map(({ a, b }) =>
  Array.from({ length: N }, (_, t) => linearCongruenceSlot(a, b, t, N)),
);
const HOPS = Array.from({ length: N }, (_, t) => t);

/** Users (row indices) that share their slot with another user at hop t. */
function collidersAt(rows: number[][], t: number): number[] {
  return rows
    .map((r, u) => ({ u, s: r[t] }))
    .filter(({ s }, _, all) => all.filter((x) => x.s === s).length > 1)
    .map(({ u }) => u);
}

function Chip({ u, children, bad }: { u: number; children: React.ReactNode; bad?: boolean }) {
  const col = userColor(u);
  return (
    <span className={`chip ${bad ? 'chip-bad' : ''}`} style={{ background: col, color: textOn(col) }}>
      {children}
    </span>
  );
}

/** Hop table: one row per user, one column per hop, plus a per-hop check row. */
function CodeTable({
  rows,
  labels,
  step,
}: {
  rows: number[][];
  labels: React.ReactNode[];
  step: number;
}) {
  return (
    <div className="table-scroll">
      <table className="table code-table">
        <thead>
          <tr>
            <th>hop t</th>
            {HOPS.map((t) => (
              <th key={t} className={t === step ? 'col-hl' : ''}>
                {t}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, u) => (
            <tr key={u}>
              <th>{labels[u]}</th>
              {r.map((s, t) => (
                <td key={t} className={t === step ? 'col-hl' : t > step ? 'future' : ''}>
                  <Chip u={u} bad={t <= step && collidersAt(rows, t).includes(u)}>
                    {s}
                  </Chip>
                </td>
              ))}
            </tr>
          ))}
          <tr>
            <th>check</th>
            {HOPS.map((t) => {
              const hit = collidersAt(rows, t);
              return (
                <td key={t} className={t === step ? 'col-hl' : t > step ? 'future' : ''}>
                  {hit.length ? (
                    <span className="bad-text">✕ {hit.map((u) => `U${u}`).join(' & ')}</span>
                  ) : (
                    <span className="ok-text">✓ distinct</span>
                  )}
                </td>
              );
            })}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/** Small time–frequency grid (slots vertical, hops horizontal) colored by user. */
function MiniGrid({ rows, step }: { rows: number[][]; step: number }) {
  const slotsTopDown = Array.from({ length: N }, (_, i) => N - 1 - i);
  return (
    <div className="minigrid" style={{ gridTemplateColumns: `32px repeat(${N}, 1fr)` }}>
      {slotsTopDown.map((s) => (
        <FragmentRow key={s} s={s} rows={rows} step={step} />
      ))}
      <span />
      {HOPS.map((t) => (
        <span key={t} className="minigrid-axis">
          t{t}
        </span>
      ))}
    </div>
  );
}

function FragmentRow({ s, rows, step }: { s: number; rows: number[][]; step: number }) {
  return (
    <>
      <span className="minigrid-axis">f{s}</span>
      {HOPS.map((t) => {
        const here = rows.map((r, u) => (r[t] === s ? u : -1)).filter((u) => u >= 0);
        const shown = t <= step ? here : [];
        const cls = `minigrid-cell ${t === step ? 'col-hl' : ''} ${shown.length > 1 ? 'hit' : ''}`;
        const style =
          shown.length === 1 ? { background: userColor(shown[0]), color: textOn(userColor(shown[0])) } : {};
        return (
          <span
            key={t}
            className={cls}
            style={style}
            title={
              shown.length
                ? `Slot ${s}, hop ${t}: user${shown.length > 1 ? 's' : ''} ${shown.join(' & ')}`
                : `Slot ${s}, hop ${t}: empty`
            }
          >
            {shown.length > 1 ? '✕' : shown.length === 1 ? `U${shown[0]}` : ''}
          </span>
        );
      })}
    </>
  );
}

export function OrthogonalCodes() {
  const [anim, dispatch] = useAnimation(N - 1, 1);
  const k = anim.step;

  return (
    <>
      <Section title="Orthogonal hopping codes">
        <p>
          Collisions in the independent-random case come from users choosing slots without
          coordination. If users share hop timing, the codes can be designed so that they{' '}
          <em>never</em> share a cell (orthogonal) or share one at a guaranteed low rate. The
          classic design is the{' '}
          <Term tip="An N×N array in which every symbol appears exactly once in each row and each column. Rows = users, columns = hops.">
            Latin-square
          </Term>{' '}
          (offset) code: all users follow one pseudo-random base sequence c(t), and each adds its own
          fixed offset.
        </p>
        <Eq block tex="f_u(t) = \big(c(t) + u\big) \bmod N,\qquad u = 0,\dots,K-1,\quad K \le N" />
        <p>
          At every hop the K users occupy K different slots, so there are no collisions. Each user's
          trajectory is a full permutation of the slots, so it keeps the full hopping processing
          gain. A stronger family is the{' '}
          <Term tip="Hop sequences built from polynomials over a finite field GF(p). The degree-1 case is a linear congruence a·t + b mod p.">
            Reed–Solomon / linear-congruence
          </Term>{' '}
          code over a prime p:
        </p>
        <Eq block tex="f_{a,b}(t) = (a\,t + b) \bmod p:\qquad a_1 = a_2,\ b_1 \ne b_2 \Rightarrow \text{never collide};\qquad a_1 \ne a_2 \Rightarrow \text{exactly one collision per } p \text{ hops}" />
        <p>
          The second rule holds because <Eq tex="(a_1 - a_2)\,t \equiv b_2 - b_1 \pmod p" /> has
          exactly one solution t when p is prime. Slopes give many distinct codes (keys) with a
          bounded, predictable hit rate of about 1/p per pair. Contrast this with an offset code,
          where knowing one user's pattern reveals everyone's.
        </p>
        <p>
          Compare the codes on the hit-probability chart above. With every user on a different
          slope, the Reed–Solomon <em>average</em> hit rate is close to independent random hopping
          over p slots. What changes is the <em>guarantee</em>: no pair of users can ever collide
          more than once per p hops, and users that share a slope are fully orthogonal. Random
          hopping gives no such bound; an unlucky pair can collide repeatedly.
        </p>
      </Section>

      <TransportControls state={anim} dispatch={dispatch} label="Hop" stepLabel={`Hop ${k} of ${N - 1}`} />

      <div className="grid-2 even">
        <PlotPanel
          title="A · Latin-square offset code (N = 5, K = 3)"
          kind="conceptual"
          caption={`Base sequence c(t) = [${BASE.join(', ')}]; user u adds offset u. Every column has three different slots, so the users never collide. Every row visits all five slots.`}
        >
          <CodeTable rows={LATIN} labels={[0, 1, 2].map((u) => `U${u}: c(t)+${u}`)} step={k} />
          <MiniGrid rows={LATIN} step={k} />
        </PlotPanel>
        <PlotPanel
          title="B · Reed–Solomon linear-congruence code (p = 5)"
          kind="conceptual"
          caption="U0 and U2 share slope a = 1 (different b), so they never meet. U1 has slope 2, so it meets U0 once (t = 0) and U2 once (t = 2) per 5 hops."
        >
          <CodeTable
            rows={LINEAR}
            labels={LINEAR_USERS.map(({ a, b }, u) => `U${u}: ${a}t+${b}`)}
            step={k}
          />
          <MiniGrid rows={LINEAR} step={k} />
        </PlotPanel>
      </div>

      <Callout kind="insight" title="Where time permutation fits">
        The slot a user occupies depends only on (hop time t, user u), not on which data block is
        being sent. Each user can therefore use its <strong>own independent time-permutation key</strong>{' '}
        p<sub>u</sub>. Reordering blocks inside its own dwells never creates a collision. To share
        time as well (time hopping), apply the same idea per frame: user u transmits in time slot (d(k)
        + u) mod S of frame k, giving orthogonality in both time and frequency.
      </Callout>

      <Callout kind="assumption" title="Practical caveats">
        <ul style={{ margin: '4px 0', paddingLeft: 18 }}>
          <li>
            Orthogonality requires hop-synchronous users. A user one hop out of alignment can overlap
            another offset sequence.
          </li>
          <li>
            K ≤ N is a hard limit for the offset code. Beyond it, users with the same offset (u mod
            N) collide on every hop. The Reed–Solomon code reuses slopes with a new b once the p − 1
            slopes run out.
          </li>
          <li>
            For TRANSEC, c(t) or the time index would come from a keyed cryptographic generator,
            not a simple PRNG.
          </li>
        </ul>
      </Callout>
    </>
  );
}
