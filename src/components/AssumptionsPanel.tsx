export const ASSUMPTIONS: { title: string; body: string }[] = [
  {
    title: 'Abstract resource-grid model',
    body: 'Signals are represented as occupied time–frequency cells, not as sampled waveforms. No 1 GHz waveform is ever generated.',
  },
  {
    title: 'Ideal channelization',
    body: 'Each slot is an ideal rectangular B_c-wide channel with no guard bands, filter skirts or adjacent-channel leakage. Slots tile the band exactly: N = ⌊B/B_c⌋.',
  },
  {
    title: 'BPSK spectral occupancy',
    body: 'BPSK with root-raised-cosine shaping: occupied bandwidth B_c = R_s(1 + α), 1 bit/symbol. Default α = 0.25 → 8 Msym/s in 10 MHz. Coding, pilots and sync overhead are ignored.',
  },
  {
    title: 'Instantaneous hopping',
    body: 'Synthesizer/NCO retuning is instantaneous: no settling time, guard time or phase transients inside the dwell. All of T_h carries data.',
  },
  {
    title: 'Perfect synchronization and keys',
    body: 'Transmitter and receiver share time, frequency and the hop/permutation keys perfectly. No acquisition, tracking, Doppler or timing error.',
  },
  {
    title: 'One block per hop; integer frames',
    body: 'A data block occupies exactly one hop dwell. A frame is an integer number of hops (H = ⌊T_f/T_h⌋); any remainder is ignored.',
  },
  {
    title: 'Illustrative patterns only',
    body: 'Hop and permutation patterns come from a seeded, non-cryptographic PRNG (mulberry32) so examples are reproducible. They are not TRANSEC sequences and this is not a deployable protocol.',
  },
  {
    title: 'Collisions are overlaps',
    body: 'In multi-user examples a "collision" means two users occupy the same cell. There is no SINR, capture effect, coding or near–far modeling. Noise, fading and interference are discussed qualitatively only.',
  },
  {
    title: 'Small displayed subsets',
    body: 'Some plots show a subset of the full 100-slot × 100-hop frame (e.g. 16 slots × 16 hops) for legibility. Each plot is labeled Conceptual (illustrative) or Quantitative (axes computed from the current parameters).',
  },
];

export function AssumptionsList() {
  return (
    <ol className="assumptions">
      {ASSUMPTIONS.map((a) => (
        <li key={a.title}>
          <strong>{a.title}.</strong> {a.body}
        </li>
      ))}
    </ol>
  );
}
