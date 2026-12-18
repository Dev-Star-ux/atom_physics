// One-step-at-a-time form. The final number stays hidden until Show answer.
import { el } from './modules/common/ui.js';
import { fillMath } from './modules/common/latex.js';
import { stepsFor, checkStep } from './stepCheck.js';

export function mountStepChecker(parent, problem, t, opts) {
  const options = opts || {};
  const steps = stepsFor(problem);
  const box = el('div', 'step-check');
  const progress = el('div', 'step-progress');
  const name = el('div', 'step-name');
  const input = el('input', 'le-input step-input');
  input.type = 'text';
  const feedback = el('div', 'le-feedback');
  const answerBox = el('div', 'le-answer hidden');
  answerBox.appendChild(el('div', 'le-answer-label', t('exercises.answer')));
  const answerText = String(problem.answer) + (problem.unit ? ' ' + problem.unit : '');
  const answerVal = el('div', 'le-answer-val');
  fillMath(answerVal, answerText);
  answerBox.appendChild(answerVal);
  if (problem.reason) {
    const why = el('p', 'le-reason');
    why.appendChild(el('b', null, t('exercises.reason') + ' '));
    const text = el('span');
    fillMath(text, problem.reason);
    why.appendChild(text);
    answerBox.appendChild(why);
  }
  const solution = problem.solution || problem.explain;
  if (solution) {
    const how = el('p', 'le-solution');
    how.appendChild(el('b', null, t('exercises.solution') + ' '));
    const text = el('span');
    fillMath(text, solution);
    how.appendChild(text);
    answerBox.appendChild(how);
  }

  let index = 0;
  let finished = false;
  let revealed = false;
  let reportedWrong = false;
  const marked = {};

  function paint() {
    const step = steps[index];
    progress.textContent = t('steps.progress')
      .replace('{n}', String(index + 1))
      .replace('{total}', String(steps.length));
    name.textContent = step.name;
    input.value = '';
    input.placeholder = step.kind === 'number'
      ? (problem.unit ? problem.unit : t('exercises.calcPlaceholder'))
      : t('steps.workPlaceholder');
    feedback.textContent = '';
    feedback.className = 'le-feedback';
  }

  function finish(ok) {
    finished = true;
    if (options.onDone) options.onDone(!!ok);
  }

  function onCheck() {
    if (finished || revealed) return;
    const step = steps[index];
    const result = checkStep(problem, step, input.value);
    if (!result.ok) {
      const msg = result.reason === 'early' ? t('steps.early')
        : result.reason === 'empty' ? t('steps.needWork')
          : t('steps.breaks');
      feedback.textContent = msg.replace('{step}', step.name);
      feedback.className = 'le-feedback bad';
      if (!marked[step.id]) marked[step.id] = true;
      if (!reportedWrong) {
        reportedWrong = true;
        if (options.onStep) options.onStep(false, false);
      }
      return;
    }
    feedback.textContent = t('steps.holds').replace('{step}', step.name);
    feedback.className = 'le-feedback ok';
    if (index >= steps.length - 1) finish(true);
    else {
      index += 1;
      setTimeout(paint, 280);
    }
  }

  function onReveal() {
    revealed = true;
    answerBox.classList.remove('hidden');
    if (!finished && !reportedWrong && options.onStep) options.onStep(false, true);
    finished = true;
    if (options.onReveal) options.onReveal();
  }

  const row = el('div', 'le-actions');
  const check = el('button', 'le-btn', t('exercises.check'));
  check.type = 'button';
  check.onclick = onCheck;
  const reveal = el('button', 'le-btn secondary', t('exercises.showAnswer'));
  reveal.type = 'button';
  reveal.onclick = onReveal;
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); onCheck(); }
  });
  row.appendChild(check);
  row.appendChild(reveal);
  box.appendChild(progress);
  box.appendChild(name);
  box.appendChild(input);
  box.appendChild(row);
  box.appendChild(feedback);
  box.appendChild(answerBox);
  parent.appendChild(box);
  paint();
  return box;
}
