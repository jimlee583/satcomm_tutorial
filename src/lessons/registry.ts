import type { ComponentType } from 'react';
import Lesson1 from './Lesson1Fundamentals';
import Lesson2 from './Lesson2FrequencyHopping';

export interface LessonDef {
  n: number;
  title: string;
  summary: string;
  component?: ComponentType;
}

export const LESSONS: LessonDef[] = [
  { n: 1, title: 'Time-frequency fundamentals', summary: 'Slots, dwell, hop rate, frames and resource cells', component: Lesson1 },
  { n: 2, title: 'Frequency hopping', summary: 'Hop patterns; instantaneous vs aggregate bandwidth', component: Lesson2 },
  { n: 3, title: 'Time permutation', summary: 'Reordering blocks; buffering and latency' },
  { n: 4, title: 'Time hopping', summary: 'When to transmit; duty cycle' },
  { n: 5, title: 'Combined TF permutation', summary: 'Time order and frequency together' },
  { n: 6, title: 'Receiver reconstruction', summary: 'TX/RX chains, de-hop, demod, de-permute' },
  { n: 7, title: 'Multiple users', summary: 'Shared grid, occupancy and collisions' },
  { n: 8, title: 'Digital receiver architecture', summary: 'ADC, NCO/DDC, channelizer, payload' },
];
