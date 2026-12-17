import Plotly from 'plotly.js-dist-min';
import createPlotlyComponent from 'react-plotly.js/factory';
import type { Config, Data, Layout } from 'plotly.js';
import { useTheme } from '../state/ThemeContext';

const PlotlyComponent = createPlotlyComponent(Plotly);

export interface PlotProps {
  data: Data[];
  layout?: Partial<Layout>;
  height?: number;
  onClick?: (e: Readonly<Plotly.PlotMouseEvent>) => void;
}

export function usePlotColors() {
  const { theme } = useTheme();
  return theme === 'dark'
    ? { fg: '#c9d1d9', muted: '#8b949e', grid: '#30363d', bg: '#0d1117', panel: '#161b22', accent: '#58a6ff' }
    : { fg: '#1f2328', muted: '#57606a', grid: '#d0d7de', bg: '#ffffff', panel: '#f6f8fa', accent: '#0969da' };
}

const CONFIG: Partial<Config> = {
  displaylogo: false,
  responsive: true,
  modeBarButtonsToRemove: ['lasso2d', 'select2d', 'autoScale2d'],
};

/** Theme-aware Plotly wrapper. All plots in the app go through this component. */
export function Plot({ data, layout = {}, height = 380, onClick }: PlotProps) {
  const c = usePlotColors();
  const axis = {
    color: c.fg,
    gridcolor: c.grid,
    zerolinecolor: c.grid,
    linecolor: c.grid,
    tickfont: { color: c.muted },
  };
  const merged: Partial<Layout> = {
    autosize: true,
    height,
    margin: { l: 70, r: 20, t: 20, b: 55 },
    paper_bgcolor: 'rgba(0,0,0,0)',
    plot_bgcolor: c.bg,
    font: { color: c.fg, family: 'Inter, system-ui, sans-serif', size: 12 },
    hoverlabel: { bgcolor: c.panel, bordercolor: c.grid, font: { color: c.fg } },
    legend: { bgcolor: 'rgba(0,0,0,0)', font: { color: c.fg } },
    ...layout,
    xaxis: { ...axis, ...(layout.xaxis ?? {}) },
    yaxis: { ...axis, ...(layout.yaxis ?? {}) },
  };
  return (
    <PlotlyComponent
      data={data}
      layout={merged}
      config={CONFIG}
      useResizeHandler
      style={{ width: '100%', height }}
      onClick={onClick}
    />
  );
}
