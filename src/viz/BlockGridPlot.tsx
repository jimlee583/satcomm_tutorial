import { useMemo } from 'react';
import type { Data, Layout } from 'plotly.js';
import type { ResourceCell } from '../sim/resourceGrid';
import { blockColor, textOn } from '../theme/colors';
import { Plot, usePlotColors } from './Plot';

/**
 * Conceptual grid in index units (time slot × frequency slot) where each data
 * block is a labeled square marker. Marker `ids` give object constancy, so
 * Plotly animates blocks moving between cells when the mapping changes.
 */
export function BlockGridPlot({
  cells,
  slots,
  hops,
  visibleThrough,
  cursorHop,
  height = 440,
}: {
  cells: ResourceCell[];
  slots: number;
  hops: number;
  visibleThrough?: number;
  cursorHop?: number;
  height?: number;
}) {
  const c = usePlotColors();
  const { data, layout } = useMemo(() => {
    const sorted = [...cells].sort((a, b) => a.blockId - b.blockId);
    const visible = (cell: ResourceCell) => visibleThrough === undefined || cell.hop <= visibleThrough;
    const size = Math.max(10, Math.min(30, Math.floor((height - 80) / slots) - 4));
    const data: Data[] = [
      {
        type: 'scatter',
        mode: 'text+markers',
        ids: sorted.map((k) => `b${k.blockId}`),
        x: sorted.map((k) => k.hop),
        y: sorted.map((k) => k.slot),
        text: sorted.map((k) => String(k.blockId)),
        textfont: { color: sorted.map((k) => textOn(blockColor(k.blockId))), size: 11 },
        marker: {
          symbol: 'square',
          size,
          color: sorted.map((k) => blockColor(k.blockId)),
          opacity: sorted.map((k) => (visible(k) ? 1 : 0.25)),
          line: { width: 0 },
        },
        hovertext: sorted.map(
          (k) => `<b>Data block ${k.blockId}</b><br>Transmission time slot ${k.hop}<br>Frequency slot ${k.slot}`,
        ),
        hoverinfo: 'text',
        showlegend: false,
      },
    ];
    const bounds = (n: number) => Array.from({ length: n + 1 }, (_, i) => i - 0.5);
    const layout: Partial<Layout> = {
      transition: { duration: 600, easing: 'cubic-in-out' },
      xaxis: {
        title: { text: 'Transmission time slot (hop index)' },
        range: [-0.5, hops - 0.5],
        tickvals: Array.from({ length: hops }, (_, i) => i),
        showgrid: false,
        zeroline: false,
        minor: { tickvals: bounds(hops), showgrid: true, gridcolor: c.grid, ticklen: 0 },
      },
      yaxis: {
        title: { text: 'Frequency slot' },
        range: [-0.5, slots - 0.5],
        tickvals: Array.from({ length: slots }, (_, i) => i),
        showgrid: false,
        zeroline: false,
        minor: { tickvals: bounds(slots), showgrid: true, gridcolor: c.grid, ticklen: 0 },
      },
      shapes:
        cursorHop !== undefined
          ? [
              {
                type: 'rect',
                x0: cursorHop - 0.5,
                x1: cursorHop + 0.5,
                yref: 'paper',
                y0: 0,
                y1: 1,
                line: { color: c.accent, width: 2 },
                fillcolor: 'rgba(88,166,255,0.08)',
              },
            ]
          : [],
    };
    return { data, layout };
  }, [cells, slots, hops, visibleThrough, cursorHop, height, c]);

  return <Plot data={data} layout={layout} height={height} />;
}
