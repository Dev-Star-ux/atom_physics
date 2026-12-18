// Verifies the neural network actually LEARNS the radial curve (loss drops).
// Runs under Node; the WASM backend falls back to CPU here, which is fine.
import { WavefunctionNet } from '../src/modules/orbital/pinn.js';

const net = new WavefunctionNet();
await net.init();
net.setTarget(2, 1);           // 2p radial probability

const loss0 = net.step(1);
for (let i = 0; i < 250; i++) net.step(5);
const loss1 = net.lastLoss;

console.log(`backend: ${net.backendName}`);
console.log(`loss start: ${loss0.toExponential(3)}`);
console.log(`loss end:   ${loss1.toExponential(3)}  (epoch ${net.epoch})`);

if (loss1 < loss0 * 0.5 && loss1 < 0.02) {
  console.log('PASS: neural network converged toward the exact wavefunction');
  process.exit(0);
} else {
  console.log('FAIL: loss did not drop enough');
  process.exit(1);
}
