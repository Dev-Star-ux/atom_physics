import { checkStep, stepsFor } from '../src/stepCheck.js';

const photo = {
  type: 'calculation',
  answer: 1,
  tolerance: 0.01,
  unit: 'eV',
  explain: 'KE = 3 − 2 = 1 eV.',
};
const bohr = {
  type: 'calculation',
  answer: -3.4,
  tolerance: 0.05,
  unit: 'eV',
  explain: '−13.6/4 = −3.4 eV.',
};
const planck = {
  type: 'calculation',
  answer: 6.63e-20,
  tolerance: 5e-22,
  unit: 'J',
  explain: 'E = hf = 6.63×10⁻²⁰ J.',
};

const steps = stepsFor(photo);
if (steps.length !== 2 || steps[0].kind !== 'work' || steps[1].kind !== 'number') {
  throw new Error('calculation should have a law step then a value step');
}

function expect(problem, step, raw, ok, reason) {
  const got = checkStep(problem, step, raw);
  if (!!got.ok !== ok || (reason && got.reason !== reason)) {
    throw new Error(JSON.stringify({ raw: raw, got: got, ok: ok, reason: reason }));
  }
}

expect(photo, steps[0], '3-2', true);
expect(photo, steps[0], '1', false, 'early');
expect(photo, steps[0], '9-1', false, 'break');
expect(photo, steps[1], '1', true);
expect(bohr, steps[0], '-13.6/4', true);
expect(bohr, steps[0], '-3.4', false, 'early');
expect(planck, steps[0], 'hf', true);
expect(planck, steps[0], '6.63e-34*1e14', true);
expect(planck, steps[1], '6.63e-20', true);

console.log('step checker ok');
