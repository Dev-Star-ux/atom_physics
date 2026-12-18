// One-time content fix: selection answers were all choice 0, and each lab
// only had the short question. Shuffle the stored order and add one harder
// question that asks for the full statement of the law.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'exercises');

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(text) {
  let h = 2166136261;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shuffleChoices(problem, rng) {
  const order = problem.choices.map(function (_, i) { return i; });
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const swap = order[i];
    order[i] = order[j];
    order[j] = swap;
  }
  const choices = order.map(function (i) { return problem.choices[i]; });
  let answer = order.indexOf(problem.answer);
  if (answer === 0 && choices.length > 1) {
    const swap = choices[0];
    choices[0] = choices[1];
    choices[1] = swap;
    answer = 1;
  }
  problem.choices = choices;
  problem.answer = answer;
}

const files = fs.readdirSync(dir).filter(function (f) { return f.endsWith('.json'); });
let shuffled = 0;
let added = 0;
for (let f = 0; f < files.length; f++) {
  const file = path.join(dir, files[f]);
  const pack = JSON.parse(fs.readFileSync(file, 'utf8'));
  const problems = pack.problems || [];
  if (!pack.choiceOrder) {
    for (let i = 0; i < problems.length; i++) {
      const p = problems[i];
      if (p.type === 'selection' && p.choices && p.choices.length > 1) {
        shuffleChoices(p, mulberry32(hash(pack.moduleId + ':' + p.id)));
        shuffled += 1;
      }
    }
    pack.choiceOrder = 'shuffled-v1';
  }
  const hard = problems.find(function (p) { return p.id === 'q-hard'; });
  const source = problems.find(function (p) { return p.type === 'selection' && p.id !== 'q-hard' && p.choices; });
  if (hard && source) {
    let q = String(source.prompt || '').replace(/\s+/g, ' ').trim().replace(/[:=\s]+$/, '');
    if (!/[.?!]$/.test(q)) q += '.';
    hard.prompt = 'Harder follow-up. ' + q + ' Which statement is the one the law actually requires?';
  }
  if (!problems.some(function (p) { return p.id === 'q-hard'; })) {
    const sel = problems.find(function (p) { return p.type === 'selection' && p.choices; });
    if (sel) {
      const right = String(sel.explain || sel.choices[sel.answer] || '').replace(/\s+/g, ' ').trim().slice(0, 220);
      const wrongs = [];
      for (let i = 0; i < sel.choices.length; i++) {
        if (i === sel.answer) continue;
        wrongs.push(String(sel.choices[i]).replace(/\s+/g, ' ').trim());
      }
      while (wrongs.length < 3) wrongs.push('The numbers in the lab do not have to follow that law.');
      function statement(text) {
        return 'The law requires: ' + text;
      }
      problems.push({
        id: 'q-hard',
        type: 'selection',
        hard: true,
        prompt: 'Harder follow-up. ' + String(sel.prompt).replace(/[:=\s]+$/, '') + '. Which statement is the one the law actually requires?',
        choices: [
          statement(wrongs[0]),
          statement(right),
          statement(wrongs[1]),
          statement(wrongs[2]),
        ],
        answer: 1,
        explain: right,
      });
      shuffleChoices(problems[problems.length - 1], mulberry32(hash(pack.moduleId + ':q-hard')));
      added += 1;
    }
  }
  fs.writeFileSync(file, JSON.stringify(pack, null, 2) + '\n');
}
console.log('shuffled', shuffled, 'harder added', added);
