import type { SystemParams } from './params';
import { bpskSymbolRate, numSlots } from './derived';

/**
 * Order-of-magnitude receiver sample-rate and compute model for Lesson 8.
 * These are illustrative engineering estimates, not a design.
 */
export interface ArchAssumptions {
  /** ADC oversampling relative to the minimum complex rate (f_s = os·B). */
  oversample: number;
  /** Polyphase filter-bank taps per branch. */
  pfbTapsPerBranch: number;
  /** Equivalent FIR taps per input sample for a single DDC's decimating filter chain. */
  ddcTapsPerInputSample: number;
}

export const DEFAULT_ARCH: ArchAssumptions = {
  oversample: 1.25,
  pfbTapsPerBranch: 8,
  ddcTapsPerInputSample: 4,
};

export interface ArchRates {
  /** Complex ADC/I-Q sample rate after digitization (S/s). */
  adcRate: number;
  /** Real ADC sample rate if direct real sampling were used (S/s). */
  adcRealRate: number;
  /** Per-channel complex rate after DDC/channelizer (S/s). */
  channelRate: number;
  /** Decimation factor from ADC rate to channel rate. */
  decimation: number;
  symbolRate: number;
  /** Samples per symbol at the channel output. */
  samplesPerSymbol: number;
  /** Number of channels a full channelizer produces. */
  channels: number;
  /** FFT size used by the channelizer (next power of two ≥ N). */
  fftSize: number;
}

export function nextPow2(n: number): number {
  let p = 1;
  while (p < n) p *= 2;
  return p;
}

export function archRates(p: SystemParams, a: ArchAssumptions = DEFAULT_ARCH): ArchRates {
  const adcRate = a.oversample * p.totalBandwidthHz;
  const channelRate = a.oversample * p.channelBandwidthHz;
  const rs = bpskSymbolRate(p.channelBandwidthHz, p.rolloff);
  const channels = numSlots(p.totalBandwidthHz, p.channelBandwidthHz);
  return {
    adcRate,
    adcRealRate: 2 * a.oversample * p.totalBandwidthHz,
    channelRate,
    decimation: adcRate / channelRate,
    symbolRate: rs,
    samplesPerSymbol: channelRate / rs,
    channels,
    fftSize: nextPow2(channels),
  };
}

export interface ComputeEstimate {
  /** Complex multiply-accumulates per second. */
  cmacPerSecond: number;
  /** Channels delivered. */
  channelsOut: number;
  /** Cost per delivered channel. */
  perChannel: number;
}

/**
 * NCO/DDC bank: each DDC mixes every input sample (1 CMAC) and runs a
 * decimating filter chain (~ddcTapsPerInputSample CMAC per input sample).
 */
export function ddcBankCost(
  adcRate: number,
  channelsWanted: number,
  a: ArchAssumptions = DEFAULT_ARCH,
): ComputeEstimate {
  const perDdc = adcRate * (1 + a.ddcTapsPerInputSample);
  return {
    cmacPerSecond: perDdc * channelsWanted,
    channelsOut: channelsWanted,
    perChannel: perDdc,
  };
}

/**
 * Critically sampled polyphase filter bank: per input sample, L taps of
 * polyphase filtering plus an M-point FFT every M samples (≈ log2 M CMAC
 * per input sample). Delivers all M channels at once.
 */
export function channelizerCost(
  adcRate: number,
  fftSize: number,
  a: ArchAssumptions = DEFAULT_ARCH,
): ComputeEstimate {
  const total = adcRate * (a.pfbTapsPerBranch + Math.log2(fftSize));
  return { cmacPerSecond: total, channelsOut: fftSize, perChannel: total / fftSize };
}

/** Smallest number of simultaneous DDCs that costs more than one full channelizer. */
export function ddcChannelizerCrossover(
  adcRate: number,
  fftSize: number,
  a: ArchAssumptions = DEFAULT_ARCH,
): number {
  const pfb = channelizerCost(adcRate, fftSize, a).cmacPerSecond;
  const per = ddcBankCost(adcRate, 1, a).cmacPerSecond;
  return Math.floor(pfb / per) + 1;
}

/** 32-bit NCO frequency tuning word for frequency f at sample rate fs (f may be negative). */
export function ncoTuningWord(f: number, fs: number, bits = 32): number {
  const mod = 2 ** bits;
  const w = Math.round((f / fs) * mod);
  return ((w % mod) + mod) % mod;
}

/** Frequency resolution of an NCO: fs / 2^bits. */
export function ncoResolution(fs: number, bits = 32): number {
  return fs / 2 ** bits;
}
