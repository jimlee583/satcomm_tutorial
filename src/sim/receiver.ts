import { applyPermutation, invertPermutation, type Permutation } from './permutation';

/**
 * Educational, noiseless link model for Lesson 6.
 *
 * Each data block carries a few bits (derived from its id so the example is
 * deterministic). The transmitter permutes block order, maps bits to BPSK
 * symbols (0 → +1, 1 → −1) and sends transmission t on frequency slot hop[t].
 * The receiver, knowing both keys, tunes to hop[t], demodulates, buffers the
 * whole frame and applies the inverse permutation.
 */

export const BITS_PER_BLOCK = 4;

export interface DataBlock {
  id: number;
  bits: number[];
}

export function makeBlocks(n: number, bitsPerBlock = BITS_PER_BLOCK): DataBlock[] {
  return Array.from({ length: n }, (_, id) => ({
    id,
    // Binary representation of id, MSB first, padded to bitsPerBlock bits.
    bits: Array.from({ length: bitsPerBlock }, (_, b) => (id >> (bitsPerBlock - 1 - b)) & 1),
  }));
}

/** BPSK mapping: bit 0 → +1, bit 1 → −1. */
export function bpskMap(bits: readonly number[]): number[] {
  return bits.map((b) => (b === 0 ? 1 : -1));
}

/** Hard-decision BPSK demodulation: symbol ≥ 0 → 0, otherwise 1. */
export function bpskDemod(symbols: readonly number[]): number[] {
  return symbols.map((s) => (s >= 0 ? 0 : 1));
}

export interface Transmission {
  /** Transmission time index (hop). */
  t: number;
  /** Frequency slot used during this hop. */
  slot: number;
  block: DataBlock;
  symbols: number[];
}

export interface ReceiverStep {
  /** Hop index processed in this step. */
  t: number;
  /** Slot the receiver NCO is tuned to (must equal the transmit slot). */
  tunedSlot: number;
  demodBits: number[];
  /** Received block id placed in buffer position t. */
  blockId: number;
  /** Buffer contents after this step (block ids in reception order, null = empty). */
  buffer: (number | null)[];
}

export interface LinkTrace {
  original: DataBlock[];
  transmissions: Transmission[];
  rxSteps: ReceiverStep[];
  /** Block ids after de-permutation (should equal 0..n−1). */
  reconstructed: number[];
  /** True if every block's bits survived and order was restored. */
  success: boolean;
}

export function simulateLink(
  perm: Permutation,
  hops: readonly number[],
  rxHops: readonly number[] = hops,
): LinkTrace {
  const n = perm.length;
  if (hops.length < n) throw new Error('need one hop slot per transmission');
  const original = makeBlocks(n);
  const txOrder = applyPermutation(perm, original);

  const transmissions: Transmission[] = txOrder.map((block, t) => ({
    t,
    slot: hops[t],
    block,
    symbols: bpskMap(block.bits),
  }));

  const buffer: (number | null)[] = new Array(n).fill(null);
  const received: (DataBlock | null)[] = new Array(n).fill(null);
  const rxSteps: ReceiverStep[] = transmissions.map((tx) => {
    const tunedSlot = rxHops[tx.t];
    // If the receiver is tuned to the wrong slot it hears nothing (erasure).
    const heard = tunedSlot === tx.slot;
    const demodBits = heard ? bpskDemod(tx.symbols) : [];
    if (heard) {
      buffer[tx.t] = tx.block.id;
      received[tx.t] = { id: tx.block.id, bits: demodBits };
    }
    return { t: tx.t, tunedSlot, demodBits, blockId: tx.block.id, buffer: [...buffer] };
  });

  const inv = invertPermutation(perm);
  const restored = applyPermutation(inv, received);
  const reconstructed = restored.map((b) => (b ? b.id : -1));
  const success = restored.every(
    (b, i) => b !== null && b.id === i && b.bits.every((bit, k) => bit === original[i].bits[k]),
  );
  return { original, transmissions, rxSteps, reconstructed, success };
}
