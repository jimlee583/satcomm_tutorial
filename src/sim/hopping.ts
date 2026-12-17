import { mulberry32, randInt } from './prng';
import { randomPermutation } from './permutation';

export type HopPatternKind = 'fixed' | 'sequential' | 'stride' | 'permuted' | 'random';

export const HOP_PATTERNS: { id: HopPatternKind; label: string; description: string }[] = [
  {
    id: 'fixed',
    label: 'Fixed (no hopping)',
    description: 'Reference case: the signal stays on one channel for the whole frame.',
  },
  {
    id: 'sequential',
    label: 'Sequential sweep',
    description: 'Slot k at hop k (mod N). Easy to follow, trivially predictable.',
  },
  {
    id: 'stride',
    label: 'Stride (coprime step)',
    description:
      'Slot (s·k) mod N with gcd(s, N) = 1, so every slot is visited once per N hops but adjacent hops are far apart in frequency.',
  },
  {
    id: 'permuted',
    label: 'Seeded permutation',
    description:
      'A seeded shuffle of the N slots, repeated every N hops. Uniform slot usage, no slot reused within a cycle.',
  },
  {
    id: 'random',
    label: 'Seeded i.i.d. random',
    description:
      'Each hop independently picks a uniform slot. Slots can repeat; usage is uniform only on average.',
  },
];

export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

/** A stride near N/3 that is coprime with N (so the sequence is a full cycle). */
export function coprimeStride(n: number): number {
  if (n <= 2) return 1;
  for (let s = Math.max(2, Math.round(n / 3)); s < n; s++) if (gcd(s, n) === 1) return s;
  return 1;
}

/**
 * Generate the slot index used at each of `hops` hop intervals, over `slots`
 * frequency slots. Deterministic for a given seed.
 */
export function hopPattern(
  kind: HopPatternKind,
  slots: number,
  hops: number,
  seed = 1,
  fixedSlot = 0,
): number[] {
  if (slots < 1 || hops < 0) throw new Error('invalid pattern size');
  switch (kind) {
    case 'fixed':
      return Array.from({ length: hops }, () => Math.min(fixedSlot, slots - 1));
    case 'sequential':
      return Array.from({ length: hops }, (_, k) => k % slots);
    case 'stride': {
      const s = coprimeStride(slots);
      return Array.from({ length: hops }, (_, k) => (s * k) % slots);
    }
    case 'permuted': {
      const out: number[] = [];
      let cycle = 0;
      while (out.length < hops) {
        out.push(...randomPermutation(slots, seed + 7919 * cycle));
        cycle++;
      }
      return out.slice(0, hops);
    }
    case 'random': {
      const rng = mulberry32(seed);
      return Array.from({ length: hops }, () => randInt(rng, slots));
    }
  }
}

/** Number of distinct slots visited by a pattern. */
export function distinctSlots(pattern: readonly number[]): number {
  return new Set(pattern).size;
}

/** Per-slot visit counts (length = slots). */
export function slotHistogram(pattern: readonly number[], slots: number): number[] {
  const h = new Array<number>(slots).fill(0);
  for (const s of pattern) h[s]++;
  return h;
}
