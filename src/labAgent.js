// Search agent. It moves a real slider on the open lab until a readout
// is close to a target. The student can watch that search, or race it.
import { el } from './modules/common/ui.js';
import { fillMath } from './modules/common/latex.js';
import { bindDrag } from './dragDialog.js';

export function chooseTarget(atMin, atMax, current) {
  if (atMin === atMax) return atMin;
  const far = Math.abs(current - atMin) >= Math.abs(current - atMax) ? atMin : atMax;
  return current + (far - current) * 0.65;
}

function normLabel(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
}

// A readout that only repeats the slider ("Plate voltage" next to the
// plate-voltage control) is the knob, not a result of the law.
export function isControlEcho(readout, slider) {
  const a = normLabel(readout);
  const b = normLabel(slider);
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.length >= 4 && b.length >= 4 && (a.indexOf(b) !== -1 || b.indexOf(a) !== -1)) return true;
  return false;
}

function pairFrom(p) {
  return {
    sliderIndex: p.sliderIndex,
    readoutIndex: p.readoutIndex,
    atMin: p.atMin,
    atMax: p.atMax,
    span: Math.abs(p.atMax - p.atMin),
    label: p.label || '',
    sliderLabel: p.sliderLabel || '',
    help: p.help || '',
    echo: isControlEcho(p.label, p.sliderLabel),
  };
}

export function bestPair(probes) {
  let best = null;
  for (let i = 0; i < probes.length; i++) {
    const next = pairFrom(probes[i]);
    if (!best || next.span > best.span) best = next;
  }
  if (!best || best.span <= 0) return null;
  return best;
}

// One choice per quantity the law actually changes. A slider that only
// reprints its own setting is kept only when the lab has no other number.
export function readoutChoices(probes) {
  const byLabel = {};
  for (let i = 0; i < (probes || []).length; i++) {
    const next = pairFrom(probes[i]);
    if (next.span <= 0 || !next.label) continue;
    const prev = byLabel[next.label];
    if (!prev || next.span > prev.span) byLabel[next.label] = next;
  }
  const list = [];
  const keys = Object.keys(byLabel);
  for (let i = 0; i < keys.length; i++) list.push(byLabel[keys[i]]);
  const derived = [];
  for (let i = 0; i < list.length; i++) if (!list[i].echo) derived.push(list[i]);
  const shown = derived.length ? derived : list;
  shown.sort(function (a, b) { return b.span - a.span; });
  return shown;
}

export function runSearch(min, max, step, read, target, tries) {
  const s = step > 0 ? step : (max - min) / 20;
  function clamp(v) {
    let n = Math.min(max, Math.max(min, v));
    n = Math.round((n - min) / s) * s + min;
    if (n < min) n = min;
    if (n > max) n = max;
    return n;
  }
  const path = [];
  let best = clamp(min);
  let bestErr = Infinity;
  function consider(v) {
    const c = clamp(v);
    const r = read(c);
    path.push(c);
    const err = Math.abs(r - target);
    if (err < bestErr) { bestErr = err; best = c; }
    return r;
  }
  const rLo = consider(min);
  const rHi = consider(max);
  if (rLo === rHi) return { path: path, best: best, error: bestErr, flat: true };
  const rising = rHi >= rLo;
  let lo = min;
  let hi = max;
  const n = tries || 8;
  for (let i = 0; i < n; i++) {
    const mid = clamp((lo + hi) / 2);
    if (Math.abs(mid - lo) < s * 0.5 && Math.abs(mid - hi) < s * 0.5) break;
    const r = consider(mid);
    if (rising) {
      if (r < target) lo = mid;
      else hi = mid;
    } else if (r > target) lo = mid;
    else hi = mid;
  }
  consider(best);
  return { path: path, best: best, error: bestErr, flat: false };
}

function parseNum(text) {
  const m = String(text || '').replace(/−/g, '-').match(/-?\d+(?:\.\d+)?(?:e[+\-]?\d+)?/i);
  if (!m) return null;
  const n = Number(m[0]);
  return isFinite(n) ? n : null;
}

export function createLabAgent(shell) {
  const ui = { pop: null, timer: 0, token: 0 };

  function t(key) { return shell.t(key); }

  function ranges() {
    if (!shell.content) return [];
    return Array.prototype.slice.call(shell.content.querySelectorAll('.panel input[type="range"]'));
  }

  function readCells() {
    if (!shell.content) return [];
    const rows = shell.content.querySelectorAll('.panel .info tr');
    const out = [];
    for (let i = 0; i < rows.length; i++) {
      if (rows[i].closest && rows[i].closest('.ai, .card.ai')) continue;
      const k = rows[i].querySelector('.k');
      const v = rows[i].querySelector('.v');
      if (!k || !v) continue;
      const num = parseNum(v.textContent);
      if (num == null) continue;
      out.push({ label: k.textContent.trim(), value: num });
    }
    return out;
  }

  function sliderInfo(input) {
    const param = input.closest ? input.closest('.param') : null;
    const labelEl = param && param.querySelector('label');
    const helpEl = param && param.querySelector('.param-help');
    return {
      label: labelEl ? labelEl.textContent.trim() : '',
      help: helpEl ? helpEl.textContent.trim() : '',
    };
  }

  function principleText() {
    const root = shell.content;
    if (!root) return { desc: '', equation: '', observe: '' };
    const desc = root.querySelector('.principle-desc');
    const eq = root.querySelector('.equation, .equation-stack');
    const ob = root.querySelector('.observe');
    return {
      desc: desc ? (desc.dataset.source || desc.textContent).trim() : '',
      equation: eq ? (eq.dataset.source || eq.textContent).replace(/\s+/g, ' ').trim() : '',
      observe: ob ? (ob.dataset.source || ob.textContent).replace(/^👁\s*/, '').trim() : '',
    };
  }

  function setRange(input, value) {
    const min = Number(input.min);
    const max = Number(input.max);
    const step = Number(input.step);
    const s = step > 0 ? step : 1;
    let n = Math.min(max, Math.max(min, value));
    n = Math.round((n - min) / s) * s + min;
    if (n < min) n = min;
    if (n > max) n = max;
    input.value = String(n);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function snapshot(list) {
    return list.map(function (input) { return Number(input.value); });
  }

  function restore(list, values) {
    for (let i = 0; i < list.length; i++) setRange(list[i], values[i]);
  }

  function probe(list) {
    const saved = snapshot(list);
    const probes = [];
    for (let s = 0; s < list.length; s++) {
      const input = list[s];
      const info = sliderInfo(input);
      setRange(input, Number(input.min));
      const atMin = readCells();
      setRange(input, Number(input.max));
      const atMax = readCells();
      const maxByLabel = {};
      for (let r = 0; r < atMax.length; r++) maxByLabel[atMax[r].label] = atMax[r].value;
      for (let r = 0; r < atMin.length; r++) {
        if (maxByLabel[atMin[r].label] == null) continue;
        probes.push({
          sliderIndex: s,
          readoutIndex: r,
          label: atMin[r].label,
          atMin: atMin[r].value,
          atMax: maxByLabel[atMin[r].label],
          sliderLabel: info.label,
          help: info.help,
        });
      }
      restore(list, saved);
    }
    return { saved: saved, pair: bestPair(probes), probes: probes };
  }

  function stop() {
    ui.token++;
    if (ui.timer) clearTimeout(ui.timer);
    ui.timer = 0;
  }

  function close() {
    stop();
    if (ui.pop && ui.pop.parentNode) ui.pop.parentNode.removeChild(ui.pop);
    ui.pop = null;
  }

  function play(list, sliderIndex, path, done) {
    const token = ++ui.token;
    let i = 0;
    function tick() {
      if (token !== ui.token) return;
      if (i >= path.length) { if (done) done(); return; }
      setRange(list[sliderIndex], path[i]);
      i++;
      ui.timer = setTimeout(tick, 320);
    }
    tick();
  }

  function open() {
    close();
    const list = ranges();
    const pop = el('div', 'agent-pop');
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', t('agent.title'));
    const bar = el('div', 'agent-bar');
    bar.appendChild(el('div', 'agent-title', t('agent.title')));
    const closeBtn = el('button', 'aa-close', '×');
    closeBtn.type = 'button';
    closeBtn.onclick = function () { close(); };
    bar.appendChild(closeBtn);
    pop.appendChild(bar);
    bindDrag(pop, bar);
    const body = el('div', 'agent-body');
    pop.appendChild(body);
    shell.root.appendChild(pop);
    ui.pop = pop;

    if (!list.length) {
      body.appendChild(el('p', 'agent-note', t('agent.none')));
      return;
    }
    const idea = principleText();
    if (idea.desc) {
      const block = el('div', 'agent-principle');
      block.appendChild(el('div', 'agent-kicker', t('agent.principle')));
      const desc = el('p', 'agent-desc');
      fillMath(desc, idea.desc);
      block.appendChild(desc);
      if (idea.equation) {
        const equation = el('p', 'agent-equation');
        fillMath(equation, idea.equation);
        block.appendChild(equation);
      }
      body.appendChild(block);
    }
    body.appendChild(el('p', 'agent-note', t('agent.intro')));
    const status = el('p', 'agent-status', t('agent.looking'));
    body.appendChild(status);
    const found = probe(list);
    const choices = readoutChoices(found.probes);
    if (!choices.length) {
      status.textContent = t('agent.none');
      return;
    }

    const varLabel = el('label', 'agent-field');
    varLabel.appendChild(document.createTextNode(t('agent.variable')));
    const select = el('select');
    for (let i = 0; i < choices.length; i++) {
      const opt = el('option', null, choices[i].label || t('agent.readout'));
      opt.value = String(i);
      select.appendChild(opt);
    }
    varLabel.appendChild(select);
    body.appendChild(varLabel);
    const lesson = el('p', 'agent-lesson', '');
    body.appendChild(lesson);

    const valLabel = el('label', 'agent-field');
    valLabel.appendChild(document.createTextNode(t('agent.value')));
    const valueInput = el('input');
    valueInput.type = 'number';
    valueInput.step = 'any';
    valLabel.appendChild(valueInput);
    body.appendChild(valLabel);
    const rangeNote = el('p', 'agent-range', '');
    body.appendChild(rangeNote);

    function currentPair() {
      const i = Number(select.value);
      return choices[i] || choices[0];
    }

    function cellFor(pair) {
      const cells = readCells();
      for (let i = 0; i < cells.length; i++) {
        if (cells[i].label === pair.label) return cells[i];
      }
      return null;
    }

    function currentTarget() {
      const pair = currentPair();
      const n = Number(valueInput.value);
      if (isFinite(n)) return n;
      const cell = cellFor(pair);
      return chooseTarget(pair.atMin, pair.atMax, cell ? cell.value : pair.atMin);
    }

    function refreshStatus() {
      const pair = currentPair();
      const lo = Math.min(pair.atMin, pair.atMax);
      const hi = Math.max(pair.atMin, pair.atMax);
      rangeNote.textContent = t('agent.range')
        .replace('{min}', formatNum(lo))
        .replace('{max}', formatNum(hi));
      status.textContent = t('agent.target')
        .replace('{name}', pair.label || t('agent.readout'))
        .replace('{value}', formatNum(currentTarget()));
      if (pair.echo) {
        lesson.textContent = t('agent.echoNote') + (idea.observe ? ' ' + idea.observe : '');
      } else if (pair.help) {
        lesson.textContent = t('agent.moves')
          .replace('{name}', pair.sliderLabel || t('agent.control'))
          .replace('{help}', pair.help);
      } else {
        lesson.textContent = idea.observe || '';
      }
    }

    function fillSuggested() {
      const pair = currentPair();
      const cell = cellFor(pair);
      const suggested = chooseTarget(pair.atMin, pair.atMax, cell ? cell.value : pair.atMin);
      valueInput.value = plainNum(suggested);
      refreshStatus();
    }

    select.onchange = function () { fillSuggested(); };
    valueInput.oninput = function () { refreshStatus(); };
    fillSuggested();

    function scoreNow() {
      const pair = currentPair();
      const cell = cellFor(pair);
      if (!cell) return Infinity;
      return Math.abs(cell.value - currentTarget());
    }

    function setFieldsEnabled(on) {
      select.disabled = !on;
      valueInput.disabled = !on;
    }

    const actions = el('div', 'agent-actions');
    const watch = el('button', 'le-btn', t('agent.watch'));
    watch.type = 'button';
    const race = el('button', 'le-btn', t('agent.race'));
    race.type = 'button';
    const reset = el('button', 'le-btn secondary', t('agent.reset'));
    reset.type = 'button';
    actions.appendChild(watch);
    actions.appendChild(race);
    actions.appendChild(reset);
    body.appendChild(actions);
    const result = el('p', 'agent-result');
    body.appendChild(result);

    function runAnimated(after) {
      const pair = currentPair();
      const input = list[pair.sliderIndex];
      const target = currentTarget();
      const label = pair.label || t('agent.readout');
      restore(list, found.saved);
      const search = runSearch(
        Number(input.min),
        Number(input.max),
        Number(input.step),
        function (v) {
          setRange(input, v);
          const cell = cellFor(pair);
          return cell ? cell.value : 0;
        },
        target,
        8
      );
      restore(list, found.saved);
      status.textContent = t('agent.running');
      setFieldsEnabled(false);
      play(list, pair.sliderIndex, search.path, function () {
        setRange(input, search.best);
        status.textContent = t('agent.done').replace('{name}', label).replace('{value}', formatNum(target));
        if (after) after(search.error);
      });
      return search;
    }

    watch.onclick = function () {
      result.textContent = '';
      runAnimated(function () { setFieldsEnabled(true); });
    };
    function startRace() {
      stop();
      restore(list, found.saved);
      refreshStatus();
      setFieldsEnabled(false);
      result.textContent = t('agent.yourTurn');
      race.textContent = t('agent.doneBtn');
      race.onclick = function () {
        const yours = scoreNow();
        race.disabled = true;
        watch.disabled = true;
        runAnimated(function (agentErr) {
          const agentWon = agentErr <= yours;
          result.textContent = (agentWon ? t('agent.agentWins') : t('agent.youWin'))
            .replace('{you}', formatNum(yours))
            .replace('{agent}', formatNum(agentErr));
        });
      };
    }
    race.onclick = startRace;
    reset.onclick = function () {
      stop();
      restore(list, found.saved);
      result.textContent = '';
      setFieldsEnabled(true);
      refreshStatus();
      race.disabled = false;
      watch.disabled = false;
      race.textContent = t('agent.race');
      race.onclick = startRace;
    };
  }

  return {
    open: open,
    close: close,
    isOpen: function () { return !!ui.pop; },
  };
}

function plainNum(n) {
  if (!isFinite(n)) return '';
  const a = Math.abs(n);
  if (a !== 0 && (a < 0.01 || a >= 10000)) return String(Number(n.toExponential(4)));
  return String(Math.round(n * 1000) / 1000);
}

function formatNum(n) {
  if (!isFinite(n)) return '—';
  const a = Math.abs(n);
  if (a !== 0 && (a < 0.01 || a >= 10000)) return n.toExponential(2);
  return String(Math.round(n * 1000) / 1000);
}
