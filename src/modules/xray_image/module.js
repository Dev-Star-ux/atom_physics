import { defineApp } from '../app_labs/shell.js';
import { XrayScene } from './scene3d.js';
import { rows, explain } from './physics.js';

export default defineApp({
  id: 'xray_image',
  icon: '📷',
  Scene: XrayScene,
  initial: { energy: 60 },
  sliders: [
    { key: 'energy', min: 25, max: 120, step: 1, decimals: 0, unit: ' keV' },
  ],
  legend: [
    { color: '#fde047', key: 'beam' },
    { color: '#f9a8d4', key: 'tissue' },
    { color: '#f8fafc', key: 'bone' },
    { color: '#e2e8f0', key: 'film' },
  ],
  rows: rows,
  explain: explain,
});
