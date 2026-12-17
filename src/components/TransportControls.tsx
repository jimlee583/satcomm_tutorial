import type { Dispatch } from 'react';
import type { AnimationAction, AnimationState } from '../sim/animation';
import { SPEED_MAX, SPEED_MIN } from '../sim/animation';

export function TransportControls({
  state,
  dispatch,
  label = 'Step',
  stepLabel,
}: {
  state: AnimationState;
  dispatch: Dispatch<AnimationAction>;
  label?: string;
  /** Optional custom text for the current position. */
  stepLabel?: string;
}) {
  return (
    <div className="transport" role="group" aria-label="Animation controls">
      <button onClick={() => dispatch({ type: 'reset' })} title="Reset to the start" aria-label="Reset">
        ⏮
      </button>
      <button onClick={() => dispatch({ type: 'back' })} title="Step back" aria-label="Step back">
        ◀
      </button>
      <button
        className="primary"
        onClick={() => dispatch({ type: 'toggle' })}
        title={state.playing ? 'Pause' : 'Play'}
        aria-label={state.playing ? 'Pause' : 'Play'}
      >
        {state.playing ? '⏸ Pause' : '▶ Play'}
      </button>
      <button onClick={() => dispatch({ type: 'step' })} title="Single step forward" aria-label="Step forward">
        ▶|
      </button>
      <input
        type="range"
        className="scrubber"
        min={0}
        max={state.maxStep}
        value={state.step}
        onChange={(e) => dispatch({ type: 'seek', step: Number(e.target.value) })}
        aria-label="Position"
      />
      <span className="transport-pos">
        {stepLabel ?? `${label} ${state.step} / ${state.maxStep}`}
      </span>
      <label className="speed" title="Animation speed (steps per second)">
        Speed
        <input
          type="range"
          min={Math.log2(SPEED_MIN)}
          max={Math.log2(SPEED_MAX)}
          step={0.25}
          value={Math.log2(state.speed)}
          onChange={(e) => dispatch({ type: 'setSpeed', speed: 2 ** Number(e.target.value) })}
          aria-label="Animation speed"
        />
        <span>{state.speed < 1 ? state.speed.toFixed(2) : state.speed.toFixed(1)}/s</span>
      </label>
    </div>
  );
}
