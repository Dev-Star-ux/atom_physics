// Put formulas into LaTeX and add a reason plus a solution on every problem.
// Explain stays the short law line so the step checker can still read it.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import katex from 'katex';
import { unicodeToTex, wrapMath } from '../src/modules/common/latex.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const write = process.argv.indexOf('--write') !== -1;

function katexOk(tex) {
  try {
    katex.renderToString(tex, { throwOnError: true, displayMode: true, strict: 'ignore' });
    return '';
  } catch (e) {
    return String(e.message || e).split('\n')[0];
  }
}

function decode(s) {
  return String(s || '')
    .replace(/&#10;/g, '\n')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"');
}

function formulaTex(raw) {
  const text = decode(raw).replace(/\s+/g, ' ').trim();
  const body = text.replace(/^\$\$/, '').replace(/\$\$$/, '');
  return unicodeToTex(body);
}

let formulaFail = 0;
let formulaOk = 0;
const learnDir = path.join(root, 'learn');
const learnFiles = fs.readdirSync(learnDir).filter(function (f) { return f.endsWith('.html'); });
for (let i = 0; i < learnFiles.length; i++) {
  const file = path.join(learnDir, learnFiles[i]);
  let html = fs.readFileSync(file, 'utf8');
  let changed = false;
  html = html.replace(/<(div|span)\s+class="formula"([^>]*)>([\s\S]*?)<\/\1>/g, function (all, tag, attrs, inner) {
    const tex = formulaTex(inner.replace(/<[^>]+>/g, ''));
    if (!tex) return all;
    const err = katexOk(tex);
    if (err) {
      formulaFail += 1;
      if (formulaFail <= 12) console.log('formula', learnFiles[i], err, '::', tex.slice(0, 140));
      return all;
    }
    formulaOk += 1;
    const style = attrs.indexOf('style=') === -1 ? '' : attrs;
    changed = true;
    return '<' + tag + ' class="formula"' + style + '>$$' + tex + '$$</' + tag + '>';
  });
  if (write && changed) fs.writeFileSync(file, html);
}

const langPath = path.join(root, 'lang', 'en.json');
const lang = JSON.parse(fs.readFileSync(langPath, 'utf8'));
let eqOk = 0;
let eqFail = 0;
function walkEq(node) {
  if (!node || typeof node !== 'object') return;
  if (typeof node.equation === 'string' && node.equation.trim()) {
    const tex = unicodeToTex(node.equation);
    const err = katexOk(tex);
    if (err) {
      eqFail += 1;
      if (eqFail <= 12) console.log('eq', err, '::', tex.slice(0, 140));
    } else {
      eqOk += 1;
      node.equation = tex;
    }
  }
  const keys = Object.keys(node);
  for (let i = 0; i < keys.length; i++) {
    if (keys[i] === 'equation') continue;
    if (node[keys[i]] && typeof node[keys[i]] === 'object') walkEq(node[keys[i]]);
  }
}
walkEq(lang.modules || {});
if (write) fs.writeFileSync(langPath, JSON.stringify(lang, null, 2) + '\n');

function cleanPrompt(s) {
  return String(s || '').replace(/\s+/g, ' ').trim();
}

function follow(prompt, rest) {
  const t = cleanPrompt(prompt);
  const gap = /[.?!]$/.test(t) ? ' ' : '. ';
  return t + gap + rest;
}

function reasonFor(problem, title) {
  const prompt = cleanPrompt(problem.prompt);
  if (/does not belong|different experiment|out of place|not part of/i.test(prompt)) {
    return 'Three of these statements are facts of ' + title + '. One is taken from a different experiment. The task is to recognise the line that is not part of this law.';
  }
  if (/principle of/i.test(prompt)) {
    return 'The principle of ' + title + ' is easy to mix up with a nearby law. This asks which sentence is the one this experiment actually uses.';
  }
  if (/which relation|which formula/i.test(prompt)) {
    return 'Several relations are true in other experiments. This asks which formula is the one ' + title + ' uses, so the symbols have to match the law and not only look scientific.';
  }
  if (/what should you watch|which observation/i.test(prompt)) {
    return 'The point is what the laboratory is built to show. The other observations belong to different experiments.';
  }
  if (problem.type === 'calculation') {
    return prompt.replace(/\?$/, '') + '. Substitute the given values into the law and keep the sign and the unit, instead of guessing a plausible size.';
  }
  if (problem.type === 'blank') {
    return follow(prompt, 'The blank is the quantity the law is missing. Naming it shows which symbol plays that role.');
  }
  return follow(prompt, 'The other choices contradict this law or belong to a different experiment. Only one statement is the one ' + title + ' requires.');
}

function plainKey(s) {
  return String(s || '').toLowerCase().replace(/\$/g, '').replace(/\\[a-zA-Z]+/g, '').replace(/[^a-z0-9]+/g, '');
}

function sameIdea(a, b) {
  const x = plainKey(a);
  const y = plainKey(b);
  if (!x || !y) return false;
  const short = x.length < y.length ? x : y;
  const long = x.length < y.length ? y : x;
  if (short.length < 8) return false;
  return long.indexOf(short) !== -1;
}

function sentence(s) {
  const t = cleanPrompt(s).replace(/[.\s]+$/, '');
  return t ? t + '.' : '';
}

function solutionFor(problem) {
  const explain = cleanPrompt(problem.explain);
  let answer = '';
  if (problem.type === 'selection') answer = cleanPrompt((problem.choices || [])[problem.answer]);
  else answer = cleanPrompt(String(problem.answer)) + (problem.unit ? ' ' + cleanPrompt(problem.unit) : '');
  if (problem.type === 'calculation') {
    let body = 'Start from the law and substitute. ' + sentence(explain || ('The value is ' + answer));
    if (answer && explain.indexOf(String(problem.answer)) === -1) body += ' The value is ' + answer + '.';
    return body;
  }
  if (problem.type === 'blank') {
    return sentence('The missing piece is ' + answer) + (explain && !sameIdea(answer, explain) ? ' ' + sentence(explain) : (explain ? ' ' + sentence(explain) : ''));
  }
  if (/does not belong|different experiment|out of place|not part of/i.test(problem.prompt || '')) {
    return sentence('The statement that does not belong is: ' + answer) + (explain && !sameIdea(answer, explain) ? ' ' + sentence(explain) : '');
  }
  let text = sentence(/^the law requires/i.test(answer) ? answer : ('The required statement is: ' + answer));
  if (explain && !sameIdea(answer, explain)) text += ' ' + sentence(explain);
  return text;
}

const exDir = path.join(root, 'exercises');
const exFiles = fs.readdirSync(exDir).filter(function (f) { return f.endsWith('.json'); });
let problems = 0;
for (let i = 0; i < exFiles.length; i++) {
  const file = path.join(exDir, exFiles[i]);
  const pack = JSON.parse(fs.readFileSync(file, 'utf8'));
  const title = cleanPrompt(String(pack.title || pack.moduleId || '').replace(/\s+—\s+Exercises$/, '')) || pack.moduleId;
  const list = pack.problems || [];
  for (let j = 0; j < list.length; j++) {
    const p = list[j];
    if (!p) continue;
    if (p.prompt) p.prompt = wrapMath(p.prompt);
    if (p.choices) {
      for (let c = 0; c < p.choices.length; c++) p.choices[c] = wrapMath(p.choices[c]);
    }
    p.reason = wrapMath(reasonFor(p, title));
    p.solution = wrapMath(solutionFor(p));
    problems += 1;
  }
  if (write) fs.writeFileSync(file, JSON.stringify(pack, null, 2) + '\n');
}

console.log((write ? 'wrote' : 'checked') + ' formulas ok ' + formulaOk + ' fail ' + formulaFail + ' equations ok ' + eqOk + ' fail ' + eqFail + ' problems ' + problems);
