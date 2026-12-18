// Add ten multiple-choice problems to every exercise pack.
// Every correct line is a sentence already written for that experiment
// (principle, formula, what to watch, a control, or an existing answer).
// The other three lines are real statements from other experiments.
// When an experiment has fewer than ten of its own lines, the rest ask
// which statement does not belong.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'exercises');
const lang = JSON.parse(fs.readFileSync(path.join(root, 'lang', 'en.json'), 'utf8'));
const modules = lang.modules || {};

const STOP = {
  which: 1, their: 1, there: 1, about: 1, other: 1, these: 1, those: 1,
  experiment: 1, statement: 1, principle: 1, student: 1, should: 1, watch: 1,
  relation: 1, formula: 1, description: 1, control: 1, change: 1, using: 1,
  where: 1, while: 1, after: 1, before: 1, every: 1, being: 1, through: 1,
};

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

function clean(text) {
  let s = String(text || '').replace(/\s+/g, ' ').trim();
  s = s.replace(/\\(?:quad|qquad|cdot|times|left|right|displaystyle)\b/g, ' ');
  s = s.replace(/\\(?:dfrac|frac|tfrac)\s*\{([^{}]+)\}\{([^{}]+)\}/g, '($1)/($2)');
  s = s.replace(/\\(?:text|mathrm|mathbf|operatorname)\s*\{([^{}]+)\}/g, '$1');
  s = s.replace(/_\{([^{}]+)\}/g, '_$1').replace(/\^\{([^{}]+)\}/g, '^$1');
  s = s.replace(/[{}]/g, '');
  s = s.replace(/\\[a-zA-Z]+/g, ' ');
  return s.replace(/\s+/g, ' ').trim();
}

function clip(text, n) {
  const s = clean(text);
  if (s.length <= n) return s;
  const cut = s.slice(0, n);
  const sp = cut.lastIndexOf(' ');
  return (sp > 50 ? cut.slice(0, sp) : cut).replace(/[,:;.\s]+$/, '') + '…';
}

function norm(text) {
  return clean(text).toLowerCase();
}

function tokens(text) {
  return norm(text).split(/[^a-z0-9]+/).filter(function (w) {
    return w.length > 5 && !STOP[w];
  });
}

function shares(a, b, min) {
  const A = tokens(a);
  const B = {};
  const right = tokens(b);
  for (let i = 0; i < right.length; i++) B[right[i]] = true;
  let n = 0;
  for (let i = 0; i < A.length; i++) if (B[A[i]]) n += 1;
  return n >= min;
}

function sameChoice(a, b) {
  const x = norm(a);
  const y = norm(b);
  return !x || !y || x === y;
}

const BOILER = /^(identify each symbol|ask which quantity|start from the physical picture|change one control|when an ai panel|open exercises)/i;

function sentences(text) {
  return clean(text).split(/(?<=[.!?])\s+/).map(function (s) { return s.trim(); }).filter(function (s) {
    return s.length >= 28 && !BOILER.test(s);
  });
}

function addFact(bag, seen, kind, text, label) {
  const full = clean(text);
  if (full.length < 28 || BOILER.test(full)) return;
  if (full.indexOf('\\') !== -1) return;
  const shown = clip(full, 180);
  if (shown.length < 28 || shown.indexOf('\\') !== -1) return;
  const key = norm(shown);
  if (seen[key]) return;
  seen[key] = true;
  bag.push({ kind: kind, text: shown, full: full, key: key, label: clean(label || '') });
}

function factsFor(id, pack) {
  const mod = modules[id] || {};
  const p = mod.principle || {};
  const bag = [];
  const seen = {};
  sentences(p.desc).forEach(function (s) { addFact(bag, seen, 'principle', s); });
  if (p.equation) {
    String(p.equation).split(/\n|;;/).forEach(function (part) { addFact(bag, seen, 'equation', part); });
  }
  sentences(p.observe).forEach(function (s) { addFact(bag, seen, 'observe', s); });
  sentences(mod.desc).forEach(function (s) { addFact(bag, seen, 'desc', s); });
  if (p.goal) sentences(p.goal).forEach(function (s) { addFact(bag, seen, 'goal', s); });
  if (p.steps) {
    String(p.steps).split('\n').forEach(function (line) { addFact(bag, seen, 'step', line); });
  }
  const controls = mod.controls || {};
  Object.keys(controls).forEach(function (key) {
    if (!/Help$/.test(key)) return;
    const label = controls[key.replace(/Help$/, '')] || '';
    addFact(bag, seen, 'help', controls[key], label);
  });
  if (mod.ai && mod.ai.how) {
    sentences(mod.ai.how).slice(0, 2).forEach(function (s) { addFact(bag, seen, 'ai', s); });
  }
  const tips = mod.tips || {};
  Object.keys(tips).forEach(function (key) {
    const tip = tips[key];
    if (tip && tip.desc) addFact(bag, seen, 'tip', tip.desc);
  });
  const problems = (pack && pack.problems) || [];
  for (let i = 0; i < problems.length; i++) {
    const problem = problems[i];
    if (problem && /^q-x\d+$/.test(problem.id)) continue;
    if (problem && problem.type === 'selection' && problem.choices) {
      addFact(bag, seen, 'law', problem.choices[problem.answer]);
      addFact(bag, seen, 'law', problem.explain);
    } else if (problem && problem.explain) {
      addFact(bag, seen, 'law', problem.explain);
    }
  }
  return bag;
}

const KIND_ORDER = ['principle', 'equation', 'observe', 'help', 'law', 'desc', 'goal', 'ai', 'tip', 'step'];

function pickFacts(facts, n) {
  const buckets = {};
  for (let i = 0; i < facts.length; i++) {
    const kind = facts[i].kind;
    if (!buckets[kind]) buckets[kind] = [];
    buckets[kind].push(facts[i]);
  }
  const picked = [];
  let guard = 0;
  while (picked.length < n && guard < 40) {
    let grew = false;
    for (let k = 0; k < KIND_ORDER.length; k++) {
      const bucket = buckets[KIND_ORDER[k]];
      if (!bucket || !bucket.length) continue;
      picked.push(bucket.shift());
      grew = true;
      if (picked.length >= n) break;
    }
    if (!grew) break;
    guard += 1;
  }
  return picked;
}

const STEMS = {
  principle: [
    'Which statement is part of the principle of {title}?',
    'Which claim does the principle of {title} make?',
    'Which of these does the principle of {title} require?',
  ],
  equation: [
    'Which relation belongs to {title}?',
    'Which formula is the one {title} uses?',
  ],
  observe: [
    'What should you watch in {title}?',
    'Which observation belongs in the lab {title}?',
  ],
  desc: [
    'Which description matches {title}?',
    'Which picture fits {title}?',
    'A student opens {title}. Which description is that lab?',
  ],
  help: [
    'In {title}, what does “{label}” change?',
  ],
  goal: [
    'Which is the lab goal of {title}?',
  ],
  step: [
    'Which step belongs to {title}?',
  ],
  ai: [
    'How does {title} use the measured law?',
  ],
  tip: [
    'Which detail is true in {title}?',
  ],
  law: [
    'Which statement does {title} actually require?',
    'Which full statement fits {title}?',
    'Which of these is the law used in {title}?',
  ],
  outsider: [
    'Which statement does not belong to {title}?',
    'Which of these is about a different experiment, not {title}?',
    'Which line is out of place for {title}?',
    'Which claim is not part of {title}?',
  ],
};

const stemUse = {};

function stemFor(kind, title, label) {
  const list = STEMS[kind] || STEMS.law;
  const key = kind + '|' + title;
  const n = stemUse[key] || 0;
  stemUse[key] = n + 1;
  return list[n % list.length].replace('{title}', title).replace('{label}', label || 'this control');
}

function shuffle(list, rng) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const swap = list[i];
    list[i] = list[j];
    list[j] = swap;
  }
  return list;
}

function titleFor(id, pack) {
  const mod = modules[id] || {};
  if (mod.title) return clean(mod.title);
  return clean(String(pack.title || id).replace(/\s+—\s+Exercises$/, ''));
}

const files = fs.readdirSync(dir).filter(function (f) { return f.endsWith('.json'); });
const packs = {};
const catalog = [];
for (let i = 0; i < files.length; i++) {
  const id = files[i].replace(/\.json$/, '');
  const pack = JSON.parse(fs.readFileSync(path.join(dir, files[i]), 'utf8'));
  pack.problems = (pack.problems || []).filter(function (p) { return !p || !/^q-x\d+$/.test(p.id); });
  packs[id] = pack;
  const facts = factsFor(id, pack);
  for (let j = 0; j < facts.length; j++) {
    const toks = tokens(facts[j].text);
    const tokSet = {};
    for (let t = 0; t < toks.length; t++) tokSet[toks[t]] = true;
    catalog.push({
      moduleId: id,
      kind: facts[j].kind,
      text: facts[j].text,
      full: facts[j].full,
      key: facts[j].key,
      label: facts[j].label,
      tokSet: tokSet,
    });
  }
}

const byModule = {};
for (let i = 0; i < catalog.length; i++) {
  const id = catalog[i].moduleId;
  if (!byModule[id]) byModule[id] = [];
  byModule[id].push(catalog[i]);
}

function blocksLocal(id, item) {
  const own = byModule[id] || [];
  for (let i = 0; i < own.length; i++) {
    if (own[i].key === item.key) return true;
  }
  return false;
}

function conflictsLocal(id, item) {
  const own = byModule[id] || [];
  const keys = Object.keys(item.tokSet || {});
  for (let i = 0; i < own.length; i++) {
    if (own[i].key === item.key) return true;
    let n = 0;
    for (let k = 0; k < keys.length; k++) if (own[i].tokSet[keys[k]]) n += 1;
    if (n >= 3) return true;
  }
  return false;
}

function takeDistinct(cands, correctKey, rng, n) {
  const order = shuffle(cands.slice(), rng);
  const out = [];
  const seen = {};
  for (let i = 0; i < order.length && out.length < n; i++) {
    const key = order[i].key;
    if (key === correctKey || seen[key]) continue;
    seen[key] = true;
    out.push(order[i].text);
  }
  return out;
}

let written = 0;
let outsiders = 0;
for (let f = 0; f < files.length; f++) {
  const id = files[f].replace(/\.json$/, '');
  const pack = packs[id];
  const title = titleFor(id, pack);
  const own = catalog.filter(function (item) { return item.moduleId === id; });
  const picked = pickFacts(own, 10);
  const questions = [];
  for (let i = 0; i < picked.length; i++) {
    const fact = picked[i];
    const rng = mulberry32(hash(id + ':direct:' + fact.key));
    const same = catalog.filter(function (item) {
      return item.moduleId !== id && item.kind === fact.kind && !blocksLocal(id, item);
    });
    const any = catalog.filter(function (item) {
      return item.moduleId !== id && !blocksLocal(id, item);
    });
    const pool = same.length >= 3 ? same : same.concat(any);
    const wrong = takeDistinct(pool, fact.key, rng, 3);
    if (wrong.length < 3) continue;
    const choices = shuffle([fact.text].concat(wrong), rng);
    let answer = choices.indexOf(fact.text);
    if (answer === 0) {
      const swap = choices[0];
      choices[0] = choices[1];
      choices[1] = swap;
      answer = 1;
    }
    questions.push({
      id: 'q-x' + (questions.length + 1),
      type: 'selection',
      prompt: stemFor(fact.kind, title, fact.label),
      choices: choices,
      answer: answer,
      explain: fact.full,
    });
  }
  const need = 10 - questions.length;
  const foreign = catalog.filter(function (item) {
    return item.moduleId !== id && !conflictsLocal(id, item);
  });
  for (let i = 0; i < need; i++) {
    const rng = mulberry32(hash(id + ':out:' + i + ':' + title));
    const correctPool = shuffle(foreign.slice(), rng);
    let correct = '';
    for (let c = 0; c < correctPool.length; c++) {
      const text = correctPool[c].text;
      let used = false;
      for (let q = 0; q < questions.length; q++) {
        if (questions[q].choices && questions[q].choices[questions[q].answer] === text) used = true;
      }
      if (!used) { correct = text; break; }
    }
    if (!correct) break;
    const local = shuffle(own.slice(), rng);
    const wrong = [];
    for (let w = 0; w < local.length && wrong.length < 3; w++) {
      if (sameChoice(local[w].text, correct)) continue;
      let dup = false;
      for (let j = 0; j < wrong.length; j++) if (sameChoice(wrong[j], local[w].text)) dup = true;
      if (!dup) wrong.push(local[w].text);
    }
    if (wrong.length < 3) break;
    const choices = shuffle([correct].concat(wrong), rng);
    let answer = choices.indexOf(correct);
    if (answer === 0) {
      const swap = choices[0];
      choices[0] = choices[1];
      choices[1] = swap;
      answer = 1;
    }
    questions.push({
      id: 'q-x' + (questions.length + 1),
      type: 'selection',
      hard: true,
      prompt: stemFor('outsider', title, ''),
      choices: choices,
      answer: answer,
      explain: 'That statement is not the law of ' + title + '.',
    });
    outsiders += 1;
  }
  if (questions.length < 10) {
    throw new Error(id + ' only produced ' + questions.length);
  }
  pack.problems = pack.problems.concat(questions.slice(0, 10));
  pack.extraSet = 'ten-v1';
  const out = {
    moduleId: pack.moduleId || id,
    title: pack.title,
    problems: pack.problems,
    choiceOrder: pack.choiceOrder || 'shuffled-v1',
    extraSet: 'ten-v1',
  };
  fs.writeFileSync(path.join(dir, files[f]), JSON.stringify(out, null, 2) + '\n');
  written += 1;
}

console.log('added 10 problems to ' + written + ' experiments, outsider questions ' + outsiders);
