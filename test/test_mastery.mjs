import { updatePL, applyOutcome, suggestNext, emptyMastery } from '../src/mastery.js';

const down = updatePL(0.4, false);
const up = updatePL(0.4, true);
if (!(down < 0.4)) throw new Error('a wrong answer should lower mastery, got ' + down);
if (!(up > 0.4)) throw new Error('a right answer should raise mastery, got ' + up);

let state = emptyMastery();
state = applyOutcome(state, 'photoelectric', false, 'threshold frequency');
state = applyOutcome(state, 'bohr', true, '1/n² energy levels');
const sug = suggestNext(state, ['bohr', 'photoelectric', 'planck']);
if (!sug || sug.id !== 'photoelectric') throw new Error('suggestion should be the shaky idea, got ' + JSON.stringify(sug));
if (sug.concept !== 'threshold frequency') throw new Error('concept was not kept');
const strong = suggestNext(state, ['bohr']);
if (strong) throw new Error('a strong idea should not be suggested');

console.log('mastery ok', 'photoelectric', state.modules.photoelectric.p.toFixed(2), 'bohr', state.modules.bohr.p.toFixed(2));
