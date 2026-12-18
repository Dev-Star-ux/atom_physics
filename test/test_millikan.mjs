// Verifies the Millikan charge-quantum finder recovers the elementary charge.
import { E_TRUE, balanceVoltage } from '../src/modules/millikan/physics.js';
import { ChargeQuantumFinder } from '../src/modules/millikan/chargefinder.js';

let ok = true;
const check = (n, c, d) => { console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${d ? ': ' + d : ''}`); if (!c) ok = false; };

// balance voltage is positive and finite for a typical drop
const V = balanceVoltage(0.7, E_TRUE);
check('balance voltage sane', V > 0 && isFinite(V), `${V.toExponential(2)} V`);

// AI recovers the elementary charge from quantized noisy charges
const finder = new ChargeQuantumFinder();
finder.generateData(60, 0.03);
const e0 = finder.estimate;
for (let i = 0; i < 12; i++) finder.step();
console.log(`e: start ${e0.toFixed(3)} -> found ${finder.estimate.toFixed(4)} (true ${E_TRUE.toFixed(4)} ×10⁻¹⁹ C), err ${finder.errorPct.toFixed(2)}%`);
check('AI finds elementary charge within 2%', finder.errorPct < 2);

console.log(ok ? '\nMILLIKAN TESTS PASSED' : '\nMILLIKAN TESTS FAILED');
process.exit(ok ? 0 : 1);
