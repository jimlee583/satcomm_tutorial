import { mulberry32, randInt } from './prng';

/**
 * A permutation is stored in "gather" form: p[i] = the ORIGINAL index of the
 * item transmitted in position i.  So transmitted = p.map(j => original[j]).
 */
export type Permutation = readonly number[];

export function identity(n: number): number[] {
  return Array.from({ length: n }, (_, i) => i);
}

export function isPermutation(p: readonly number[]): boolean {
  const seen = new Array<boolean>(p.length).fill(false);
  for (const v of p) {
    if (!Number.isInteger(v) || v < 0 || v >= p.length || seen[v]) return false;
    seen[v] = true;
  }
  return true;
}

/** Apply a permutation: out[i] = xs[p[i]]. */
export function applyPermutation<T>(p: Permutation, xs: readonly T[]): T[] {
  if (p.length !== xs.length) throw new Error('permutation and data lengths differ');
  return p.map((j) => xs[j]);
}

/** Inverse permutation q such that applyPermutation(q, applyPermutation(p, xs)) = xs. */
export function invertPermutation(p: Permutation): number[] {
  if (!isPermutation(p)) throw new Error('not a valid permutation');
  const q = new Array<number>(p.length);
  p.forEach((orig, pos) => {
    q[orig] = pos;
  });
  return q;
}

/** Seeded Fisher–Yates shuffle of 0..n−1. */
export function randomPermutation(n: number, seed: number): number[] {
  const rng = mulberry32(seed);
  const p = identity(n);
  for (let i = n - 1; i > 0; i--) {
    const j = randInt(rng, i + 1);
    [p[i], p[j]] = [p[j], p[i]];
  }
  return p;
}

/**
 * Classic rows × cols block interleaver: write row-wise, read column-wise.
 * Returns the gather-form permutation for n = rows·cols items.
 */
export function blockInterleaver(rows: number, cols: number): number[] {
  const p: number[] = [];
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) p.push(r * cols + c);
  }
  return p;
}

/** Small, hand-checkable examples used in Lesson 3. */
export const EXAMPLE_PERMUTATIONS: { id: string; label: string; perm: number[] }[] = [
  { id: 'simple4', label: '4 blocks: [2, 0, 3, 1]', perm: [2, 0, 3, 1] },
  { id: 'reverse8', label: '8 blocks: reversal', perm: [7, 6, 5, 4, 3, 2, 1, 0] },
  { id: 'interleave8', label: '8 blocks: 2×4 block interleaver', perm: blockInterleaver(2, 4) },
  { id: 'interleave16', label: '16 blocks: 4×4 block interleaver', perm: blockInterleaver(4, 4) },
  { id: 'random16', label: '16 blocks: seeded pseudo-random', perm: randomPermutation(16, 7) },
];

export interface PermutationLatency {
  /**
   * Minimum transmit-side buffering (in block durations) so that the block
   * scheduled at time t has already arrived: max_t (p[t] − t), floored at 0.
   */
  txDelay: number;
  /**
   * Receive-side delay (in block durations) for in-order release: block b can
   * be released once blocks 0..b have all arrived, at max_{j≤b} q[j];
   * delay = max_b (max_{j≤b} q[j] − b).
   */
  rxDelay: number;
  /** Per-block in-order release time at the receiver (block index → time). */
  releaseTime: number[];
}

export function permutationLatency(p: Permutation): PermutationLatency {
  const q = invertPermutation(p);
  let txDelay = 0;
  p.forEach((orig, t) => {
    txDelay = Math.max(txDelay, orig - t);
  });
  let running = -Infinity;
  let rxDelay = 0;
  const releaseTime = q.map((tq, b) => {
    running = Math.max(running, tq);
    rxDelay = Math.max(rxDelay, running - b);
    return running;
  });
  return { txDelay, rxDelay, releaseTime };
}

/** Number of original blocks deliverable in order after `received` transmissions. */
export function inOrderReleasable(p: Permutation, received: number): number {
  const q = invertPermutation(p);
  let k = 0;
  while (k < q.length && q[k] < received) k++;
  return k;
}
