// Bayesian knowledge tracing, stored in this browser.
// Each selected experiment is one idea. A wrong answer lowers P(knows);
// a right answer raises it. The sidebar suggests the weakest idea.

const KEY = 'atomic.mastery.v1';
const P0 = 0.4;
const P_T = 0.12;
const P_G = 0.2;
const P_S = 0.1;

export const CONCEPTS = {
  photoelectric: 'threshold frequency',
  bohr: '1/n² energy levels',
  planck: 'E = hf',
  hydrogen_spectrum: 'Rydberg formula',
  compton: 'Compton shift',
  de_broglie: 'λ = h/p',
  radioactive_decay: 'half-life',
  frank_hertz: 'excitation energy',
  millikan: 'electron charge',
  rutherford: 'nuclear scattering',
};

export function updatePL(p, correct) {
  const prior = clamp(p == null ? P0 : p);
  const pred = correct
    ? (prior * (1 - P_S)) / (prior * (1 - P_S) + (1 - prior) * P_G)
    : (prior * P_S) / (prior * P_S + (1 - prior) * (1 - P_G));
  return clamp(pred + (1 - pred) * P_T);
}

export function emptyMastery() {
  return { modules: {} };
}

export function applyOutcome(state, moduleId, correct, concept) {
  const next = state && state.modules ? { modules: Object.assign({}, state.modules) } : emptyMastery();
  const prev = next.modules[moduleId] || { p: P0, seen: 0, correct: 0, wrong: 0, concept: concept || moduleId };
  const row = {
    p: updatePL(prev.p, !!correct),
    seen: (prev.seen || 0) + 1,
    correct: (prev.correct || 0) + (correct ? 1 : 0),
    wrong: (prev.wrong || 0) + (correct ? 0 : 1),
    concept: concept || prev.concept || moduleId,
    lastOk: !!correct,
  };
  next.modules[moduleId] = row;
  return next;
}

export function suggestNext(state, visibleIds) {
  const mods = (state && state.modules) || {};
  let best = null;
  const ids = visibleIds || [];
  for (let i = 0; i < ids.length; i++) {
    const id = ids[i];
    const row = mods[id];
    if (!row || !row.seen) continue;
    if (row.p >= 0.75) continue;
    if (!best || row.p < best.p) best = { id: id, p: row.p, concept: row.concept, wrong: row.wrong || 0 };
  }
  return best;
}

export function loadMastery() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyMastery();
    const data = JSON.parse(raw);
    if (!data || typeof data.modules !== 'object') return emptyMastery();
    return data;
  } catch (e) {
    return emptyMastery();
  }
}

export function saveMastery(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state || emptyMastery())); } catch (e) { /* private mode */ }
}

function clamp(n) {
  if (!isFinite(n)) return P0;
  if (n < 0.02) return 0.02;
  if (n > 0.98) return 0.98;
  return n;
}
