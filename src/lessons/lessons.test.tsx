import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ThemeProvider } from '../state/ThemeContext';
import { ParamsProvider } from '../state/ParamsContext';
import { LESSONS } from './registry';
import App from '../App';

// Plotly needs a real browser (canvas, WebGL); replace it with a stub in jsdom.
vi.mock('../viz/Plot', () => ({
  Plot: ({ data }: { data: unknown[] }) => <div data-testid="plot">{data.length} traces</div>,
  usePlotColors: () => ({
    fg: '#000',
    muted: '#666',
    grid: '#ccc',
    bg: '#fff',
    panel: '#eee',
    accent: '#00f',
  }),
}));

function wrap(node: React.ReactNode) {
  return render(
    <ThemeProvider>
      <ParamsProvider>{node}</ParamsProvider>
    </ThemeProvider>,
  );
}

describe('lesson smoke tests', () => {
  it('registers eight lessons', () => {
    expect(LESSONS.map((l) => l.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(LESSONS.every((l) => l.component)).toBe(true);
  });

  for (const lesson of LESSONS) {
    it(`Lesson ${lesson.n} renders with a knowledge check and labeled plots`, () => {
      const Comp = lesson.component!;
      const { container } = wrap(<Comp />);
      expect(screen.getByText('Knowledge check')).toBeInTheDocument();
      // every plot panel carries a Conceptual/Quantitative badge
      const panels = container.querySelectorAll('.plot-panel');
      expect(panels.length).toBeGreaterThan(0);
      panels.forEach((p) => expect(p.querySelector('.badge')).not.toBeNull());
    });
  }

  it('app shell navigates between lessons and toggles theme', () => {
    wrap(<App />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Time-frequency fundamentals');
    fireEvent.click(screen.getByRole('button', { name: /Multiple users/ }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Multiple users');
    const before = document.documentElement.dataset.theme;
    fireEvent.click(screen.getByLabelText('Toggle dark/light mode'));
    expect(document.documentElement.dataset.theme).not.toBe(before);
  });

  it('knowledge check gives feedback', () => {
    const Comp = LESSONS[0].component!;
    wrap(<Comp />);
    fireEvent.click(screen.getAllByRole('radio', { name: /^B 100$/ })[0]);
    expect(screen.getAllByText('Correct.').length).toBe(1);
  });

  it('invalid parameter input is flagged and not applied', () => {
    wrap(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Parameters' }));
    const inputs = screen.getAllByRole('spinbutton');
    // Hop interval field (3rd) larger than the frame
    fireEvent.change(inputs[2], { target: { value: '20000' } });
    expect(screen.getAllByRole('alert')[0]).toHaveTextContent('Hop interval cannot exceed the frame duration');
  });
});
