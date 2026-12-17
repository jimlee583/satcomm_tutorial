import { useMemo } from 'react';
import type { Data, Layout, Shape } from 'plotly.js';
import { Plot, usePlotColors } from './Plot';
import { blockColor } from '../theme/colors';

export interface FreqTimePlotProps {
  /** Slot index per hop. */
  pattern: number[];
  channelHz: number;
  hopS: number;
  totalHz: number;
  /** Draw only hops ≤ this index (animation). */
  visibleThrough?: number;
  cursorHop?: number;
  height?: number;
}

/**
 * Center frequency versus time with the instantaneous ±B_c/2 occupied band
 * drawn around it. Each hop is colored with its data-block color.
 */
export function FreqTimePlot({
  pattern,
  channelHz,
  hopS,
  totalHz,
  visibleThrough,
  cursorHop,
  height = 380,
}: FreqTimePlotProps) {
  const c = usePlotColors();
  const { data, layout } = useMemo(() => {
    const last = Math.min(pattern.length - 1, visibleThrough ?? pattern.length - 1);
    const shapes: Partial<Shape>[] = [];
    const cx: number[] = [];
    const cy: number[] = [];
    const hover: string[] = [];
    for (let k = 0; k <= last; k++) {
      const slot = pattern[k];
      const f0 = (slot * channelHz) / 1e6;
      const f1 = ((slot + 1) * channelHz) / 1e6;
      const t0 = (k * hopS) * 1e6;
      const t1 = ((k + 1) * hopS) * 1e6;
      shapes.push({
        type: 'rect',
        x0: t0,
        x1: t1,
        y0: f0,
        y1: f1,
        fillcolor: blockColor(k),
        opacity: 0.85,
        line: { width: 0 },
        layer: 'below',
      });
      // center-frequency step trace: horizontal segment over the dwell
      cx.push(t0, t1, NaN);
      const fc = (f0 + f1) / 2;
      cy.push(fc, fc, NaN);
      hover.push(
        `<b>Hop ${k}</b> (block ${k})<br>Slot ${slot}<br>f_c = ${fc.toFixed(3)} MHz<br>Occupied: ${f0.toFixed(1)}–${f1.toFixed(1)} MHz<br>t = ${t0.toFixed(1)}–${t1.toFixed(1)} µs`,
      );
    }
    // dashed lines for the total span
    const span = totalHz / 1e6;
    const tEnd = pattern.length * hopS * 1e6;
    for (const y of [0, span]) {
      shapes.push({
        type: 'line',
        x0: 0,
        x1: tEnd,
        y0: y,
        y1: y,
        line: { color: c.muted, width: 1, dash: 'dash' },
      });
    }
    if (cursorHop !== undefined && cursorHop >= 0 && cursorHop < pattern.length) {
      const t = (cursorHop + 0.5) * hopS * 1e6;
      shapes.push({
        type: 'line',
        x0: t,
        x1: t,
        yref: 'paper',
        y0: 0,
        y1: 1,
        line: { color: c.accent, width: 2 },
      });
    }

    const traces: Data[] = [
      {
        type: 'scatter',
        mode: 'lines',
        x: cx,
        y: cy,
        line: { color: c.fg, width: 2 },
        hoverinfo: 'skip',
        name: 'Center frequency f_c(t)',
      },
      {
        type: 'scatter',
        mode: 'markers',
        x: Array.from({ length: last + 1 }, (_, k) => (k + 0.5) * hopS * 1e6),
        y: Array.from({ length: last + 1 }, (_, k) => ((pattern[k] + 0.5) * channelHz) / 1e6),
        marker: { size: 6, color: c.fg },
        hovertext: hover,
        hoverinfo: 'text',
        name: 'Hop center',
      },
    ];
    const layout: Partial<Layout> = {
      shapes,
      showlegend: false,
      xaxis: { title: { text: 'Time (µs)' }, range: [0, tEnd] },
      yaxis: { title: { text: 'Frequency (MHz, relative to band edge)' }, range: [-span * 0.03, span * 1.03] },
      annotations: [
        {
          x: tEnd,
          y: span,
          xanchor: 'right',
          yanchor: 'bottom',
          text: `Total span B = ${span} MHz`,
          showarrow: false,
          font: { color: c.muted, size: 11 },
        },
      ],
    };
    return { data: traces, layout };
  }, [pattern, channelHz, hopS, totalHz, visibleThrough, cursorHop, c]);

  return <Plot data={data} layout={layout} height={height} />;
}
