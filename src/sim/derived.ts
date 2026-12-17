import type { SystemParams } from './params';

const INTEGER_TOL = 1e-9;
/** floor() that tolerates floating-point noise such as 0.01 / 1e-4 = 99.99999999999999. */
function robustFloor(x: number): number {
  return Math.floor(x + INTEGER_TOL * Math.max(1, Math.abs(x)));
}

/** Number of whole frequency slots N = ⌊B / B_c⌋. */
export function numSlots(totalBandwidthHz: number, channelBandwidthHz: number): number {
  return robustFloor(totalBandwidthHz / channelBandwidthHz);
}

/** Hop rate R_h = 1 / T_h (hops/s). */
export function hopRate(hopIntervalS: number): number {
  return 1 / hopIntervalS;
}

/** Whole hops per frame H = ⌊T_f / T_h⌋. */
export function hopsPerFrame(frameDurationS: number, hopIntervalS: number): number {
  return robustFloor(frameDurationS / hopIntervalS);
}

/** BPSK symbol rate for an RRC-shaped signal occupying B_c: R_s = B_c / (1 + α). */
export function bpskSymbolRate(channelBandwidthHz: number, rolloff: number): number {
  return channelBandwidthHz / (1 + rolloff);
}

/** Processing gain of hopping over N slots, in dB: 10·log10(N). */
export function processingGainDb(slots: number): number {
  return 10 * Math.log10(slots);
}

/** Duty cycle d = occupied slots / total slots. */
export function dutyCycle(occupied: number, total: number): number {
  if (total <= 0) throw new Error('total must be positive');
  if (occupied < 0 || occupied > total) throw new Error('occupied must be within [0, total]');
  return occupied / total;
}

/**
 * For constant average power, a time-hopped burst transmitter must raise its
 * peak power by 1/d: P_peak / P_avg = 1/d, i.e. −10·log10(d) dB.
 */
export function peakToAverageDb(duty: number): number {
  if (duty <= 0 || duty > 1) throw new Error('duty must be in (0, 1]');
  return -10 * Math.log10(duty);
}

/**
 * Probability that a given hop of one user is hit by at least one of the
 * other K−1 users, each hopping independently and uniformly over N slots:
 * P_hit = 1 − (1 − 1/N)^(K−1).
 */
export function hitProbability(slots: number, users: number): number {
  if (users <= 1) return 0;
  return 1 - Math.pow(1 - 1 / slots, users - 1);
}

/** Expected number of distinct occupied slots per hop interval: N·[1 − (1 − 1/N)^K]. */
export function expectedOccupiedSlots(slots: number, users: number): number {
  return slots * (1 - Math.pow(1 - 1 / slots, users));
}

export interface DerivedQuantities {
  slots: number;
  hopRateHz: number;
  hopsPerFrame: number;
  cellsPerFrame: number;
  /** Time-bandwidth product of one resource cell, B_c·T_h (dimensionless). */
  cellTimeBandwidth: number;
  /** Instantaneous occupied bandwidth = B_c (Hz). */
  instantaneousBandwidthHz: number;
  /** Aggregate span actually used by hopping = N·B_c (Hz). */
  aggregateBandwidthHz: number;
  processingGainDb: number;
  symbolRate: number;
  /** BPSK carries 1 bit/symbol, so bit rate equals symbol rate. */
  bitRate: number;
  symbolsPerHop: number;
  bitsPerFrame: number;
  /** Frame duration actually used (whole hops): H·T_h. */
  effectiveFrameS: number;
  /** Block-interleaver latency: TX fill one frame + RX fill one frame ≈ 2·T_f. */
  permutationLatencyS: number;
  /** Minimum complex (I/Q) sample rate to digitize the full span: f_s ≥ B. */
  adcComplexRate: number;
  /** Minimum real sample rate (Nyquist): f_s > 2B. */
  adcRealRate: number;
  /** Decimation from the full-band complex rate to one channel: B / B_c. */
  ddcDecimation: number;
}

export function computeDerived(p: SystemParams): DerivedQuantities {
  const slots = numSlots(p.totalBandwidthHz, p.channelBandwidthHz);
  const hpf = hopsPerFrame(p.frameDurationS, p.hopIntervalS);
  const rs = bpskSymbolRate(p.channelBandwidthHz, p.rolloff);
  const symbolsPerHop = rs * p.hopIntervalS;
  const effectiveFrameS = hpf * p.hopIntervalS;
  return {
    slots,
    hopRateHz: hopRate(p.hopIntervalS),
    hopsPerFrame: hpf,
    cellsPerFrame: slots * hpf,
    cellTimeBandwidth: p.channelBandwidthHz * p.hopIntervalS,
    instantaneousBandwidthHz: p.channelBandwidthHz,
    aggregateBandwidthHz: slots * p.channelBandwidthHz,
    processingGainDb: processingGainDb(slots),
    symbolRate: rs,
    bitRate: rs,
    symbolsPerHop,
    bitsPerFrame: symbolsPerHop * hpf,
    effectiveFrameS,
    permutationLatencyS: 2 * effectiveFrameS,
    adcComplexRate: p.totalBandwidthHz,
    adcRealRate: 2 * p.totalBandwidthHz,
    ddcDecimation: p.totalBandwidthHz / p.channelBandwidthHz,
  };
}

/** Center frequency (Hz, relative to band start) of slot k: (k + ½)·B_c. */
export function slotCenterHz(slot: number, channelBandwidthHz: number): number {
  return (slot + 0.5) * channelBandwidthHz;
}
