// Verifies the cathode-ray physics + that the AI recovers the true e/m.
import { speed, netDeflection, balanceB, deflectionE, measureEM, EM_TRUE } from '../src/modules/cathode_ray/physics.js';
import { EMFitter } from '../src/modules/cathode_ray/emfit.js';

let ok = true;
const check = (name, cond, detail) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${detail ? ': ' + detail : ''}`); if (!cond) ok = false; };

// velocity selector: at B = balanceB, net deflection ≈ 0
const Vd = 300, Vacc = 2000;
const Bb = balanceB(Vd, Vacc);
const net = netDeflection(Vd, Bb, Vacc);
check('velocity selector balances (net≈0)', Math.abs(net) < 1e-6, `net=${net.toExponential(2)} m, B=${(Bb*1e3).toFixed(3)} mT`);

// Thomson extraction reproduces e/m
const Ye = deflectionE(Vd, Vacc);
const em = measureEM({ Vd, Vacc, Bbalance: Bb, Ye });
check('Thomson method recovers e/m', Math.abs(em - EM_TRUE) / EM_TRUE < 1e-6, `${em.toExponential(4)}`);

// AI recovers e/m from noisy data
const fit = new EMFitter();
await fit.init();
fit.generateData(160, 0.03);
const em0 = fit.emEstimate;
for (let i = 0; i < 400; i++) fit.step(5);
const em1 = fit.emEstimate;
console.log(`backend ${fit.backendName}: start ${em0.toExponential(3)} -> end ${em1.toExponential(3)} (true ${EM_TRUE.toExponential(3)}), err ${fit.errorPct.toFixed(2)}%`);
check('AI measures e/m within 6%', fit.errorPct < 6);

console.log(ok ? '\nCATHODE-RAY TESTS PASSED' : '\nCATHODE-RAY TESTS FAILED');
process.exit(ok ? 0 : 1);
