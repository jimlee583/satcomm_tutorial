/**
 * Single source of truth for categorical colors.
 * Block i (and user i) always gets the same color in every lesson.
 * Palette: Tableau-20-style ordering, chosen so neighbors contrast and the
 * colors remain legible on both the dark and light backgrounds.
 */
export const BLOCK_PALETTE = [
  '#4e79a7',
  '#f28e2b',
  '#59a14f',
  '#e15759',
  '#b07aa1',
  '#edc948',
  '#76b7b2',
  '#ff9da7',
  '#9c755f',
  '#8cd17d',
  '#a0cbe8',
  '#ffbe7d',
  '#d37295',
  '#86bcb6',
  '#bab0ac',
  '#f1ce63',
  '#499894',
  '#d4a6c8',
  '#fabfd2',
  '#79706e',
] as const;

/** Color for data block `id` (wraps after 20). */
export function blockColor(id: number): string {
  return BLOCK_PALETTE[((id % BLOCK_PALETTE.length) + BLOCK_PALETTE.length) % BLOCK_PALETTE.length];
}

/**
 * Color for user `u`. The first 20 users reuse the block palette; beyond that
 * colors are spread around the hue circle by the golden angle.
 */
export function userColor(u: number): string {
  if (u < BLOCK_PALETTE.length) return BLOCK_PALETTE[u];
  const hue = (u * 137.508) % 360;
  return `hsl(${hue.toFixed(1)}, 55%, 55%)`;
}

/** Reserved semantic colors (never used for blocks/users). */
export const SEMANTIC = {
  collision: '#111111',
  collisionDark: '#f5f5f5',
  idle: 'transparent',
} as const;

/** Black or white text, whichever contrasts better with a hex background. */
export function textOn(hex: string): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return '#000';
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 150 ? '#111' : '#fff';
}
