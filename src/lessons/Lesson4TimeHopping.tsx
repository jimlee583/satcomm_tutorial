import { useMemo, useState } from 'react';
import type { Data } from 'plotly.js';
import { useParams } from '../state/ParamsContext';
import { useAnimation } from '../state/useAnimation';
import { timeHopSchedule, timePermutationSchedule } from '../sim/timeHopping';
import { dutyCycle, peakToAverageDb } from '../sim/derived';
import { formatDb, formatPercent, formatSI } from '../sim/format';
import { blockColor } from '../theme/colors';
import { BlockSequence } from '../viz/BlockSequence';
import { PlotPanel } from '../viz/PlotPanel';
import { Plot, usePlotColors } from '../viz/Plot';
import { TransportControls } from '../components/TransportControls';
import { Callout, KV, Section, WorkedExample } from '../components/Cards';
import { Eq } from '../components/Equation';
import { Term } from '../components/Term';
import { KnowledgeCheck } from '../components/KnowledgeCheck';
import { QUIZZES } from './content/quizzes';

const SLOTS = 16;

export default function Lesson4TimeHopping() {
  const { params } = useParams();
  const [blocks, setBlocks] = useState(6);
  const [seed, setSeed] = useState(4);
  const [anim, dispatch] = useAnimation(SLOTS - 1, 3);
  const c = usePlotColors();

  const th = useMemo(() => timeHopSchedule(SLOTS, blocks, seed), [blocks, seed]);
  const tp = useMemo(() => timePermutationSchedule(blocks, seed), [blocks, seed]);
  const d = dutyCycle(blocks, SLOTS);
  const papr = peakToAverageDb(d);
  const k = anim.step;

  // Contiguous (no hopping) reference: the same blocks back-to-back.
  const contiguous = Array.from({ length: SLOTS }, (_, i) => (i < blocks ? i : null));
  // Time-permuted data, sent contiguously (duty = blocks/SLOTS of the frame but no gaps)
  const permuted = Array.from({ length: SLOTS }, (_, i) => (i < blocks ? (tp[i] as number) : null));

  const powerData: Data[] = useMemo(() => {
    const peak = 1 / d;
    const x = Array.from({ length: SLOTS }, (_, i) => i);
    return [
      {
        type: 'bar',
        x,
        y: th.schedule.map((b) => (b === null ? 0 : peak)),
        marker: { color: th.schedule.map((b) => (b === null ? 'rgba(0,0,0,0)' : blockColor(b))) },
        hovertext: th.schedule.map((b, i) =>
          b === null
            ? `Slot ${i}: idle (0 W)`
            : `Slot ${i}: block ${b}<br>P = ${peak.toFixed(2)}×P_avg (${formatDb(papr)})`,
        ),
        hoverinfo: 'text',
        name: 'Time-hopped burst power',
        width: 0.9,
      },
      {
        type: 'scatter',
        mode: 'lines',
        x: [-0.5, SLOTS - 0.5],
        y: [1, 1],
        line: { color: c.fg, dash: 'dash', width: 2 },
        name: 'Average power (continuous Tx)',
        hoverinfo: 'name',
      },
    ];
  }, [th, d, papr, c]);

  return (
    <article className="lesson">
      <Section title="Concepts">
        <p>
          <strong>Time permutation</strong> (Lesson 3) reorders data and still fills every slot.{' '}
          <Term tip="TH: the transmitter is active only in a pseudo-randomly chosen subset of time slots in each frame; the rest are silent.">
            Time hopping
          </Term>{' '}
          changes <em>when</em> the transmitter is on: each frame of S slots carries M &lt; S
          blocks in pseudo-randomly chosen slots and is silent otherwise. The data order can stay the
          same.
        </p>
        <Eq block tex="d = \frac{M}{S},\qquad \frac{P_{\text{peak}}}{P_{\text{avg}}} = \frac{1}{d}\ \ (\text{equal energy per frame})" />
        <p>
          A low{' '}
          <Term tip="Fraction of time the transmitter is active.">duty cycle</Term> makes the
          emission intermittent, which complicates detection and lets several users share time.
          The cost is a higher peak power (or lower throughput) for the same average energy.
        </p>
      </Section>

      <div className="toolbar">
        <label>
          Occupied slots M = {blocks} of S = {SLOTS}{' '}
          <input
            type="range"
            min={1}
            max={SLOTS}
            value={blocks}
            onChange={(e) => setBlocks(Number(e.target.value))}
          />
        </label>
        <button onClick={() => setSeed((s) => s + 1)}>New hop pattern (seed {seed})</button>
        <span className="muted">Duty cycle d = {formatPercent(d)}</span>
      </div>

      <TransportControls
        state={anim}
        dispatch={dispatch}
        stepLabel={`Time slot ${k} · t = ${formatSI(k * params.hopIntervalS, 's')}`}
      />

      <div className="grid-2 even">
        <PlotPanel
          title="Reordering vs moving in time"
          kind="conceptual"
          caption="Each row is one 16-slot frame. Dashed squares are idle slots. The outlined slot follows the animation cursor."
        >
          <BlockSequence label="A · Contiguous (no permutation, no hopping)" blocks={contiguous} highlight={k} compact />
          <BlockSequence
            label="B · Time permutation"
            caption="order changes, slots contiguous"
            blocks={permuted}
            highlight={k}
            compact
          />
          <BlockSequence
            label="C · Time hopping"
            caption="order preserved, slots pseudo-random"
            blocks={th.schedule}
            highlight={k}
            dimAfter={k}
            compact
          />
        </PlotPanel>

        <PlotPanel
          title="Transmit power vs time (time hopping)"
          kind="quantitative"
          caption="Normalized to the average power of a continuous transmitter delivering the same energy per frame."
        >
          <Plot
            data={powerData}
            height={300}
            layout={{
              showlegend: true,
              legend: { orientation: 'h', y: 1.12 },
              xaxis: { title: { text: 'Time slot' }, dtick: 1, range: [-0.5, SLOTS - 0.5] },
              yaxis: { title: { text: 'Power / P_avg' }, rangemode: 'tozero' },
              bargap: 0.1,
              shapes: [
                {
                  type: 'rect',
                  x0: k - 0.5,
                  x1: k + 0.5,
                  yref: 'paper',
                  y0: 0,
                  y1: 1,
                  line: { color: c.accent, width: 2 },
                  fillcolor: 'rgba(88,166,255,0.08)',
                },
              ],
            }}
          />
          <KV
            rows={[
              ['Duty cycle d', formatPercent(d)],
              ['Peak / average power', `${(1 / d).toFixed(2)}× (${formatDb(papr)})`],
              ['Active time per frame', formatSI(blocks * params.hopIntervalS, 's')],
              ['Frame length (S slots)', formatSI(SLOTS * params.hopIntervalS, 's')],
            ]}
          />
        </PlotPanel>
      </div>

      <WorkedExample title="25% duty cycle">
        <p>
          With S = 16 slots and M = 4 occupied, d = 4/16 = 0.25. Keeping the same energy per frame
          means each burst is 4× the average power:
        </p>
        <Eq block tex="\frac{P_{\text{peak}}}{P_{\text{avg}}} = \frac{1}{0.25} = 4 \;\Rightarrow\; 10\log_{10}4 \approx 6.02\ \text{dB}" />
        <p>
          If peak power is fixed instead (a saturated HPA), throughput falls to d × the
          continuous rate. Time hopping trades power or throughput for intermittency.
        </p>
      </WorkedExample>

      <Callout kind="assumption">
        Slots are exactly one dwell T_h long and the transmitter switches on and off instantly.
        Real burst transmitters need ramp-up and ramp-down guard time.
      </Callout>

      <KnowledgeCheck questions={QUIZZES[4]} />
    </article>
  );
}
