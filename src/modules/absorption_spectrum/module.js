import { el, principleCard } from '../common/ui.js';
import { GASES, lineLeft } from './physics.js';

class AbsorptionInstance {
  constructor(ctx) {
    this.t = ctx.t;
    this.gas = 'hydrogen';
  }

  T(k, v) { return this.t('modules.absorption_spectrum.' + k, v); }

  mount(root) {
    root.classList.add('module-orbital');
    this.viewport = el('div', 'viewport atom-viewport');
    root.appendChild(this.viewport);
    this.panel = el('div', 'panel');
    this.panel.appendChild(principleCard(this.t, 'modules.absorption_spectrum'));
    this.panel.appendChild(this._controls());
    this.panel.appendChild(this._teach());
    root.appendChild(this.panel);
    this._render();
  }

  _gas() {
    for (let i = 0; i < GASES.length; i++) {
      if (GASES[i].id === this.gas) return GASES[i];
    }
    return GASES[0];
  }

  _controls() {
    const card = el('div', 'card');
    card.appendChild(el('div', 'card-title', this.T('controls.title')));
    const row = el('div', 'pauli-step-row');
    this._buttons = [];
    const self = this;
    const ids = ['hydrogen', 'helium', 'sodium'];
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      const b = el('button', 'btn', this.T('gases.' + id));
      b.type = 'button';
      b.onclick = function () { self.gas = id; self._render(); };
      this._buttons.push({ id: id, el: b });
      row.appendChild(b);
    }
    card.appendChild(row);
    card.appendChild(el('p', 'param-help', this.T('controls.help')));
    return card;
  }

  _teach() {
    const card = el('div', 'card abs-teach');
    card.appendChild(el('div', 'card-title', this.T('teach.title')));
    const list = el('div', 'pau-teach-list');
    list.appendChild(el('p', null, this.T('teach.three')));
    list.appendChild(el('p', null, this.T('teach.same')));
    list.appendChild(el('p', null, this.T('teach.who')));
    card.appendChild(list);
    return card;
  }

  _render() {
    const gas = this._gas();
    if (this._buttons) {
      for (let i = 0; i < this._buttons.length; i++) {
        const b = this._buttons[i];
        b.el.className = b.id === this.gas ? 'btn primary' : 'btn';
      }
    }
    this.viewport.innerHTML = '';
    const view = el('div', 'atom-view');
    view.appendChild(el('div', 'atom-banner', this.T('board.banner', { gas: this.T('gases.' + gas.id) })));
    view.appendChild(this._continuous());
    view.appendChild(this._emission(gas));
    view.appendChild(this._absorption(gas));
    this.viewport.appendChild(view);
  }

  _continuous() {
    const card = el('div', 'atom-card');
    card.appendChild(el('h3', null, this.T('board.continuous')));
    card.appendChild(el('div', 'abs-rainbow'));
    card.appendChild(el('p', null, this.T('board.continuousNote')));
    card.appendChild(el('p', 'why-line', this.T('board.continuousWhy')));
    return card;
  }

  _emission(gas) {
    const card = el('div', 'atom-card');
    card.appendChild(el('h3', null, this.T('board.emission')));
    const strip = el('div', 'abs-strip dark');
    for (let i = 0; i < gas.lines.length; i++) strip.appendChild(this._mark(gas.lines[i], false));
    card.appendChild(strip);
    card.appendChild(this._jump(true, this.T('board.emissionWhy')));
    card.appendChild(el('p', null, this.T('board.emissionNote')));
    return card;
  }

  _absorption(gas) {
    const card = el('div', 'atom-card');
    card.appendChild(el('h3', null, this.T('board.absorption')));
    const strip = el('div', 'abs-strip rainbow');
    for (let i = 0; i < gas.lines.length; i++) strip.appendChild(this._mark(gas.lines[i], true));
    card.appendChild(strip);
    card.appendChild(this._jump(false, this.T('board.absorptionWhy')));
    card.appendChild(el('p', null, this.T('board.absorptionNote')));
    return card;
  }

  _jump(fromUp, words) {
    const row = el('div', 'jump-mini');
    row.appendChild(this._dot(fromUp));
    row.appendChild(el('span', 'jump-arrow', '→'));
    row.appendChild(this._dot(!fromUp));
    row.appendChild(el('span', 'jump-words', words));
    return row;
  }

  _dot(up) {
    const dot = el('div', 'jump-dot' + (up ? ' up' : ''));
    dot.appendChild(el('i'));
    return dot;
  }

  _mark(line, dark) {
    const mark = el('div', 'abs-line' + (dark ? ' dark' : ''));
    mark.style.left = lineLeft(line.nm) + '%';
    if (!dark) mark.style.background = line.color;
    mark.appendChild(el('span', null, line.name));
    return mark;
  }

  unmount() {}
}

export default {
  id: 'absorption_spectrum',
  icon: '▮',
  navKey: 'modules.absorption_spectrum.navTitle',
  titleKey: 'modules.absorption_spectrum.title',
  descKey: 'modules.absorption_spectrum.desc',
  create: function (ctx) { return new AbsorptionInstance(ctx); },
};
