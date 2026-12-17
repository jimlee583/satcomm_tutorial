import { hitProbability } from './derived';
import { mulberry32, randInt } from './prng';
import type { ResourceCell } from './resourceGrid';

export type MultiUserMode = 'orthogonal' | 'random';

export const MULTIUSER_MODES: { id: MultiUserMode; label: string; description: string }[] = [
  {
    id: 'orthogonal',
    label: 'Coordinated (orthogonal)',
    description:
      'All users share one hop sequence with distinct slot offsets: slot = (c(t) + u) mod N. No collisions while K ≤ N.',
  },
  {
    id: 'random',
    label: 'Independent random',
    description:
      'Each user hops independently and uniformly. Collisions occur with probability 1 − (1 − 1/N)^(K−1) per hop.',
  },
];

export interface MultiUserResult {
  cells: ResourceCell[];
  slots: number;
  hops: number;
  users: number;
  /** count[slot][hop] = number of users transmitting in that cell */
  count: number[][];
  /** Fraction of (user, hop) transmissions that share their cell with someone else. */
  measuredHitRate: number;
  /** Analytic P_hit for independent uniform hopping (only meaningful for 'random'). */
  analyticHitRate: number;
  /** Fraction of resource cells occupied by ≥ 1 user. */
  occupancy: number;
  /** Fraction of resource cells with ≥ 2 users. */
  collisionCellFraction: number;
  /** Total offered load K/N (transmissions per cell). */
  load: number;
}

export function simulateMultiUser(
  mode: MultiUserMode,
  users: number,
  slots: number,
  hops: number,
  seed: number,
): MultiUserResult {
  const cells: ResourceCell[] = [];
  const count = Array.from({ length: slots }, () => new Array<number>(hops).fill(0));

  if (mode === 'orthogonal') {
    // Common pseudo-random base sequence c(t); user u adds a fixed offset u.
    const rng = mulberry32(seed);
    const base = Array.from({ length: hops }, () => randInt(rng, slots));
    for (let u = 0; u < users; u++) {
      for (let t = 0; t < hops; t++) {
        const slot = (base[t] + u) % slots;
        cells.push({ hop: t, slot, blockId: t, userId: u });
      }
    }
  } else {
    for (let u = 0; u < users; u++) {
      const rng = mulberry32(seed * 1009 + u * 7919 + 1);
      for (let t = 0; t < hops; t++) {
        cells.push({ hop: t, slot: randInt(rng, slots), blockId: t, userId: u });
      }
    }
  }

  for (const c of cells) count[c.slot][c.hop]++;

  let hits = 0;
  for (const c of cells) if (count[c.slot][c.hop] > 1) hits++;
  let occupied = 0;
  let collided = 0;
  for (let s = 0; s < slots; s++)
    for (let t = 0; t < hops; t++) {
      if (count[s][t] >= 1) occupied++;
      if (count[s][t] >= 2) collided++;
    }
  const totalCells = slots * hops;

  return {
    cells,
    slots,
    hops,
    users,
    count,
    measuredHitRate: cells.length ? hits / cells.length : 0,
    analyticHitRate: hitProbability(slots, users),
    occupancy: totalCells ? occupied / totalCells : 0,
    collisionCellFraction: totalCells ? collided / totalCells : 0,
    load: users / slots,
  };
}

/** Used by tests: a pure Latin-square style assignment is collision-free for K ≤ N. */
export function isCollisionFree(result: MultiUserResult): boolean {
  return result.count.every((row) => row.every((c) => c <= 1));
}

