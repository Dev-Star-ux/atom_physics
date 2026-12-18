import { defineApp } from '../app_labs/shell.js';
import { CarbonScene } from './scene3d.js';
import { rows, explain } from './physics.js';

export default defineApp({
  id: 'carbon_dating',
  icon: '🪵',
  Scene: CarbonScene,
  initial: { years: 5730 },
  sliders: [
    { key: 'years', min: 0, max: 30000, step: 10, decimals: 0, unit: ' y' },
  ],
  legend: [
    { color: '#92400e', key: 'sample' },
    { color: '#4ade80', key: 'c14' },
    { color: '#334155', key: 'gone' },
  ],
  rows: rows,
  explain: explain,
});
