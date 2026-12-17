import { hopPattern, type HopPatternKind } from './hopping';
import { invertPermutation, type Permutation } from './permutation';

/** One occupied time-frequency resource cell. */
export interface ResourceCell {
  /** Hop (time) index. */
  hop: number;
  /** Frequency slot index. */
  slot: number;
  /** Data block carried in this cell. */
  blockId: number;
  /** Owning user. */
  userId: number;
}

export interface GridDims {
  slots: number;
  hops: number;
}

export type TfView = 'original' | 'frequency' | 'time' | 'combined';

export const TF_VIEWS: { id: TfView; label: string; description: string }[] = [
  {
    id: 'original',
    label: 'Original',
    description: 'Blocks sent in order on one fixed channel.',
  },
  {
    id: 'frequency',
    label: 'Frequency only',
    description: 'Blocks keep their time order; each hop moves to a new channel.',
  },
  {
    id: 'time',
    label: 'Time only',
    description: 'Blocks are reordered in time; the channel stays fixed.',
  },
  {
    id: 'combined',
    label: 'Combined',
    description: 'Blocks are reordered in time AND each transmission slot uses a hopped channel.',
  },
];

export interface TfMapping {
  cells: ResourceCell[];
  dims: GridDims;
}

/**
 * Map M data blocks onto a (slots × M) grid for one user under the four
 * Lesson 5 views. The frequency assignment is tied to the transmission time
 * slot (hop index), as in a real hopping system.
 *
 * @param perm gather-form time permutation (perm[t] = block sent at time t)
 */
export function tfMapping(
  view: TfView,
  perm: Permutation,
  slots: number,
  pattern: HopPatternKind,
  seed: number,
  fixedSlot = Math.floor(slots / 2),
): TfMapping {
  const m = perm.length;
  const hops = hopPattern(pattern, slots, m, seed);
  const timeOf = invertPermutation(perm); // timeOf[block] = transmission time index
  const cells: ResourceCell[] = [];
  for (let block = 0; block < m; block++) {
    const reorder = view === 'time' || view === 'combined';
    const hop = view === 'frequency' || view === 'combined';
    const t = reorder ? timeOf[block] : block;
    const slot = hop ? hops[t] : fixedSlot;
    cells.push({ hop: t, slot, blockId: block, userId: 0 });
  }
  return { cells, dims: { slots, hops: m } };
}

/** Single-user hopping trajectory: block k sent at hop k on pattern[k]. */
export function singleUserCells(pattern: readonly number[]): ResourceCell[] {
  return pattern.map((slot, hop) => ({ hop, slot, blockId: hop, userId: 0 }));
}

/** Dense occupancy matrix [slot][hop] -> list of cells in that resource element. */
export function occupancyMatrix(cells: readonly ResourceCell[], dims: GridDims): ResourceCell[][][] {
  const m: ResourceCell[][][] = Array.from({ length: dims.slots }, () =>
    Array.from({ length: dims.hops }, () => [] as ResourceCell[]),
  );
  for (const c of cells) {
    if (c.slot < 0 || c.slot >= dims.slots || c.hop < 0 || c.hop >= dims.hops) {
      throw new Error(`cell (${c.slot}, ${c.hop}) outside grid`);
    }
    m[c.slot][c.hop].push(c);
  }
  return m;
}
