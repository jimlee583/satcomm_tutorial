import { describe, expect, it } from 'vitest';
import { blockInterleaver, identity, inOrderReleasable, permutationLatency } from './permutation';
import { DEFAULT_PARAMS } from './params';
import {
  archRates,
  channelizerCost,
  ddcBankCost,
  ddcChannelizerCrossover,
  ncoResolution,
  ncoTuningWord,
  nextPow2,
} from './architecture';

describe('permutation latency', () => {
  it('identity adds no latency', () => {
    expect(permutationLatency(identity(8))).toMatchObject({ txDelay: 0, rxDelay: 0 });
  });

  it('reversal of n blocks needs n−1 blocks of buffering on each side (≈ 2 frames total)', () => {
    const l = permutationLatency([7, 6, 5, 4, 3, 2, 1, 0]);
    expect(l.txDelay).toBe(7);
    expect(l.rxDelay).toBe(7);
  });

  it('[2, 0, 3, 1] example', () => {
    // q = [1, 3, 0, 2]; release times: max prefix = [1, 3, 3, 3]
    const l = permutationLatency([2, 0, 3, 1]);
    expect(l.releaseTime).toEqual([1, 3, 3, 3]);
    expect(l.rxDelay).toBe(2);
    expect(l.txDelay).toBe(2);
  });

  it('in-order releasable count', () => {
    const p = blockInterleaver(2, 4); // [0,4,1,5,2,6,3,7]
    expect(inOrderReleasable(p, 0)).toBe(0);
    expect(inOrderReleasable(p, 1)).toBe(1);
    expect(inOrderReleasable(p, 3)).toBe(2);
    expect(inOrderReleasable(p, 8)).toBe(8);
  });
});

describe('receiver architecture rates', () => {
  it('baseline rates', () => {
    const r = archRates(DEFAULT_PARAMS);
    expect(r.adcRate).toBeCloseTo(1.25e9);
    expect(r.adcRealRate).toBeCloseTo(2.5e9);
    expect(r.channelRate).toBeCloseTo(12.5e6);
    expect(r.decimation).toBeCloseTo(100);
    expect(r.samplesPerSymbol).toBeCloseTo(12.5 / 8);
    expect(r.channels).toBe(100);
    expect(r.fftSize).toBe(128);
  });

  it('nextPow2', () => {
    expect(nextPow2(1)).toBe(1);
    expect(nextPow2(100)).toBe(128);
    expect(nextPow2(128)).toBe(128);
  });

  it('channelizer is cheaper per channel than a DDC; crossover is a handful of DDCs', () => {
    const fs = 1.25e9;
    const pfb = channelizerCost(fs, 128);
    const ddc = ddcBankCost(fs, 1);
    expect(pfb.cmacPerSecond).toBeCloseTo(fs * 15);
    expect(ddc.cmacPerSecond).toBeCloseTo(fs * 5);
    expect(pfb.perChannel).toBeLessThan(ddc.perChannel);
    // 15/5 = 3 → 4 DDCs cost more than one channelizer
    expect(ddcChannelizerCrossover(fs, 128)).toBe(4);
  });

  it('NCO tuning word and resolution', () => {
    expect(ncoTuningWord(0.25, 1)).toBe(2 ** 30);
    expect(ncoTuningWord(-0.25, 1)).toBe(3 * 2 ** 30);
    expect(ncoResolution(1.25e9)).toBeCloseTo(0.291, 3);
  });
});
