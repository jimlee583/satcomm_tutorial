import { useEffect, useState } from 'react';
import { LESSONS } from './lessons/registry';
import { useTheme } from './state/ThemeContext';
import { ParamPanel } from './components/ParamPanel';
import { AssumptionsList } from './components/AssumptionsPanel';
import { useParams } from './state/ParamsContext';
import { formatSI } from './sim/format';

function lessonFromHash(): number {
  const m = /lesson-(\d+)/.exec(window.location.hash);
  const n = m ? Number(m[1]) : 1;
  return LESSONS.some((l) => l.n === n) ? n : 1;
}

type Drawer = 'params' | 'assumptions' | null;

export default function App() {
  const [current, setCurrent] = useState(lessonFromHash);
  const [drawer, setDrawer] = useState<Drawer>(null);
  const [navOpen, setNavOpen] = useState(false);
  const { theme, toggle } = useTheme();
  const { params, validation } = useParams();

  useEffect(() => {
    const onHash = () => setCurrent(lessonFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const go = (n: number) => {
    window.location.hash = `lesson-${n}`;
    setCurrent(n);
    setNavOpen(false);
    const main = document.querySelector('.main');
    if (main) main.scrollTop = 0;
  };

  const lesson = LESSONS.find((l) => l.n === current)!;
  const Comp = lesson.component;
  const idx = LESSONS.indexOf(lesson);

  return (
    <div className="app">
      <header className="topbar">
        <button className="ghost nav-toggle" onClick={() => setNavOpen((o) => !o)} aria-label="Toggle lesson navigation">
          ☰
        </button>
        <div className="brand">
          <span className="logo" aria-hidden>
            ▦
          </span>
          <span>Time-Frequency Permutation Laboratory</span>
        </div>
        <div className="topbar-params" title="Active system parameters (click Parameters to change)">
          B {formatSI(params.totalBandwidthHz, 'Hz')} · B<sub>c</sub> {formatSI(params.channelBandwidthHz, 'Hz')} · T
          <sub>h</sub> {formatSI(params.hopIntervalS, 's')} · T<sub>f</sub> {formatSI(params.frameDurationS, 's')} · K{' '}
          {params.numUsers}
          {validation.errors.length > 0 && <span className="pill pill-error">invalid input</span>}
        </div>
        <div className="topbar-actions">
          <button className={drawer === 'params' ? 'on' : ''} onClick={() => setDrawer(drawer === 'params' ? null : 'params')}>
            Parameters
          </button>
          <button
            className={drawer === 'assumptions' ? 'on' : ''}
            onClick={() => setDrawer(drawer === 'assumptions' ? null : 'assumptions')}
          >
            Assumptions
          </button>
          <button onClick={toggle} aria-label="Toggle dark/light mode" title="Toggle dark/light mode">
            {theme === 'dark' ? '☀ Light' : '☾ Dark'}
          </button>
        </div>
      </header>

      <nav className={`sidebar ${navOpen ? 'open' : ''}`} aria-label="Lessons">
        <ol>
          {LESSONS.map((l) => (
            <li key={l.n}>
              <button
                className={`nav-item ${l.n === current ? 'active' : ''}`}
                onClick={() => go(l.n)}
                aria-current={l.n === current ? 'page' : undefined}
              >
                <span className="nav-num">{l.n}</span>
                <span className="nav-text">
                  <span className="nav-title">{l.title}</span>
                  <span className="nav-sum">{l.summary}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
        <p className="sidebar-foot">
          Educational model: abstract resource grids and small synthetic examples. Not a deployable protocol.
        </p>
      </nav>

      <main className="main">
        <div className="lesson-head">
          <div className="eyebrow">Lesson {lesson.n} of {LESSONS.length}</div>
          <h1>{lesson.title}</h1>
          <p className="lede">{lesson.summary}</p>
        </div>
        {Comp ? <Comp key={lesson.n} /> : <p className="muted">This lesson is under construction.</p>}
        <div className="pager">
          {idx > 0 && (
            <button onClick={() => go(LESSONS[idx - 1].n)}>← {LESSONS[idx - 1].title}</button>
          )}
          <span />
          {idx < LESSONS.length - 1 && (
            <button className="primary" onClick={() => go(LESSONS[idx + 1].n)}>
              {LESSONS[idx + 1].title} →
            </button>
          )}
        </div>
      </main>

      {drawer && (
        <aside className="drawer" aria-label={drawer === 'params' ? 'System parameters' : 'Simplifying assumptions'}>
          <header className="panel-header">
            <h3>{drawer === 'params' ? 'System parameters' : 'Simplifying assumptions'}</h3>
            <button className="ghost" onClick={() => setDrawer(null)} aria-label="Close">
              ✕
            </button>
          </header>
          {drawer === 'params' ? <ParamPanel /> : <AssumptionsList />}
        </aside>
      )}
    </div>
  );
}
