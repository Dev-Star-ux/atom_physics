/** Offline LaTeX via KaTeX (bundled; CSS/fonts from /vendor/katex/). */
import katex from 'katex';

/** True if string should be rendered as math (not plain prose). */
export function looksLikeLatex(s) {
  if (!s || typeof s !== 'string') return false;
  const t = s.trim();
  if (!t) return false;
  if (/^\$\$[\s\S]*\$\$$/.test(t)) return true;
  if (/^\$[^$]+\$/.test(t)) return true;
  if (/^\\\([\s\S]*\\\)$/.test(t)) return true;
  if (/^\\\[[\s\S]*\\\]$/.test(t)) return true;
  // Raw TeX commands / math markup common in this app
  if (/\\[a-zA-Z]+/.test(t)) return true;
  if (/[_^]\{/.test(t)) return true;
  if (/[_^]/.test(t) && /[=+\-]/.test(t)) return true;
  // Compact physics identities: E = hf, v = E/B, …
  if (/^[A-Za-z0-9\\{}^_+\-./\\s,;:()]+$/.test(t) && /=/.test(t) && t.length < 120) return true;
  if (/[=+\-*/<>≤≥≈∝]/.test(t) && /[₀₁₂₃₄₅₆₇₈₉ⁿₘₐₑᵢₒᵤ]|_|\^|\\/.test(t)) return true;
  return false;
}

function stripDelimiters(tex) {
  let t = String(tex).trim();
  if (/^\$\$[\s\S]*\$\$$/.test(t)) return { tex: t.slice(2, -2).trim(), display: true };
  if (/^\\\[[\s\S]*\\\]$/.test(t)) return { tex: t.slice(2, -2).trim(), display: true };
  if (/^\$[^$]*\$$/.test(t)) return { tex: t.slice(1, -1).trim(), display: false };
  if (/^\\\([\s\S]*\\\)$/.test(t)) return { tex: t.slice(2, -2).trim(), display: false };
  return { tex: t, display: true };
}

/**
 * Render LaTeX into an element. Falls back to plain text if not math-like or on error.
 * @returns {boolean} whether KaTeX rendered successfully
 */
export function renderLatex(el, tex, opts) {
  if (!el) return false;
  const options = opts || {};
  const raw = tex == null ? '' : String(tex);
  if (!raw.trim()) {
    el.textContent = '';
    return false;
  }
  if (!options.force && !looksLikeLatex(raw)) {
    el.textContent = raw;
    el.classList.add('eq-plain');
    return false;
  }
  const parsed = stripDelimiters(raw);
  try {
    katex.render(parsed.tex, el, {
      throwOnError: false,
      displayMode: options.display != null ? !!options.display : parsed.display,
      strict: 'ignore',
      trust: false,
      output: 'html',
    });
    if (el.querySelector && el.querySelector('.katex-error')) {
      el.textContent = raw;
      el.classList.add('eq-plain');
      return false;
    }
    el.classList.remove('eq-plain');
    el.classList.add('eq-latex');
    return true;
  } catch (e) {
    el.textContent = raw;
    el.classList.add('eq-plain');
    return false;
  }
}

const SUB = {
  '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9',
  'ₙ': 'n', 'ₘ': 'm', 'ₐ': 'a', 'ₑ': 'e', 'ᵢ': 'i', 'ₒ': 'o', 'ᵤ': 'u', 'ₚ': 'p', 'ᵣ': 'r', 'ₛ': 's',
  'ₜ': 't', 'ₓ': 'x', 'ₕ': 'h', 'ₖ': 'k', 'ₗ': 'l', 'ⱼ': 'j', 'ᵥ': 'v',
};
const SUP = {
  '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
  'ⁿ': 'n', '⁺': '+', '⁻': '-',
};
const SYMBOL = {
  'α': '\\alpha', 'β': '\\beta', 'γ': '\\gamma', 'δ': '\\delta', 'ε': '\\varepsilon', 'ζ': '\\zeta',
  'η': '\\eta', 'θ': '\\theta', 'ι': '\\iota', 'κ': '\\kappa', 'λ': '\\lambda', 'μ': '\\mu',
  'ν': '\\nu', 'ξ': '\\xi', 'π': '\\pi', 'ρ': '\\rho', 'σ': '\\sigma', 'τ': '\\tau',
  'υ': '\\upsilon', 'φ': '\\phi', 'ϕ': '\\varphi', 'χ': '\\chi', 'ψ': '\\psi', 'ω': '\\omega',
  'Γ': '\\Gamma', 'Δ': '\\Delta', 'Θ': '\\Theta', 'Λ': '\\Lambda', 'Ξ': '\\Xi', 'Π': '\\Pi',
  'Σ': '\\Sigma', 'Φ': '\\Phi', 'Ψ': '\\Psi', 'Ω': '\\Omega',
  'ℏ': '\\hbar', 'ħ': '\\hbar', 'ℓ': '\\ell', '∇': '\\nabla', '∂': '\\partial', '∞': '\\infty',
  '½': '\\frac{1}{2}', '⅓': '\\frac{1}{3}', '¼': '\\frac{1}{4}', '¾': '\\frac{3}{4}',
  '∝': '\\propto', '≤': '\\le', '≥': '\\ge', '≈': '\\approx', '≠': '\\neq', '±': '\\pm',
  '×': '\\times', '·': '\\cdot', '∙': '\\cdot', '−': '-',
  '⟨': '\\langle', '⟩': '\\rangle', '∫': '\\int', '∑': '\\sum',
};

function replaceSqrt(s) {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '√' && s[i + 1] === '(') {
      let depth = 0;
      let j = i + 1;
      for (; j < s.length; j++) {
        if (s[j] === '(') depth += 1;
        else if (s[j] === ')') {
          depth -= 1;
          if (depth === 0) { j += 1; break; }
        }
      }
      out += '\\sqrt{' + s.slice(i + 2, j - 1) + '}';
      i = j - 1;
    } else if (s[i] === '√') {
      let j = i + 1;
      while (j < s.length && /[A-Za-z0-9]/.test(s[j])) j += 1;
      out += '\\sqrt{' + s.slice(i + 1, j) + '}';
      i = j - 1;
    } else {
      out += s[i];
    }
  }
  return out;
}

/** Turn unicode physics notation into LaTeX. Existing TeX commands are left in place. */
export function unicodeToTex(input) {
  let s = replaceSqrt(String(input || ''));
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '\\') {
      let j = i + 1;
      while (j < s.length && /[a-zA-Z]/.test(s[j])) j++;
      out += s.slice(i, j);
      i = j - 1;
      continue;
    }
    if (SUB[c]) { out += '_{' + SUB[c] + '}'; continue; }
    if (SUP[c]) { out += '^{' + SUP[c] + '}'; continue; }
    if (SYMBOL[c]) {
      const cmd = SYMBOL[c];
      out += cmd;
      if (cmd.charAt(0) === '\\' && /[A-Za-z]/.test(s[i + 1] || '')) out += ' ';
      continue;
    }
    out += c;
  }
  let prev = '';
  while (out !== prev) {
    prev = out;
    out = out.replace(/_\{([^{}]+)\}_\{([^{}]+)\}/g, '_{$1$2}');
    out = out.replace(/\^\{([^{}]+)\}\^\{([^{}]+)\}/g, '^{$1$2}');
  }
  return out.replace(/[ \t]{2,}/g, ' ').trim();
}

function isMark(s, i) {
  const c = s[i];
  if (c === '·' || c === '∙' || c === '−' || c === '–' || c === '—') return false;
  if (SYMBOL[c] || SUB[c] || SUP[c] || c === '√') return true;
  if (c === '\\' && /[a-zA-Z]/.test(s[i + 1] || '')) return true;
  if (c === '_' && s[i + 1] && s[i + 1] !== '_' && s[i + 1] !== '{') {
    let k = i + 1;
    while (/[A-Za-z0-9]/.test(s[k] || '')) k += 1;
    if (k - (i + 1) > 3) return false;
  }
  if ((c === '_' || c === '^') && s[i + 1] && s[i + 1] !== '_' && /[A-Za-z0-9{+\-]/.test(s[i + 1])) return true;
  return false;
}

function isOp(c) {
  return c === '=' || c === '+' || c === '-' || c === '/' || c === '*' || c === '(' || c === ')'
    || c === '{' || c === '}' || c === '.' || c === ',' || c === '·' || c === '∙' || c === '×'
    || c === '−' || c === '–' || c === '∝' || c === '≤' || c === '≥' || c === '≈';
}

function expandMark(s, i) {
  let a = i;
  let b = i + 1;
  if (s[i] === '_' || s[i] === '^') {
    if (s[i + 1] === '{') {
      let k = i + 2;
      while (k < s.length && s[k] !== '}') k += 1;
      b = Math.min(s.length, k + 1);
    } else {
      b = i + 1;
      while (b < s.length && /[A-Za-z0-9]/.test(s[b])) b += 1;
    }
  } else if (s[i] === '\\') {
    let k = i + 1;
    while (k < s.length && /[a-zA-Z]/.test(s[k])) k += 1;
    b = k;
  }
  while (a > 0) {
    const p = s[a - 1];
    if (/[A-Za-z0-9]/.test(p) || isOp(p) || SUB[p] || SUP[p] || SYMBOL[p] || p === '√' || p === '\\') a -= 1;
    else break;
  }
  while (b < s.length) {
    const c = s[b];
    if (c === '_' && s[b + 1] === '_') break;
    if (/[A-Za-z0-9]/.test(c) || isOp(c) || SUB[c] || SUP[c] || SYMBOL[c] || c === '√' || c === '\\' || c === '_' || c === '^') {
      b += 1;
      continue;
    }
    if (c === ' ' || c === '\t') {
      let k = b + 1;
      while (s[k] === ' ') k += 1;
      const n = s[k];
      if (!n) break;
      if (isOp(n) || /[0-9]/.test(n) || SYMBOL[n] || SUB[n] || SUP[n] || n === '√' || n === '\\' || isMark(s, k)) {
        b = k;
        continue;
      }
    }
    break;
  }
  while (a < b && /\s/.test(s[a])) a += 1;
  while (b > a) {
    const last = s[b - 1];
    if (last === '.' && /[0-9]/.test(s[b - 2] || '')) break;
    if (/[.,;:?!]/.test(last)) { b -= 1; continue; }
    break;
  }
  while (a < b && /\s/.test(s[b - 1])) b -= 1;
  return [a, b];
}

function wrapPlain(s) {
  const spans = [];
  for (let i = 0; i < s.length; i++) {
    if (!isMark(s, i)) continue;
    spans.push(expandMark(s, i));
  }
  if (!spans.length) return s;
  spans.sort(function (x, y) { return x[0] - y[0]; });
  const merged = [];
  for (let i = 0; i < spans.length; i++) {
    const sp = spans[i];
    if (!merged.length) { merged.push(sp); continue; }
    const prev = merged[merged.length - 1];
    const gap = s.slice(prev[1], sp[0]);
    if (sp[0] <= prev[1] || /^[\s=+\-−·∙×/]*$/.test(gap)) prev[1] = Math.max(prev[1], sp[1]);
    else merged.push(sp);
  }
  let out = '';
  let at = 0;
  for (let i = 0; i < merged.length; i++) {
    const sp = merged[i];
    out += s.slice(at, sp[0]);
    const chunk = s.slice(sp[0], sp[1]).trim();
    out += chunk ? '$' + unicodeToTex(chunk) + '$' : '';
    at = sp[1];
  }
  out += s.slice(at);
  return out;
}

function unwrapPlain(src) {
  return src.replace(/\$\$[\s\S]+?\$\$|\$([^$\n]+)\$/g, function (all, inner) {
    if (inner == null) return all;
    if (/\\|_|\^/.test(inner)) return all;
    return inner;
  });
}

/** Wrap math islands in $...$ so mixed sentences can be typeset. Idempotent. */
export function wrapMath(input) {
  const src = unwrapPlain(String(input || ''));
  const re = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
  let out = '';
  let last = 0;
  let m;
  while ((m = re.exec(src))) {
    out += wrapPlain(src.slice(last, m.index));
    if (m[1] != null) out += '$$' + unicodeToTex(m[1]) + '$$';
    else out += '$' + unicodeToTex(m[2]) + '$';
    last = m.index + m[0].length;
  }
  out += wrapPlain(src.slice(last));
  return out;
}

/** Split prose into text and math pieces. */
export function splitMath(input) {
  const prepared = wrapMath(input);
  const re = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
  const out = [];
  let last = 0;
  let m;
  while ((m = re.exec(prepared))) {
    if (m.index > last) out.push({ math: false, text: prepared.slice(last, m.index) });
    if (m[1] != null) out.push({ math: true, display: true, text: m[1] });
    else out.push({ math: true, display: false, text: m[2] });
    last = m.index + m[0].length;
  }
  if (last < prepared.length) out.push({ math: false, text: prepared.slice(last) });
  if (!out.length) out.push({ math: false, text: prepared });
  return out;
}

/** Fill an element with prose and KaTeX islands. */
export function fillMath(node, text) {
  if (!node) return;
  const raw = text == null ? '' : String(text);
  if (node.dataset) node.dataset.source = raw;
  const doc = node.ownerDocument || document;
  const parts = splitMath(raw);
  node.textContent = '';
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (!part.math) {
      node.appendChild(doc.createTextNode(part.text));
      continue;
    }
    const span = doc.createElement('span');
    span.className = 'eq-inline';
    renderLatex(span, part.text, { display: !!part.display, force: true });
    node.appendChild(span);
  }
}

/** Typeset .formula blocks and any $...$ already in a document (the learn iframe). */
export function typesetRoot(root) {
  if (!root || !root.querySelectorAll) return;
  const formulas = root.querySelectorAll('.formula');
  for (let i = 0; i < formulas.length; i++) {
    const el = formulas[i];
    const lines = String(el.textContent || '').split(/\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    el.textContent = '';
    const doc = root.createElement ? root : (root.ownerDocument || document);
    for (let j = 0; j < lines.length; j++) {
      const line = lines[j].replace(/^\$\$/, '').replace(/\$\$$/, '');
      const row = doc.createElement('div');
      renderLatex(row, unicodeToTex(line), { display: true, force: true });
      el.appendChild(row);
    }
  }
  const scope = root.body || root;
  const doc = scope.ownerDocument || root;
  if (!doc.createTreeWalker || !scope) return;
  const walker = doc.createTreeWalker(scope, 4, null);
  const texts = [];
  while (walker.nextNode()) texts.push(walker.currentNode);
  for (let i = 0; i < texts.length; i++) {
    const node = texts[i];
    const parent = node.parentElement;
    if (!parent || parent.closest('.formula, .katex, .eq-inline')) continue;
    const value = node.nodeValue || '';
    if (wrapMath(value) === value) continue;
    const span = doc.createElement('span');
    fillMath(span, value);
    parent.replaceChild(span, node);
  }
}

/** Create a block equation element with KaTeX (or plain fallback). */
export function equationEl(tex, className) {
  const box = document.createElement('div');
  box.className = className || 'equation';
  const converted = unicodeToTex(tex);
  box.dataset.source = converted;
  if (!looksLikeLatex(converted) && !/\\[a-zA-Z]/.test(converted)) {
    box.textContent = tex == null ? '' : String(tex);
    box.classList.add('eq-plain');
    return box;
  }
  renderLatex(box, converted, { display: true, force: true });
  return box;
}

/** Inline math span. */
export function inlineMath(tex) {
  const span = document.createElement('span');
  span.className = 'eq-inline';
  renderLatex(span, tex, { display: false, force: true });
  return span;
}
