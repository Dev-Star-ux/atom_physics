import { defineApp } from '../app_labs/shell.js';
import { IsotopeScene } from './scene3d.js';
import { rows, explain } from './physics.js';

export default defineApp({
  id: 'isotope_id',
  icon: '🔬',
  Scene: IsotopeScene,
  initial: { field: 1 },
  sliders: [
    { key: 'field', min: 0.6, max: 1.6, step: 0.05, decimals: 2, unit: ' T' },
  ],
  legend: [
    { color: '#22d3ee', key: 'ne20' },
    { color: '#fbbf24', key: 'ne21' },
    { color: '#c084fc', key: 'ne22' },
    { color: '#60a5fa', key: 'magnet' },
  ],
  rows: rows,
  explain: explain,
});
