export interface QuizQuestion {
  prompt: string;
  options: string[];
  /** Index of the correct option. */
  answer: number;
  explanation: string;
}

export const QUIZZES: Record<number, QuizQuestion[]> = {
  1: [
    {
      prompt: 'With B = 1 GHz and B_c = 10 MHz, how many non-overlapping frequency slots are there?',
      options: ['10', '100', '1,000', '10,000'],
      answer: 1,
      explanation: 'N = B / B_c = 1 GHz / 10 MHz = 100.',
    },
    {
      prompt: 'A 100 µs hop interval corresponds to what hop rate?',
      options: ['100 hops/s', '1,000 hops/s', '10,000 hops/s', '100,000 hops/s'],
      answer: 2,
      explanation: 'R_h = 1 / T_h = 1 / 100 µs = 10,000 hops/s.',
    },
    {
      prompt: 'How many time–frequency resource cells are in one 10 ms frame with the baseline parameters?',
      options: ['100', '1,000', '10,000', '1,000,000'],
      answer: 2,
      explanation: 'H = 10 ms / 100 µs = 100 hops; N·H = 100 × 100 = 10,000 cells.',
    },
    {
      prompt: 'What is the time–bandwidth product of one resource cell (B_c·T_h)?',
      options: ['1', '100', '1,000', '10,000'],
      answer: 2,
      explanation:
        '10 MHz × 100 µs = 1,000. Roughly the number of independent complex samples (degrees of freedom) per cell, so ≈ 800 BPSK symbols at α = 0.25 fit comfortably.',
    },
  ],
  2: [
    {
      prompt: 'While hopping over 1 GHz in 10 MHz channels, what is the instantaneous occupied bandwidth?',
      options: ['10 MHz', '100 MHz', '500 MHz', '1 GHz'],
      answer: 0,
      explanation:
        'At any instant the signal occupies one channel, B_c = 10 MHz. The 1 GHz figure is the aggregate span visited over time.',
    },
    {
      prompt: 'Why does hopping over N slots provide anti-jam processing gain of ≈ 10·log10(N)?',
      options: [
        'It increases transmitter power by N',
        'A jammer that does not know the pattern must spread its power over all N slots, reducing the power density in any one slot by N',
        'It increases the symbol rate by N',
        'It reduces thermal noise by N',
      ],
      answer: 1,
      explanation:
        'A broadband (barrage) jammer must cover the full span B, so its power in the instantaneous channel B_c falls by B/B_c = N.',
    },
    {
      prompt: 'Which pattern guarantees every slot is used exactly once per N hops?',
      options: ['Seeded i.i.d. random', 'Seeded permutation', 'Fixed', 'None of these'],
      answer: 1,
      explanation:
        'A permutation of the N slots visits each exactly once per cycle. The coprime stride pattern also does. I.i.d. random only achieves uniform use on average.',
    },
  ],
  3: [
    {
      prompt: 'Transmission order is [2, 0, 3, 1] (block sent at each time). In which time slot is block 0 sent?',
      options: ['0', '1', '2', '3'],
      answer: 1,
      explanation:
        'Position 1 holds block 0. The inverse permutation q = [1, 3, 0, 2] gives the time slot of each block: q[0] = 1.',
    },
    {
      prompt: 'Why must the receiver buffer (approximately) a full frame before releasing data in order?',
      options: [
        'BPSK demodulation needs a full frame',
        'The last block received may belong at the start of the original sequence',
        'To reduce the hop rate',
        'To convert from RF to baseband',
      ],
      answer: 1,
      explanation:
        'With a general permutation, any original block (including block 0) may be sent last, so in-order delivery can only begin once the frame is complete.',
    },
    {
      prompt: 'With a 10 ms permutation frame, what is the approximate added end-to-end latency (TX + RX buffering)?',
      options: ['100 µs', '10 ms', '20 ms', '100 ms'],
      answer: 2,
      explanation:
        'The transmitter must collect a frame before it can send in permuted order (≈ T_f), and the receiver must collect a frame before restoring order (≈ T_f): ≈ 2·T_f = 20 ms.',
    },
    {
      prompt: 'What is the main link-level benefit of time permutation (interleaving)?',
      options: [
        'It increases spectral efficiency',
        'It spreads a burst of consecutive errors (e.g. from a jammed or faded hop) across the frame so an FEC decoder sees scattered errors',
        'It removes the need for synchronization',
        'It reduces the hop rate',
      ],
      answer: 1,
      explanation:
        'Burst errors become isolated errors after de-permutation, which forward error correction handles far better.',
    },
  ],
  4: [
    {
      prompt: 'Which statement best distinguishes time hopping from time permutation?',
      options: [
        'They are identical',
        'Time permutation reorders blocks while using every slot; time hopping changes when blocks are sent, leaving some slots idle',
        'Time hopping changes frequency; permutation changes time',
        'Time permutation only works with BPSK',
      ],
      answer: 1,
      explanation:
        'Permutation is a reordering with duty cycle 1. Time hopping selects a subset of slots (duty cycle < 1), typically preserving order.',
    },
    {
      prompt: '6 of 16 time slots are occupied. What is the duty cycle?',
      options: ['6%', '37.5%', '62.5%', '266%'],
      answer: 1,
      explanation: 'd = 6 / 16 = 0.375 = 37.5%.',
    },
    {
      prompt: 'To keep the same average transmitted energy at a 25% duty cycle, the peak power must increase by:',
      options: ['≈ 1.25 dB', '≈ 3 dB', '≈ 6 dB', '≈ 12 dB'],
      answer: 2,
      explanation: 'P_peak / P_avg = 1/d = 4 → 10·log10(4) ≈ 6.02 dB.',
    },
  ],
  5: [
    {
      prompt: 'In the combined view, what determines the frequency slot of a given data block?',
      options: [
        'The block number directly',
        'The hop pattern evaluated at the time slot where the permutation placed that block',
        'The user number',
        'It is random each time the receiver listens',
      ],
      answer: 1,
      explanation:
        'Frequency is a function of transmission time: f(t) = pattern[t]. The block lands at t = q[b], so its slot is pattern[q[b]].',
    },
    {
      prompt: 'What must the receiver know to recover the data in the combined case?',
      options: [
        'Only the hop pattern',
        'Only the permutation',
        'Both the hop pattern (to tune each dwell) and the permutation (to restore order)',
        'Neither; BPSK is self-synchronizing',
      ],
      answer: 2,
      explanation:
        'Without the hop pattern it cannot capture the energy. Without the permutation it receives the right data in the wrong order.',
    },
    {
      prompt: 'Does combining time permutation with frequency hopping change the number of resource cells used per frame?',
      options: ['Yes, it doubles', 'Yes, it halves', 'No, it is a one-to-one remapping of the same cells', 'It depends on BPSK'],
      answer: 2,
      explanation: 'Each block still uses one cell; only which cell changes.',
    },
  ],
  6: [
    {
      prompt: 'Which receiver function must change every hop interval?',
      options: ['The ADC sample rate', 'The NCO / channel selection', 'The de-permutation table', 'The BPSK constellation'],
      answer: 1,
      explanation:
        'The NCO frequency (or channelizer output selection) must follow the hop pattern every T_h. The permutation table changes at most once per frame.',
    },
    {
      prompt: 'If the receiver is tuned to the wrong slot during one hop, what happens to that block in this model?',
      options: ['It is received with a bit error', 'It is erased (nothing is received)', 'It shifts to the next hop', 'It is automatically corrected'],
      answer: 1,
      explanation:
        'The energy is in a different channel, so in the ideal-channel model the receiver hears nothing: an erasure the FEC must recover.',
    },
    {
      prompt: 'BPSK hard decision maps a received sample r to bit 0 if:',
      options: ['r ≥ 0', 'r < 0', '|r| > 1', 'r = 0 only'],
      answer: 0,
      explanation: 'With the mapping 0 → +1 and 1 → −1, the decision threshold is 0.',
    },
  ],
  7: [
    {
      prompt: 'K users hop independently and uniformly over N = 100 slots. With K = 2, what is the per-hop hit probability?',
      options: ['0', '1%', '2%', '50%'],
      answer: 1,
      explanation: 'P_hit = 1 − (1 − 1/N)^(K−1) = 1 − 0.99 = 1%.',
    },
    {
      prompt: 'With coordinated (orthogonal) hopping, collisions are avoided as long as:',
      options: ['K ≤ N', 'K ≤ √N', 'K is even', 'The hop rate exceeds the symbol rate'],
      answer: 0,
      explanation:
        'Each user takes a distinct offset of a common sequence, so up to N users can each have their own slot every hop.',
    },
    {
      prompt: 'Approximately what is P_hit for K = 10 independent users on N = 100 slots?',
      options: ['≈ 1%', '≈ 8.6%', '≈ 10%', '≈ 50%'],
      answer: 1,
      explanation: '1 − 0.99⁹ ≈ 0.0865. This is close to (K−1)/N for small K/N, but slightly below it.',
    },
    {
      prompt:
        'Latin-square code with N = 5 and base sequence c(t) = [3, 0, 4, 1, 2]. Which slot does user 2 use at hop 0?',
      options: ['2', '3', '5', '0'],
      answer: 3,
      explanation: 'f_2(0) = (c(0) + 2) mod 5 = (3 + 2) mod 5 = 0.',
    },
    {
      prompt:
        'Reed–Solomon hopping over prime p: how often do two users with different slopes a₁ ≠ a₂ collide?',
      options: ['Never', 'Exactly once every p hops', 'With probability 1/2 each hop', 'On every hop'],
      answer: 1,
      explanation:
        '(a₁ − a₂)·t ≡ b₂ − b₁ (mod p) has exactly one solution t per period when p is prime.',
    },
    {
      prompt: 'Why can each user apply its own independent time-permutation key without breaking orthogonality?',
      options: [
        'Because BPSK is orthogonal',
        'Because the occupied cell depends only on (hop time, user), not on which data block is sent',
        'Because permutation reduces the hop rate',
        'It cannot',
      ],
      answer: 1,
      explanation:
        'Time permutation reorders data within the user’s own dwells; the cell schedule, and so the orthogonality, is unchanged.',
    },
  ],
  8: [
    {
      prompt: 'Minimum complex (I/Q) sample rate to digitize the full 1 GHz span (ideal filters)?',
      options: ['10 MS/s', '500 MS/s', '1 GS/s', '2 GS/s'],
      answer: 2,
      explanation: 'Complex sampling needs f_s ≥ B = 1 GS/s; real sampling needs f_s > 2B = 2 GS/s. Practical designs add margin for filter roll-off.',
    },
    {
      prompt: 'A DDC extracting one 10 MHz channel from a 1 GS/s complex stream can decimate by about:',
      options: ['2', '10', '100', '1,000'],
      answer: 2,
      explanation:
        '1 GS/s → 10 MS/s is a decimation of 100 (in practice slightly less to leave oversampling margin).',
    },
    {
      prompt: 'When is a wideband channelizer (e.g. polyphase FFT) preferred over a single tunable NCO/DDC?',
      options: [
        'When only one user is received',
        'When many channels (many users or unknown hop positions) must be observed simultaneously',
        'When the ADC rate is low',
        'Never',
      ],
      answer: 1,
      explanation:
        'A channelizer computes all N channels at once at roughly O(log N) cost per channel, which is efficient when many channels are needed. A single NCO/DDC is cheaper when you follow one known hop pattern.',
    },
    {
      prompt: 'Where does time de-permutation sit in the chain?',
      options: ['Before the ADC', 'Between NCO and DDC', 'After demodulation and buffering', 'Inside the RF front end'],
      answer: 2,
      explanation:
        'It operates on demodulated data blocks (or soft bits), after a frame of them has been buffered.',
    },
  ],
};
