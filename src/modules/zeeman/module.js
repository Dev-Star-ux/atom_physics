import { el, principleCard, paramSlider } from '../common/ui.js';
import { LINE_NM, shiftEv, shiftNm } from './physics.js';

class ZeemanInstance {
  constructor(ctx) {
    this.t = ctx.t;
    this.field = 1;
  }

  T(k, v) { return this.t('modules.zeeman.' + k, v); }

  mount(root) {
    root.classList.add('module-orbital');
    this.viewport = el('div', 'viewport atom-viewport');
    root.appendChild(this.viewport);
    this.panel = el('div', 'panel');
    this.panel.appendChild(principleCard(this.t, 'modules.zeeman'));
    this.panel.appendChild(this._controls());
    this.panel.appendChild(this._teach());
    root.appendChild(this.panel);
    this._render();
  }

  _controls() {
    const card = el('div', 'card');
    card.appendChild(el('div', 'card-title', this.T('controls.title')));
    const self = this;
    paramSlider(card, {
      label: this.T('controls.field'),
      unit: ' T',
      min: 0, max: 2, step: 0.05, value: this.field, decimals: 2,
      help: this.T('controls.fieldHelp'),
      onInput: function (v) { self.field = v; self._render(); },
    });
    return card;
  }

  _teach() {
    const card = el('div', 'card zee-teach');
    card.appendChild(el('div', 'card-title', this.T('teach.title')));
    const list = el('div', 'pau-teach-list');
    list.appendChild(el('p', null, this.T('teach.three')));
    list.appendChild(el('p', null, this.T('teach.zero')));
    list.appendChild(el('p', null, this.T('teach.spin')));
    card.appendChild(list);
    return card;
  }

  _render() {
    this.viewport.innerHTML = '';
    const view = el('div', 'atom-view');
    const on = this.field >= 0.05;
    view.appendChild(el('div', 'atom-banner', on ? this.T('board.banner') : this.T('board.bannerOff')));
    view.appendChild(this._column(false));
    view.appendChild(this._column(true));
    if (on) view.appendChild(this._drops());
    const dE = shiftEv(this.field) * 1e3;
    const dL = shiftNm(this.field);
    view.appendChild(el('p', 'atom-note', this.T('board.readout', {
      nm: LINE_NM.toFixed(1),
      ev: dE.toFixed(3),
      dnm: dL.toFixed(4),
    })));
    this.viewport.appendChild(view);
  }

  _column(fieldOn) {
    const card = el('div', 'atom-card');
    const spread = fieldOn ? Math.round(this.field * 18) : 0;
    const split = fieldOn && spread > 0;
    card.appendChild(el('h3', null, fieldOn ? this.T('board.on') : this.T('board.off')));
    const row = el('div', 'zee-row');
    if (!split) {
      const levels = el('div', 'zee-levels');
      levels.appendChild(this._level(this.T('board.one'), '#fce100', 0));
      levels.appendChild(this._level(this.T('board.lower'), '#fce100', 28));
      row.appendChild(levels);
      const spec = el('div', 'zee-spec');
      spec.appendChild(this._line(50, '#fce100', this.T('board.pi')));
      row.appendChild(spec);
    } else {
      row.appendChild(this._levels(spread));
      row.appendChild(this._spectrum(spread));
    }
    card.appendChild(row);
    card.appendChild(el('p', null, split ? this.T('board.onNote') : this.T('board.offNote')));
    return card;
  }

  _levels(spread) {
    const box = el('div', 'zee-levels');
    const gap = 4 + spread;
    box.appendChild(this._level(this.T('board.up'), '#7fd4ff', 0));
    box.appendChild(this._level(this.T('board.mid'), '#e8eef8', gap));
    box.appendChild(this._level(this.T('board.down'), '#ff8fa3', gap));
    const lower = this._level(this.T('board.lower'), '#fce100', 18 + gap);
    box.appendChild(lower);
    return box;
  }

  _level(name, color, margin) {
    const row = el('div', 'zee-lvl');
    row.style.marginTop = margin + 'px';
    const bar = el('div', 'zee-bar');
    bar.style.background = color;
    row.appendChild(bar);
    row.appendChild(el('span', null, name));
    return row;
  }

  _spectrum(spread) {
    const box = el('div', 'zee-spec');
    const shift = Math.min(36, spread * 1.7);
    box.appendChild(this._line(50 - shift, '#7fd4ff', this.T('board.sigmaMinus')));
    box.appendChild(this._line(50, '#fce100', this.T('board.pi')));
    box.appendChild(this._line(50 + shift, '#ff8fa3', this.T('board.sigmaPlus')));
    return box;
  }

  _drops() {
    const card = el('div', 'atom-card');
    card.appendChild(el('h3', null, this.T('board.whyTitle')));
    const row = el('div', 'why-row');
    row.appendChild(this._drop('#7fd4ff', this.T('board.whyShort')));
    row.appendChild(this._drop('#fce100', this.T('board.whyStay')));
    row.appendChild(this._drop('#ff8fa3', this.T('board.whyLong')));
    card.appendChild(row);
    card.appendChild(el('p', null, this.T('board.whyNote')));
    return card;
  }

  _drop(color, note) {
    const bit = el('div', 'why-bit');
    const arrow = el('strong', 'drop-arrow', '↓');
    arrow.style.color = color;
    bit.appendChild(arrow);
    bit.appendChild(el('span', null, note));
    return bit;
  }

  _line(left, color, label) {
    const mark = el('div', 'zee-line');
    mark.style.left = left + '%';
    mark.style.background = color;
    mark.appendChild(el('span', null, label));
    return mark;
  }

  unmount() {}
}

export default {
  id: 'zeeman',
  icon: '🧲',
  navKey: 'modules.zeeman.navTitle',
  titleKey: 'modules.zeeman.title',
  descKey: 'modules.zeeman.desc',
  create: function (ctx) { return new ZeemanInstance(ctx); },
};
