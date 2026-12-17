import type { ComponentType } from 'react';
import Lesson1 from './Lesson1Fundamentals';
import Lesson2 from './Lesson2FrequencyHopping';
import Lesson3 from './Lesson3TimePermutation';
import Lesson4 from './Lesson4TimeHopping';
import Lesson5 from './Lesson5Combined';
import Lesson6 from './Lesson6Receiver';
import Lesson7 from './Lesson7MultiUser';
import Lesson8 from './Lesson8Architecture';

export interface LessonDef {
  n: number;
  title: string;
  summary: string;
  component?: ComponentType;
}

export const LESSONS: LessonDef[] = [
  { n: 1, title: 'Time-frequency fundamentals', summary: 'Slots, dwell, hop rate, frames and resource cells', component: Lesson1 },
  { n: 2, title: 'Frequency hopping', summary: 'Hop patterns; instantaneous vs aggregate bandwidth', component: Lesson2 },
  { n: 3, title: 'Time permutation', summary: 'Reordering blocks; buffering and latency', component: Lesson3 },
  { n: 4, title: 'Time hopping', summary: 'When to transmit; duty cycle', component: Lesson4 },
  { n: 5, title: 'Combined TF permutation', summary: 'Time order and frequency together', component: Lesson5 },
  { n: 6, title: 'Receiver reconstruction', summary: 'TX/RX chains, de-hop, demod, de-permute', component: Lesson6 },
  { n: 7, title: 'Multiple users', summary: 'Shared grid, occupancy and collisions', component: Lesson7 },
  { n: 8, title: 'Digital receiver architecture', summary: 'ADC, NCO/DDC, channelizer, payload', component: Lesson8 },
];
