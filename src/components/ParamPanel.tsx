import { useEffect, useState } from 'react';
import { useParams } from '../state/ParamsContext';
import type { SystemParams } from '../sim/params';
import { formatDb, formatSI, trimNumber } from '../sim/format';
import { KV } from './Cards';
import { Eq } from './Equation';

interface FieldDef {
  key: keyof SystemParams;
  label: string;
  unit: string;
  /** Multiply display value by this to get SI. */
  scale: number;
  step: number;
  tip: string;
}

const FIELDS: FieldDef[] = [
  { key: 'totalBandwidthHz', label: 'Total bandwidth B', unit: 'MHz', scale: 1e6, step: 10, tip: 'Total hopping span available to the system.' },
  { key: 'channelBandwidthHz', label: 'Channel bandwidth B_c', unit: 'MHz', scale: 1e6, step: 1, tip: 'Instantaneous occupied bandwidth of one hop.' },
  { key: 'hopIntervalS', label: 'Hop interval T_h', unit: 'µs', scale: 1e-6, step: 10, tip: 'Dwell time on each frequency slot.' },
  { key: 'frameDurationS', label: 'Frame duration T_f', unit: 'ms', scale: 1e-3, step: 1, tip: 'Permutation / interleaving frame length.' },
  { key: 'rolloff', label: 'RRC roll-off α', unit: '', scale: 1, step: 0.05, tip: 'Excess bandwidth factor relating symbol rate to occupied bandwidth.' },
  { key: 'numUsers', label: 'Users K', unit: '', scale: 1, step: 1, tip: 'Number of simultaneous users (1–100), used in Lesson 7.' },
];

function NumberField({ f }: { f: FieldDef }) {
  const { draft, setDraft } = useParams();
  const display = (v: number) => trimNumber(v / f.scale, 6).replace(/,/g, '');
  const [text, setText] = useState(display(draft[f.key]));
  useEffect(() => {
    // keep in sync when params are reset elsewhere
    setText((t) => (Number(t) * f.scale === draft[f.key] ? t : display(draft[f.key])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft[f.key]]);
  return (
    <label className="field" title={f.tip}>
      <span className="field-label">{f.label}</span>
      <span className="field-input">
        <input
          type="number"
          step={f.step}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            const v = e.target.value.trim() === '' ? NaN : Number(e.target.value) * f.scale;
            setDraft({ ...draft, [f.key]: v });
          }}
        />
        {f.unit && <span className="unit">{f.unit}</span>}
      </span>
    </label>
  );
}

export function ParamPanel({ showDerived = true }: { showDerived?: boolean }) {
  const { validation, derived: d, reset } = useParams();
  return (
    <div className="param-panel">
      <div className="param-grid">
        {FIELDS.map((f) => (
          <NumberField key={f.key} f={f} />
        ))}
      </div>
      <div className="param-actions">
        <button className="ghost" onClick={reset}>
          Restore baseline (1 GHz · 10 MHz · 100 µs · 10 ms)
        </button>
      </div>
      {validation.errors.length > 0 && (
        <ul className="msg msg-error" role="alert">
          {validation.errors.map((e) => (
            <li key={e}>{e} Showing the last valid values.</li>
          ))}
        </ul>
      )}
      {validation.warnings.length > 0 && (
        <ul className="msg msg-warn">
          {validation.warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}
      {showDerived && (
        <KV
          rows={[
            ['Frequency slots N', trimNumber(d.slots), <Eq tex="N=\lfloor B/B_c\rfloor" />],
            ['Hop rate R_h', formatSI(d.hopRateHz, 'hops/s'), <Eq tex="R_h = 1/T_h" />],
            ['Hops per frame H', trimNumber(d.hopsPerFrame), <Eq tex="H=\lfloor T_f/T_h\rfloor" />],
            ['Resource cells / frame', trimNumber(d.cellsPerFrame), <Eq tex="N\cdot H" />],
            ['BPSK symbol rate R_s', formatSI(d.symbolRate, 'sym/s'), <Eq tex="R_s=B_c/(1+\alpha)" />],
            ['Symbols (bits) per hop', trimNumber(d.symbolsPerHop, 4), <Eq tex="R_s T_h" />],
            ['Processing gain', formatDb(d.processingGainDb), <Eq tex="10\log_{10}N" />],
          ]}
        />
      )}
    </div>
  );
}
