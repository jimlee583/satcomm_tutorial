import { describe, expect, it } from 'vitest';
import { DEFAULT_PARAMS, validateParams, type SystemParams } from './params';
import {
  bpskSymbolRate,
  computeDerived,
  dutyCycle,
  expectedOccupiedSlots,
  hitProbability,
  hopRate,
  hopsPerFrame,
  numSlots,
  peakToAverageDb,
  processingGainDb,
  slotCenterHz,
} from './derived';

const p = (over: Partial<SystemParams> = {}): SystemParams => ({ ...DEFAULT_PARAMS, ...over });

describe('bandwidth calculations', () => {
  it('baseline: 1 GHz / 10 MHz = 100 slots', () => {
    expect(numSlots(1e9, 10e6)).toBe(100);
  });

  it('floors non-integer slot ratios and warns', () => {
    expect(numSlots(1e9, 30e6)).toBe(33);
    const v = validateParams(p({ channelBandwidthHz: 30e6 }));
    expect(v.errors).toHaveLength(0);
    expect(v.warnings.some((w) => w.includes('B / B_c'))).toBe(true);
  });

  it('processing gain for N = 100 is 20 dB', () => {
    expect(processingGainDb(100)).toBeCloseTo(20, 12);
  });

  it('BPSK symbol rate with α = 0 equals the channel bandwidth', () => {
    expect(bpskSymbolRate(10e6, 0)).toBe(10e6);
  });

  it('BPSK symbol rate with α = 0.25 is 8 Msym/s', () => {
    expect(bpskSymbolRate(10e6, 0.25)).toBeCloseTo(8e6, 6);
  });

  it('slot centers sit at (k + ½)·B_c', () => {
    expect(slotCenterHz(0, 10e6)).toBe(5e6);
    expect(slotCenterHz(99, 10e6)).toBe(995e6);
  });

  it('derived instantaneous vs aggregate bandwidth', () => {
    const d = computeDerived(DEFAULT_PARAMS);
    expect(d.instantaneousBandwidthHz).toBe(10e6);
    expect(d.aggregateBandwidthHz).toBe(1e9);
    expect(d.adcComplexRate).toBe(1e9);
    expect(d.adcRealRate).toBe(2e9);
    expect(d.ddcDecimation).toBe(100);
  });
});

describe('frame calculations', () => {
  it('hop rate for 100 µs dwell is 10,000 hops/s', () => {
    expect(hopRate(100e-6)).toBeCloseTo(10_000, 9);
  });

  it('10 ms frame holds 100 hops despite floating-point noise', () => {
    // 0.01 / 1e-4 evaluates to 99.99999999999999 in IEEE-754.
    expect(hopsPerFrame(10e-3, 100e-6)).toBe(100);
  });

  it('baseline derived quantities', () => {
    const d = computeDerived(DEFAULT_PARAMS);
    expect(d.slots).toBe(100);
    expect(d.hopsPerFrame).toBe(100);
    expect(d.cellsPerFrame).toBe(10_000);
    expect(d.cellTimeBandwidth).toBeCloseTo(1000, 9);
    expect(d.symbolsPerHop).toBeCloseTo(800, 9);
    expect(d.bitsPerFrame).toBeCloseTo(80_000, 6);
    expect(d.effectiveFrameS).toBeCloseTo(10e-3, 12);
    expect(d.permutationLatencyS).toBeCloseTo(20e-3, 12);
  });

  it('truncates partial hops and warns', () => {
    expect(hopsPerFrame(10e-3, 300e-6)).toBe(33);
    const v = validateParams(p({ hopIntervalS: 300e-6 }));
    expect(v.warnings.some((w) => w.includes('T_f / T_h'))).toBe(true);
  });

  it('rejects hop interval longer than frame', () => {
    const v = validateParams(p({ hopIntervalS: 20e-3 }));
    expect(v.errors).toContain('Hop interval cannot exceed the frame duration.');
  });

  it('rejects channel wider than total band, non-positive values and bad user counts', () => {
    expect(validateParams(p({ channelBandwidthHz: 2e9 })).errors.length).toBe(1);
    expect(validateParams(p({ totalBandwidthHz: 0 })).errors.length).toBeGreaterThan(0);
    expect(validateParams(p({ numUsers: 0 })).errors.length).toBe(1);
    expect(validateParams(p({ numUsers: 101 })).errors.length).toBe(1);
    expect(validateParams(p({ numUsers: 2.5 })).errors.length).toBe(1);
  });

  it('baseline parameters are valid with no warnings', () => {
    expect(validateParams(DEFAULT_PARAMS)).toEqual({ errors: [], warnings: [] });
  });
});

describe('duty cycle and multi-user statistics', () => {
  it('duty cycle and peak-to-average power', () => {
    expect(dutyCycle(25, 100)).toBe(0.25);
    expect(peakToAverageDb(0.25)).toBeCloseTo(6.0206, 3);
    expect(peakToAverageDb(1)).toBeCloseTo(0, 12);
    expect(() => dutyCycle(5, 4)).toThrow();
  });

  it('hit probability: K = 1 → 0, K = 2 → 1/N', () => {
    expect(hitProbability(100, 1)).toBe(0);
    expect(hitProbability(100, 2)).toBeCloseTo(0.01, 12);
    expect(hitProbability(100, 10)).toBeCloseTo(1 - 0.99 ** 9, 12);
  });

  it('expected occupied slots', () => {
    expect(expectedOccupiedSlots(100, 1)).toBeCloseTo(1, 12);
    expect(expectedOccupiedSlots(100, 2)).toBeCloseTo(1.99, 12);
  });
});
