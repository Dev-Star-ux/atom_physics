import katex from 'katex';
import { unicodeToTex, wrapMath, splitMath } from '../src/modules/common/latex.js';

const samples = [
  'r_n = n² a₀    ·    E_n = −13.6/n² eV    ·    1/λ = R_H(1/n₁² − 1/n₂²)',
  'K_{\\max}=hf-\\Phi\\quad\\cdot\\quad eV_s=hf-\\Phi',
  'Photoelectrons are emitted only if photon energy exceeds work function φ.',
  'Hydrogen level energies scale as Eₙ ∝ −1/n____.',
  'If hf = 3.0 eV and φ = 2.0 eV, KE_max in eV is?',
  'L = nħ = nh/(2π).',
  'C  1s² 2s² 2p²',
  'v = √(2·(e/m)·V_acc)',
  'Bohr kept Rutherford\'s nucleus but added quantization: only certain orbits are allowed (principal quantum number n). The electron does not radiate while on one orbit.',
];

for (const s of samples) {
  const wrapped = wrapMath(s);
  console.log('IN ', s);
  console.log('OUT', wrapped);
  const parts = splitMath(s);
  for (const p of parts) {
    if (!p.math) continue;
    try {
      katex.renderToString(p.text, { throwOnError: true, displayMode: !!p.display });
      console.log('  ok', p.text);
    } catch (e) {
      console.log('  FAIL', p.text, e.message.split('\n')[0]);
    }
  }
  console.log('---');
}

const eq = unicodeToTex(samples[0]);
try {
  katex.renderToString(eq, { throwOnError: true, displayMode: true });
  console.log('EQ OK', eq);
} catch (e) {
  console.log('EQ FAIL', eq, e.message.split('\n')[0]);
}
