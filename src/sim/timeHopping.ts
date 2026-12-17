import { randomPermutation } from './permutation';

/**
 * Time hopping: a frame is divided into `timeSlots` equal slots and only
 * `blocks` of them carry data. Data ORDER is preserved; only WHEN each block
 * is sent changes. Returns the (sorted) slot index used by each block.
 */
export function timeHopSlots(timeSlots: number, blocks: number, seed: number): number[] {
  if (blocks > timeSlots) throw new Error('more blocks than time slots');
  if (blocks < 0) throw new Error('blocks must be non-negative');
  return randomPermutation(timeSlots, seed)
    .slice(0, blocks)
    .sort((a, b) => a - b);
}

/** Boolean occupancy mask of length timeSlots. */
export function occupancyMask(timeSlots: number, occupied: readonly number[]): boolean[] {
  const mask = new Array<boolean>(timeSlots).fill(false);
  for (const s of occupied) {
    if (s < 0 || s >= timeSlots) throw new Error('slot out of range');
    mask[s] = true;
  }
  return mask;
}

export interface TimeHopSummary {
  /** time slot -> block id or null if idle */
  schedule: (number | null)[];
  duty: number;
}

export function timeHopSchedule(timeSlots: number, blocks: number, seed: number): TimeHopSummary {
  const used = timeHopSlots(timeSlots, blocks, seed);
  const schedule: (number | null)[] = new Array(timeSlots).fill(null);
  used.forEach((slot, blockId) => {
    schedule[slot] = blockId;
  });
  return { schedule, duty: timeSlots === 0 ? 0 : blocks / timeSlots };
}

/**
 * Time PERMUTATION for comparison: all slots are used (duty = 1) but block
 * order is shuffled. schedule[slot] = block id.
 */
export function timePermutationSchedule(blocks: number, seed: number): (number | null)[] {
  return randomPermutation(blocks, seed);
}
