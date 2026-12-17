import { useMemo } from 'react';
import type { Data, Layout, Shape } from 'plotly.js';
import { Plot, usePlotColors } from './Plot';

export interface GridCell {
  hop: number;
  slot: number;
  /** Index into `categories` (e.g. block id or user id). */
  category: number;
  /** Short text drawn inside the cell (only when cells are large enough). */
  label?: string;
  /** Extra hover lines. */
  hover?: string;
}

export interface Category {
  name: string;
  color: string;
}

export interface ResourceGridPlotProps {
  slots: number;
  hops: number;
  cells: GridCell[];
  categories: Category[];
  /** Channel width (Hz) and hop interval (s) for physical axes. */
  channelHz: number;
  hopS: number;
  /** Index of the first slot shown (for zoomed subsets of the band). */
  slotOffset?: number;
  /** Highlight this hop column (animation cursor). */
  cursorHop?: number;
  /** Cells with hop > visibleThrough are drawn empty (progressive animation). */
  visibleThrough?: number;
  /** Cells to mark with a collision cross. */
  collisions?: { hop: number; slot: number; hover?: string }[];
  /** Selected cell outline. */
  selected?: { hop: number; slot: number } | null;
  onCellClick?: (hop: number, slot: number) => void;
  height?: number;
  showLabels?: boolean;
  emptyHover?: string;
}

const toMHz = (hz: number) => hz / 1e6;
const toUs = (s: number) => s * 1e6;

/**
 * Time–frequency resource grid: frequency on the vertical axis, time on the
 * horizontal axis, one heatmap cell per (slot, hop) resource element.
 */
export function ResourceGridPlot({
  slots,
  hops,
  cells,
  categories,
  channelHz,
  hopS,
  slotOffset = 0,
  cursorHop,
  visibleThrough,
  collisions,
  selected,
  onCellClick,
  height = 420,
  showLabels,
  emptyHover = 'Unoccupied',
}: ResourceGridPlotProps) {
  const c = usePlotColors();

  const { data, layout } = useMemo(() => {
    const emptyIndex = categories.length;
    const x = Array.from({ length: hops }, (_, h) => toUs((h + 0.5) * hopS));
    const y = Array.from({ length: slots }, (_, s) => toMHz((slotOffset + s + 0.5) * channelHz));

    const z: number[][] = Array.from({ length: slots }, () => new Array(hops).fill(emptyIndex));
    const text: string[][] = Array.from({ length: slots }, () => new Array(hops).fill(''));
    const hover: string[][] = Array.from({ length: slots }, (_, s) =>
      Array.from({ length: hops }, (_, h) => cellHover(s, h, emptyHover)),
    );

    function cellHover(s: number, h: number, body: string) {
      const f0 = toMHz((slotOffset + s) * channelHz);
      const f1 = toMHz((slotOffset + s + 1) * channelHz);
      const t0 = toUs(h * hopS);
      const t1 = toUs((h + 1) * hopS);
      return (
        `<b>Slot ${slotOffset + s}, hop ${h}</b><br>` +
        `f: ${fmt(f0)}–${fmt(f1)} MHz<br>t: ${fmt(t0)}–${fmt(t1)} µs<br>${body}`
      );
    }

    for (const cell of cells) {
      if (cell.slot < 0 || cell.slot >= slots || cell.hop < 0 || cell.hop >= hops) continue;
      if (visibleThrough !== undefined && cell.hop > visibleThrough) continue;
      z[cell.slot][cell.hop] = cell.category;
      text[cell.slot][cell.hop] = cell.label ?? '';
      hover[cell.slot][cell.hop] = cellHover(
        cell.slot,
        cell.hop,
        `${categories[cell.category]?.name ?? ''}${cell.hover ? '<br>' + cell.hover : ''}`,
      );
    }

    // Discrete colorscale: category i occupies [i/(n), (i+1)/n].
    const colors = [...categories.map((k) => k.color), c.panel];
    const n = colors.length;
    const colorscale: [number, string][] = [];
    colors.forEach((col, i) => {
      colorscale.push([i / n, col], [(i + 1) / n, col]);
    });

    const dense = slots > 40 || hops > 60;
    const labels = showLabels ?? (slots <= 24 && hops <= 32);

    const traces: Data[] = [
      {
        type: 'heatmap',
        x,
        y,
        z,
        zmin: -0.5,
        zmax: n - 0.5,
        colorscale,
        showscale: false,
        xgap: dense ? 0 : 1,
        ygap: dense ? 0 : 1,
        text: labels ? text : undefined,
        texttemplate: labels ? '%{text}' : undefined,
        textfont: { size: 10, color: '#111' },
        hovertext: hover,
        hoverinfo: 'text',
        hoverongaps: false,
      } as Data,
    ];

    if (collisions && collisions.length) {
      traces.push({
        type: 'scatter',
        mode: 'markers',
        x: collisions.map((k) => toUs((k.hop + 0.5) * hopS)),
        y: collisions.map((k) => toMHz((slotOffset + k.slot + 0.5) * channelHz)),
        marker: {
          symbol: 'x-thin',
          size: dense ? 6 : 12,
          line: { width: 2, color: c.fg },
          color: c.fg,
        },
        hovertext: collisions.map((k) => cellHover(k.slot, k.hop, k.hover ?? 'Collision')),
        hoverinfo: 'text',
        name: 'Collision',
        showlegend: false,
      });
    }

    const shapes: Partial<Shape>[] = [];
    if (cursorHop !== undefined && cursorHop >= 0 && cursorHop < hops) {
      shapes.push({
        type: 'rect',
        xref: 'x',
        yref: 'paper',
        x0: toUs(cursorHop * hopS),
        x1: toUs((cursorHop + 1) * hopS),
        y0: 0,
        y1: 1,
        line: { color: c.accent, width: 2 },
        fillcolor: 'rgba(88,166,255,0.08)',
      });
    }
    if (selected) {
      shapes.push({
        type: 'rect',
        x0: toUs(selected.hop * hopS),
        x1: toUs((selected.hop + 1) * hopS),
        y0: toMHz((slotOffset + selected.slot) * channelHz),
        y1: toMHz((slotOffset + selected.slot + 1) * channelHz),
        line: { color: c.fg, width: 3 },
      });
    }

    const layout: Partial<Layout> = {
      xaxis: {
        title: { text: 'Time (µs)' },
        range: [0, toUs(hops * hopS)],
        showgrid: false,
        zeroline: false,
      },
      yaxis: {
        title: { text: 'Frequency (MHz, relative to band edge)' },
        range: [toMHz(slotOffset * channelHz), toMHz((slotOffset + slots) * channelHz)],
        showgrid: false,
        zeroline: false,
      },
      shapes,
      hovermode: 'closest',
    };
    return { data: traces, layout };
  }, [
    slots,
    hops,
    cells,
    categories,
    channelHz,
    hopS,
    slotOffset,
    cursorHop,
    visibleThrough,
    collisions,
    selected,
    showLabels,
    emptyHover,
    c,
  ]);

  return (
    <Plot
      data={data}
      layout={layout}
      height={height}
      onClick={
        onCellClick
          ? (e) => {
              const pt = e.points[0];
              if (!pt) return;
              const hop = Math.floor(Number(pt.x) / toUs(hopS));
              const slot = Math.floor(Number(pt.y) / toMHz(channelHz)) - slotOffset;
              if (hop >= 0 && hop < hops && slot >= 0 && slot < slots) onCellClick(hop, slot);
            }
          : undefined
      }
    />
  );
}

function fmt(x: number): string {
  return Number(x.toPrecision(6)).toString();
}
