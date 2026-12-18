// Verifies Rutherford physics (integrator matches analytic angle) + that the AI
// recovers the true nuclear charge Z.
import { scatteringAngle, integrateTrajectory, Z_GOLD } from '../src/modules/rutherford/physics.js';
import { ScatterFitter } from '../src/modules/rutherford/scatterfit.js';

let ok = true;
const check = (n, c, d) => { console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${d ? ': ' + d : ''}`); if (!c) ok = false; };
const deg = (r) => r * 180 / Math.PI;

// head-on backscatter
check('b=0 gives 180°', Math.abs(deg(scatteringAngle(0, 79, 2)) - 180) < 1e-6);

// numeric integrator matches the analytic scattering angle
for (const b of [0.5, 1.0, 3.0]) {
  const num = deg(integrateTrajectory(b, 79, 2).theta);
  const ana = deg(scatteringAngle(b, 79, 2));
  check(`integrator≈analytic at b=${b}`, Math.abs(num - ana) < 2.0, `num ${num.toFixed(1)}° vs ana ${ana.toFixed(1)}°`);
}

// larger impact parameter → smaller angle
check('monotonic: θ(b=1) > θ(b=5)', deg(scatteringAngle(1, 79, 2)) > deg(scatteringAngle(5, 79, 2)));

// AI recovers nuclear charge
const fit = new ScatterFitter();
await fit.init();
fit.generateData(Z_GOLD, 0.05);
const z0 = fit.zEstimate;
for (let i = 0; i < 400; i++) fit.step(5);
console.log(`backend ${fit.backendName}: Z start ${z0.toFixed(1)} -> end ${fit.zEstimate.toFixed(1)} (true ${Z_GOLD}), err ${fit.errorPct.toFixed(2)}%`);
check('AI infers Z within 5%', fit.errorPct < 5);

console.log(ok ? '\nRUTHERFORD TESTS PASSED' : '\nRUTHERFORD TESTS FAILED');
process.exit(ok ? 0 : 1);
