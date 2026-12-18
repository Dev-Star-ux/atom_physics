// Verifies photoelectric physics + that the AI recovers Planck's constant.
import { H_TRUE, thresholdFreq, keMaxEV, stoppingVoltage, photocurrent } from '../src/modules/photoelectric/physics.js';
import { PlanckFitter } from '../src/modules/photoelectric/hfit.js';

let ok = true;
const check = (n, c, d) => { console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${d ? ': ' + d : ''}`); if (!c) ok = false; };

// below threshold → no emission, no current
const phi = 2.28, f0 = thresholdFreq(phi);
check('no emission below threshold', keMaxEV(f0 * 0.9, phi) === 0 && photocurrent(f0 * 0.9, 1, 0, phi) === 0);
// above threshold → positive KE and stopping voltage
check('KE rises above threshold', keMaxEV(f0 * 1.5, phi) > 0, `${keMaxEV(f0 * 1.5, phi).toFixed(2)} eV`);
// stopping voltage is linear in f (slope h/e)
const s = (stoppingVoltage(6e14, phi) - stoppingVoltage(5e14, phi)) / 1e14;   // ΔVs/Δf = h/e
const hOverE = H_TRUE / 1.602176634e-19;
check('slope ≈ h/e', Math.abs(s - hOverE) / hOverE < 1e-6, `${s.toExponential(3)} vs ${hOverE.toExponential(3)}`);

// AI recovers Planck's constant from noisy stopping-voltage data
const fit = new PlanckFitter();
fit.generateData(phi, 0.05, 30);
const h0 = fit.hEstimate;
for (let i = 0; i < 4000; i++) fit.step(0.05);
console.log(`h: start ${h0.toExponential(3)} -> ${fit.hEstimate.toExponential(3)} (true ${H_TRUE.toExponential(3)}), err ${fit.errorPct.toFixed(2)}%`);
check('AI measures h within 4%', fit.errorPct < 4);

console.log(ok ? '\nPHOTOELECTRIC TESTS PASSED' : '\nPHOTOELECTRIC TESTS FAILED');
process.exit(ok ? 0 : 1);
