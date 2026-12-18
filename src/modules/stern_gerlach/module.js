import { el, principleCard, paramSlider } from '../common/ui.js';

class SternGerlachInstance {
  constructor(ctx) {
    this.t = ctx.t;
    this.gradient = 0.8;
  }

  T(k, v) { return this.t('modules.stern_gerlach.' + k, v); }

  mount(root) {
    root.classList.add('module-orbital');
    this.viewport = el('div', 'viewport atom-viewport');
    root.appendChild(this.viewport);
    this.panel = el('div', 'panel');
    this.panel.appendChild(principleCard(this.t, 'modules.stern_gerlach'));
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
      label: this.T('controls.gradient'),
      min: 0, max: 1, step: 0.05, value: this.gradient, decimals: 2,
      help: this.T('controls.gradientHelp'),
      onInput: function (v) { self.gradient = v; self._render(); },
    });
    return card;
  }

  _teach() {
    const card = el('div', 'card sg-teach');
    card.appendChild(el('div', 'card-title', this.T('teach.title')));
    const list = el('div', 'pau-teach-list');
    list.appendChild(el('p', null, this.T('teach.spin')));
    list.appendChild(el('p', null, this.T('teach.two')));
    list.appendChild(el('p', null, this.T('teach.classical')));
    card.appendChild(list);
    return card;
  }

  _render() {
    const spread = Math.round(this.gradient * 34);
    this.viewport.innerHTML = '';
    const view = el('div', 'atom-view');
    view.appendChild(el('div', 'atom-banner', spread < 4 ? this.T('board.flat') : this.T('board.banner')));
    view.appendChild(this._lane(false, spread));
    view.appendChild(this._lane(true, spread));
    view.appendChild(this._why(spread));
    this.viewport.appendChild(view);
  }

  _lane(smear, spread) {
    const card = el('div', 'atom-card');
    card.appendChild(el('h3', null, this.T(smear ? 'board.classical' : 'board.seen')));
    const row = el('div', 'sg-lane');
    const oven = el('div', 'sg-oven', this.T('board.oven'));
    const magnet = el('div', 'sg-magnet');
    magnet.appendChild(this._pole('n', this.T('board.strong')));
    magnet.appendChild(el('div', 'sg-gap', this.T('board.gap')));
    magnet.appendChild(this._pole('s', this.T('board.weak')));
    row.appendChild(oven);
    row.appendChild(magnet);
    row.appendChild(this._screen(smear, spread));
    card.appendChild(row);
    card.appendChild(el('p', null, this.T(smear ? 'board.classicalNote' : 'board.seenNote')));
    return card;
  }

  _pole(kind, label) {
    const row = el('div', 'sg-pole-row');
    row.appendChild(el('div', 'sg-pole ' + kind));
    row.appendChild(el('span', null, label));
    return row;
  }

  _screen(smear, spread) {
    const box = el('div', 'sg-screen');
    box.appendChild(el('div', 'sg-screen-title', this.T('board.screen')));
    if (smear) {
      const band = el('div', 'sg-smear');
      band.style.height = '76%';
      band.style.top = '16%';
      box.appendChild(band);
      box.appendChild(el('div', 'sg-smear-label', this.T('board.smear')));
      return box;
    }
    if (spread < 4) {
      box.appendChild(this._spot('mid', 50, this.T('board.together')));
      return box;
    }
    box.appendChild(this._spot('up', 50 - spread, this.T('board.up')));
    box.appendChild(this._spot('down', 50 + spread, this.T('board.down')));
    return box;
  }

  _why(spread) {
    const card = el('div', 'atom-card');
    card.appendChild(el('h3', null, this.T('board.whyTitle')));
    const row = el('div', 'why-row');
    row.appendChild(this._whyBit('↑', this.T('board.whyUp'), false));
    row.appendChild(this._whyBit('·', this.T('board.whyMid'), true));
    row.appendChild(this._whyBit('↓', this.T('board.whyDown'), false));
    card.appendChild(row);
    if (spread >= 4) {
      const halves = el('div', 'half-row');
      halves.appendChild(el('div', 'half up', this.T('board.halfUp')));
      halves.appendChild(el('div', 'half down', this.T('board.halfDown')));
      card.appendChild(halves);
    }
    card.appendChild(el('p', null, this.T('board.whyNote')));
    return card;
  }

  _whyBit(mark, note, crossed) {
    const bit = el('div', 'why-bit' + (crossed ? ' no' : ''));
    bit.appendChild(el('strong', null, mark));
    bit.appendChild(el('span', null, note));
    return bit;
  }

  _spot(kind, top, label) {
    const spot = el('div', 'sg-spot ' + kind);
    spot.style.top = top + '%';
    const mark = kind === 'down' ? '↓' : '↑';
    spot.appendChild(el('b', null, mark));
    spot.appendChild(el('span', null, label));
    return spot;
  }

  unmount() {}
}

export default {
  id: 'stern_gerlach',
  icon: '↕',
  navKey: 'modules.stern_gerlach.navTitle',
  titleKey: 'modules.stern_gerlach.title',
  descKey: 'modules.stern_gerlach.desc',
  create: function (ctx) { return new SternGerlachInstance(ctx); },
};
