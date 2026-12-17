import { describe, expect, it } from 'vitest';
import { coprimeStride, distinctSlots, gcd, hopPattern, slotHistogram } from './hopping';
import { occupancyMask, timeHopSchedule, timeHopSlots } from './timeHopping';
import { occupancyMatrix, tfMapping } from './resourceGrid';
import { isCollisionFree, simulateMultiUser } from './multiuser';
import { bpskDemod, bpskMap, makeBlocks, simulateLink } from './receiver';
import { animationReducer, initialAnimation } from './animation';
import { randomPermutation } from './permutation';
import { formatSI } from './format';

describe('hop patterns', () => {
  it('sequential wraps modulo N', () => {
    expect(hopPattern('sequential', 4, 6)).toEqual([0, 1, 2, 3, 0, 1]);
  });

  it('stride is coprime and visits every slot once per cycle', () => {
    for (const n of [2, 7, 10, 16, 100]) {
      const s = coprimeStride(n);
      expect(gcd(s, n)).toBe(1);
      expect(distinctSlots(hopPattern('stride', n, n))).toBe(n);
    }
  });

  it('permuted pattern uses each slot exactly once per cycle', () => {
    const pat = hopPattern('permuted', 10, 30, 5);
    expect(slotHistogram(pat, 10).every((c) => c === 3)).toBe(true);
  });

  it('random pattern stays in range and is deterministic', () => {
    const a = hopPattern('random', 16, 200, 9);
    expect(a.every((s) => s >= 0 && s < 16)).toBe(true);
    expect(hopPattern('random', 16, 200, 9)).toEqual(a);
  });

  it('fixed pattern never moves', () => {
    expect(new Set(hopPattern('fixed', 8, 10, 1, 3))).toEqual(new Set([3]));
  });
});

describe('time hopping', () => {
  it('preserves block order and computes duty cycle', () => {
    const slots = timeHopSlots(16, 6, 4);
    expect(slots).toHaveLength(6);
    expect([...slots].sort((a, b) => a - b)).toEqual(slots);
    const sched = timeHopSchedule(16, 6, 4);
    expect(sched.duty).toBeCloseTo(6 / 16);
    expect(sched.schedule.filter((x) => x !== null)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(occupancyMask(4, [1, 3])).toEqual([false, true, false, true]);
  });

  it('rejects more blocks than slots', () => {
    expect(() => timeHopSlots(4, 5, 1)).toThrow();
  });
});

describe('time-frequency mapping', () => {
  const perm = [2, 0, 3, 1];
  it('original keeps order on the fixed slot', () => {
    const m = tfMapping('original', perm, 8, 'stride', 1, 4);
    expect(m.cells.map((c) => [c.blockId, c.hop, c.slot])).toEqual([
      [0, 0, 4],
      [1, 1, 4],
      [2, 2, 4],
      [3, 3, 4],
    ]);
  });

  it('time-only moves block b to transmission time inv[b]', () => {
    const m = tfMapping('time', perm, 8, 'stride', 1, 4);
    expect(m.cells.map((c) => c.hop)).toEqual([1, 3, 0, 2]);
    expect(m.cells.every((c) => c.slot === 4)).toBe(true);
  });

  it('combined uses the hop slot of the transmission time', () => {
    const hops = hopPattern('stride', 8, 4, 1);
    const m = tfMapping('combined', perm, 8, 'stride', 1, 4);
    for (const c of m.cells) expect(c.slot).toBe(hops[c.hop]);
    // each resource element holds exactly one block
    const occ = occupancyMatrix(m.cells, m.dims);
    expect(occ.flat().filter((x) => x.length > 1)).toHaveLength(0);
  });
});

describe('multi-user', () => {
  it('coordinated hopping is collision-free when K ≤ N', () => {
    expect(isCollisionFree(simulateMultiUser('orthogonal', 16, 16, 40, 2))).toBe(true);
    expect(isCollisionFree(simulateMultiUser('orthogonal', 17, 16, 40, 2))).toBe(false);
  });

  it('single user never collides', () => {
    const r = simulateMultiUser('random', 1, 100, 50, 1);
    expect(r.measuredHitRate).toBe(0);
    expect(r.occupancy).toBeCloseTo(50 / 5000);
  });

  it('random hit rate converges to the analytic value', () => {
    const r = simulateMultiUser('random', 20, 100, 2000, 11);
    expect(r.measuredHitRate).toBeCloseTo(r.analyticHitRate, 1);
  });
});

describe('receiver reconstruction', () => {
  it('BPSK map/demod round trip', () => {
    expect(bpskMap([0, 1, 1, 0])).toEqual([1, -1, -1, 1]);
    expect(bpskDemod(bpskMap([0, 1, 1, 0]))).toEqual([0, 1, 1, 0]);
  });

  it('blocks carry their id in binary', () => {
    expect(makeBlocks(6)[5].bits).toEqual([0, 1, 0, 1]);
  });

  it('noiseless link with matching keys reconstructs original order', () => {
    const perm = randomPermutation(8, 5);
    const hops = hopPattern('permuted', 16, 8, 3);
    const tr = simulateLink(perm, hops);
    expect(tr.success).toBe(true);
    expect(tr.reconstructed).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(tr.rxSteps.at(-1)!.buffer.every((b) => b !== null)).toBe(true);
  });

  it('wrong receiver hop key causes erasures', () => {
    const perm = [2, 0, 3, 1];
    const tr = simulateLink(perm, [0, 1, 2, 3], [0, 1, 2, 0]);
    expect(tr.success).toBe(false);
    expect(tr.reconstructed).toContain(-1);
  });
});

describe('animation reducer', () => {
  it('play / step / back / reset / tick', () => {
    let s = initialAnimation(3);
    s = animationReducer(s, { type: 'step' });
    expect(s.step).toBe(1);
    s = animationReducer(s, { type: 'back' });
    expect(s.step).toBe(0);
    s = animationReducer(s, { type: 'play' });
    s = animationReducer(s, { type: 'tick' });
    s = animationReducer(s, { type: 'tick' });
    s = animationReducer(s, { type: 'tick' });
    expect(s.step).toBe(3);
    expect(s.playing).toBe(false);
    s = animationReducer(s, { type: 'play' });
    expect(s.step).toBe(0);
    s = animationReducer(s, { type: 'reset' });
    expect(s).toMatchObject({ step: 0, playing: false });
    expect(animationReducer(s, { type: 'setSpeed', speed: 1000 }).speed).toBe(20);
  });
});

describe('formatting', () => {
  it('SI prefixes', () => {
    expect(formatSI(1e9, 'Hz')).toBe('1 GHz');
    expect(formatSI(10e6, 'Hz')).toBe('10 MHz');
    expect(formatSI(100e-6, 's')).toBe('100 µs');
    expect(formatSI(8e6, 'sym/s')).toBe('8 Msym/s');
  });
});

describe('orthogonal hopping codes', () => {
  it('Latin-square worked example (N = 5, K = 3) has distinct slots every hop', async () => {
    const { latinSquareHops } = await import('./multiuser');
    const rows = latinSquareHops([3, 0, 4, 1, 2], 3, 5);
    expect(rows).toEqual([
      [3, 0, 4, 1, 2],
      [4, 1, 0, 2, 3],
      [0, 2, 1, 3, 4],
    ]);
    for (let t = 0; t < 5; t++) expect(new Set(rows.map((r) => r[t])).size).toBe(3);
  });

  it('linear congruence: same slope never collides, different slopes collide once per p', async () => {
    const { pairCollisionsPerPeriod } = await import('./multiuser');
    expect(pairCollisionsPerPeriod({ a: 1, b: 0 }, { a: 1, b: 2 }, 5)).toBe(0);
    expect(pairCollisionsPerPeriod({ a: 1, b: 0 }, { a: 2, b: 0 }, 5)).toBe(1);
    expect(pairCollisionsPerPeriod({ a: 3, b: 1 }, { a: 5, b: 4 }, 97)).toBe(1);
  });

  it('primes and code assignment', async () => {
    const { largestPrimeAtMost, linearCodeParams, isPrime } = await import('./multiuser');
    expect(largestPrimeAtMost(100)).toBe(97);
    expect(largestPrimeAtMost(12)).toBe(11);
    expect(isPrime(1)).toBe(false);
    expect(linearCodeParams(0, 97)).toEqual({ a: 1, b: 0 });
    expect(linearCodeParams(96, 97)).toEqual({ a: 1, b: 1 });
  });

  it('linear mode over a full period matches the pairwise property', () => {
    // 3 users with distinct slopes over exactly p hops: each pair meets once.
    const r = simulateMultiUser('linear', 3, 7, 7, 1);
    expect(r.prime).toBe(7);
    const meetings = r.count.flat().filter((c) => c >= 2).length;
    expect(meetings).toBeGreaterThanOrEqual(1);
    expect(meetings).toBeLessThanOrEqual(3);
    expect(r.cells.every((c) => c.slot < 7)).toBe(true);
  });

  it('expected hit rates', async () => {
    const { expectedHitRate } = await import('./multiuser');
    expect(expectedHitRate('orthogonal', 100, 100)).toBe(0);
    // K = N + 1: users 0 and N share an offset → 2 of N+1 users always hit
    expect(expectedHitRate('orthogonal', 101, 100)).toBeCloseTo(2 / 101);
    expect(expectedHitRate('random', 2, 100)).toBeCloseTo(0.01);
    expect(expectedHitRate('linear', 2, 100)).toBeCloseTo(1 / 97);
    // orthogonal simulation agrees with the exact expectation
    const sim = simulateMultiUser('orthogonal', 101, 100, 30, 4);
    expect(sim.measuredHitRate).toBeCloseTo(2 / 101);
  });
});
