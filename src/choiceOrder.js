// Selection answers were stored as choice 0 in every file. Shuffle a copy
// so the correct option is not always the first one the student sees.

export function withShuffledChoices(problem, rng) {
  if (!problem || problem.type !== 'selection' || !problem.choices || problem.choices.length < 2) {
    return problem;
  }
  const random = typeof rng === 'function' ? rng : Math.random;
  const order = [];
  for (let i = 0; i < problem.choices.length; i++) order.push(i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const swap = order[i];
    order[i] = order[j];
    order[j] = swap;
  }
  const choices = [];
  let answer = 0;
  for (let i = 0; i < order.length; i++) {
    choices.push(problem.choices[order[i]]);
    if (order[i] === problem.answer) answer = i;
  }
  const copy = {};
  const keys = Object.keys(problem);
  for (let k = 0; k < keys.length; k++) copy[keys[k]] = problem[keys[k]];
  copy.choices = choices;
  copy.answer = answer;
  return copy;
}
