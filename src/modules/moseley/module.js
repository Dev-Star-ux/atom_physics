import { el, principleCard, paramSlider } from '../common/ui.js';
import { ELEMENTS, NAMES, Z_MIN, Z_MAX, kAlphaNm, sqrtFrequency } from './physics.js';

class MoseleyInstance {
  constructor(ctx) {
    this.t = ctx.t;
    this.z = 29;
  }

  T(k, v) { return this.t('modules.moseley.' + k, v); }

  mount(root) {
    root.classList.add('module-orbital');
    this.viewport = el('div', 'viewport atom-viewport');
    root.appendChild(this.viewport);
    this.panel = el('div', 'panel');
    this.panel.appendChild(principleCard(this.t, 'modules.moseley'));
    this.panel.appendChild(this._controls());
    this.panel.appendChild(this._teach());
    root.appendChild(this.panel);
    this._render();
  }

  _controls() {
    const card = el('div', 'card');
    card.appendChild(el('div', 'card-title', this.T('controls.title')));
    const self = this;
    this._slider = paramSlider(card, {
      label: this.T('controls.z'),
      min: Z_MIN, max: Z_MAX, step: 1, value: this.z,
      help: this.T('controls.zHelp'),
      onInput: function (v) { self.z = v; self._render(); },
    });
    return card;
  }

  _teach() {
    const card = el('div', 'card mos-teach');
    card.appendChild(el('div', 'card-title', this.T('teach.title')));
    const list = el('div', 'pau-teach-list');
    list.appendChild(el('p', null, this.T('teach.line')));
    list.appendChild(el('p', null, this.T('teach.sqrt')));
    list.appendChild(el('p', null, this.T('teach.z')));
    card.appendChild(list);
    return card;
  }

  _render() {
    const nm = kAlphaNm(this.z);
    this.viewport.innerHTML = '';
    const view = el('div', 'atom-view');
    view.appendChild(el('div', 'atom-banner', this.T('board.banner')));

    const head = el('div', 'pauli-head');
    head.appendChild(el('div', 'pauli-symbol', ELEMENTS[this.z]));
    const text = el('div', 'pauli-id-text');
    text.appendChild(el('div', 'pauli-name', NAMES[this.z] + ' · Z = ' + this.z));
    text.appendChild(el('div', 'pauli-config', 'Kα  ' + (nm * 10).toFixed(2) + ' Å'));
    text.appendChild(el('div', 'pauli-meta', this.T('board.law')));
    head.appendChild(text);
    view.appendChild(head);
    view.appendChild(this._cause());
    view.appendChild(this._strip(nm));
    view.appendChild(this._plot());
    this.viewport.appendChild(view);
    if (this._slider) this._slider.set(this.z);
  }

  _cause() {
    const card = el('div', 'atom-card');
    card.appendChild(el('h3', null, this.T('board.whyTitle')));
    const row = el('div', 'why-row');
    row.appendChild(this._step('1', this.T('board.step1')));
    row.appendChild(this._step('2', this.T('board.step2')));
    row.appendChild(this._step('3', this.T('board.step3')));
    card.appendChild(row);
    card.appendChild(el('p', null, this.T('board.whyNote', {
      name: NAMES[this.z],
      z: String(this.z),
      felt: String(this.z - 1),
    })));
    return card;
  }

  _step(n, note) {
    const bit = el('div', 'why-bit');
    bit.appendChild(el('strong', null, n));
    bit.appendChild(el('span', null, note));
    return bit;
  }

  _strip(nm) {
    const card = el('div', 'atom-card');
    card.appendChild(el('h3', null, this.T('board.spectrum')));
    const axis = el('div', 'mos-axis');
    const soft = kAlphaNm(Z_MIN);
    const hard = kAlphaNm(Z_MAX);
    for (let z = Z_MIN; z <= Z_MAX; z++) {
      const x = (soft - kAlphaNm(z)) / (soft - hard);
      const tick = el('div', 'mos-tick' + (z === this.z ? ' on' : ''));
      tick.style.left = (6 + x * 88) + '%';
      const far = Math.abs(z - this.z) > 2;
      if (z === this.z || z === Z_MIN || ((z === 20 || z === 26 || z === Z_MAX) && far)) {
        tick.appendChild(el('span', null, ELEMENTS[z]));
      }
      if (z === this.z) tick.appendChild(el('b', null, (kAlphaNm(z) * 10).toFixed(2)));
      axis.appendChild(tick);
    }
    card.appendChild(axis);
    const ends = el('div', 'mos-ends');
    ends.appendChild(el('span', null, this.T('board.longer')));
    ends.appendChild(el('span', null, this.T('board.shorter')));
    card.appendChild(ends);
    card.appendChild(el('p', null, this.T('board.walk')));
    return card;
  }

  _plot() {
    const card = el('div', 'atom-card');
    card.appendChild(el('h3', null, this.T('board.plot')));
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 360 200');
    svg.setAttribute('class', 'mos-svg');
    const values = [];
    for (let z = Z_MIN; z <= Z_MAX; z++) values.push(sqrtFrequency(z));
    const min = values[0];
    const max = values[values.length - 1];
    const xOf = function (i) { return 36 + (i / (values.length - 1)) * 300; };
    const yOf = function (v) { return 168 - ((v - min) / (max - min)) * 130; };
    let d = '';
    for (let i = 0; i < values.length; i++) {
      d += (i ? 'L' : 'M') + xOf(i).toFixed(1) + ' ' + yOf(values[i]).toFixed(1) + ' ';
    }
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d.trim());
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', '#7fd4ff');
    path.setAttribute('stroke-width', '2');
    svg.appendChild(path);
    for (let i = 0; i < values.length; i++) {
      const z = Z_MIN + i;
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('cx', xOf(i).toFixed(1));
      dot.setAttribute('cy', yOf(values[i]).toFixed(1));
      dot.setAttribute('r', z === this.z ? '6' : '3');
      dot.setAttribute('fill', z === this.z ? '#fce100' : '#9fd0ea');
      svg.appendChild(dot);
      if (z === Z_MIN || z === Z_MAX || z === this.z) {
        const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        label.setAttribute('x', xOf(i).toFixed(1));
        label.setAttribute('y', '188');
        label.setAttribute('text-anchor', 'middle');
        label.setAttribute('fill', '#d5deea');
        label.setAttribute('font-size', '11');
        label.textContent = ELEMENTS[z];
        svg.appendChild(label);
      }
    }
    card.appendChild(svg);
    card.appendChild(el('p', null, this.T('board.straight')));
    return card;
  }

  unmount() {}
}

export default {
  id: 'moseley',
  icon: 'Kα',
  navKey: 'modules.moseley.navTitle',
  titleKey: 'modules.moseley.title',
  descKey: 'modules.moseley.desc',
  create: function (ctx) { return new MoseleyInstance(ctx); },
};
