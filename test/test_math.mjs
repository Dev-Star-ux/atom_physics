// Verifies the hydrogen wave-function math (runs under Node, no GUI).
import { radial, psi, radialProb } from '../src/wavefunction.js';

function normCheck(n, l, m) {
  const R = 2.2 * n * n + 6;
  let sum = 0, N = 300000;
  for (let i = 0; i < N; i++) {
    const x = (Math.random() * 2 - 1) * R, y = (Math.random() * 2 - 1) * R, z = (Math.random() * 2 - 1) * R;
    const r = Math.hypot(x, y, z); if (r > R) continue;
    const w = psi(n, l, m, r, Math.acos(z / (r || 1e-9)), Math.atan2(y, x));
    sum += w * w;
  }
  return sum / N * Math.pow(2 * R, 3);
}

let ok = true;
const approx = (name, val, target, tol) => {
  const pass = Math.abs(val - target) <= tol;
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}: ${val.toFixed(4)} (want ~${target})`);
  if (!pass) ok = false;
};

approx('1s normalization', normCheck(1, 0, 0), 1.0, 0.06);
approx('2p normalization', normCheck(2, 1, 0), 1.0, 0.06);
approx('3d normalization', normCheck(3, 2, 0), 1.0, 0.06);
approx('R_2p(0) = 0', radial(2, 1, 0), 0.0, 1e-6);
approx('R_1s(0) = 2', radial(1, 0, 0), 2.0, 1e-6);
approx('radialProb(1s, 0) = 0', radialProb(1, 0, 0), 0.0, 1e-9);

console.log(ok ? '\nALL MATH TESTS PASSED' : '\nMATH TESTS FAILED');
process.exit(ok ? 0 : 1);
