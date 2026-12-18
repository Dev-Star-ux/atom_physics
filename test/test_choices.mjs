import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { withShuffledChoices } from '../src/choiceOrder.js';
import { takeQuiz } from '../src/examBuild.js';
import { buildExamHtml, examScript } from '../src/examHtml.js';

const problem = {
  id: 'q1',
  type: 'selection',
  prompt: 'Which quantity is E/B?',
  choices: ['speed', 'charge', 'mass', 'energy'],
  answer: 0,
  explain: 'eE = evB so v = E/B',
};

let first = 0;
for (let i = 0; i < 80; i++) {
  const copy = withShuffledChoices(problem);
  if (copy.choices[copy.answer] !== 'speed') throw new Error('shuffle moved the correct text');
  if (copy.answer === 0) first += 1;
}
if (first === 80) throw new Error('correct choice stayed first on every shuffle');
if (first === 0) throw new Error('correct choice never landed first');

const labs = [
  { id: 'a', title: 'A', problems: [{ id: 'a1', type: 'blank', prompt: 'A one', accept: ['x'] }, { id: 'a2', type: 'blank', prompt: 'A two', accept: ['y'] }] },
  { id: 'b', title: 'B', problems: [{ id: 'b1', type: 'blank', prompt: 'B one', accept: ['x'] }, { id: 'b2', type: 'blank', prompt: 'B two', accept: ['y'] }] },
  { id: 'c', title: 'C', problems: [{ id: 'c1', type: 'blank', prompt: 'C one', accept: ['x'] }, { id: 'c2', type: 'blank', prompt: 'C two', accept: ['y'] }] },
];
const paper = takeQuiz(labs, 4, function () { return 0.3; });
if (paper.length !== 4) throw new Error('count ' + paper.length);
const ids = {};
for (let i = 0; i < paper.length; i++) ids[paper[i].moduleId] = true;
if (Object.keys(ids).length < 2) throw new Error('one lab filled the paper');

const payload = [{
  moduleId: 'bohr',
  title: 'Bohr',
  type: 'selection',
  prompt: 'Angular momentum',
  choices: ['L = nħ', 'L = 0'],
  answer: 1,
  hard: true,
}];
const js = examScript(payload);
const html = buildExamHtml('blob:exam');
if (html.indexOf('id="home"') === -1) throw new Error('exam page has no back button');
if (js.indexOf('stopClock') === -1) throw new Error('exam clock does not stop');
if (html.indexOf('<script>') !== -1) throw new Error('exam page still has an inline script');
if (html.indexOf('src="blob:exam"') === -1) throw new Error('exam script src missing');
if (js.indexOf('fetch(') !== -1) throw new Error('exam page fetches');
if (js.indexOf('Angular momentum') === -1) throw new Error('prompt missing');
if (js.indexOf('elapsed') === -1) throw new Error('timer missing');
new Function(js);

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'exercises');
const sample = JSON.parse(fs.readFileSync(path.join(dir, 'bohr.json'), 'utf8'));
const selections = (sample.problems || []).filter(function (p) { return p.type === 'selection'; });
if (!selections.some(function (p) { return p.answer !== 0; })) throw new Error('bohr still keys every answer at 0');
if (!selections.some(function (p) { return p.id === 'q-hard'; })) throw new Error('bohr has no harder question');

const packs = fs.readdirSync(dir).filter(function (name) { return name.endsWith('.json'); });
for (let i = 0; i < packs.length; i++) {
  const pack = JSON.parse(fs.readFileSync(path.join(dir, packs[i]), 'utf8'));
  const extra = (pack.problems || []).filter(function (p) { return p && /^q-x\d+$/.test(p.id); });
  if (extra.length !== 10) throw new Error(packs[i] + ' has ' + extra.length + ' added problems');
  for (let j = 0; j < extra.length; j++) {
    const q = extra[j];
    if (q.type !== 'selection' || !q.choices || q.choices.length !== 4) throw new Error(packs[i] + ' ' + q.id + ' shape');
    if (q.answer === 0 || q.choices[q.answer] == null) throw new Error(packs[i] + ' ' + q.id + ' answer slot');
    if (q.prompt.indexOf('?') === -1) throw new Error(packs[i] + ' ' + q.id + ' prompt');
  }
}

console.log('choices ok first-slot', first, 'of 80');
