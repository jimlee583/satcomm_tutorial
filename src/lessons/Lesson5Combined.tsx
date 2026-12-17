import { useMemo, useState } from 'react';
import { useAnimation } from '../state/useAnimation';
import { TF_VIEWS, tfMapping, type TfView } from '../sim/resourceGrid';
import { HOP_PATTERNS, hopPattern, type HopPatternKind } from '../sim/hopping';
import { invertPermutation, randomPermutation, blockInterleaver } from '../sim/permutation';
import { blockColor, textOn } from '../theme/colors';
import { BlockGridPlot } from '../viz/BlockGridPlot';
import { PlotPanel } from '../viz/PlotPanel';
import { TransportControls } from '../components/TransportControls';
import { Callout, Section, WorkedExample } from '../components/Cards';
import { Eq } from '../components/Equation';
import { Term } from '../components/Term';
import { KnowledgeCheck } from '../components/KnowledgeCheck';
import { QUIZZES } from './content/quizzes';

const N_BLOCKS = 12;
const N_SLOTS = 12;

type PermKind = 'interleaver' | 'random';

export default function Lesson5Combined() {
  const [view, setView] = useState<TfView>('original');
  const [pattern, setPattern] = useState<HopPatternKind>('permuted');
  const [permKind, setPermKind] = useState<PermKind>('interleaver');
  const [seed, setSeed] = useState(3);
  const [anim, dispatch] = useAnimation(N_BLOCKS - 1, 3);

  const perm = useMemo(
    () => (permKind === 'interleaver' ? blockInterleaver(3, 4) : randomPermutation(N_BLOCKS, seed)),
    [permKind, seed],
  );
  const inv = useMemo(() => invertPermutation(perm), [perm]);
  const hops = useMemo(() => hopPattern(pattern, N_SLOTS, N_BLOCKS, seed), [pattern, seed]);
  const mapping = useMemo(
    () => tfMapping(view, perm, N_SLOTS, pattern, seed),
    [view, perm, pattern, seed],
  );
  const orig = useMemo(() => tfMapping('original', perm, N_SLOTS, pattern, seed), [perm, pattern, seed]);

  const desc = TF_VIEWS.find((v) => v.id === view)!.description;

  return (
    <article className="lesson">
      <Section title="Concepts">
        <p>
          Combining the two ideas gives a{' '}
          <Term tip="Each data block is remapped to a different (time, frequency) resource cell. The mapping is set by a permutation key and a hop key.">
            time–frequency permutation
          </Term>
          . The permutation decides <em>when</em> each block is sent. The hop pattern decides{' '}
          <em>where</em> in frequency each transmission time slot sits. Block b lands in cell
        </p>
        <Eq block tex="(t_b,\ f_b) = \big(q[b],\ c_{q[b]}\big),\qquad q = p^{-1}" />
        <p>
          Frequency is tied to <em>transmission time</em>, not to the block. Consecutive data
          blocks are separated in time by the interleaver and in frequency by the hop pattern, so a
          narrowband jammer or a short fade now hits a scattered set of blocks.
        </p>
      </Section>

      <div className="toolbar">
        <div className="seg" role="tablist" aria-label="Representation">
          {TF_VIEWS.map((v) => (
            <button
              key={v.id}
              role="tab"
              aria-selected={view === v.id}
              className={view === v.id ? 'on' : ''}
              onClick={() => setView(v.id)}
            >
              {v.label}
            </button>
          ))}
        </div>
        <label>
          Permutation{' '}
          <select value={permKind} onChange={(e) => setPermKind(e.target.value as PermKind)}>
            <option value="interleaver">3×4 block interleaver</option>
            <option value="random">Seeded pseudo-random</option>
          </select>
        </label>
        <label>
          Hop pattern{' '}
          <select value={pattern} onChange={(e) => setPattern(e.target.value as HopPatternKind)}>
            {HOP_PATTERNS.filter((p) => p.id !== 'fixed').map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <button onClick={() => setSeed((s) => s + 1)}>Reseed ({seed})</button>
      </div>

      <TransportControls
        state={anim}
        dispatch={dispatch}
        stepLabel={`Transmission slot ${anim.step} of ${N_BLOCKS - 1}`}
      />

      <div className="grid-2">
        <PlotPanel
          title={`${TF_VIEWS.find((v) => v.id === view)!.label} representation`}
          kind="conceptual"
          caption={`${desc} 12 blocks on a 12 × 12 illustrative grid (index units). Switch views to watch blocks move; the animation reveals transmissions in time order.`}
        >
          <BlockGridPlot
            cells={mapping.cells}
            slots={N_SLOTS}
            hops={N_BLOCKS}
            visibleThrough={anim.step}
            cursorHop={anim.step}
          />
        </PlotPanel>

        <div className="panel">
          <header className="panel-header">
            <h3>Block → cell mapping</h3>
          </header>
          <div className="table-scroll">
            <table className="table">
              <thead>
                <tr>
                  <th>Block</th>
                  <th>Original (t, f)</th>
                  <th>
                    {TF_VIEWS.find((v) => v.id === view)!.label} (t, f)
                  </th>
                </tr>
              </thead>
              <tbody>
                {mapping.cells.map((cell) => {
                  const o = orig.cells[cell.blockId];
                  const col = blockColor(cell.blockId);
                  return (
                    <tr key={cell.blockId} className={cell.hop === anim.step ? 'row-hl' : ''}>
                      <td>
                        <span className="chip" style={{ background: col, color: textOn(col) }}>
                          {cell.blockId}
                        </span>
                      </td>
                      <td>
                        ({o.hop}, {o.slot})
                      </td>
                      <td>
                        ({cell.hop}, {cell.slot})
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <WorkedExample title="Tracing one block through the combined mapping">
        <p>
          Take block 1 with the current keys. The permutation sends it at transmission slot q[1] ={' '}
          <strong>{inv[1]}</strong>. The hop pattern at that slot is c<sub>{inv[1]}</sub> ={' '}
          <strong>{hops[inv[1]]}</strong>. So block 1 occupies cell (t, f) = ({inv[1]},{' '}
          {hops[inv[1]]}) in the combined view.
        </p>
        <p>
          The receiver reverses this. At slot t it tunes to c<sub>t</sub>, demodulates, and files
          the result in buffer position p[t]. Every block still uses exactly one cell, so the
          remapping is one-to-one and costs no extra resources.
        </p>
      </WorkedExample>

      <Callout kind="assumption">
        One block per hop and one user. The grid is a 12 × 12 illustrative subset in index
        units, not the 100 × 100 baseline frame.
      </Callout>

      <KnowledgeCheck questions={QUIZZES[5]} />
    </article>
  );
}
