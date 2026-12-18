// Assessment sitting. The student checks experiments and a problem count.
// The paper opens in a new tab as one HTML page (no server). History stays
// in this browser.
import { peekExercisePack } from './contentStore.js';
import { el } from './modules/common/ui.js';
import { takeQuiz, quizPayload } from './examBuild.js';
import { buildExamHtml, examScript } from './examHtml.js';
import { bindDrag } from './dragDialog.js';
import { NAV_GROUPS } from './modules/registry.js';

const HIST = 'atomic.assessHistory.v1';
const COUNT_KEY = 'atomic.assessCount';

function loadCount() {
  try {
    const n = Number(localStorage.getItem(COUNT_KEY));
    if (n >= 5 && n <= 60) return n;
  } catch (e) { /* private mode */ }
  return 20;
}

function saveCount(n) {
  try { localStorage.setItem(COUNT_KEY, String(n)); } catch (e) { /* private mode */ }
}

function loadHistory() {
  try {
    const raw = localStorage.getItem(HIST);
    const data = raw ? JSON.parse(raw) : [];
    return Array.isArray(data) ? data : [];
  } catch (e) {
    return [];
  }
}

function saveHistory(rows) {
  try { localStorage.setItem(HIST, JSON.stringify(rows.slice(0, 40))); } catch (e) { /* private mode */ }
}

function categoryName(mod, t) {
  const id = mod.group || '';
  for (let i = 0; i < NAV_GROUPS.length; i++) {
    if (NAV_GROUPS[i].id === id) return t(NAV_GROUPS[i].titleKey);
  }
  return id;
}

function clock(seconds) {
  const s = Math.max(0, seconds | 0);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m + ':' + (r < 10 ? '0' : '') + r;
}

export function createAssessment(shell) {
  const ui = { overlay: null, body: null, papers: [] };

  function t(key) { return shell.t(key); }

  window.addEventListener('message', function (e) {
    const data = e.data;
    if (!data || data.type !== 'atomic-assess-done' || !data.result) return;
    let known = false;
    for (let i = 0; i < ui.papers.length; i++) {
      if (ui.papers[i] === e.source) known = true;
    }
    if (!known) return;
    saveResult(data.result);
  });

  function labs() {
    const list = shell.listedModules ? shell.listedModules() : [];
    const buckets = [];
    for (let g = 0; g < NAV_GROUPS.length; g++) buckets.push([]);
    const rest = [];
    for (let i = 0; i < list.length; i++) {
      const mod = list[i];
      const pack = peekExercisePack(mod.id);
      const problems = (pack && pack.problems) || [];
      if (!problems.length) continue;
      const row = {
        id: mod.id,
        title: t(mod.navKey),
        group: categoryName(mod, t),
        problems: problems,
      };
      let placed = false;
      for (let g = 0; g < NAV_GROUPS.length; g++) {
        if (NAV_GROUPS[g].id === mod.group) {
          buckets[g].push(row);
          placed = true;
        }
      }
      if (!placed) rest.push(row);
    }
    const out = [];
    for (let g = 0; g < buckets.length; g++) {
      for (let i = 0; i < buckets[g].length; i++) out.push(buckets[g][i]);
    }
    for (let i = 0; i < rest.length; i++) out.push(rest[i]);
    return out;
  }

  function close() {
    if (ui.onKey) document.removeEventListener('keydown', ui.onKey);
    ui.onKey = null;
    if (ui.overlay && ui.overlay.parentNode) ui.overlay.parentNode.removeChild(ui.overlay);
    ui.overlay = null;
    ui.body = null;
  }

  function open() {
    close();
    const overlay = el('div', 'overlay le-overlay');
    const panel = el('div', 'le-modal');
    panel.setAttribute('data-kind', 'assessment');
    const head = el('div', 'le-modal-head');
    const titleWrap = el('div', 'le-modal-title-wrap');
    titleWrap.appendChild(el('span', 'le-modal-badge', t('assess.badge')));
    titleWrap.appendChild(el('div', 'le-modal-title', t('assess.title')));
    head.appendChild(titleWrap);
    const closeBtn = el('button', 'le-close');
    closeBtn.type = 'button';
    closeBtn.innerHTML = '<span aria-hidden="true">&times;</span>';
    closeBtn.onclick = function () { close(); };
    head.appendChild(closeBtn);
    panel.appendChild(head);
    const tabs = el('div', 'assess-tabs');
    const tabTest = el('button', 'assess-tab is-on', t('assess.tabTest'));
    const tabHist = el('button', 'assess-tab', t('assess.tabHistory'));
    tabTest.type = 'button';
    tabHist.type = 'button';
    tabs.appendChild(tabTest);
    tabs.appendChild(tabHist);
    panel.appendChild(tabs);
    const body = el('div', 'le-modal-body');
    panel.appendChild(body);
    overlay.appendChild(panel);
    bindDrag(panel, head);
    overlay.onclick = function (e) { if (e.target === overlay) close(); };
    ui.onKey = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', ui.onKey);
    shell.root.appendChild(overlay);
    ui.overlay = overlay;
    ui.body = body;
    tabTest.onclick = function () {
      ui.mode = 'test';
      tabTest.classList.add('is-on');
      tabHist.classList.remove('is-on');
      showHome();
    };
    tabHist.onclick = function () {
      ui.mode = 'history';
      tabHist.classList.add('is-on');
      tabTest.classList.remove('is-on');
      showHistory();
    };
    ui.mode = 'test';
    showHome();
  }

  function showHome() {
    const body = ui.body;
    if (!body) return;
    body.innerHTML = '';
    const items = labs();
    let pool = 0;
    for (let i = 0; i < items.length; i++) pool += items[i].problems.length;
    body.appendChild(el('p', 'assess-lead', t('assess.lead')
      .replace('{n}', String(items.length))
      .replace('{p}', String(pool))));

    const setup = el('div', 'assess-setup');
    const countLabel = el('label', 'assess-count');
    countLabel.appendChild(document.createTextNode(t('assess.count')));
    const count = el('input');
    count.type = 'number';
    count.min = '5';
    count.max = '60';
    count.value = String(loadCount());
    count.onchange = function () {
      let n = Number(count.value);
      if (!isFinite(n)) n = 20;
      n = Math.max(5, Math.min(60, Math.round(n)));
      count.value = String(n);
      saveCount(n);
      refreshNote();
    };
    countLabel.appendChild(count);
    setup.appendChild(countLabel);
    const start = el('button', 'le-btn', t('assess.start'));
    start.type = 'button';
    start.onclick = function () { launch(items, boxes, Number(count.value)); };
    setup.appendChild(start);
    body.appendChild(setup);
    const note = el('p', 'assess-note', '');
    body.appendChild(note);

    const tools = el('div', 'assess-tools');
    const all = el('button', 'le-btn secondary', t('assess.all'));
    const none = el('button', 'le-btn secondary', t('assess.none'));
    all.type = 'button';
    none.type = 'button';
    tools.appendChild(all);
    tools.appendChild(none);
    body.appendChild(tools);

    const searchWrap = el('div', 'assess-search');
    const search = el('input');
    search.type = 'search';
    search.placeholder = t('assess.search');
    search.setAttribute('aria-label', t('assess.search'));
    searchWrap.appendChild(search);
    body.appendChild(searchWrap);

    const list = el('div', 'assess-list');
    const boxes = [];
    let cat = null;
    let catName = null;
    for (let i = 0; i < items.length; i++) {
      if (items[i].group !== catName) {
        catName = items[i].group;
        cat = el('div', 'assess-cat');
        cat.appendChild(el('div', 'assess-cat-title', catName));
        list.appendChild(cat);
      }
      const row = el('label', 'assess-check');
      const box = el('input');
      box.type = 'checkbox';
      box.checked = true;
      box.onchange = refreshNote;
      const hay = (items[i].title + ' ' + items[i].group).toLowerCase();
      boxes.push({ box: box, lab: items[i], row: row, cat: cat, hay: hay });
      row.appendChild(box);
      const text = el('span', 'assess-check-text');
      text.appendChild(el('span', 'assess-row-title', items[i].title));
      text.appendChild(el('span', 'assess-pill', t('assess.nProblems').replace('{n}', String(items[i].problems.length))));
      row.appendChild(text);
      cat.appendChild(row);
    }
    body.appendChild(list);
    const noSearch = el('p', 'assess-note', t('assess.noSearch'));
    noSearch.hidden = true;
    body.appendChild(noSearch);
    if (!items.length) body.appendChild(el('p', 'le-error', t('assess.empty')));

    function visibleBoxes() {
      const shown = [];
      for (let i = 0; i < boxes.length; i++) {
        if (!boxes[i].row.hidden) shown.push(boxes[i]);
      }
      return shown;
    }

    function applyFilter() {
      const words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      let shown = 0;
      for (let i = 0; i < boxes.length; i++) {
        const hay = boxes[i].hay;
        let ok = true;
        for (let w = 0; w < words.length; w++) {
          if (hay.indexOf(words[w]) === -1) ok = false;
        }
        boxes[i].row.hidden = !ok;
        if (ok) shown += 1;
      }
      const cats = list.querySelectorAll('.assess-cat');
      for (let i = 0; i < cats.length; i++) {
        let any = false;
        const rows = cats[i].querySelectorAll('.assess-check');
        for (let r = 0; r < rows.length; r++) if (!rows[r].hidden) any = true;
        cats[i].hidden = !any;
      }
      noSearch.hidden = shown !== 0 || !items.length;
    }

    search.oninput = applyFilter;
    search.onkeydown = function (e) {
      if (e.key === 'Escape' && search.value) {
        e.stopPropagation();
        search.value = '';
        applyFilter();
      }
    };

    all.onclick = function () {
      const shown = visibleBoxes();
      for (let i = 0; i < shown.length; i++) shown[i].box.checked = true;
      refreshNote();
    };
    none.onclick = function () {
      const shown = visibleBoxes();
      for (let i = 0; i < shown.length; i++) shown[i].box.checked = false;
      refreshNote();
    };

    function refreshNote() {
      let labsOn = 0;
      let questions = 0;
      for (let i = 0; i < boxes.length; i++) {
        if (!boxes[i].box.checked) continue;
        labsOn += 1;
        questions += boxes[i].lab.problems.length;
      }
      const want = Number(count.value) || 0;
      note.textContent = t('assess.ready')
        .replace('{labs}', String(labsOn))
        .replace('{have}', String(questions))
        .replace('{want}', String(want));
      start.disabled = labsOn === 0 || questions === 0;
    }
    refreshNote();
  }

  function launch(items, boxes, count) {
    const chosen = [];
    for (let i = 0; i < boxes.length; i++) {
      if (boxes[i].box.checked) chosen.push(boxes[i].lab);
    }
    const paper = takeQuiz(chosen, count);
    if (!paper.length) return;
    const scriptUrl = URL.createObjectURL(new Blob(
      [examScript(quizPayload(paper))],
      { type: 'text/javascript' }
    ));
    const base = location.href.split('#')[0].split('?')[0].replace(/[^/]*$/, '');
    const html = buildExamHtml(scriptUrl, base);
    const page = window.open('', '_blank');
    if (!page) {
      const body = ui.body;
      if (body && !body.querySelector('.assess-popup')) {
        const note = el('p', 'le-error assess-popup', t('assess.popup'));
        body.insertBefore(note, body.firstChild);
      }
      return;
    }
    ui.papers.push(page);
    page.document.open();
    page.document.write(html);
    page.document.close();
  }

  function saveResult(result) {
    const items = result.items || [];
    if (!items.length) return;
    const byLab = {};
    for (let i = 0; i < items.length; i++) {
      const id = items[i].id;
      if (!id) continue;
      if (byLab[id] == null) byLab[id] = true;
      if (!items[i].ok) byLab[id] = false;
    }
    const ids = Object.keys(byLab);
    for (let i = 0; i < ids.length; i++) {
      if (shell.recordMastery) shell.recordMastery(ids[i], byLab[ids[i]]);
    }
    const rows = loadHistory();
    rows.unshift({
      at: result.at || new Date().toISOString(),
      right: result.right,
      done: result.done,
      seconds: result.seconds,
      items: items,
    });
    saveHistory(rows);
    if (shell.refreshSuggestion) shell.refreshSuggestion();
    if (ui.body && ui.mode === 'history') showHistory();
  }

  function showHistory() {
    const body = ui.body;
    if (!body) return;
    body.innerHTML = '';
    const rows = loadHistory();
    if (!rows.length) {
      body.appendChild(el('p', 'assess-lead', t('assess.noHistory')));
      return;
    }
    const list = el('div', 'assess-list');
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const card = el('div', 'assess-row');
      const when = new Date(row.at);
      const label = isNaN(when.getTime()) ? row.at : when.toLocaleString();
      card.appendChild(el('div', 'assess-row-title', label));
      const time = row.seconds != null ? ' · ' + clock(row.seconds) : '';
      card.appendChild(el('p', 'assess-row-principle', t('assess.score')
        .replace('{right}', String(row.right))
        .replace('{done}', String(row.done))
        .replace('{total}', String(row.done)) + time));
      const items = row.items || [];
      for (let j = 0; j < items.length; j++) {
        const mark = items[j].ok ? t('assess.lastOk') : t('assess.lastMiss');
        const idea = items[j].concept && items[j].concept !== items[j].title ? ' — ' + items[j].concept : '';
        card.appendChild(el('p', 'assess-miss', mark + ' · ' + items[j].title + idea));
      }
      list.appendChild(card);
    }
    body.appendChild(list);
  }

  return { open: open, close: close, isOpen: function () { return !!ui.overlay; } };
}
