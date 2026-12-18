import { defineApp } from '../app_labs/shell.js';
import { PlantScene } from './scene3d.js';
import { rows, explain } from './physics.js';

export default defineApp({
  id: 'power_plant',
  icon: '🏭',
  Scene: PlantScene,
  initial: { rod: 50 },
  live: true,
  sliders: [
    { key: 'rod', min: 0, max: 100, step: 1, decimals: 0, unit: '%' },
  ],
  legend: [
    { color: '#f97316', key: 'fuel' },
    { color: '#334155', key: 'rods' },
    { color: '#bae6fd', key: 'turbine' },
    { color: '#e7e5e4', key: 'tower' },
  ],
  rows: rows,
  explain: explain,
});
