import { useMemo, useState } from 'react';
import { useAnimation } from '../state/useAnimation';
import { TF_VIEWS, tfMapping, type TfView } from '../sim/resourceGrid';
import { HOP_PATTERNS, coprimeStride, hopPattern, type HopPatternKind } from '../sim/hopping';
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

      <OptionsExplained permKind={permKind} pattern={pattern} seed={seed} view={view} />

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

const SEEDED_HOPS: HopPatternKind[] = ['permuted', 'random'];

/** Plain-language explanation of every Lesson 5 control, including exactly what Reseed changes. */
function OptionsExplained({
  permKind,
  pattern,
  seed,
  view,
}: {
  permKind: PermKind;
  pattern: HopPatternKind;
  seed: number;
  view: TfView;
}) {
  const stride = coprimeStride(N_SLOTS);
  const permSeeded = permKind === 'random';
  const hopSeeded = SEEDED_HOPS.includes(pattern);
  const usesPerm = view === 'time' || view === 'combined';
  const usesHop = view === 'frequency' || view === 'combined';

  const affected: string[] = [];
  if (permSeeded && usesPerm) affected.push('the block transmission order (permutation)');
  if (hopSeeded && usesHop) affected.push('the frequency slot used at each transmission time (hop pattern)');

  let reseedNow: string;
  if (affected.length) {
    reseedNow = `Reseed will change ${affected.join(' and ')}.`;
  } else if (view === 'original') {
    reseedNow = 'The Original view uses neither key, so Reseed has no visible effect here.';
  } else {
    reseedNow =
      'Your current choices are all deterministic for this view, so Reseed has no visible effect. Choose “Seeded pseudo-random” permutation or a seeded hop pattern to see it act.';
  }

  return (
    <details className="panel explain" open>
      <summary>
        <strong>What do these options do?</strong>{' '}
        <span className="muted">Permutation, hop pattern and Reseed explained</span>
      </summary>

      <div className="explain-grid">
        <div>
          <h4>Permutation: decides the time order</h4>
          <dl>
            <dt className={permKind === 'interleaver' ? 'current' : ''}>3×4 block interleaver</dt>
            <dd>
              The 12 blocks are written into a grid of 3 rows × 4 columns one row at a time, then
              read out one column at a time. Transmission order p = [{blockInterleaver(3, 4).join(', ')}].
              The structure is fixed and regular: consecutive data blocks end up 3 transmission
              slots apart. <em>Not affected by Reseed.</em>
            </dd>
            <dt className={permKind === 'random' ? 'current' : ''}>Seeded pseudo-random</dt>
            <dd>
              A Fisher–Yates shuffle of the 12 blocks, driven by a pseudo-random number generator
              that starts from the seed. Any of the 12! ≈ 479 million orders is possible, and the
              gaps between consecutive blocks are irregular. The same seed always produces the
              same order. <em>Changed by Reseed.</em>
            </dd>
          </dl>
        </div>

        <div>
          <h4>Hop pattern: decides the frequency at each transmission time</h4>
          <dl>
            <dt className={pattern === 'sequential' ? 'current' : ''}>Sequential sweep</dt>
            <dd>
              Slot c<sub>t</sub> = t mod {N_SLOTS}: a staircase stepping up one channel per hop.
              Easy to follow, trivially predictable. <em>Not affected by Reseed.</em>
            </dd>
            <dt className={pattern === 'stride' ? 'current' : ''}>Stride (coprime step)</dt>
            <dd>
              Slot c<sub>t</sub> = ({stride}·t) mod {N_SLOTS}. Because {stride} and {N_SLOTS} share
              no common factor, every slot is visited exactly once per {N_SLOTS} hops, and
              consecutive hops are {stride} channels apart. Deterministic.{' '}
              <em>Not affected by Reseed.</em>
            </dd>
            <dt className={pattern === 'permuted' ? 'current' : ''}>Seeded permutation</dt>
            <dd>
              A seeded shuffle of the {N_SLOTS} slots. Each slot is used exactly once per{' '}
              {N_SLOTS} hops (uniform, no repeats), in an order that looks random.{' '}
              <em>Changed by Reseed.</em>
            </dd>
            <dt className={pattern === 'random' ? 'current' : ''}>Seeded i.i.d. random</dt>
            <dd>
              Each hop independently picks one of the {N_SLOTS} slots with equal probability
              (“i.i.d.” = independent and identically distributed). Slots can repeat and some may
              go unused. Usage is uniform only on average. <em>Changed by Reseed.</em>
            </dd>
          </dl>
        </div>

        <div>
          <h4>Reseed (current seed: {seed})</h4>
          <p>
            The seed is a whole number that initializes the app's deterministic pseudo-random
            generator (mulberry32). Pressing <strong>Reseed</strong> adds 1 to it and recomputes
            only the <em>seeded</em> options: the “Seeded pseudo-random” permutation and the
            “Seeded permutation” and “Seeded i.i.d. random” hop patterns. The interleaver,
            sequential and stride options are formulas with no randomness, so they never change.
          </p>
          <p>
            Think of the seed as a stand-in for the shared key a real system would use: the
            transmitter and receiver run the same generator from the same seed and get the same
            pattern. Changing the seed is like issuing a new key. Reseed does not reset the
            animation; blocks move to their new cells from wherever playback is. This generator is
            for illustration only and is not cryptographically secure.
          </p>
          <p className="explain-now">{reseedNow}</p>
        </div>
      </div>
    </details>
  );
}
