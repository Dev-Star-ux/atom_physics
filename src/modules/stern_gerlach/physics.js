// Silver atoms have one unpaired electron. In an inhomogeneous field the force is
// Fz = μz dB/dz. Quantum mechanics allows only μz = ±μB, so the beam splits in two.

export const MU_B = 1;

export function spotOffset(gradient, spin) {
  const g = Math.max(0, Math.min(1, gradient));
  return spin * g;
}

export function quantumSpin() {
  return Math.random() < 0.5 ? 1 : -1;
}

export function classicalMoment() {
  return Math.random() * 2 - 1;
}
