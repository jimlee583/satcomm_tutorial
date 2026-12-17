/**
 * System parameters for the educational model.
 *
 * All values are stored in SI base units (Hz, seconds). Formatting to
 * MHz / µs / ms happens only in the presentation layer.
 */
export interface SystemParams {
  /** Total hopping span B (Hz). */
  totalBandwidthHz: number;
  /** Individual channel (instantaneous) bandwidth B_c (Hz). */
  channelBandwidthHz: number;
  /** Hop interval / dwell time T_h (s). */
  hopIntervalS: number;
  /** Illustrative frame duration T_f (s). */
  frameDurationS: number;
  /** Root-raised-cosine roll-off α used to relate symbol rate to occupied bandwidth. */
  rolloff: number;
  /** Number of users K. */
  numUsers: number;
}

export const DEFAULT_PARAMS: SystemParams = {
  totalBandwidthHz: 1e9,
  channelBandwidthHz: 10e6,
  hopIntervalS: 100e-6,
  frameDurationS: 10e-3,
  rolloff: 0.25,
  numUsers: 4,
};

export const MIN_USERS = 1;
export const MAX_USERS = 100;

export interface ValidationResult {
  /** Hard errors: the parameter set is not usable by the simulation. */
  errors: string[];
  /** Soft warnings: usable, but a simplification is being applied. */
  warnings: string[];
}

/** Relative tolerance for "is this ratio an integer?" checks (guards FP noise like 0.01/1e-4). */
const INTEGER_TOL = 1e-9;

export function isNearlyInteger(x: number): boolean {
  return Math.abs(x - Math.round(x)) <= INTEGER_TOL * Math.max(1, Math.abs(x));
}

export function validateParams(p: SystemParams): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const positive: [keyof SystemParams, string][] = [
    ['totalBandwidthHz', 'Total bandwidth'],
    ['channelBandwidthHz', 'Channel bandwidth'],
    ['hopIntervalS', 'Hop interval'],
    ['frameDurationS', 'Frame duration'],
  ];
  for (const [key, label] of positive) {
    const v = p[key];
    if (!Number.isFinite(v) || v <= 0) errors.push(`${label} must be a positive number.`);
  }
  if (!Number.isFinite(p.rolloff) || p.rolloff < 0 || p.rolloff > 1) {
    errors.push('Roll-off α must be between 0 and 1.');
  }
  if (!Number.isInteger(p.numUsers) || p.numUsers < MIN_USERS || p.numUsers > MAX_USERS) {
    errors.push(`Number of users must be an integer from ${MIN_USERS} to ${MAX_USERS}.`);
  }
  if (errors.length > 0) return { errors, warnings };

  if (p.channelBandwidthHz > p.totalBandwidthHz) {
    errors.push('Channel bandwidth cannot exceed the total bandwidth.');
  }
  if (p.hopIntervalS > p.frameDurationS) {
    errors.push('Hop interval cannot exceed the frame duration.');
  }
  if (errors.length > 0) return { errors, warnings };

  const slotRatio = p.totalBandwidthHz / p.channelBandwidthHz;
  if (!isNearlyInteger(slotRatio)) {
    warnings.push(
      `B / B_c = ${slotRatio.toFixed(3)} is not an integer; ${Math.floor(slotRatio + INTEGER_TOL)} whole slots are used and the remainder is unused.`,
    );
  }
  const hopRatio = p.frameDurationS / p.hopIntervalS;
  if (!isNearlyInteger(hopRatio)) {
    warnings.push(
      `T_f / T_h = ${hopRatio.toFixed(3)} is not an integer; the frame is truncated to ${Math.floor(hopRatio + INTEGER_TOL)} whole hops.`,
    );
  }
  return { errors, warnings };
}
