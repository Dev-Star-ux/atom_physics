import { defineApp } from '../app_labs/shell.js';
import { SolarScene } from './scene3d.js';
import { rows, explain } from './physics.js';

export default defineApp({
  id: 'solar_cell',
  icon: '🔆',
  Scene: SolarScene,
  initial: { wavelength: 550, intensity: 70 },
  sliders: [
    { key: 'wavelength', min: 300, max: 1400, step: 10, decimals: 0, unit: ' nm' },
    { key: 'intensity', min: 0, max: 100, step: 1, decimals: 0, unit: '%' },
  ],
  legend: [
    { color: '#fde047', key: 'photon' },
    { color: '#1d4ed8', key: 'cell' },
    { color: '#7dd3fc', key: 'electron' },
    { color: '#fef9c3', key: 'lamp' },
  ],
  rows: rows,
  explain: explain,
});
