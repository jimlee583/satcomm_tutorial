import { useMemo, useState } from 'react';
import { useParams } from '../state/ParamsContext';
import { useAnimation } from '../state/useAnimation';
import { HOP_PATTERNS, hopPattern, distinctSlots, type HopPatternKind } from '../sim/hopping';
import { singleUserCells } from '../sim/resourceGrid';
import { slotCenterHz } from '../sim/derived';
import { formatSI } from '../sim/format';
import { blockColor } from '../theme/colors';
import { FreqTimePlot } from '../viz/FreqTimePlot';
import { ResourceGridPlot, type Category } from '../viz/ResourceGridPlot';
import { PlotPanel } from '../viz/PlotPanel';
import { TransportControls } from '../components/TransportControls';
import { Callout, KV, Section, WorkedExample } from '../components/Cards';
import { Eq } from '../components/Equation';
import { Term } from '../components/Term';
import { KnowledgeCheck } from '../components/KnowledgeCheck';
import { QUIZZES } from './content/quizzes';

const HOPS_SHOWN = 24;

export default function Lesson2FrequencyHopping() {
  const { params, derived: d } = useParams();
  const [kind, setKind] = useState<HopPatternKind>('stride');
  const [plot, setPlot] = useState<'ft' | 'grid'>('ft');
  const hops = Math.min(HOPS_SHOWN, d.hopsPerFrame);
  const slots = Math.min(d.slots, 200);
  const pattern = useMemo(() => hopPattern(kind, slots, hops, 11, Math.floor(slots / 2)), [kind, slots, hops]);
  const [anim, dispatch] = useAnimation(hops - 1, 3);
  const k = anim.step;

  const cells = useMemo(
    () => singleUserCells(pattern).map((c) => ({ ...c, category: c.blockId, label: String(c.blockId) })),
    [pattern],
  );
  const categories: Category[] = useMemo(
    () => Array.from({ length: hops }, (_, i) => ({ name: `Data block ${i}`, color: blockColor(i) })),
    [hops],
  );

  const visited = distinctSlots(pattern.slice(0, k + 1));
  const fc = slotCenterHz(pattern[k], params.channelBandwidthHz);
  const desc = HOP_PATTERNS.find((p) => p.id === kind)!.description;

  return (
    <article className="lesson">
      <Section title="Concepts">
        <p>
          In <Term tip="FH: the carrier center frequency changes every T_h according to a pattern known to the intended receiver.">frequency hopping</Term>,
          a narrowband signal of bandwidth B_c keeps its modulation and bandwidth but its{' '}
          <strong>center frequency</strong> jumps to a new slot each dwell:
        </p>
        <Eq block tex="f_c(t) = f_{\text{edge}} + \left(c_k + \tfrac{1}{2}\right) B_c,\qquad kT_h \le t < (k+1)T_h" />
        <p>
          where <Eq tex="c_k \in \{0,\dots,N-1\}" /> is the hop pattern. The{' '}
          <Term tip="Bandwidth occupied at any one instant: one channel, B_c.">instantaneous bandwidth</Term>{' '}
          is still B_c, but the{' '}
          <Term tip="Span of frequencies visited over many hops; up to N·B_c = B.">aggregate bandwidth</Term>{' '}
          visited over time approaches the full span B. A receiver (or jammer) that does not know{' '}
          <Eq tex="c_k" /> must watch all of B.
        </p>
      </Section>

      <div className="toolbar">
        <label>
          Hop pattern{' '}
          <select value={kind} onChange={(e) => setKind(e.target.value as HopPatternKind)}>
            {HOP_PATTERNS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <span className="muted">{desc}</span>
      </div>

      <TransportControls
        state={anim}
        dispatch={dispatch}
        stepLabel={`Hop ${k} of ${hops - 1} · t = ${formatSI(k * params.hopIntervalS, 's')}`}
      />

      <div className="grid-2">
        <PlotPanel
          title={plot === 'ft' ? 'Frequency versus time' : 'Resource-grid view'}
          kind="quantitative"
          actions={
            <div className="seg">
              <button className={plot === 'ft' ? 'on' : ''} onClick={() => setPlot('ft')}>
                f(t)
              </button>
              <button className={plot === 'grid' ? 'on' : ''} onClick={() => setPlot('grid')}>
                Grid
              </button>
            </div>
          }
          caption={`First ${hops} hops of the frame over the full ${formatSI(params.totalBandwidthHz, 'Hz')} span. Each colored bar is one dwell (data block k in hop k), exactly B_c = ${formatSI(params.channelBandwidthHz, 'Hz')} tall (thin at full scale, so hover or use the Grid view). The line and dots mark the center frequency f_c(t).`}
        >
          {plot === 'ft' ? (
            <FreqTimePlot
              pattern={pattern}
              channelHz={params.channelBandwidthHz}
              hopS={params.hopIntervalS}
              totalHz={slots * params.channelBandwidthHz}
              visibleThrough={k}
              cursorHop={k}
            />
          ) : (
            <ResourceGridPlot
              slots={slots}
              hops={hops}
              cells={cells}
              categories={categories}
              channelHz={params.channelBandwidthHz}
              hopS={params.hopIntervalS}
              visibleThrough={k}
              cursorHop={k}
              showLabels={false}
            />
          )}
        </PlotPanel>

        <div className="stack">
          <div className="panel">
            <header className="panel-header">
              <h3>Instantaneous vs aggregate</h3>
            </header>
            <BandwidthBars
              inst={params.channelBandwidthHz}
              agg={visited * params.channelBandwidthHz}
              total={params.totalBandwidthHz}
            />
            <KV
              rows={[
                ['Current slot c_k', pattern[k]],
                ['Center frequency', formatSI(fc, 'Hz')],
                ['Instantaneous BW', formatSI(params.channelBandwidthHz, 'Hz')],
                ['Distinct slots visited', `${visited} of ${slots}`],
                ['Aggregate BW so far', formatSI(visited * params.channelBandwidthHz, 'Hz')],
                ['Hop rate', formatSI(d.hopRateHz, 'hops/s')],
              ]}
            />
          </div>
        </div>
      </div>

      <WorkedExample title="Processing gain against a broadband jammer">
        <p>
          A barrage jammer with power J spreads it uniformly over B = 1 GHz. The hopping receiver
          only listens in B_c = 10 MHz at a time, so the jamming power it sees is
        </p>
        <Eq block tex="J_{\text{eff}} = J\,\frac{B_c}{B} = \frac{J}{N} \quad\Rightarrow\quad G_p = 10\log_{10}N = 10\log_{10}100 = 20\ \text{dB}" />
        <p>
          The same 20 dB applies to any receiver trying to intercept without the hop key: it must
          observe 100× more bandwidth (and noise) than the intended receiver.
        </p>
      </WorkedExample>

      <Callout kind="assumption">
        Retuning is instantaneous and phase-continuity is ignored. Real synthesizers need a settling
        or guard time (often a few % of T_h), which reduces the usable dwell.
      </Callout>

      <KnowledgeCheck questions={QUIZZES[2]} />
    </article>
  );
}

function BandwidthBars({ inst, agg, total }: { inst: number; agg: number; total: number }) {
  const bar = (label: string, v: number, color: string, tip: string) => (
    <div className="bwbar" title={tip}>
      <div className="bwbar-label">
        <span>{label}</span>
        <span>{formatSI(v, 'Hz')}</span>
      </div>
      <div className="bwbar-track">
        <div className="bwbar-fill" style={{ width: `${Math.max(0.5, (100 * v) / total)}%`, background: color }} />
      </div>
    </div>
  );
  return (
    <div className="bwbars">
      {bar('Instantaneous', inst, blockColor(0), 'Bandwidth occupied at this instant (one channel)')}
      {bar('Aggregate (visited)', agg, blockColor(1), 'Union of slots visited so far')}
      {bar('Total span B', total, 'var(--muted)', 'Total hopping span')}
    </div>
  );
}
