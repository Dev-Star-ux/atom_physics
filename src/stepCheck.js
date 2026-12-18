// Step checker for calculation problems.
// Step 1 is the working (the law). Step 2 is the value.
// A bare final number on step 1 is rejected, so the answer stays hidden
// until the student asks for it.

function norm(s) {
  return String(s || '')
    .replace(/[⁻⁻]/g, '-')
    .replace(/[−–—]/g, '-')
    .replace(/[×·∙]/g, '*')
    .replace(/⁰/g, '0').replace(/¹/g, '1').replace(/²/g, '2').replace(/³/g, '3')
    .replace(/⁴/g, '4').replace(/⁵/g, '5').replace(/⁶/g, '6').replace(/⁷/g, '7')
    .replace(/⁸/g, '8').replace(/⁹/g, '9')
    .replace(/\s+/g, '')
    .toLowerCase();
}

function nearlyEqual(a, b, tol) {
  const t = tol != null ? tol : Math.max(1e-9, Math.abs(b) * 0.02);
  return Math.abs(Number(a) - Number(b)) <= t;
}

function letterKey(s) {
  return norm(s).replace(/[^a-zφλν]/g, '').replace(/φ/g, 'phi').replace(/λ/g, 'lambda').replace(/ν/g, 'nu');
}

function exprsFromExplain(explain) {
  const parts = String(explain || '').split('=');
  const out = [];
  const last = Math.max(0, parts.length - 1);
  for (let i = 0; i < last; i++) {
    const piece = parts[i].replace(/[^0-9a-zφλν.+\-*/^()×−]/gi, '');
    const n = norm(piece);
    if (!n || n.length < 2) continue;
    if (/[a-zφλν]/.test(n) || /[+\-*/^]/.test(n.replace(/^[+\-]/, ''))) out.push(n);
  }
  return out;
}

function hasOperator(s) {
  const stripped = norm(s).replace(/e[+\-]?\d+/g, '');
  return /[+\-*/^]/.test(stripped.replace(/^[+\-]/, ''));
}

function evalWork(raw) {
  const s = norm(raw);
  if (!s) return null;
  if (/[^0-9e+\-*/^().]/.test(s)) return null;
  try {
    return parseExpr(s);
  } catch (e) {
    return null;
  }
}

function parseExpr(s) {
  let i = 0;
  function peek() { return s[i]; }
  function parseAdd() {
    let v = parseMul();
    while (peek() === '+' || peek() === '-') {
      const op = s[i++];
      const r = parseMul();
      v = op === '+' ? v + r : v - r;
    }
    return v;
  }
  function parseMul() {
    let v = parsePow();
    while (peek() === '*' || peek() === '/') {
      const op = s[i++];
      const r = parsePow();
      v = op === '*' ? v * r : v / r;
    }
    return v;
  }
  function parsePow() {
    let v = parseUnary();
    if (peek() === '^') {
      i++;
      const r = parseUnary();
      v = Math.pow(v, r);
    }
    return v;
  }
  function parseUnary() {
    if (peek() === '+') { i++; return parseUnary(); }
    if (peek() === '-') { i++; return -parseUnary(); }
    return parsePrimary();
  }
  function parsePrimary() {
    if (peek() === '(') {
      i++;
      const v = parseAdd();
      if (peek() !== ')') throw new Error('paren');
      i++;
      return v;
    }
    const start = i;
    if (peek() === '.') i++;
    if (!/[0-9]/.test(peek() || '')) throw new Error('num');
    while (/[0-9]/.test(peek() || '')) i++;
    if (peek() === '.') {
      i++;
      while (/[0-9]/.test(peek() || '')) i++;
    }
    if (peek() === 'e') {
      i++;
      if (peek() === '+' || peek() === '-') i++;
      if (!/[0-9]/.test(peek() || '')) throw new Error('exp');
      while (/[0-9]/.test(peek() || '')) i++;
    }
    const n = Number(s.slice(start, i));
    if (!isFinite(n)) throw new Error('nan');
    return n;
  }
  const v = parseAdd();
  if (i !== s.length) throw new Error('tail');
  return v;
}

export function stepsFor(problem) {
  if (!problem || problem.type !== 'calculation') return [];
  return [
    { id: 'law', name: 'Use the law', kind: 'work' },
    { id: 'value', name: 'Compute the value', kind: 'number' },
  ];
}

export function checkStep(problem, step, raw) {
  if (!problem || !step) return { ok: false, reason: 'empty' };
  const text = String(raw == null ? '' : raw).trim();
  if (!text) return { ok: false, reason: 'empty' };
  if (step.kind === 'number') {
    const val = parseFloat(text.replace(/,/g, ''));
    if (isNaN(val)) return { ok: false, reason: 'empty' };
    return { ok: nearlyEqual(val, Number(problem.answer), problem.tolerance), reason: 'value' };
  }
  const asNum = parseFloat(text.replace(/,/g, ''));
  const bare = text !== '' && !hasOperator(text) && isFinite(asNum)
    && nearlyEqual(asNum, Number(problem.answer), problem.tolerance);
  if (bare) return { ok: false, reason: 'early' };
  const value = evalWork(text);
  if (value != null && hasOperator(text) && nearlyEqual(value, Number(problem.answer), problem.tolerance)) {
    return { ok: true, reason: 'value' };
  }
  const studentLetters = letterKey(text);
  const exprs = exprsFromExplain(problem.explain);
  for (let i = 0; i < exprs.length; i++) {
    const exp = exprs[i];
    if (norm(text) === exp) return { ok: true, reason: 'expr' };
    const expLetters = letterKey(exp);
    if (expLetters.length >= 2 && studentLetters === expLetters) return { ok: true, reason: 'expr' };
  }
  return { ok: false, reason: 'break' };
}
