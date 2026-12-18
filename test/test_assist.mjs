// Study fit: a topic is scored against every experiment and grouped by category.
import { fitCategories, matchSentence } from '../src/assist/fit.js';

function doc(id, categoryId, category, title, principle) {
  return {
    id: id,
    categoryId: categoryId,
    category: category,
    title: title,
    icon: '•',
    parts: [
      { text: title, weight: 4 },
      { text: principle, weight: 3 },
    ],
  };
}

const docs = [
  doc('pauli_periodicity', 'nuclear', 'Nuclear physics', 'Pauli & Periodicity',
    'An orbital holds at most two electrons, and those two must have opposite spins. That is the Pauli principle. Hund rule and the periods of the table.'),
  doc('periodic_table', 'nuclear', 'Nuclear physics', 'Periodic Table',
    'The elements arranged by atomic number. Columns repeat chemical behavior.'),
  doc('stern_gerlach', 'quantum', 'Quantum mechanics', 'Stern–Gerlach',
    'A silver beam splits into two spots. Electron spin has two orientations.'),
  doc('fine_structure', 'quantum', 'Quantum mechanics', 'Fine Structure',
    'Spin-orbit coupling splits lines. The Pauli exclusion principle limits which states exist.'),
  doc('photoelectric', 'thermal', 'Thermal radiation & spectra', 'Photoelectric Effect',
    'Electrons leave a metal only above a threshold frequency. The work function sets that frequency.'),
  doc('bohr', 'quantum', 'Quantum mechanics', 'Bohr Model',
    'Energy levels follow 1/n^2. The Rydberg formula gives the spectral lines.'),
  doc('lever', 'intro', 'Classical & early experiments', 'Simple Machines',
    'The principle of the lever: force times distance is constant.'),
];

const pauli = fitCategories(docs, 'Pauli principle');
if (!pauli.length) throw new Error('Pauli query returned no categories');
if (pauli[0].items[0].id !== 'pauli_periodicity') {
  throw new Error('Pauli principle should open Pauli & Periodicity first: ' + JSON.stringify(pauli));
}
if (pauli[0].name !== 'Nuclear physics') throw new Error('Pauli should sit in Nuclear physics');
const ids = [];
for (let i = 0; i < pauli.length; i++) {
  for (let j = 0; j < pauli[i].items.length; j++) ids.push(pauli[i].items[j].id);
}
if (ids.indexOf('photoelectric') >= 0 || ids.indexOf('lever') >= 0) {
  throw new Error('unrelated labs should not fit Pauli: ' + ids.join(','));
}
if (ids.indexOf('fine_structure') < 0) throw new Error('fine structure mentions Pauli and should appear');

const spoken = fitCategories(docs, 'I want to study the Pauli principle');
if (!spoken.length || spoken[0].items[0].id !== 'pauli_periodicity') {
  throw new Error('a full sentence should still fit Pauli first');
}

const light = fitCategories(docs, 'threshold frequency');
if (!light.length || light[0].items[0].id !== 'photoelectric') {
  throw new Error('threshold frequency should fit the photoelectric lab: ' + JSON.stringify(light));
}
if (light[0].name !== 'Thermal radiation & spectra') throw new Error('photoelectric category missing');

const levels = fitCategories(docs, '1/n^2');
if (!levels.length || levels[0].items[0].id !== 'bohr') {
  throw new Error('1/n^2 should fit the Bohr model');
}

const why = matchSentence(docs[0].parts[1].text, 'Pauli principle');
if (why.indexOf('Pauli principle') < 0) throw new Error('why-line should quote the Pauli sentence: ' + why);
if (matchSentence(docs[0].parts[1].text, 'zzzz').length) throw new Error('unrelated query should not quote a sentence');

if (fitCategories(docs, '').length) throw new Error('empty topic should show nothing');
if (fitCategories(docs, 'zzzznotaword').length) throw new Error('unknown topic should show nothing');

console.log('study fit ok', pauli.map(function (c) {
  return c.name + ' ' + c.fit + '% ' + c.items.map(function (it) { return it.id + ':' + it.fit; }).join(',');
}).join(' | '));
