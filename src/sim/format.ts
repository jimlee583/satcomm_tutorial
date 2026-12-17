/** Engineering-unit formatting helpers (pure, tested). */

const PREFIXES: [number, string][] = [
  [1e9, 'G'],
  [1e6, 'M'],
  [1e3, 'k'],
  [1, ''],
  [1e-3, 'm'],
  [1e-6, 'µ'],
  [1e-9, 'n'],
];

/** Format a value with an SI prefix, e.g. formatSI(1e7, 'Hz') -> "10 MHz". */
export function formatSI(value: number, unit: string, digits = 3): string {
  if (!Number.isFinite(value)) return `— ${unit}`;
  if (value === 0) return `0 ${unit}`;
  const abs = Math.abs(value);
  const [scale, prefix] = PREFIXES.find(([s]) => abs >= s * 0.9995) ?? PREFIXES[PREFIXES.length - 1];
  const scaled = value / scale;
  return `${trimNumber(scaled, digits)} ${prefix}${unit}`;
}

/** Up to `digits` significant digits, no trailing zeros. */
export function trimNumber(x: number, digits = 3): string {
  if (Number.isInteger(x) && Math.abs(x) < 1e15) return x.toLocaleString('en-US');
  const s = Number(x.toPrecision(digits));
  return s.toLocaleString('en-US', { maximumFractionDigits: 6 });
}

export function formatPercent(x: number, digits = 1): string {
  return `${(x * 100).toFixed(digits)}%`;
}

export function formatDb(x: number, digits = 1): string {
  return `${x.toFixed(digits)} dB`;
}
