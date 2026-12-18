import { defineApp } from '../app_labs/shell.js';
import { SmokeScene } from './scene3d.js';
import { rows, explain } from './physics.js';

export default defineApp({
  id: 'smoke_detector',
  icon: '🚨',
  Scene: SmokeScene,
  initial: { smoke: 0 },
  sliders: [
    { key: 'smoke', min: 0, max: 100, step: 1, decimals: 0, unit: '%' },
  ],
  legend: [
    { color: '#fbbf24', key: 'source' },
    { color: '#fde68a', key: 'alpha' },
    { color: '#7dd3fc', key: 'ion' },
    { color: '#ef4444', key: 'alarm' },
  ],
  rows: rows,
  explain: explain,
});
