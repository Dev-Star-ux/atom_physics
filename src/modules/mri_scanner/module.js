import { defineApp } from '../app_labs/shell.js';
import { MriScene } from './scene3d.js';
import { rows, explain } from './physics.js';

export default defineApp({
  id: 'mri_scanner',
  icon: '🏥',
  Scene: MriScene,
  initial: { field: 1.5, rf: 63.9 },
  sliders: [
    { key: 'field', min: 0.5, max: 3, step: 0.1, decimals: 1, unit: ' T' },
    { key: 'rf', min: 20, max: 140, step: 0.1, decimals: 1, unit: ' MHz' },
  ],
  legend: [
    { color: '#e2e8f0', key: 'magnet' },
    { color: '#38bdf8', key: 'proton' },
    { color: '#fde047', key: 'slice' },
  ],
  rows: rows,
  explain: explain,
});
