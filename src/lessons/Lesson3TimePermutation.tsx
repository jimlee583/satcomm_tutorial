import { useMemo, useState } from 'react';
import { useParams } from '../state/ParamsContext';
import { useAnimation } from '../state/useAnimation';
import {
  EXAMPLE_PERMUTATIONS,
  applyPermutation,
  identity,
  inOrderReleasable,
  invertPermutation,
  permutationLatency,
} from '../sim/permutation';
import { formatSI } from '../sim/format';
import { BlockSequence } from '../viz/BlockSequence';
import { PlotPanel } from '../viz/PlotPanel';
import { TransportControls } from '../components/TransportControls';
import { Callout, KV, Section, WorkedExample } from '../components/Cards';
import { Eq } from '../components/Equation';
import { Term } from '../components/Term';
import { KnowledgeCheck } from '../components/KnowledgeCheck';
import { QUIZZES } from './content/quizzes';

const BURST = 3;

export default function Lesson3TimePermutation() {
  const { params, derived: d } = useParams();
  const [exId, setExId] = useState('interleave8');
  const [jam, setJam] = useState<number | null>(null);
  const ex = EXAMPLE_PERMUTATIONS.find((e) => e.id === exId)!;
  const perm = ex.perm;
  const n = perm.length;
  const inv = useMemo(() => invertPermutation(perm), [perm]);
  const lat = useMemo(() => permutationLatency(perm), [perm]);
  const [anim, dispatch] = useAnimation(n, 2);
  const sent = anim.step; // number of blocks transmitted so far

  const original = identity(n);
  const transmitted = applyPermutation(perm, original);
  // RX buffer in original order: block b present once its transmission time q[b] < sent.
  const reconstructed = original.map((b) => (inv[b] < sent ? b : null));
  const releasable = inOrderReleasable(perm, sent);

  // Jammer burst hits BURST consecutive transmission slots starting at `jam`.
  const jammedTx = useMemo(() => {
    if (jam === null) return new Set<number>();
    return new Set(Array.from({ length: BURST }, (_, i) => jam + i).filter((t) => t < n));
  }, [jam, n]);
  const jammedOrig = useMemo(() => new Set([...jammedTx].map((t) => perm[t])), [jammedTx, perm]);
  const maxRun = longestRun(jammedOrig, n);

  return (
    <article className="lesson">
      <Section title="Concepts">
        <p>
          <Term tip="Also called interleaving: the order in which data blocks are transmitted differs from the order in which they were generated.">
            Time permutation
          </Term>{' '}
          changes <em>which</em> data block goes in each transmission slot. It does not change
          <em> how many</em> slots are used. We write a permutation in gather form:
        </p>
        <Eq block tex="x_{\text{tx}}[t] = x[\,p[t]\,],\qquad x_{\text{rx}}[b] = x_{\text{tx}}[\,q[b]\,],\qquad q = p^{-1}" />
        <p>
          Here p[t] is the original block sent at time t, and q[b] is the time at which block b is
          sent. The receiver applies q to restore order. Because the last block in the frame can be
          any original block, the transmitter must{' '}
          <Term tip="Hold incoming data until the blocks needed for upcoming transmission slots are available.">
            buffer
          </Term>{' '}
          before sending, and the receiver must buffer before releasing data in order.
        </p>
      </Section>

      <div className="toolbar">
        <label>
          Example{' '}
          <select
            value={exId}
            onChange={(e) => {
              setExId(e.target.value);
              setJam(null);
              dispatch({ type: 'reset' });
            }}
          >
            {EXAMPLE_PERMUTATIONS.map((e) => (
              <option key={e.id} value={e.id}>
                {e.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Jammer burst ({BURST} consecutive slots){' '}
          <select
            value={jam ?? ''}
            onChange={(e) => setJam(e.target.value === '' ? null : Number(e.target.value))}
          >
            <option value="">None</option>
            {Array.from({ length: n - BURST + 1 }, (_, t) => (
              <option key={t} value={t}>
                Tx slots {t}–{t + BURST - 1}
              </option>
            ))}
          </select>
        </label>
      </div>

      <TransportControls
        state={anim}
        dispatch={dispatch}
        stepLabel={`${sent} of ${n} blocks transmitted`}
      />

      <div className="grid-2">
        <PlotPanel
          title="Original → transmitted → reconstructed"
          kind="conceptual"
          caption="Numbers are data-block IDs (same colors in every lesson); small corner digits are positions. Faded blocks have not been sent yet. Hatched blocks were hit by the jammer burst."
        >
          <BlockSequence label="1 · Original data order (source)" blocks={original} />
          <BlockSequence
            label="2 · Transmission order p[t]"
            caption="position = transmission time slot"
            blocks={transmitted}
            dimAfter={sent - 1}
            highlight={sent > 0 && sent <= n ? sent - 1 : undefined}
            marked={jammedTx}
          />
          <BlockSequence
            label="3 · Receiver buffer after de-permutation q[b]"
            caption="position = original index"
            blocks={reconstructed}
            marked={new Set([...jammedOrig].filter((b) => reconstructed[b] !== null))}
          />
          <div className="release">
            <div className="blockseq-label">
              In-order delivery: {releasable} of {n} blocks releasable
            </div>
            <div className="meter">
              <div style={{ width: `${(100 * releasable) / n}%` }} />
            </div>
          </div>
        </PlotPanel>

        <div className="stack">
          <div className="panel">
            <header className="panel-header">
              <h3>Permutation table</h3>
            </header>
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>t</th>
                    {original.map((i) => (
                      <th key={i}>{i}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th>p[t]</th>
                    {perm.map((v, i) => (
                      <td key={i}>{v}</td>
                    ))}
                  </tr>
                  <tr>
                    <th>q[b]</th>
                    {inv.map((v, i) => (
                      <td key={i}>{v}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          <div className="panel">
            <header className="panel-header">
              <h3>Buffering and latency</h3>
            </header>
            <KV
              rows={[
                ['Tx buffering (blocks)', lat.txDelay, <Eq tex="\max_t (p[t]-t)" />],
                ['Rx in-order delay (blocks)', lat.rxDelay, <Eq tex="\max_b(\max_{j\le b} q[j]-b)" />],
                [
                  'Example latency at T_h per block',
                  formatSI((lat.txDelay + lat.rxDelay) * params.hopIntervalS, 's'),
                ],
                ['Full-frame rule of thumb', formatSI(d.permutationLatencyS, 's'), <Eq tex="\approx 2T_f" />],
              ]}
            />
            {jam !== null && (
              <p className="muted" style={{ fontSize: 13 }}>
                Burst of {BURST} consecutive channel errors → longest run of consecutive corrupted
                blocks after de-permutation: <strong>{maxRun}</strong>.
              </p>
            )}
          </div>
        </div>
      </div>

      <Callout kind="insight">
        Try the 4×4 interleaver with a 3-slot jammer burst. The burst hits 3 adjacent
        transmissions, but after de-permutation those blocks are 4 apart in the original order. An
        error-correcting code sees isolated errors instead of a burst.
      </Callout>

      <WorkedExample title="Latency for the baseline 10 ms frame">
        <p>
          With T_f = {formatSI(params.frameDurationS, 's')} and one block per hop (
          {formatSI(params.hopIntervalS, 's')}), a frame holds H = {d.hopsPerFrame} blocks. For a
          general (worst-case) permutation the last block in the frame may be original block 0:
        </p>
        <Eq block tex="\tau_{\text{tx}} \approx T_f,\qquad \tau_{\text{rx}} \approx T_f\qquad\Rightarrow\qquad \tau_{\text{perm}} \approx 2T_f = 20\ \text{ms}" />
        <p>
          The memory needed is one frame per side: {d.hopsPerFrame} blocks ×{' '}
          {Math.round(d.symbolsPerHop)} bits = {Math.round(d.bitsPerFrame).toLocaleString()} bits
          (hard decisions). Soft decisions at 4–8 bits each need 4–8× more. Longer frames spread
          bursts over more blocks but add latency linearly. That is the central interleaver
          trade-off.
        </p>
      </WorkedExample>

      <KnowledgeCheck questions={QUIZZES[3]} />
    </article>
  );
}

/** Longest run of consecutive original indices contained in `set`. */
function longestRun(set: ReadonlySet<number>, n: number): number {
  let best = 0;
  let cur = 0;
  for (let i = 0; i < n; i++) {
    cur = set.has(i) ? cur + 1 : 0;
    best = Math.max(best, cur);
  }
  return best;
}
