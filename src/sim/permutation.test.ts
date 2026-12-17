import { describe, expect, it } from 'vitest';
import {
  EXAMPLE_PERMUTATIONS,
  applyPermutation,
  blockInterleaver,
  identity,
  invertPermutation,
  isPermutation,
  randomPermutation,
} from './permutation';

describe('permutations', () => {
  it('known 4-block example: [2, 0, 3, 1]', () => {
    const perm = [2, 0, 3, 1];
    const data = ['A', 'B', 'C', 'D'];
    const tx = applyPermutation(perm, data);
    expect(tx).toEqual(['C', 'A', 'D', 'B']);
    const inv = invertPermutation(perm);
    expect(inv).toEqual([1, 3, 0, 2]);
    expect(applyPermutation(inv, tx)).toEqual(data);
  });

  it('inverse of inverse is the original', () => {
    const p = randomPermutation(20, 3);
    expect(invertPermutation(invertPermutation(p))).toEqual(p);
  });

  it('seeded permutations are valid and deterministic', () => {
    const a = randomPermutation(16, 42);
    const b = randomPermutation(16, 42);
    const c = randomPermutation(16, 43);
    expect(isPermutation(a)).toBe(true);
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });

  it('round trip restores order for every example', () => {
    for (const ex of EXAMPLE_PERMUTATIONS) {
      const data = identity(ex.perm.length);
      expect(isPermutation(ex.perm)).toBe(true);
      expect(applyPermutation(invertPermutation(ex.perm), applyPermutation(ex.perm, data))).toEqual(
        data,
      );
    }
  });

  it('2×4 block interleaver reads column-wise', () => {
    // rows: [0 1 2 3] / [4 5 6 7] → columns: 0 4 1 5 2 6 3 7
    expect(blockInterleaver(2, 4)).toEqual([0, 4, 1, 5, 2, 6, 3, 7]);
  });

  it('rejects invalid permutations', () => {
    expect(isPermutation([0, 0, 1])).toBe(false);
    expect(isPermutation([0, 3])).toBe(false);
    expect(() => invertPermutation([1, 1])).toThrow();
    expect(() => applyPermutation([0, 1], ['a'])).toThrow();
  });
});
