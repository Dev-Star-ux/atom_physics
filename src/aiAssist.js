// Study finder. The student names a topic. A fit across every selected
// experiment groups the closest labs by category. A click opens that lab.
import { peekLearnHtml, peekExercisePack } from './contentStore.js';
import { NAV_GROUPS } from './modules/registry.js';
import { fitCategories, matchSentence } from './assist/fit.js';
import { bindDrag } from './dragDialog.js';

const el = (tag, cls, txt) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (txt != null) e.textContent = txt;
  return e;
};

function stripHtml(html) {
  return String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function tSafe(shell, key) {
  const v = shell.t(key);
  return (!v || v === key) ? '' : v;
}

function categoryFor(shell, mod) {
  const id = mod.group || '';
  for (let i = 0; i < NAV_GROUPS.length; i++) {
    if (NAV_GROUPS[i].id === id) return { id: id, name: shell.t(NAV_GROUPS[i].titleKey) };
  }
  return {
    id: shell.moduleGroupId ? shell.moduleGroupId(mod) : id,
    name: shell.groupTitleFor ? shell.groupTitleFor(mod) : '',
  };
}

const STARTERS = [
  { id: 'pauli_periodicity', query: 'Pauli principle' },
  { id: 'photoelectric', query: 'threshold frequency' },
  { id: 'bohr', query: '1/n²' },
  { id: 'frank_hertz', query: 'excitation energy' },
  { id: 'millikan', query: 'elementary charge' },
  { id: 'de_broglie', query: 'de Broglie' },
];

function exerciseText(pack) {
  if (!pack || !pack.problems) return '';
  const bits = [];
  for (let i = 0; i < pack.problems.length; i++) {
    const p = pack.problems[i];
    if (p.prompt) bits.push(p.prompt);
  }
  return bits.join(' ');
}

export function createAiAssist(shell) {
  const ui = { open: false, btn: null, overlay: null, onKey: null };

  function t(key, vars) { return shell.t(key, vars); }
  function enabled() { return shell.config.aiAssistEnabled !== false; }

  function docs() {
    const mods = shell.getVisibleModules ? shell.getVisibleModules() : [];
    const out = [];
    for (let i = 0; i < mods.length; i++) {
      const m = mods[i];
      const prefix = 'modules.' + m.id;
      const title = t(m.navKey) || t(m.titleKey) || m.id;
      const principle = tSafe(shell, prefix + '.principle.desc');
      const observe = tSafe(shell, prefix + '.principle.observe');
      const goal = tSafe(shell, prefix + '.principle.goal');
      const desc = t(m.descKey);
      const page = tSafe(shell, prefix + '.pageDesc');
      const learn = stripHtml(peekLearnHtml(m.id)).slice(0, 1600);
      const practice = exerciseText(peekExercisePack(m.id));
      const cat = categoryFor(shell, m);
      out.push({
        id: m.id,
        categoryId: cat.id,
        category: cat.name,
        title: title,
        icon: m.icon || '',
        blurb: principle || desc || page || '',
        whyText: [principle, observe, goal].filter(Boolean).join(' '),
        observe: observe,
        parts: [
          { text: title + ' ' + (t(m.titleKey) || ''), weight: 4 },
          { text: principle, weight: 3 },
          { text: [desc, page, observe].filter(Boolean).join(' '), weight: 2 },
          { text: practice, weight: 1.5 },
          { text: learn, weight: 1 },
        ],
      });
    }
    return out;
  }

  function catalog() {
    if (ui.catalog) return ui.catalog;
    ui.catalog = docs();
    return ui.catalog;
  }

  function ideas(label) {
    const rows = catalog();
    const have = {};
    for (let i = 0; i < rows.length; i++) have[rows[i].id] = 1;
    const wrap = el('div', 'aa-ideas');
    if (label) wrap.appendChild(el('p', 'aa-status', label));
    let n = 0;
    for (let i = 0; i < STARTERS.length; i++) {
      const idea = STARTERS[i];
      if (!have[idea.id]) continue;
      const chip = el('button', 'aa-chip', idea.query);
      chip.type = 'button';
      chip.onclick = function () {
        if (!ui.input) return;
        ui.input.value = idea.query;
        paint(idea.query);
        ui.input.focus();
      };
      wrap.appendChild(chip);
      n += 1;
    }
    return n ? wrap : null;
  }

  function paint(query) {
    const host = ui.results;
    if (!host) return;
    host.innerHTML = '';
    const q = String(query || '').trim();
    if (!q) {
      host.appendChild(el('p', 'aa-status', t('assist.empty')));
      const box = ideas('');
      if (box) host.appendChild(box);
      return;
    }
    const rows = catalog();
    const byId = {};
    for (let n = 0; n < rows.length; n++) byId[rows[n].id] = rows[n];
    const cats = fitCategories(rows, q);
    if (!cats.length) {
      host.appendChild(el('p', 'aa-status', t('assist.noMatch')));
      const box = ideas(t('assist.tryThese'));
      if (box) host.appendChild(box);
      return;
    }
    for (let i = 0; i < cats.length; i++) {
      const cat = cats[i];
      const block = el('section', 'aa-cat');
      const head = el('div', 'aa-cat-head');
      head.appendChild(el('h3', 'aa-cat-name', cat.name || t('assist.category')));
      head.appendChild(el('span', 'aa-fit', t('assist.fit', { n: String(cat.fit) })));
      block.appendChild(head);
      for (let j = 0; j < cat.items.length; j++) {
        const item = cat.items[j];
        const src = byId[item.id];
        const start = i === 0 && j === 0;
        const btn = el('button', 'aa-item' + (start ? ' is-start' : ''));
        btn.type = 'button';
        const icon = el('span', 'aa-item-icon', item.icon || '•');
        const text = el('span', 'aa-item-text');
        if (start) text.appendChild(el('span', 'aa-start', t('assist.startHere')));
        text.appendChild(el('span', 'aa-item-title', item.title));
        const why = src ? matchSentence(src.whyText || src.blurb, q) : '';
        const line = why || (src && src.blurb ? (src.blurb.length > 160 ? src.blurb.slice(0, 157) + '…' : src.blurb) : '');
        if (line) {
          const whyEl = el('span', 'aa-why');
          whyEl.appendChild(el('b', null, t('assist.why') + ' '));
          whyEl.appendChild(document.createTextNode(line));
          text.appendChild(whyEl);
        }
        if (start && src && src.observe && src.observe !== line) {
          text.appendChild(el('span', 'aa-why', t('assist.inLab', { text: src.observe })));
        }
        btn.appendChild(icon);
        btn.appendChild(text);
        btn.appendChild(el('span', 'aa-item-fit', item.fit + '%'));
        btn.onclick = function () { shell.switchTo(item.id); };
        block.appendChild(btn);
      }
      host.appendChild(block);
    }
  }

  function open() {
    if (!enabled() || ui.open) return;
    const overlay = el('div', 'aa-overlay');
    const modal = el('div', 'aa-modal');
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-label', t('assist.title'));

    const head = el('div', 'aa-head');
    head.appendChild(el('div', 'aa-title', t('assist.title')));
    const closeBtn = el('button', 'aa-close', '×');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', t('common.close'));
    closeBtn.onclick = function () { close(); };
    head.appendChild(closeBtn);
    modal.appendChild(head);

    const body = el('div', 'aa-body');
    body.appendChild(el('p', 'aa-note', t('assist.lead')));
    const input = el('input', 'aa-input');
    input.type = 'search';
    input.placeholder = t('assist.placeholder');
    input.setAttribute('aria-label', t('assist.placeholder'));
    input.setAttribute('autocomplete', 'off');
    body.appendChild(input);
    const results = el('div', 'aa-results');
    body.appendChild(results);
    modal.appendChild(body);
    overlay.appendChild(modal);
    overlay.onclick = function (e) {
      if (e.target === overlay) close();
    };
    bindDrag(modal, head);
    shell.root.appendChild(overlay);

    ui.overlay = overlay;
    ui.input = input;
    ui.results = results;
    ui.catalog = null;
    ui.open = true;
    if (ui.btn) ui.btn.classList.add('is-on');
    paint('');
    input.oninput = function () { paint(input.value); };
    input.onkeydown = function (e) {
      if (e.key === 'Enter') {
        const first = results.querySelector('.aa-item');
        if (first) first.click();
      }
    };
    ui.onKey = function (e) {
      if (e.key === 'Escape' && ui.open) {
        e.preventDefault();
        close();
      }
    };
    document.addEventListener('keydown', ui.onKey);
    setTimeout(function () {
      catalog();
      input.focus();
    }, 30);
  }

  function close() {
    ui.open = false;
    if (ui.onKey) {
      document.removeEventListener('keydown', ui.onKey);
      ui.onKey = null;
    }
    if (ui.overlay && ui.overlay.parentNode) ui.overlay.parentNode.removeChild(ui.overlay);
    ui.overlay = null;
    ui.input = null;
    ui.results = null;
    if (ui.btn) ui.btn.classList.remove('is-on');
  }

  return {
    attachButton: function (parent) {
      const btn = el('button', 'header-action-btn header-assist-btn');
      btn.type = 'button';
      btn.textContent = t('nav.aiAssist');
      btn.title = t('nav.aiAssistHint');
      btn.onclick = function () {
        if (ui.open) close();
        else open();
      };
      parent.appendChild(btn);
      ui.btn = btn;
      this.sync();
    },
    sync: function () {
      const on = enabled();
      if (ui.btn) ui.btn.style.display = on ? '' : 'none';
      if (!on) close();
    },
    close: close,
    isOpen: function () { return ui.open; },
  };
}
