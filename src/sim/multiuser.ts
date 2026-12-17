import { hitProbability } from './derived';
import { mulberry32, randInt } from './prng';
import type { ResourceCell } from './resourceGrid';

export type MultiUserMode = 'orthogonal' | 'linear' | 'random';

export const MULTIUSER_MODES: { id: MultiUserMode; label: string; description: string }[] = [
  {
    id: 'orthogonal',
    label: 'Coordinated (orthogonal)',
    description:
      'All users share one hop sequence with distinct slot offsets: slot = (c(t) + u) mod N. No collisions while K ≤ N.',
  },
  {
    id: 'linear',
    label: 'Reed–Solomon (linear congruence)',
    description:
      'Over a prime p ≤ N slots, user u hops on slot = (a_u·t + b_u) mod p. Same slope a: never collide; different slopes: exactly one collision every p hops.',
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
  /** Analytic P_hit for independent uniform hopping (the reference curve). */
  analyticHitRate: number;
  /** Expected hit rate for the selected code (exact for orthogonal/random, ≈ for linear). */
  expectedHitRate: number;
  /** For 'linear': the prime p used (slots ≥ p are unused). */
  prime?: number;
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
  } else if (mode === 'linear') {
    const p = largestPrimeAtMost(slots);
    // Seeded common time origin so Reseed changes the pattern but not its structure.
    const t0 = randInt(mulberry32(seed), p);
    for (let u = 0; u < users; u++) {
      const { a, b } = linearCodeParams(u, p);
      for (let t = 0; t < hops; t++) {
        cells.push({ hop: t, slot: linearCongruenceSlot(a, b, t + t0, p), blockId: t, userId: u });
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
    expectedHitRate: expectedHitRate(mode, users, slots),
    prime: mode === 'linear' ? largestPrimeAtMost(slots) : undefined,
    occupancy: totalCells ? occupied / totalCells : 0,
    collisionCellFraction: totalCells ? collided / totalCells : 0,
    load: users / slots,
  };
}

/** Used by tests: a pure Latin-square style assignment is collision-free for K ≤ N. */
export function isCollisionFree(result: MultiUserResult): boolean {
  return result.count.every((row) => row.every((c) => c <= 1));
}


/**
 * Latin-square (offset) hopping: user u at hop t uses slot (c(t) + u) mod N.
 * Returns rows[u][t]. Collision-free whenever users ≤ N.
 */
export function latinSquareHops(base: readonly number[], users: number, slots: number): number[][] {
  return Array.from({ length: users }, (_, u) => base.map((c) => (c + u) % slots));
}

/** Reed–Solomon / linear-congruence hop slot: (a·t + b) mod p. */
export function linearCongruenceSlot(a: number, b: number, t: number, p: number): number {
  return (((a * t + b) % p) + p) % p;
}

/**
 * Code assignment for user u over prime p: slopes a = 1 … p−1 are handed out
 * first; once they run out, the next p−1 users reuse them with offset b + 1.
 */
export function linearCodeParams(u: number, p: number): { a: number; b: number } {
  return { a: 1 + (u % (p - 1)), b: Math.floor(u / (p - 1)) % p };
}

export function isPrime(n: number): boolean {
  if (!Number.isInteger(n) || n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
}

export function largestPrimeAtMost(n: number): number {
  for (let k = Math.floor(n); k >= 2; k--) if (isPrime(k)) return k;
  throw new Error('need at least 2 slots');
}

/** Number of hops in [0, p) at which two linear-congruence users share a slot. */
export function pairCollisionsPerPeriod(
  u1: { a: number; b: number },
  u2: { a: number; b: number },
  p: number,
): number {
  let n = 0;
  for (let t = 0; t < p; t++) {
    if (linearCongruenceSlot(u1.a, u1.b, t, p) === linearCongruenceSlot(u2.a, u2.b, t, p)) n++;
  }
  return n;
}

/**
 * Expected per-user hit rate for each code.
 * - random: 1 − (1 − 1/N)^(K−1) (exact).
 * - orthogonal: users whose offsets u mod N coincide always collide; others never (exact).
 * - linear: each user meets every different-slope user once per p hops; treating those
 *   meetings as independent gives ≈ mean over users of 1 − (1 − 1/p)^(m_u).
 */
export function expectedHitRate(mode: MultiUserMode, users: number, slots: number): number {
  if (users <= 1) return 0;
  if (mode === 'random') return hitProbability(slots, users);
  if (mode === 'orthogonal') {
    let hit = 0;
    for (let r = 0; r < Math.min(slots, users); r++) {
      const size = Math.floor((users - 1 - r) / slots) + 1; // users with u ≡ r (mod N)
      if (size >= 2) hit += size;
    }
    return hit / users;
  }
  const p = largestPrimeAtMost(slots);
  const slopeCount = new Map<number, number>();
  for (let u = 0; u < users; u++) {
    const { a } = linearCodeParams(u, p);
    slopeCount.set(a, (slopeCount.get(a) ?? 0) + 1);
  }
  let sum = 0;
  for (let u = 0; u < users; u++) {
    const { a } = linearCodeParams(u, p);
    const m = users - slopeCount.get(a)!; // users with a different slope
    sum += 1 - Math.pow(1 - 1 / p, m);
  }
  return sum / users;
}
