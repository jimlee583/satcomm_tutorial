import { useEffect, useReducer } from 'react';
import { animationReducer, initialAnimation, type AnimationState } from '../sim/animation';

/** React binding for the pure animation reducer; ticks at `speed` steps/s while playing. */
export function useAnimation(maxStep: number, speed = 2) {
  const [state, dispatch] = useReducer(animationReducer, undefined, () =>
    initialAnimation(maxStep, speed),
  );

  useEffect(() => {
    dispatch({ type: 'setMax', maxStep });
  }, [maxStep]);

  useEffect(() => {
    if (!state.playing) return;
    const id = window.setInterval(() => dispatch({ type: 'tick' }), 1000 / state.speed);
    return () => window.clearInterval(id);
  }, [state.playing, state.speed]);

  return [state, dispatch] as const;
}

export type { AnimationState };
