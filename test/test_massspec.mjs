// Verifies the mass-spectrometer AI identifies elements from noisy spectra.
import { ELEMENT_NAMES, spectrumVector, radius } from '../src/modules/mass_spec/physics.js';
import { SpectrumClassifier } from '../src/modules/mass_spec/classifier.js';

let ok = true;
const check = (n, c, d) => { console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${d ? ': ' + d : ''}`); if (!c) ok = false; };

// heavier ions bend to larger radius
check('r(Br) > r(Cl) > r(B)', radius(80) > radius(36) && radius(36) > radius(11));

// classifier identifies each element from noisy spectra
const clf = new SpectrumClassifier();
let correct = 0, trials = 0;
for (const name of ELEMENT_NAMES) {
  for (let t = 0; t < 40; t++) {
    const obs = spectrumVector(name, { noise: 0.08 });
    const pred = clf.classify(obs)[0].name;
    if (pred === name) correct++;
    trials++;
  }
}
const acc = correct / trials * 100;
console.log(`classification accuracy: ${acc.toFixed(1)}% over ${trials} noisy spectra`);
check('AI identifies element > 92%', acc > 92);

console.log(ok ? '\nMASS-SPEC TESTS PASSED' : '\nMASS-SPEC TESTS FAILED');
process.exit(ok ? 0 : 1);
