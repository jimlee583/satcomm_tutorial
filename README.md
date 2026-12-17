# Time-Frequency Permutation Laboratory

An interactive, browser-based tutorial on **frequency hopping, time hopping, time and frequency
permutation, and digital satellite receiver architecture**. It is written for experienced RF/DSP
and satellite-systems engineers who want an intuitive, visual feel for how these techniques use
the time-frequency resource grid.

Built with React, TypeScript, Vite and Plotly.js. Everything runs locally in the browser and
needs no backend.

## Quick start

Requires **Node.js 18+** (tested with Node 24) and npm.

```bash
git clone https://github.com/jimlee583/satcomm_tutorial.git
cd satcomm_tutorial
npm install
npm run dev          # open the printed URL (default http://localhost:5173)
```

| Command           | Purpose                                         |
| ----------------- | ----------------------------------------------- |
| `npm run dev`     | Start the development server with hot reload    |
| `npm test`        | Run the unit and component test suite (Vitest)  |
| `npm run build`   | Type-check and build a static bundle to `dist/` |
| `npm run preview` | Serve the production build locally              |
| `npm run lint`    | Run ESLint                                      |

## Baseline parameters

| Parameter                | Value                       |
| ------------------------ | --------------------------- |
| Total frequency span B   | 1 GHz                       |
| Channel bandwidth B_c    | 10 MHz                      |
| Frequency slots N        | 100                         |
| Hop interval T_h         | 100 µs (10,000 hops/s)      |
| Frame duration T_f       | 10 ms (100 hops)            |
| Modulation               | BPSK, RRC roll-off α = 0.25 |
| Users K                  | 1–100 (default 4)           |

All of these, plus α and K, can be changed from the **Parameters** drawer in the header or inline
in Lesson 1. Every derived value and every quantitative plot updates live. Invalid entries are
flagged and are never passed to the simulation.

## Lessons

1. **Time-frequency fundamentals.** The resource grid, slots, dwell, hop rate, frames, and the time-bandwidth product of one cell.
2. **Frequency hopping.** Predefined patterns (sequential, coprime stride, seeded permutation, i.i.d. random), f(t) plot, instantaneous vs aggregate bandwidth, processing gain.
3. **Time permutation.** Original, transmitted and reconstructed block order; Tx/Rx buffering, latency ≈ 2·T_f; jammer-burst spreading.
4. **Time hopping.** Reordering vs changing transmit times, occupied and idle slots, duty cycle, peak-to-average power.
5. **Combined TF permutation.** Toggle between original, frequency-only, time-only and combined mappings; blocks animate between cells.
6. **Receiver reconstruction.** Clickable Tx/Rx chain, hop-by-hop de-hop, demodulation, buffering and de-permutation, with an optional hop-key error.
7. **Multiple users.** Shared resource grid, coordinated vs independent hopping, measured vs analytic hit probability, occupancy.
8. **Digital receiver architecture.** Clickable diagram (RF front end, ADC, NCO, DDC, digital filtering, channelizer, BPSK demodulator, buffering, de-permutation, payload), sample rates through the chain, and a narrowband-DDC vs wideband-channelizer compute comparison.

Each lesson has concept notes with hover definitions, equations (KaTeX), a worked example,
play/pause/step/reset animation controls with adjustable speed, and a short knowledge check.

Every plot carries a badge. **Quantitative** means the axes are computed from the current
parameters. **Conceptual** means the plot is illustrative, in index units or not to scale.

## Simplifying assumptions

The application is an **educational model**. It is not a waveform simulator or a deployable
protocol.

1. **Abstract resource-grid model.** Signals are occupied time-frequency cells. No sampled 1 GHz waveform is generated.
2. **Ideal channelization.** Slots are ideal rectangular B_c-wide channels with no guard bands or adjacent-channel leakage. N = ⌊B/B_c⌋.
3. **BPSK occupancy.** B_c = R_s(1 + α) with RRC shaping and 1 bit/symbol. Coding, pilots and sync overhead are ignored.
4. **Instantaneous hopping.** There is no synthesizer settling or guard time, so the whole dwell carries data.
5. **Perfect synchronization and keys.** There are no timing, Doppler or acquisition errors.
6. **One block per hop.** Frames are an integer number of hops: H = ⌊T_f/T_h⌋.
7. **Illustrative patterns.** Hop and permutation patterns come from a seeded, non-cryptographic PRNG (mulberry32). They are not TRANSEC sequences.
8. **Collisions are overlaps.** There is no SINR, capture or near-far modeling. Noise and fading are discussed only qualitatively.
9. **Small displayed subsets.** Some plots show a subset of the 100 × 100 frame for legibility, and each one is labeled accordingly.
10. **Receiver compute estimates.** Figures in Lesson 8 are order-of-magnitude CMAC/s ratios. They assume 1.25× ADC oversampling, 8 polyphase taps per branch and 4 DDC filter taps per input sample.

The same list is available in the app under **Assumptions**.

## Key relations

```
N = ⌊B / B_c⌋                 R_h = 1 / T_h            H = ⌊T_f / T_h⌋
cells/frame = N·H             R_s = B_c / (1 + α)      symbols/hop = R_s·T_h
G_p = 10·log10(N) dB          d = M / S                P_peak / P_avg = 1 / d
P_hit = 1 − (1 − 1/N)^(K−1)   τ_perm ≈ 2·T_f           f_s ≥ B (complex), > 2B (real)
```

## Project structure

```
src/
  sim/          Pure TypeScript simulation and calculations (no React), fully unit-tested
    params.ts         parameter set, defaults, validation
    derived.ts        slots, hop rate, frame, symbol rate, processing gain, P_hit, …
    permutation.ts    permutations, inverse, interleavers, latency
    hopping.ts        hop patterns
    timeHopping.ts    occupied-slot schedules, duty cycle
    resourceGrid.ts   time-frequency cell mappings (original/frequency/time/combined)
    multiuser.ts      multi-user grids and collision statistics
    receiver.ts       noiseless link trace: permute → BPSK → hop → de-hop → demod → de-permute
    architecture.ts   receiver sample rates, NCO tuning word, DDC vs channelizer cost
    animation.ts      play/pause/step/reset state machine
  viz/          Plotly and SVG visualization components (consume sim outputs only)
  components/   App-shell widgets: parameters, transport controls, equations, quizzes
  lessons/      The eight lessons, plus content/ (quiz questions, block descriptions)
  theme/        Shared categorical colors (block i / user i has the same color everywhere)
  state/        Theme and parameter contexts, animation hook
```

The simulation layer has no dependency on React or Plotly, which keeps the calculations testable
and separate from presentation.

## Tests

`npm test` runs:

- **Bandwidth calculations**: slot count, processing gain, BPSK symbol rate for α = 0 and 0.25, non-integer warnings.
- **Frame calculations**: hop rate, hops per frame (robust to floating-point error), cells per frame, latency, validation errors.
- **Permutations**: worked [2, 0, 3, 1] example, inverses, round trips, block interleaver, seeded determinism, latency.
- **Hopping, time hopping, multi-user statistics, receiver reconstruction (including key-error erasures), architecture rates, animation reducer.**
- **Smoke tests**: every lesson renders, every plot is labeled, navigation, theme toggle, quiz feedback and parameter validation work.
