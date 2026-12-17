/**
 * Pure animation state machine shared by every lesson's transport controls.
 * `step` runs from 0 to `maxStep` inclusive.
 */
export interface AnimationState {
  step: number;
  maxStep: number;
  playing: boolean;
  /** Steps per second. */
  speed: number;
  loop: boolean;
}

export type AnimationAction =
  | { type: 'play' }
  | { type: 'pause' }
  | { type: 'toggle' }
  | { type: 'step' }
  | { type: 'back' }
  | { type: 'reset' }
  | { type: 'tick' }
  | { type: 'seek'; step: number }
  | { type: 'setSpeed'; speed: number }
  | { type: 'setMax'; maxStep: number };

export const SPEED_MIN = 0.25;
export const SPEED_MAX = 20;

export function initialAnimation(maxStep: number, speed = 2): AnimationState {
  return { step: 0, maxStep: Math.max(0, maxStep), playing: false, speed, loop: false };
}

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

export function animationReducer(s: AnimationState, a: AnimationAction): AnimationState {
  switch (a.type) {
    case 'play':
      // Pressing play at the end restarts from the beginning.
      return { ...s, playing: true, step: s.step >= s.maxStep ? 0 : s.step };
    case 'pause':
      return { ...s, playing: false };
    case 'toggle':
      return animationReducer(s, { type: s.playing ? 'pause' : 'play' });
    case 'step':
      return { ...s, playing: false, step: Math.min(s.maxStep, s.step + 1) };
    case 'back':
      return { ...s, playing: false, step: Math.max(0, s.step - 1) };
    case 'reset':
      return { ...s, playing: false, step: 0 };
    case 'tick': {
      if (!s.playing) return s;
      if (s.step >= s.maxStep) {
        return s.loop ? { ...s, step: 0 } : { ...s, playing: false };
      }
      const step = s.step + 1;
      return { ...s, step, playing: s.loop || step < s.maxStep };
    }
    case 'seek':
      return { ...s, step: clamp(Math.round(a.step), 0, s.maxStep) };
    case 'setSpeed':
      return { ...s, speed: clamp(a.speed, SPEED_MIN, SPEED_MAX) };
    case 'setMax': {
      const maxStep = Math.max(0, a.maxStep);
      return { ...s, maxStep, step: Math.min(s.step, maxStep) };
    }
  }
}
