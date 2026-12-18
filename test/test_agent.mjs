import { chooseTarget, bestPair, readoutChoices, isControlEcho, runSearch } from '../src/labAgent.js';

const target = chooseTarget(100, 400, 100);
if (!(target > 150 && target < 400)) throw new Error('target should move away from the current end, got ' + target);

const pair = bestPair([
  { sliderIndex: 0, readoutIndex: 0, atMin: 1, atMax: 1 },
  { sliderIndex: 1, readoutIndex: 0, atMin: 10, atMax: 40 },
]);
if (!pair || pair.sliderIndex !== 1) throw new Error('agent should move the control that changes the readout');

const choices = readoutChoices([
  { sliderIndex: 0, readoutIndex: 0, label: 'Energy', atMin: 1, atMax: 2 },
  { sliderIndex: 1, readoutIndex: 0, label: 'Energy', atMin: 1, atMax: 9 },
  { sliderIndex: 0, readoutIndex: 1, label: 'Wavelength', atMin: 400, atMax: 700 },
  { sliderIndex: 1, readoutIndex: 2, label: 'Fixed', atMin: 3, atMax: 3 },
]);
if (choices.length !== 2) throw new Error('flat readouts should be omitted, got ' + choices.length);
if (choices[0].label !== 'Wavelength') throw new Error('largest span should be first');
if (choices[1].sliderIndex !== 1) throw new Error('energy should use the slider that moves it more');

if (!isControlEcho('Plate voltage', 'Plate voltage')) throw new Error('the control should not count as a result');
const edu = readoutChoices([
  { sliderIndex: 0, label: 'Plate voltage', sliderLabel: 'Plate voltage', atMin: 0, atMax: 900 },
  { sliderIndex: 1, label: 'Photon energy hf', sliderLabel: 'Frequency', atMin: 1.2, atMax: 6.2, help: 'Photon energy is hf.' },
]);
if (edu.length !== 1 || edu[0].label !== 'Photon energy hf') throw new Error('agent should offer the calculated quantity');

const found = runSearch(0, 10, 0.5, function (v) { return v * 2; }, 10, 8);
if (Math.abs(found.best * 2 - 10) > 0.6) throw new Error('search missed the target, best ' + found.best);
if (!found.path.length) throw new Error('search should record tries');

console.log('agent search ok', 'best', found.best, 'tries', found.path.length);
