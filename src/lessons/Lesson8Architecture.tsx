import { useMemo, useState } from 'react';
import type { Data } from 'plotly.js';
import { useParams } from '../state/ParamsContext';
import {
  archRates,
  channelizerCost,
  ddcBankCost,
  ddcChannelizerCrossover,
  ncoResolution,
  ncoTuningWord,
  DEFAULT_ARCH,
} from '../sim/architecture';
import { slotCenterHz } from '../sim/derived';
import { formatSI, trimNumber } from '../sim/format';
import { ARCH_BLOCKS, type ArchPath } from './content/receiverBlocks';
import { BlockDiagram, type DEdge, type DGroup, type DNode } from '../viz/BlockDiagram';
import { PlotPanel } from '../viz/PlotPanel';
import { Plot, usePlotColors } from '../viz/Plot';
import { Callout, KV, Section, WorkedExample } from '../components/Cards';
import { Eq } from '../components/Equation';
import { Term } from '../components/Term';
import { KnowledgeCheck } from '../components/KnowledgeCheck';
import { QUIZZES } from './content/quizzes';
import { blockColor, userColor } from '../theme/colors';

// Diagram geometry (viewBox units)
const POS: Record<string, { x: number; y: number }> = {
  rf: { x: 20, y: 110 },
  adc: { x: 170, y: 110 },
  nco: { x: 320, y: 30 },
  ddc: { x: 470, y: 30 },
  channelizer: { x: 395, y: 190 },
  filter: { x: 632, y: 110 },
  demod: { x: 780, y: 110 },
  buffer: { x: 930, y: 110 },
  depermute: { x: 930, y: 230 },
  payload: { x: 780, y: 230 },
};

const EDGES: DEdge[] = [
  { from: 'rf', to: 'adc' },
  { from: 'adc', to: 'ddc' },
  { from: 'nco', to: 'ddc' },
  { from: 'adc', to: 'channelizer' },
  { from: 'ddc', to: 'filter' },
  { from: 'channelizer', to: 'filter' },
  { from: 'filter', to: 'demod' },
  { from: 'demod', to: 'buffer' },
  { from: 'buffer', to: 'depermute' },
  { from: 'depermute', to: 'payload' },
];

const GROUPS: DGroup[] = [
  { label: 'ANALOG', x: 8, y: 92, w: 140, h: 88 },
  { label: 'FULL-RATE DIGITAL (f_s)', x: 158, y: 8, w: 456, h: 272 },
  { label: 'CHANNEL-RATE DIGITAL', x: 622, y: 82, w: 444, h: 98 },
  { label: 'FRAME-RATE', x: 768, y: 212, w: 298, h: 88 },
];

export default function Lesson8Architecture() {
  const { params, derived: d } = useParams();
  const [path, setPath] = useState<ArchPath>('narrowband');
  const [active, setActive] = useState('adc');
  const [channelsWanted, setChannelsWanted] = useState(1);
  const c = usePlotColors();

  const r = archRates(params);
  const ddc = ddcBankCost(r.adcRate, channelsWanted);
  const pfb = channelizerCost(r.adcRate, r.fftSize);
  const crossover = ddcChannelizerCrossover(r.adcRate, r.fftSize);
  const exampleSlot = Math.min(37, d.slots - 1);
  // f relative to band center, as seen at complex baseband after the RF stage.
  const fBaseband = slotCenterHz(exampleSlot, params.channelBandwidthHz) - params.totalBandwidthHz / 2;
  const ftw = ncoTuningWord(-fBaseband, r.adcRate);

  const nodes: DNode[] = ARCH_BLOCKS.map((b) => ({
    id: b.id,
    label: b.label,
    sub: b.sub,
    ...POS[b.id],
    w: b.id === 'channelizer' ? 150 : 132,
    tip: b.role,
  }));
  const dim = useMemo(
    () => new Set(ARCH_BLOCKS.filter((b) => !b.paths.includes(path)).map((b) => b.id)),
    [path],
  );

  const rateAt: Record<string, string> = {
    rf: `Analog, ${formatSI(params.totalBandwidthHz, 'Hz')} wide`,
    adc: `${formatSI(r.adcRate, 'S/s')} complex (or ${formatSI(r.adcRealRate, 'S/s')} real)`,
    nco: `${formatSI(r.adcRate, 'S/s')} phase updates; retunes every ${formatSI(params.hopIntervalS, 's')}`,
    ddc: `in ${formatSI(r.adcRate, 'S/s')} → out ${formatSI(r.channelRate, 'S/s')} (÷${trimNumber(r.decimation)})`,
    channelizer: `in ${formatSI(r.adcRate, 'S/s')} → ${r.fftSize} outputs × ${formatSI(r.adcRate / r.fftSize, 'S/s')}`,
    filter: `${formatSI(r.channelRate, 'S/s')} per channel (${r.samplesPerSymbol.toFixed(2)} samples/symbol)`,
    demod: `${formatSI(r.symbolRate, 'sym/s')} → ${formatSI(d.bitRate, 'b/s')}`,
    buffer: `${trimNumber(d.hopsPerFrame)} blocks × ${trimNumber(d.symbolsPerHop, 4)} bits per frame`,
    depermute: `once per ${formatSI(params.frameDurationS, 's')} frame`,
    payload: `${formatSI(d.bitRate, 'b/s')} channel bits (before FEC)`,
  };

  const info = ARCH_BLOCKS.find((b) => b.id === active)!;

  const costData: Data[] = useMemo(() => {
    const ks = Array.from({ length: r.fftSize }, (_, i) => i + 1);
    return [
      {
        type: 'scatter',
        mode: 'lines',
        x: ks,
        y: ks.map((k) => ddcBankCost(r.adcRate, k).cmacPerSecond / 1e9),
        name: 'Bank of k NCO/DDCs',
        line: { color: blockColor(0), width: 2 },
        hovertemplate: '%{x} DDCs: %{y:.1f} GCMAC/s<extra></extra>',
      },
      {
        type: 'scatter',
        mode: 'lines',
        x: ks,
        y: ks.map(() => pfb.cmacPerSecond / 1e9),
        name: `Polyphase channelizer (all ${r.fftSize} channels)`,
        line: { color: blockColor(1), width: 2, dash: 'dash' },
        hovertemplate: 'Channelizer: %{y:.1f} GCMAC/s<extra></extra>',
      },
      {
        type: 'scatter',
        mode: 'markers',
        x: [channelsWanted],
        y: [ddc.cmacPerSecond / 1e9],
        name: 'Selected',
        marker: { size: 11, color: userColor(3), line: { color: c.fg, width: 2 } },
        hoverinfo: 'skip',
      },
    ];
  }, [r, pfb, ddc, channelsWanted, c]);

  return (
    <article className="lesson">
      <Section title="Concepts">
        <p>
          A digital hopping receiver digitizes early and does frequency selection in software. There
          are two ways to do it. A <strong>narrowband</strong> receiver follows one user's hop pattern
          with an{' '}
          <Term tip="Numerically controlled oscillator: phase accumulator + sin/cos table producing a digital complex exponential.">NCO</Term>{' '}
          and a{' '}
          <Term tip="Digital downconverter: mixer + decimating low-pass filters that extract one channel at a reduced rate.">DDC</Term>.
          A <strong>wideband</strong> receiver splits the whole instantaneous bandwidth into all N
          channels with a{' '}
          <Term tip="Polyphase filter bank + FFT: an efficient bank of N band-pass filters and decimators.">channelizer</Term>{' '}
          and picks the right one each hop. Both must digitize the full span B, because the next hop
          can land anywhere.
        </p>
      </Section>

      <div className="toolbar">
        <div className="seg">
          <button className={path === 'narrowband' ? 'on' : ''} onClick={() => setPath('narrowband')}>
            Narrowband path (NCO + DDC)
          </button>
          <button className={path === 'wideband' ? 'on' : ''} onClick={() => setPath('wideband')}>
            Wideband path (channelizer)
          </button>
        </div>
        <span className="muted">Faded blocks are not used on the selected path. Click any block for details.</span>
      </div>

      <PlotPanel
        title="Digital satellite receiver"
        kind="conceptual"
        caption="Groups show where the sample rate drops: the full ADC rate up to frequency selection, the channel rate after it, then frame-rate data handling."
      >
        <BlockDiagram
          nodes={nodes}
          edges={EDGES}
          groups={GROUPS}
          width={1080}
          height={310}
          active={active}
          onSelect={setActive}
          dim={dim}
          ariaLabel="Digital satellite receiver block diagram"
        />
      </PlotPanel>

      <div className="grid-2 even">
        <div className="panel detail">
          <header className="panel-header">
            <h3>{info.label}</h3>
            {!info.paths.includes(path) && <span className="pill pill-error">not on this path</span>}
          </header>
          <p>{info.role}</p>
          <h4>At current parameters</h4>
          <p className="mono">{rateAt[info.id]}</p>
          <h4>Key points</h4>
          <ul>
            {info.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <h4>Equations</h4>
          {info.equations.map((e) => (
            <Eq key={e} tex={e} block />
          ))}
          {info.id === 'nco' && (
            <p>
              Example: slot {exampleSlot} sits {formatSI(fBaseband, 'Hz')} from band center. At f
              <sub>s</sub> = {formatSI(r.adcRate, 'S/s')}, a 32-bit NCO uses FTW ={' '}
              <span className="mono">0x{ftw.toString(16).toUpperCase().padStart(8, '0')}</span>{' '}
              (resolution {formatSI(ncoResolution(r.adcRate), 'Hz')}).
            </p>
          )}
        </div>

        <div className="panel">
          <header className="panel-header">
            <h3>Sample rates through the chain</h3>
            <span className="badge badge-quantitative">Quantitative</span>
          </header>
          <table className="table">
            <thead>
              <tr>
                <th>Point</th>
                <th>Rate</th>
                <th>Relation</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>ADC output</td>
                <td>{formatSI(r.adcRate, 'S/s')}</td>
                <td>
                  <Eq tex={`f_s = ${DEFAULT_ARCH.oversample}\\,B`} />
                </td>
              </tr>
              <tr>
                <td>Per-channel output</td>
                <td>{formatSI(r.channelRate, 'S/s')}</td>
                <td>
                  <Eq tex={`f_{s,ch} = ${DEFAULT_ARCH.oversample}\\,B_c`} />
                </td>
              </tr>
              <tr>
                <td>Decimation</td>
                <td>÷{trimNumber(r.decimation)}</td>
                <td>
                  <Eq tex="D = B/B_c" />
                </td>
              </tr>
              <tr>
                <td>Symbol rate</td>
                <td>{formatSI(r.symbolRate, 'sym/s')}</td>
                <td>
                  <Eq tex="R_s = B_c/(1+\alpha)" />
                </td>
              </tr>
              <tr>
                <td>Hop / NCO update rate</td>
                <td>{formatSI(d.hopRateHz, 'Hz')}</td>
                <td>
                  <Eq tex="1/T_h" />
                </td>
              </tr>
              <tr>
                <td>De-permutation rate</td>
                <td>{formatSI(1 / d.effectiveFrameS, 'Hz')}</td>
                <td>
                  <Eq tex="1/T_f" />
                </td>
              </tr>
            </tbody>
          </table>
          <p className="muted" style={{ fontSize: 12.5 }}>
            Assumes {DEFAULT_ARCH.oversample}× oversampling of the minimum complex rate for filter
            transition bands.
          </p>
        </div>
      </div>

      <PlotPanel
        title="Full instantaneous bandwidth vs a single narrowband channel: compute"
        kind="quantitative"
        caption={`Order-of-magnitude estimate in complex multiply-accumulates per second at f_s = ${formatSI(r.adcRate, 'S/s')}. Each DDC: 1 CMAC (mixer) + ${DEFAULT_ARCH.ddcTapsPerInputSample} CMAC (decimating filters) per input sample. Channelizer: ${DEFAULT_ARCH.pfbTapsPerBranch} polyphase taps + log₂${r.fftSize} FFT per input sample. Illustrative, not a design.`}
        actions={
          <label className="muted" style={{ fontSize: 12.5 }}>
            Channels needed: {channelsWanted}{' '}
            <input
              type="range"
              min={1}
              max={Math.min(r.fftSize, 32)}
              value={channelsWanted}
              onChange={(e) => setChannelsWanted(Number(e.target.value))}
            />
          </label>
        }
      >
        <div className="grid-2">
          <Plot
            data={costData}
            height={300}
            layout={{
              margin: { l: 60, r: 10, t: 10, b: 45 },
              legend: { orientation: 'h', y: 1.18 },
              xaxis: { title: { text: 'Simultaneous channels needed' }, range: [0.5, Math.min(r.fftSize, 32) + 0.5] },
              yaxis: { title: { text: 'GCMAC/s' }, rangemode: 'tozero' },
            }}
          />
          <KV
            rows={[
              ['Single NCO/DDC', `${trimNumber(ddcBankCost(r.adcRate, 1).cmacPerSecond / 1e9, 3)} GCMAC/s`],
              [`${channelsWanted} DDCs`, `${trimNumber(ddc.cmacPerSecond / 1e9, 3)} GCMAC/s`],
              ['Channelizer (all channels)', `${trimNumber(pfb.cmacPerSecond / 1e9, 3)} GCMAC/s`],
              ['Channelizer per channel', `${trimNumber(pfb.perChannel / 1e6, 3)} MCMAC/s`],
              ['Crossover', `≥ ${crossover} simultaneous channels`],
            ]}
          />
        </div>
      </PlotPanel>

      <WorkedExample title="Full instantaneous bandwidth vs one narrowband channel">
        <p>
          Both architectures digitize all {formatSI(params.totalBandwidthHz, 'Hz')}:{' '}
          <Eq tex={`f_s = ${DEFAULT_ARCH.oversample}\\times ${formatSI(params.totalBandwidthHz, 'Hz').replace(' ', '\\,')} = ${formatSI(r.adcRate, 'S/s').replace(' ', '\\,')}`} />
          . The difference is what happens next.
        </p>
        <ul>
          <li>
            <strong>Narrowband:</strong> one NCO/DDC follows one hop pattern, retuning every{' '}
            {formatSI(params.hopIntervalS, 's')}, and outputs {formatSI(r.channelRate, 'S/s')}.
            Downstream processing is that of a {formatSI(params.channelBandwidthHz, 'Hz')} receiver,
            {' '}{trimNumber(r.decimation)}× slower than the ADC.
          </li>
          <li>
            <strong>Wideband:</strong> the channelizer produces all {r.fftSize} channels (of which{' '}
            {d.slots} are used) every hop. Cost is fixed at ≈ {trimNumber(pfb.cmacPerSecond / 1e9, 3)}{' '}
            GCMAC/s, about {trimNumber(pfb.cmacPerSecond / ddcBankCost(r.adcRate, 1).cmacPerSecond, 2)}×
            a single DDC, but it serves every user and every hop position at once. That is why
            multi-user payloads and signal-monitoring receivers use channelizers.
          </li>
        </ul>
      </WorkedExample>

      <Callout kind="assumption">
        Compute estimates ignore memory bandwidth, word length, control logic and implementation
        overhead. Treat them as ratios, not absolute FPGA/ASIC sizing.
      </Callout>

      <KnowledgeCheck questions={QUIZZES[8]} />
    </article>
  );
}
