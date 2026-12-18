import { el, principleCard, paramSlider, infoTable } from '../common/ui.js';
import { ELEMENTS, Z_MAX, buildAtom, outerCount } from './physics.js';

class PauliInstance {
  constructor(ctx) {
    this.t = ctx.t;
    this.z = 6;
    this._timer = 0;
  }

  T(k, v) {
    return this.t('modules.pauli_periodicity.' + k, v);
  }

  mount(root) {
    root.classList.add('module-orbital');
    this.viewport = el('div', 'viewport pauli-viewport');
    root.appendChild(this.viewport);
    this.panel = el('div', 'panel');
    this.panel.appendChild(principleCard(this.t, 'modules.pauli_periodicity'));
    this.panel.appendChild(this._buildControls());
    this.panel.appendChild(this._buildTeach());
    root.appendChild(this.panel);
    this._render();
  }

  _buildControls() {
    const card = el('div', 'card');
    card.appendChild(el('div', 'card-title', this.T('controls.title')));
    const self = this;
    this._slider = paramSlider(card, {
      label: this.T('controls.z'),
      min: 1,
      max: Z_MAX,
      step: 1,
      value: this.z,
      help: this.T('controls.zHelp'),
      onInput: function (v) { self._setZ(v); },
    });
    const row = el('div', 'pauli-step-row');
    const prev = el('button', 'btn', this.T('controls.prev'));
    prev.type = 'button';
    prev.onclick = function () { self._setZ(self.z - 1); };
    const next = el('button', 'btn', this.T('controls.next'));
    next.type = 'button';
    next.onclick = function () { self._setZ(self.z + 1); };
    this._playBtn = el('button', 'btn primary', this.T('controls.play'));
    this._playBtn.type = 'button';
    this._playBtn.onclick = function () { self._togglePlay(); };
    row.appendChild(prev);
    row.appendChild(next);
    row.appendChild(this._playBtn);
    card.appendChild(row);
    this._info = infoTable([
      [this.T('info.config'), '—'],
      [this.T('info.outer'), '—'],
      [this.T('info.place'), '—'],
    ]);
    card.appendChild(this._info);
    return card;
  }

  _buildTeach() {
    const card = el('div', 'card pau-teach');
    card.appendChild(el('div', 'card-title', this.T('teach.title')));
    const list = el('div', 'pau-teach-list');
    list.appendChild(el('p', null, this.T('teach.pauli')));
    list.appendChild(el('p', null, this.T('teach.hund')));
    list.appendChild(el('p', null, this.T('teach.period')));
    card.appendChild(list);
    return card;
  }

  _setZ(z) {
    const next = Math.max(1, Math.min(Z_MAX, z | 0));
    if (next === this.z) return;
    this.z = next;
    if (this._slider) this._slider.set(next);
    this._render();
  }

  _togglePlay() {
    if (this._timer) {
      this._stop();
      return;
    }
    const self = this;
    if (this.z >= Z_MAX) this._setZ(1);
    this._playBtn.textContent = this.T('controls.stop');
    this._timer = setInterval(function () {
      if (self.z >= Z_MAX) {
        self._stop();
        return;
      }
      self._setZ(self.z + 1);
    }, 800);
  }

  _stop() {
    if (this._timer) clearInterval(this._timer);
    this._timer = 0;
    if (this._playBtn) this._playBtn.textContent = this.T('controls.play');
  }

  _render() {
    const atom = buildAtom(this.z);
    this.viewport.innerHTML = '';
    const view = el('div', 'pauli-view');
    view.appendChild(this._identity(atom));
    view.appendChild(this._ruleBanner(atom));
    view.appendChild(this._shells(atom));
    view.appendChild(this._compare(atom));
    view.appendChild(this._table(atom));
    this.viewport.appendChild(view);
    this._fillInfo(atom);
  }

  _identity(atom) {
    const head = el('div', 'pauli-head');
    head.appendChild(el('div', 'pauli-symbol', atom.element.sym));
    const text = el('div', 'pauli-id-text');
    text.appendChild(el('div', 'pauli-name', atom.element.name));
    text.appendChild(el('div', 'pauli-meta', this.T('board.meta', {
      z: String(atom.z),
      period: String(atom.element.period),
      group: String(atom.element.group),
    })));
    text.appendChild(el('div', 'pauli-config', atom.config));
    head.appendChild(text);
    return head;
  }

  _ruleBanner(atom) {
    const box = el('div', 'pauli-rules');
    const fill = this._fillingLine(atom);
    const period = this._periodLine(atom);
    box.appendChild(el('p', 'pauli-rule ' + fill.cls, fill.text));
    if (period) box.appendChild(el('p', 'pauli-rule period', period));
    return box;
  }

  _fillingLine(atom) {
    const last = atom.last;
    if (last && last.exception === 'cr') return { cls: 'hund', text: this.T('rule.cr') };
    if (last && last.exception === 'cu') return { cls: 'hund', text: this.T('rule.cu') };
    if (last && last.paired) return { cls: 'pauli', text: this.T('rule.pauli', { shell: last.shell }) };
    if (last && last.shell && last.shell.charAt(1) !== 's') {
      return { cls: 'hund', text: this.T('rule.hund', { shell: last.shell }) };
    }
    return { cls: 'aufbau', text: this.T('rule.aufbau', { shell: last ? last.shell : '' }) };
  }

  _periodLine(atom) {
    const elmt = atom.element;
    if (elmt.group === 18) return this.T('rule.closed', { name: elmt.name });
    if (atom.above && elmt.group === 1 && elmt.z > 1) {
      return this.T('rule.alkali', { name: elmt.name, above: atom.above.name });
    }
    if (atom.above) {
      return this.T('rule.sameGroup', {
        name: elmt.name,
        above: atom.above.name,
        group: String(elmt.group),
      });
    }
    return '';
  }

  _shells(atom) {
    const wrap = el('div', 'pauli-shells');
    wrap.appendChild(el('div', 'pauli-section', this.T('board.orbitals')));
    const legend = el('div', 'pauli-legend');
    legend.appendChild(el('span', 'pauli-arrow up', '↑'));
    legend.appendChild(el('span', null, this.T('board.spinUp')));
    legend.appendChild(el('span', 'pauli-arrow down', '↓'));
    legend.appendChild(el('span', null, this.T('board.spinDown')));
    wrap.appendChild(legend);
    for (let i = 0; i < atom.shells.length; i++) {
      const shell = atom.shells[i];
      const used = shell.boxes.some(function (b) { return b.up || b.down; });
      const isLast = atom.last && atom.last.shell === shell.id;
      if (!used && !isLast) continue;
      wrap.appendChild(this._shellRow(shell, atom.last));
    }
    return wrap;
  }

  _shellRow(shell, last) {
    const row = el('div', 'pauli-shell');
    row.appendChild(el('div', 'pauli-shell-name', shell.id));
    const boxes = el('div', 'pauli-boxes');
    for (let i = 0; i < shell.boxes.length; i++) {
      const here = last && last.shell === shell.id && last.index === i;
      boxes.appendChild(this._box(shell.boxes[i], here, false));
    }
    row.appendChild(boxes);
    return row;
  }

  _box(data, isLast, bad) {
    const box = el('div', 'pauli-orb' + (isLast ? ' is-last' : '') + (bad ? ' is-bad' : ''));
    if (data.up) box.appendChild(el('span', 'pauli-arrow up', '↑'));
    if (data.up2) box.appendChild(el('span', 'pauli-arrow up bad', '↑'));
    if (data.ghost) box.appendChild(el('span', 'pauli-arrow up ghost', '↑'));
    if (data.down) box.appendChild(el('span', 'pauli-arrow down', '↓'));
    if (!data.up && !data.down && !data.up2 && !data.ghost) {
      box.appendChild(el('span', 'pauli-empty', '·'));
    }
    return box;
  }

  _compare(atom) {
    const demo = atom.demo;
    const wrap = el('div', 'pauli-compare-wrap');
    const title = demo.example
      ? this.T('compare.example', { shell: demo.titleShell })
      : this.T('compare.live', { name: demo.elementName, shell: demo.titleShell, n: String(demo.count) });
    wrap.appendChild(el('div', 'pauli-section', title));
    const grid = el('div', 'pauli-compare');
    const sameHund = JSON.stringify(demo.arrangements.correct) === JSON.stringify(demo.arrangements.hundBad);
    grid.appendChild(this._compareCol('ok', this.T('compare.correct'), this.T('compare.correctHint'), demo.arrangements.correct));
    grid.appendChild(this._compareCol(
      sameHund ? 'ok' : 'hund',
      sameHund ? this.T('compare.hundOk') : this.T('compare.hund'),
      sameHund ? this.T('compare.hundAlready') : this.T('compare.hundHint'),
      demo.arrangements.hundBad
    ));
    grid.appendChild(this._compareCol('pauli', this.T('compare.pauli'), this.T('compare.pauliHint'), demo.arrangements.pauliBad));
    wrap.appendChild(grid);
    return wrap;
  }

  _compareCol(mode, title, hint, boxes) {
    const col = el('div', 'pauli-compare-col ' + (mode === 'ok' ? 'ok' : 'bad'));
    col.appendChild(el('div', 'pauli-compare-title', title));
    const row = el('div', 'pauli-boxes');
    for (let i = 0; i < boxes.length; i++) {
      const box = boxes[i];
      let mark = false;
      if (mode === 'pauli' && (box.up2 || box.ghost)) mark = true;
      if (mode === 'hund' && box.up && box.down) {
        for (let j = i + 1; j < boxes.length; j++) {
          if (!boxes[j].up && !boxes[j].down) mark = true;
        }
      }
      row.appendChild(this._box(box, false, mark));
    }
    col.appendChild(row);
    col.appendChild(el('p', 'pauli-compare-hint', hint));
    return col;
  }

  _table(atom) {
    const wrap = el('div', 'pauli-pt-wrap');
    wrap.appendChild(el('div', 'pauli-section', this.T('board.table')));
    const grid = el('div', 'pauli-pt');
    for (let z = 1; z <= Z_MAX; z++) {
      const item = ELEMENTS[z];
      const cell = el('button', 'pauli-cell');
      cell.type = 'button';
      cell.textContent = item.sym;
      cell.title = item.name;
      cell.style.gridColumn = String(item.group);
      cell.style.gridRow = String(item.period);
      if (item.z === atom.z) cell.classList.add('is-current');
      else if (item.group === atom.element.group) cell.classList.add('is-kin');
      if (item.group === 18) cell.classList.add('is-gas');
      const self = this;
      cell.onclick = (function (zz) {
        return function () {
          self._stop();
          self._setZ(zz);
        };
      })(item.z);
      grid.appendChild(cell);
    }
    wrap.appendChild(grid);
    return wrap;
  }

  _fillInfo(atom) {
    if (!this._info) return;
    const cells = this._info.querySelectorAll('td.v');
    if (cells.length < 3) return;
    cells[0].textContent = atom.config;
    cells[1].textContent = this.T('info.outerValue', { n: String(outerCount(atom)) });
    cells[2].textContent = this.T('info.placeValue', {
      period: String(atom.element.period),
      group: String(atom.element.group),
    });
  }

  unmount() {
    this._stop();
  }
}

export default {
  id: 'pauli_periodicity',
  icon: '⇅',
  navKey: 'modules.pauli_periodicity.navTitle',
  titleKey: 'modules.pauli_periodicity.title',
  descKey: 'modules.pauli_periodicity.desc',
  create(ctx) {
    return new PauliInstance(ctx);
  },
};
