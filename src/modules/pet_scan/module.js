import { defineApp } from '../app_labs/shell.js';
import { PetScene } from './scene3d.js';
import { rows, explain } from './physics.js';

export default defineApp({
  id: 'pet_scan',
  icon: '⭕',
  Scene: PetScene,
  initial: { source: 0 },
  sliders: [
    { key: 'source', min: -100, max: 100, step: 1, decimals: 0, unit: '' },
  ],
  legend: [
    { color: '#f43f5e', key: 'tracer' },
    { color: '#fde047', key: 'gamma' },
    { color: '#334155', key: 'ring' },
  ],
  rows: rows,
  explain: explain,
});
