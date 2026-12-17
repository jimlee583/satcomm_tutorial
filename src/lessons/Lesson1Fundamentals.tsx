import { useMemo, useState } from 'react';
import { useParams } from '../state/ParamsContext';
import { ResourceGridPlot, type GridCell } from '../viz/ResourceGridPlot';
import { PlotPanel } from '../viz/PlotPanel';
import { ParamPanel } from '../components/ParamPanel';
import { Callout, KV, Section, WorkedExample } from '../components/Cards';
import { Eq } from '../components/Equation';
import { Term } from '../components/Term';
import { KnowledgeCheck } from '../components/KnowledgeCheck';
import { QUIZZES } from './content/quizzes';
import { formatSI, trimNumber } from '../sim/format';
import { blockColor } from '../theme/colors';

type View = 'zoom' | 'frame';

export default function Lesson1Fundamentals() {
  const { params, derived: d } = useParams();
  const [view, setView] = useState<View>('zoom');
  const [sel, setSel] = useState<{ hop: number; slot: number } | null>({ hop: 3, slot: 5 });

  const slots = view === 'zoom' ? Math.min(16, d.slots) : Math.min(d.slots, 200);
  const hops = view === 'zoom' ? Math.min(20, d.hopsPerFrame) : Math.min(d.hopsPerFrame, 200);
  const selValid = sel && sel.slot < slots && sel.hop < hops ? sel : null;

  // A single highlighted resource cell, so the grid is not empty.
  const cells: GridCell[] = useMemo(
    () => (selValid ? [{ hop: selValid.hop, slot: selValid.slot, category: 0, label: '★' }] : []),
    [selValid],
  );

  const cat = useMemo(() => [{ name: 'Selected resource cell', color: blockColor(0) }], []);

  const f0 = selValid ? selValid.slot * params.channelBandwidthHz : 0;
  const t0 = selValid ? selValid.hop * params.hopIntervalS : 0;

  return (
    <article className="lesson">
      <Section title="Concepts">
        <p>
          A frequency-hopped or time-permuted system is easiest to reason about on a{' '}
          <Term tip="A 2-D lattice of (frequency slot, time slot) cells. Each cell is one channel bandwidth wide and one dwell long.">
            time–frequency resource grid
          </Term>
          . The{' '}
          <Term tip="Total span B over which the system may place energy. Baseline: 1 GHz.">
            total bandwidth
          </Term>{' '}
          B is divided into{' '}
          <Term tip="Contiguous channels of width B_c. Slot k covers [k·B_c, (k+1)·B_c) relative to the band edge.">
            frequency slots
          </Term>{' '}
          of width B_c. Time is divided into{' '}
          <Term tip="Dwell time T_h: how long the signal stays on one frequency before hopping. Baseline: 100 µs.">
            dwell intervals
          </Term>{' '}
          of length T_h. A{' '}
          <Term tip="A group of H consecutive hops over which permutation and buffering are defined. Baseline: 10 ms = 100 hops.">
            frame
          </Term>{' '}
          is H consecutive hops.
        </p>
        <Eq block tex="N = \left\lfloor \frac{B}{B_c} \right\rfloor,\qquad R_h = \frac{1}{T_h},\qquad H = \left\lfloor \frac{T_f}{T_h} \right\rfloor,\qquad \text{cells/frame} = N\cdot H" />
        <p>
          Each <strong>resource cell</strong> has a time–bandwidth product{' '}
          <Eq tex="B_c T_h" />, roughly the number of complex degrees of freedom it holds. With
          BPSK and RRC roll-off α, the symbol rate is <Eq tex="R_s = B_c/(1+\alpha)" />, so each
          dwell carries <Eq tex="R_s T_h" /> symbols (= bits for BPSK).
        </p>
      </Section>

      <div className="grid-2">
        <PlotPanel
          title="Time–frequency resource grid"
          kind="quantitative"
          actions={
            <div className="seg">
              <button className={view === 'zoom' ? 'on' : ''} onClick={() => setView('zoom')}>
                Zoom (16 × 20)
              </button>
              <button className={view === 'frame' ? 'on' : ''} onClick={() => setView('frame')}>
                Full frame ({Math.min(d.slots, 200)} × {Math.min(d.hopsPerFrame, 200)})
              </button>
            </div>
          }
          caption={
            <>
              Frequency vertical, time horizontal. Hover any cell for its frequency and time
              extent; click to select it. Axes are computed from the current parameters.
              {view === 'zoom' && ' Zoom shows the lowest 16 slots and first 20 hops of the frame.'}
              {(d.slots > 200 || d.hopsPerFrame > 200) && ' Display capped at 200 × 200 cells.'}
            </>
          }
        >
          <ResourceGridPlot
            slots={slots}
            hops={hops}
            cells={cells}
            categories={cat}
            channelHz={params.channelBandwidthHz}
            hopS={params.hopIntervalS}
            selected={selValid}
            onCellClick={(hop, slot) => setSel({ hop, slot })}
            emptyHover="Click to select this cell"
            height={view === 'zoom' ? 420 : 520}
          />
        </PlotPanel>

        <div className="stack">
          <div className="panel">
            <header className="panel-header">
              <h3>System parameters</h3>
            </header>
            <ParamPanel />
          </div>
          {selValid && (
            <div className="panel">
              <header className="panel-header">
                <h3>Selected cell</h3>
              </header>
              <KV
                rows={[
                  ['Slot index', selValid.slot],
                  ['Frequency range', `${formatSI(f0, 'Hz')} – ${formatSI(f0 + params.channelBandwidthHz, 'Hz')}`],
                  ['Center frequency', formatSI(f0 + params.channelBandwidthHz / 2, 'Hz')],
                  ['Hop index', selValid.hop],
                  ['Time range', `${formatSI(t0, 's')} – ${formatSI(t0 + params.hopIntervalS, 's')}`],
                  ['Symbols in cell', trimNumber(d.symbolsPerHop, 4)],
                ]}
              />
            </div>
          )}
        </div>
      </div>

      <WorkedExample title="Baseline system: 1 GHz span, 10 MHz channels, 100 µs hops, 10 ms frame">
        <Eq
          block
          tex="N = \frac{1\,\text{GHz}}{10\,\text{MHz}} = 100 \text{ slots} \qquad R_h = \frac{1}{100\,\mu\text{s}} = 10{,}000 \text{ hops/s}"
        />
        <Eq
          block
          tex="H = \frac{10\,\text{ms}}{100\,\mu\text{s}} = 100 \text{ hops/frame} \qquad N H = 10{,}000 \text{ cells/frame}"
        />
        <Eq
          block
          tex="B_c T_h = 10^7 \cdot 10^{-4} = 1000 \qquad R_s = \frac{10\,\text{MHz}}{1.25} = 8\,\text{Msym/s} \qquad R_s T_h = 800 \text{ bits/hop}"
        />
        <p>
          One user occupies 1 of the 100 cells in each time column, i.e. 1% of the grid. Over a
          frame it sends 100 × 800 = 80,000 bits, i.e. 8 Mb/s, the same throughput as a fixed
          10 MHz channel. Hopping does not change throughput; it changes <em>where</em> the energy is.
        </p>
      </WorkedExample>

      <Callout kind="assumption">
        Slots tile the band exactly with ideal brick-wall edges and no guard bands. All of T_h is
        usable (no synthesizer settling time). See <em>Assumptions</em> in the header.
      </Callout>

      <KnowledgeCheck questions={QUIZZES[1]} />
    </article>
  );
}
