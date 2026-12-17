import { useMemo, useState } from 'react';
import type { Data } from 'plotly.js';
import { useParams } from '../state/ParamsContext';
import { useAnimation } from '../state/useAnimation';
import { MULTIUSER_MODES, expectedHitRate, simulateMultiUser, type MultiUserMode } from '../sim/multiuser';
import { hitProbability } from '../sim/derived';
import { formatPercent } from '../sim/format';
import { MAX_USERS } from '../sim/params';
import { userColor } from '../theme/colors';
import { ResourceGridPlot, type Category, type GridCell } from '../viz/ResourceGridPlot';
import { PlotPanel } from '../viz/PlotPanel';
import { Plot, usePlotColors } from '../viz/Plot';
import { TransportControls } from '../components/TransportControls';
import { Callout, KV, Section, WorkedExample } from '../components/Cards';
import { Eq } from '../components/Equation';
import { Term } from '../components/Term';
import { KnowledgeCheck } from '../components/KnowledgeCheck';
import { QUIZZES } from './content/quizzes';
import { OrthogonalCodes } from './OrthogonalCodes';

const HOPS = 40;
const ZOOM_SLOTS = 25;

export default function Lesson7MultiUser() {
  const { params, draft, setDraft, derived: d } = useParams();
  const [mode, setMode] = useState<MultiUserMode>('random');
  const [seed, setSeed] = useState(1);
  const [focus, setFocus] = useState<number | null>(null);
  const [zoom, setZoom] = useState(true);
  const [anim, dispatch] = useAnimation(HOPS - 1, 6);
  const c = usePlotColors();

  const K = params.numUsers;
  const N = Math.min(d.slots, 200);
  const hops = Math.min(HOPS, d.hopsPerFrame);
  const sim = useMemo(() => simulateMultiUser(mode, K, N, hops, seed), [mode, K, N, hops, seed]);
  const focusUser = focus !== null && focus < K ? focus : null;
  const shownSlots = zoom ? Math.min(ZOOM_SLOTS, N) : N;

  const { cells, categories, collisions } = useMemo(() => {
    const COLL = K; // category index for collisions
    const DIM = K + 1; // category index for de-emphasized users
    const categories: Category[] = [
      ...Array.from({ length: K }, (_, u) => ({ name: `User ${u}`, color: userColor(u) })),
      { name: 'Collision (≥ 2 users)', color: c.muted },
      { name: 'Other user', color: c.grid },
    ];
    const byCell = new Map<string, number[]>();
    for (const cell of sim.cells) {
      const key = `${cell.slot},${cell.hop}`;
      const list = byCell.get(key) ?? [];
      list.push(cell.userId);
      byCell.set(key, list);
    }
    const cells: GridCell[] = [];
    const collisions: { hop: number; slot: number; hover: string }[] = [];
    for (const [key, users] of byCell) {
      const [slot, hop] = key.split(',').map(Number);
      const hit = users.length > 1;
      const involvesFocus = focusUser === null || users.includes(focusUser);
      let category = hit ? COLL : users[0];
      if (!involvesFocus) category = DIM;
      cells.push({
        hop,
        slot,
        category,
        hover: hit ? `Users ${users.join(', ')} collide` : `User ${users[0]}`,
      });
      if (hit && involvesFocus) collisions.push({ hop, slot, hover: `Collision: users ${users.join(', ')}` });
    }
    return { cells, categories, collisions };
  }, [sim, K, c, focusUser]);

  const curveData: Data[] = useMemo(() => {
    const ks = Array.from({ length: MAX_USERS }, (_, i) => i + 1);
    const curve = (m: MultiUserMode, name: string, color: string, dash: 'solid' | 'dash' | 'dot'): Data => ({
      type: 'scatter',
      mode: 'lines',
      x: ks,
      y: ks.map((k) => 100 * expectedHitRate(m, k, N)),
      name,
      line: { color, width: m === mode ? 3 : 1.5, dash },
      hovertemplate: `${name}<br>K = %{x}<br>P_hit = %{y:.2f}%<extra></extra>`,
    });
    return [
      curve('random', 'Independent random', c.accent, 'solid'),
      curve('linear', 'Reed–Solomon (≈)', userColor(2), 'dash'),
      curve('orthogonal', 'Offset Latin square', userColor(4), 'dot'),
      {
        type: 'scatter',
        mode: 'markers',
        x: [K],
        y: [100 * sim.measuredHitRate],
        name: 'Simulated (selected code)',
        marker: { size: 11, color: userColor(1), line: { width: 2, color: c.fg } },
        hovertemplate: 'K = %{x}<br>measured = %{y:.2f}%<extra></extra>',
      },
    ];
  }, [N, K, sim, mode, c]);

  const pAnalytic = hitProbability(N, K);

  return (
    <article className="lesson">
      <Section title="Concepts">
        <p>
          Several users hopping across the same band share the same resource grid. Each user
          occupies one cell per hop, so K users offer a{' '}
          <Term tip="Average number of transmissions per cell per hop: K/N.">load</Term> of K/N.
          Users who hop{' '}
          <Term tip="Users choose slots without coordination (e.g. different keys). Two can land in the same cell: a hit.">
            independently
          </Term>{' '}
          collide when two of them pick the same cell. Users who{' '}
          <Term tip="Users share one hop sequence with distinct offsets, so they never coincide (as long as K ≤ N).">
            coordinate
          </Term>{' '}
          (orthogonal hopping) never collide while K ≤ N.
        </p>
        <Eq block tex="P_{\text{hit}} = 1-\left(1-\frac{1}{N}\right)^{K-1} \approx \frac{K-1}{N}\ \ (K\ll N),\qquad \mathbb{E}[\text{occupied cells per hop}] = N\left[1-\left(1-\tfrac{1}{N}\right)^{K}\right]" />
      </Section>

      <div className="toolbar">
        <label>
          Users K = {K}{' '}
          <input
            type="range"
            min={1}
            max={MAX_USERS}
            value={draft.numUsers}
            onChange={(e) => setDraft({ ...draft, numUsers: Number(e.target.value) })}
          />
        </label>
        <div className="seg">
          {MULTIUSER_MODES.map((m) => (
            <button key={m.id} className={mode === m.id ? 'on' : ''} onClick={() => setMode(m.id)} title={m.description}>
              {m.label}
            </button>
          ))}
        </div>
        <label>
          Highlight{' '}
          <select value={focusUser ?? ''} onChange={(e) => setFocus(e.target.value === '' ? null : Number(e.target.value))}>
            <option value="">All users</option>
            {Array.from({ length: K }, (_, u) => (
              <option key={u} value={u}>
                User {u}
              </option>
            ))}
          </select>
        </label>
        <button onClick={() => setSeed((s) => s + 1)}>Reseed ({seed})</button>
      </div>

      <TransportControls state={anim} dispatch={dispatch} label="Hop" />

      <div className="grid-2">
        <PlotPanel
          title={`Shared resource grid: ${K} user${K > 1 ? 's' : ''}, ${shownSlots} of ${N} slots × ${hops} hops`}
          kind="quantitative"
          actions={
            <div className="seg">
              <button className={zoom ? 'on' : ''} onClick={() => setZoom(true)}>
                Zoom ({Math.min(ZOOM_SLOTS, N)} slots)
              </button>
              <button className={!zoom ? 'on' : ''} onClick={() => setZoom(false)}>
                Full band ({N})
              </button>
            </div>
          }
          caption={
            <>
              Synthetic example over the full band at the current B_c and T_h. Statistics always
              cover all {N} slots; Zoom only limits the display to the lowest {Math.min(ZOOM_SLOTS, N)}. Each color is one user
              (colors are consistent across lessons). Gray cells marked ✕ are collisions. Hover a cell
              to see who occupies it.
              <div className="legend" style={{ marginTop: 6 }}>
                {categories.slice(0, Math.min(K, 12)).map((k) => (
                  <span key={k.name}>
                    <i style={{ background: k.color }} />
                    {k.name}
                  </span>
                ))}
                {K > 12 && <span>… +{K - 12} more</span>}
                <span>
                  <i style={{ background: c.muted }} />✕ Collision
                </span>
              </div>
            </>
          }
        >
          <ResourceGridPlot
            slots={shownSlots}
            hops={hops}
            cells={cells.filter((x) => x.slot < shownSlots)}
            categories={categories}
            channelHz={params.channelBandwidthHz}
            hopS={params.hopIntervalS}
            visibleThrough={anim.step}
            cursorHop={anim.step}
            collisions={collisions.filter((x) => x.hop <= anim.step && x.slot < shownSlots)}
            height={520}
            showLabels={false}
          />
        </PlotPanel>

        <div className="stack">
          <div className="panel">
            <header className="panel-header">
              <h3>Occupancy and collisions</h3>
            </header>
            <KV
              rows={[
                ['Offered load K/N', sim.load.toFixed(3)],
                ['Cells occupied', formatPercent(sim.occupancy)],
                ['Cells with collisions', formatPercent(sim.collisionCellFraction, 2)],
                ['Measured hit rate', formatPercent(sim.measuredHitRate, 2)],
                [
                  'Expected hit rate (this code)',
                  `${mode === 'linear' ? '≈ ' : ''}${formatPercent(sim.expectedHitRate, 2)}`,
                  mode === 'orthogonal' ? (K <= N ? 'K ≤ N → 0' : 'K > N → forced') : '',
                ],
                ['Independent-random reference', formatPercent(pAnalytic, 2)],
                ...(mode === 'linear'
                  ? [['Prime p (slots used)', `${sim.prime} of ${N}`] as [string, string]]
                  : []),
              ]}
            />
          </div>
          <PlotPanel title="Hit probability vs number of users" kind="quantitative">
            <Plot
              data={curveData}
              height={320}
              layout={{
                margin: { l: 55, r: 10, t: 10, b: 110 },
                legend: { orientation: 'h', x: 0, y: -0.38, yanchor: 'top' },
                xaxis: { title: { text: 'Users K' } },
                yaxis: { title: { text: 'P_hit (%)' }, rangemode: 'tozero' },
              }}
            />
          </PlotPanel>
        </div>
      </div>

      <OrthogonalCodes />

      <WorkedExample title={`${K} independent users on N = ${N} slots`}>
        <Eq
          block
          tex={`P_{\\text{hit}} = 1-\\left(1-\\tfrac{1}{${N}}\\right)^{${K - 1}} = ${(100 * pAnalytic).toFixed(2)}\\%`}
        />
        <p>
          About {(100 * pAnalytic).toFixed(1)}% of each user's hops are hit. With FEC plus time
          permutation spreading those hits across the codeword, a moderate hit rate (often up to
          ~10–20%, depending on the code) can be tolerated. The simulated value (
          {formatPercent(sim.measuredHitRate, 2)} over {hops} hops) fluctuates around the analytic
          value because the sample is small. Increase K or reseed to see the variation.
        </p>
      </WorkedExample>

      <Callout kind="assumption">
        A collision is any shared cell. There is no SINR, power control, capture effect or near–far
        modeling. All users are hop-synchronous with identical B_c and T_h.
      </Callout>

      <KnowledgeCheck questions={QUIZZES[7]} />
    </article>
  );
}
