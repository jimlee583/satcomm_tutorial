import { useMemo, useState, type ReactNode } from 'react';
import { useParams } from '../state/ParamsContext';
import { useAnimation } from '../state/useAnimation';
import { hopPattern } from '../sim/hopping';
import { applyPermutation, identity, randomPermutation } from '../sim/permutation';
import { simulateLink } from '../sim/receiver';
import { slotCenterHz } from '../sim/derived';
import { formatSI } from '../sim/format';
import { blockColor } from '../theme/colors';
import { BlockDiagram, type DEdge, type DGroup, type DNode } from '../viz/BlockDiagram';
import { BlockSequence } from '../viz/BlockSequence';
import { ResourceGridPlot, type Category, type GridCell } from '../viz/ResourceGridPlot';
import { PlotPanel } from '../viz/PlotPanel';
import { TransportControls } from '../components/TransportControls';
import { Callout, Section, WorkedExample } from '../components/Cards';
import { Eq } from '../components/Equation';
import { KnowledgeCheck } from '../components/KnowledgeCheck';
import { QUIZZES } from './content/quizzes';

const N = 8;
const SLOTS = 16;
const SEED = 5;

const NODES: DNode[] = [
  { id: 'src', label: 'Data source', sub: 'blocks 0…7', x: 20, y: 40 },
  { id: 'perm', label: 'Time permutation', sub: 'buffer + p[t]', x: 170, y: 40 },
  { id: 'map', label: 'BPSK mapper', sub: '0→+1, 1→−1', x: 320, y: 40 },
  { id: 'hop', label: 'Hop upconverter', sub: 'f = c_t', x: 470, y: 40 },
  { id: 'chan', label: 'Satellite channel', sub: 'ideal', x: 620, y: 40 },
  { id: 'adc', label: 'RF front end + ADC', sub: 'full span B', x: 20, y: 190 },
  { id: 'nco', label: 'NCO de-hop', sub: 'select c_t', x: 170, y: 190 },
  { id: 'mf', label: 'Baseband filter', sub: 'B_c matched', x: 320, y: 190 },
  { id: 'demod', label: 'BPSK demod', sub: 'sign decision', x: 470, y: 190 },
  { id: 'buf', label: 'Frame buffer', sub: 'collect H blocks', x: 620, y: 190 },
  { id: 'deperm', label: 'De-permutation', sub: 'apply q = p⁻¹', x: 770, y: 190 },
  { id: 'sink', label: 'Data sink', sub: 'original order', x: 920, y: 190 },
];
const EDGES: DEdge[] = [
  { from: 'src', to: 'perm' },
  { from: 'perm', to: 'map' },
  { from: 'map', to: 'hop' },
  { from: 'hop', to: 'chan' },
  { from: 'chan', to: 'adc' },
  { from: 'adc', to: 'nco' },
  { from: 'nco', to: 'mf' },
  { from: 'mf', to: 'demod' },
  { from: 'demod', to: 'buf' },
  { from: 'buf', to: 'deperm' },
  { from: 'deperm', to: 'sink' },
];
const GROUPS: DGroup[] = [
  { label: 'TRANSMITTER', x: 8, y: 8, w: 744, h: 96 },
  { label: 'RECEIVER', x: 8, y: 158, w: 1044, h: 96 },
];

export default function Lesson6Receiver() {
  const { params } = useParams();
  const [stage, setStage] = useState<string>('nco');
  const [keyError, setKeyError] = useState(false);
  const [anim, dispatch] = useAnimation(N, 1.5);

  const perm = useMemo(() => randomPermutation(N, SEED), []);
  const hops = useMemo(() => hopPattern('permuted', SLOTS, N, SEED), []);
  const rxHops = useMemo(
    () => (keyError ? hops.map((s, t) => (t === 3 ? (s + 1) % SLOTS : s)) : hops),
    [hops, keyError],
  );
  const trace = useMemo(() => simulateLink(perm, hops, rxHops), [perm, hops, rxHops]);

  const processed = anim.step; // hops fully processed
  const t = Math.max(0, Math.min(N - 1, processed - 1)); // most recent hop
  const tx = trace.transmissions[t];
  const rx = trace.rxSteps[t];
  const done = processed === N;

  const txOrder = applyPermutation(perm, identity(N));
  const buffer = processed === 0 ? new Array<number | null>(N).fill(null) : trace.rxSteps[processed - 1].buffer;
  const reconstructed: (number | null)[] = done ? trace.reconstructed.map((b) => (b < 0 ? null : b)) : new Array(N).fill(null);

  const cells: GridCell[] = useMemo(
    () =>
      trace.transmissions.map((x) => ({
        hop: x.t,
        slot: x.slot,
        category: x.block.id,
        label: String(x.block.id),
        hover: `Tx slot ${x.t} carries block ${x.block.id}<br>bits ${x.block.bits.join('')}`,
      })),
    [trace],
  );
  const cats: Category[] = useMemo(
    () => Array.from({ length: N }, (_, i) => ({ name: `Data block ${i}`, color: blockColor(i) })),
    [],
  );
  const rxMarks = useMemo(
    () =>
      keyError
        ? [{ hop: 3, slot: rxHops[3], hover: 'Receiver tuned here (wrong key) → block erased' }]
        : [],
    [keyError, rxHops],
  );

  const fc = slotCenterHz(tx.slot, params.channelBandwidthHz);
  const detail: Record<string, { title: string; body: ReactNode }> = {
    src: {
      title: 'Data source',
      body: <p>Eight data blocks, each carrying 4 bits (the block number in binary, for traceability). In a real system each block is one hop's worth of coded bits (≈ 800 at baseline).</p>,
    },
    perm: {
      title: 'Time permutation',
      body: (
        <>
          <p>
            The frame is buffered, then sent in order p = [{perm.join(', ')}]. At transmission slot{' '}
            {t} the transmitter sends block <strong>p[{t}] = {perm[t]}</strong>.
          </p>
        </>
      ),
    },
    map: {
      title: 'BPSK mapper',
      body: (
        <p>
          Block {tx.block.id} bits <span className="mono">{tx.block.bits.join(' ')}</span> → symbols{' '}
          <span className="mono">{tx.symbols.map((s) => (s > 0 ? '+1' : '−1')).join(' ')}</span>
        </p>
      ),
    },
    hop: {
      title: 'Hop upconverter',
      body: (
        <p>
          The hop key gives slot c<sub>{t}</sub> = <strong>{tx.slot}</strong>. The baseband BPSK
          burst is translated to f<sub>c</sub> = (c + ½)·B<sub>c</sub> = {formatSI(fc, 'Hz')} above the band edge for
          one dwell ({formatSI(params.hopIntervalS, 's')}).
        </p>
      ),
    },
    chan: {
      title: 'Satellite channel (ideal)',
      body: <p>Noise, Doppler, delay and fading are ignored here. In practice, synchronization must remove delay and Doppler before de-hopping can work.</p>,
    },
    adc: {
      title: 'RF front end + ADC',
      body: <p>The receiver digitizes the full {formatSI(params.totalBandwidthHz, 'Hz')} span, so every possible hop position is available in the digital domain. (Lesson 8 covers the narrowband alternative.)</p>,
    },
    nco: {
      title: 'NCO de-hop (frequency selection)',
      body: (
        <>
          <p>
            With its copy of the hop key, the receiver sets the NCO to slot{' '}
            <strong>{rx.tunedSlot}</strong> for hop {t} and mixes by e<sup>−j2πf<sub>c</sub>t</sup>,
            bringing that channel to 0 Hz.
          </p>
          {rx.tunedSlot !== tx.slot && (
            <p style={{ color: 'var(--err)' }}>
              Key mismatch: the signal is in slot {tx.slot}, the receiver listens in slot{' '}
              {rx.tunedSlot}. The block is erased.
            </p>
          )}
        </>
      ),
    },
    mf: {
      title: 'Baseband (matched) filter',
      body: <p>An RRC filter of bandwidth B_c rejects the other N − 1 channels and maximizes SNR at the symbol sampling instants. The output is decimated to a few samples per symbol.</p>,
    },
    demod: {
      title: 'BPSK demodulator',
      body: (
        <p>
          Hard decision <Eq tex="\hat b = \mathbb{1}[r<0]" />:{' '}
          {rx.demodBits.length ? (
            <span className="mono">{rx.demodBits.join(' ')}</span>
          ) : (
            <em>nothing received (erasure)</em>
          )}
          . In practice soft values (LLRs) are passed on to the decoder.
        </p>
      ),
    },
    buf: {
      title: 'Frame buffer',
      body: <p>Received blocks are stored by <em>reception</em> slot. Nothing can be released in order until the blocks it depends on have arrived. Here that is after all {N} hops.</p>,
    },
    deperm: {
      title: 'De-permutation',
      body: (
        <p>
          Apply q = p⁻¹: output[b] = buffer[q[b]]. {done ? (trace.success ? 'All blocks restored in original order.' : 'Erased blocks leave gaps that FEC must fill.') : 'Waiting for the frame to complete…'}
        </p>
      ),
    },
    sink: {
      title: 'Data sink',
      body: <p>Data is delivered in original order with ≈ one frame of receiver latency.</p>,
    },
  };

  return (
    <article className="lesson">
      <Section title="Concepts">
        <p>
          The receiver undoes each transmitter operation in reverse order, using the same keys. Per
          hop: <strong>select frequency</strong> (NCO/channelizer) →{' '}
          <strong>convert to baseband</strong> → <strong>filter</strong> →{' '}
          <strong>demodulate</strong>. Per frame: <strong>buffer</strong> →{' '}
          <strong>de-permute</strong>.
        </p>
        <Eq block tex="y_t(n) = r(n)\,e^{-j2\pi f_{c_t} n/f_s}\ \xrightarrow{\ h_{\text{RRC}}\ }\ \hat b_t = \mathbb{1}[\,\Re\{y_t\}<0\,]\ \xrightarrow{\text{buffer}}\ \hat x[b] = \hat x_{\text{rx}}[q[b]]" />
      </Section>

      <PlotPanel
        title="Transmit and receive processing chains"
        kind="conceptual"
        caption="Click any block for an explanation tied to the current hop. Hover for a short description."
        actions={
          <label className="muted" style={{ fontSize: 12.5 }}>
            <input type="checkbox" checked={keyError} onChange={(e) => setKeyError(e.target.checked)} /> Inject
            receiver hop-key error at hop 3
          </label>
        }
      >
        <BlockDiagram
          nodes={NODES.map((n) => ({ ...n, w: 132, tip: detail[n.id]?.title }))}
          edges={EDGES}
          groups={GROUPS}
          width={1070}
          height={262}
          active={stage}
          onSelect={setStage}
          ariaLabel="Transmitter and receiver processing chain"
        />
        <div className="panel detail" style={{ marginTop: 10 }}>
          <h4>
            {detail[stage].title} <span className="muted">· hop {t}</span>
          </h4>
          {detail[stage].body}
        </div>
      </PlotPanel>

      <TransportControls
        state={anim}
        dispatch={dispatch}
        stepLabel={done ? `Frame complete: de-permuted` : `${processed} of ${N} hops received`}
      />

      <div className="grid-2 even">
        <PlotPanel
          title="Transmitted cells (keyed hop pattern)"
          kind="conceptual"
          caption={`${SLOTS} illustrative slots × ${N} hops. Axes use the current B_c and T_h. The cursor marks the hop being processed. ✕ marks where a mis-keyed receiver listens.`}
        >
          <ResourceGridPlot
            slots={SLOTS}
            hops={N}
            cells={cells}
            categories={cats}
            channelHz={params.channelBandwidthHz}
            hopS={params.hopIntervalS}
            visibleThrough={processed - 1}
            cursorHop={processed > 0 ? t : undefined}
            collisions={rxMarks}
            height={340}
          />
        </PlotPanel>
        <PlotPanel title="Data at each stage" kind="conceptual">
          <BlockSequence label="Original order" blocks={identity(N)} compact />
          <BlockSequence label="Transmit order p[t]" blocks={txOrder} dimAfter={processed - 1} compact />
          <BlockSequence label="Receiver buffer (reception order)" blocks={buffer} compact />
          <BlockSequence label="After de-permutation" blocks={reconstructed} compact />
          <p className="muted" style={{ fontSize: 13 }}>
            {done
              ? trace.success
                ? '✔ Reconstruction matches the original order and bits.'
                : '✘ One block was erased by the key error. The other blocks are still placed correctly.'
              : 'Step through the frame. De-permutation happens only after the last hop.'}
          </p>
        </PlotPanel>
      </div>

      <WorkedExample title="Processing rates per hop at baseline">
        <p>
          Every 100 µs the NCO must retune and the demodulator processes one dwell of{' '}
          <Eq tex="R_sT_h = 8\,\text{Msym/s}\times 100\,\mu\text{s} = 800" /> symbols. The
          de-permutation table runs once per 10 ms frame across 100 blocks. Frequency control works
          at the hop rate (10 kHz). Data reordering works at the frame rate (100 Hz).
        </p>
      </WorkedExample>

      <Callout kind="assumption">
        Noiseless, perfectly synchronized link with ideal channels. A tuning error produces an
        erasure, not bit errors. Real receivers also need acquisition, timing and carrier recovery,
        and soft-decision FEC.
      </Callout>

      <KnowledgeCheck questions={QUIZZES[6]} />
    </article>
  );
}
