/**
 * Descriptive content for the Lesson 8 receiver-architecture diagram.
 * Numeric values are filled in at render time from the current parameters.
 */
export type ArchPath = 'narrowband' | 'wideband';

export interface ArchBlockInfo {
  id: string;
  label: string;
  sub: string;
  role: string;
  points: string[];
  /** KaTeX equations. */
  equations: string[];
  /** Which architecture paths use this block. */
  paths: ArchPath[];
}

export const ARCH_BLOCKS: ArchBlockInfo[] = [
  {
    id: 'rf',
    label: 'RF front end',
    sub: 'LNA · filter · downconvert',
    role: 'Amplifies the weak satellite signal with minimal added noise, band-limits it to the system span B, and translates it to an IF or directly to I/Q baseband.',
    points: [
      'The LNA sets the receiver noise figure (G/T).',
      'An anti-alias / preselect filter must pass all of B but reject out-of-band energy before the ADC.',
      'Wideband linearity matters: all N channels, plus any jammer, pass through together.',
    ],
    equations: ['T_{sys} = T_{ant} + T_0(F-1)', 'P_n = kT_{sys}B'],
    paths: ['narrowband', 'wideband'],
  },
  {
    id: 'adc',
    label: 'ADC',
    sub: 'digitize full span',
    role: 'Samples the entire instantaneous bandwidth so that any hop position can be selected digitally.',
    points: [
      'Complex (I/Q) sampling needs f_s ≥ B; real sampling needs f_s > 2B. A practical design adds margin for filter roll-off.',
      'Resolution (ENOB) must cover signal plus interferer dynamic range across the whole band.',
      'This is the highest-rate point in the chain. Everything after it can run slower.',
    ],
    equations: ['f_s \\ge B\\ (\\text{complex}),\\quad f_s > 2B\\ (\\text{real})', '\\text{SQNR} \\approx 6.02\\,b + 1.76\\ \\text{dB}'],
    paths: ['narrowband', 'wideband'],
  },
  {
    id: 'nco',
    label: 'NCO',
    sub: 'follows hop key',
    role: 'Numerically controlled oscillator: a phase accumulator plus sine/cosine lookup that generates e^{−j2πf_c n/f_s}. It retunes every hop to the slot given by the hop key.',
    points: [
      'The frequency tuning word (FTW) is updated every T_h. Retuning is effectively instantaneous and phase-continuous.',
      'Resolution f_s / 2^b is sub-hertz for a 32-bit accumulator.',
      'Used only on the narrowband (single-channel) path.',
    ],
    equations: ['\\text{FTW} = \\operatorname{round}\\!\\left(\\frac{f_c}{f_s}2^{b}\\right)', '\\Delta f = f_s / 2^{b}'],
    paths: ['narrowband'],
  },
  {
    id: 'ddc',
    label: 'Digital downconverter',
    sub: 'mix · decimate',
    role: 'Multiplies the ADC stream by the NCO output to move the selected channel to 0 Hz, then low-pass filters and decimates to a rate matched to B_c.',
    points: [
      'Mixing costs one complex multiply per input sample, at the full ADC rate.',
      'Decimation is usually multistage: CIC, then half-band filters, then a compensating FIR.',
      'One DDC delivers one channel. Following one hopping user needs only one DDC.',
    ],
    equations: ['y[n] = x[n]\\,e^{-j2\\pi f_c n/f_s}', 'D = \\frac{f_s}{f_{s,ch}} \\approx \\frac{B}{B_c}'],
    paths: ['narrowband'],
  },
  {
    id: 'channelizer',
    label: 'Channelizer',
    sub: 'polyphase FFT bank',
    role: 'Splits the full band into all N channels at once, using a polyphase filter bank followed by an FFT. Every channel is available every hop.',
    points: [
      'Cost per input sample ≈ L (polyphase taps per branch) + log₂M (FFT), independent of how many channels you use.',
      'Efficient when many channels are needed: many users, unknown hop positions, spectrum monitoring, or processing several hops at once.',
      'Hop following becomes a per-hop selection (multiplexer) of channelizer outputs rather than an NCO retune.',
    ],
    equations: ['\\text{cost} \\approx f_s\\,(L + \\log_2 M)\\ \\text{CMAC/s}', 'f_{s,ch} = f_s / M'],
    paths: ['wideband'],
  },
  {
    id: 'filter',
    label: 'Digital filtering',
    sub: 'RRC matched filter',
    role: 'Per-channel root-raised-cosine matched filter. It maximizes SNR at the symbol instants and suppresses adjacent channels.',
    points: [
      'Runs at the channel rate (a few samples per symbol), not the ADC rate.',
      'Combined with the transmit RRC filter it gives a Nyquist (zero-ISI) pulse.',
      'Timing recovery or a fractional resampler often sits here.',
    ],
    equations: ['h_{RRC}(t)\\ \\text{with roll-off}\\ \\alpha', 'B_c = R_s(1+\\alpha)'],
    paths: ['narrowband', 'wideband'],
  },
  {
    id: 'demod',
    label: 'BPSK demodulator',
    sub: 'carrier · timing · decide',
    role: 'Recovers carrier phase and symbol timing per dwell, then makes BPSK decisions, either hard bits or soft LLRs for the decoder.',
    points: [
      'Each dwell is short (≈ 800 symbols at baseline), so per-hop phase must be estimated quickly. A phase-continuous synthesizer or pilots help.',
      'Soft output: LLR = 2r/σ² for BPSK in AWGN.',
    ],
    equations: ['\\hat b = \\mathbb{1}[\\Re\\{r\\} < 0]', '\\text{LLR} = \\frac{2\\,\\Re\\{r\\}}{\\sigma^2}', 'P_b = Q\\!\\left(\\sqrt{2E_b/N_0}\\right)'],
    paths: ['narrowband', 'wideband'],
  },
  {
    id: 'buffer',
    label: 'Data buffering',
    sub: 'one frame',
    role: 'Stores demodulated blocks (ideally soft values) for a full permutation frame, so de-permutation can begin.',
    points: [
      'Size ≈ H blocks × bits/block × soft-bit width.',
      'Ping-pong (double) buffering lets one frame fill while the previous frame is read out.',
    ],
    equations: ['M_{buf} \\approx H\\cdot R_sT_h\\cdot w_{soft}\\ \\text{bits}'],
    paths: ['narrowband', 'wideband'],
  },
  {
    id: 'depermute',
    label: 'Time de-permutation',
    sub: 'apply q = p⁻¹',
    role: 'Reads the buffer in the inverse-permutation order to restore the original block sequence. Burst errors from jammed or collided hops become scattered errors.',
    points: [
      'It is an address-generation problem: reading memory in an order set by the permutation key.',
      'Adds ≈ T_f of latency on the receive side.',
    ],
    equations: ['\\hat x[b] = \\hat x_{rx}[\\,q[b]\\,]'],
    paths: ['narrowband', 'wideband'],
  },
  {
    id: 'payload',
    label: 'Payload processing',
    sub: 'decode · route',
    role: 'FEC decoding, deframing, then routing or switching on board (a regenerative payload) or delivery to the user.',
    points: [
      'A regenerative payload decodes on board, removing uplink noise and interference before retransmission.',
      'Erasure information from known collisions or jammed hops improves decoding.',
    ],
    equations: ['R_{info} = r_{code}\\cdot R_b'],
    paths: ['narrowband', 'wideband'],
  },
];
