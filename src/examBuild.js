// Build one sitting from the experiments the student checked.
// Problems are taken round-robin so one lab cannot fill the whole paper,
// then each multiple-choice question is shuffled.
import { withShuffledChoices } from './choiceOrder.js';

function shuffle(list, rng) {
  const random = typeof rng === 'function' ? rng : Math.random;
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const swap = list[i];
    list[i] = list[j];
    list[j] = swap;
  }
  return list;
}

export function takeQuiz(labs, count, rng) {
  const n = Math.max(0, count | 0);
  const buckets = [];
  const source = labs || [];
  for (let i = 0; i < source.length; i++) {
    const lab = source[i];
    const problems = (lab.problems || []).filter(function (p) { return p && p.prompt; });
    if (!problems.length) continue;
    buckets.push({
      id: lab.id,
      title: lab.title || lab.id,
      problems: shuffle(problems.slice(), rng),
    });
  }
  shuffle(buckets, rng);
  const picked = [];
  let guard = 0;
  while (picked.length < n && guard < 10000) {
    let grew = false;
    for (let i = 0; i < buckets.length; i++) {
      const bucket = buckets[i];
      if (!bucket.problems.length) continue;
      const problem = withShuffledChoices(bucket.problems.shift(), rng);
      picked.push({ moduleId: bucket.id, title: bucket.title, problem: problem });
      grew = true;
      if (picked.length >= n) break;
    }
    if (!grew) break;
    guard += 1;
  }
  return shuffle(picked, rng);
}

export function quizPayload(items) {
  const out = [];
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const p = item.problem || {};
    out.push({
      moduleId: item.moduleId,
      title: item.title,
      type: p.type || 'blank',
      prompt: p.prompt || '',
      choices: p.choices || [],
      answer: p.answer,
      accept: p.accept || null,
      tolerance: p.tolerance != null ? p.tolerance : null,
      unit: p.unit || '',
      explain: p.explain || '',
      reason: p.reason || '',
      solution: p.solution || '',
      hard: !!p.hard,
    });
  }
  return out;
}
