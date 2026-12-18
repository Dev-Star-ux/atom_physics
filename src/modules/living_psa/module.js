import { el, principleCard, paramSlider } from '../common/ui.js';
import { snapshot, riskCurve, modesFor, sci, HOUR_MAX } from './physics.js';

const MODE_KEYS = ['FR', 'FB', 'FS', 'UV'];

class LivingPsaInstance {
  constructor(ctx) {
    this.t = ctx.t;
    this.hour = 0;
    this.playing = false;
    this._timer = null;
  }

  T(k, v) { return this.t('modules.living_psa.' + k, v); }

  mount(root) {
    root.classList.add('module-orbital');
    this.viewport = el('div', 'viewport atom-viewport');
    root.appendChild(this.viewport);
    this.panel = el('div', 'panel');
    this.panel.appendChild(principleCard(this.t, 'modules.living_psa'));
    this.panel.appendChild(this._controls());
    this.panel.appendChild(this._teach());
    root.appendChild(this.panel);
    this._render();
  }

  _controls() {
    const card = el('div', 'card');
    card.appendChild(el('div', 'card-title', this.T('controls.title')));
    const self = this;
    this.slider = paramSlider(card, {
      label: this.T('controls.hour'),
      unit: ' h',
      min: 0,
      max: HOUR_MAX,
      step: 12,
      value: this.hour,
      help: this.T('controls.hourHelp'),
      onInput: function (v) {
        self.hour = v;
        self._render();
      },
    });
    const row = el('div', 'pauli-step-row psa-jumps');
    const jumps = [
      { hour: 0, key: 'start' },
      { hour: 720, key: 'swap' },
      { hour: 1008, key: 'fail' },
      { hour: 1080, key: 'fix' },
    ];
    this._jumps = [];
    for (let i = 0; i < jumps.length; i++) {
      const jump = jumps[i];
      const b = el('button', 'btn', this.T('controls.' + jump.key));
      b.type = 'button';
      b.onclick = function () {
        self._stop();
        self.hour = jump.hour;
        self.slider.set(jump.hour);
        self._render();
      };
      this._jumps.push({ hour: jump.hour, el: b });
      row.appendChild(b);
    }
    card.appendChild(row);
    this.playBtn = el('button', 'btn', this.T('controls.play'));
    this.playBtn.type = 'button';
    this.playBtn.style.marginTop = '8px';
    this.playBtn.style.width = '100%';
    this.playBtn.onclick = function () { self._togglePlay(); };
    card.appendChild(this.playBtn);
    return card;
  }

  _teach() {
    const card = el('div', 'card psa-teach');
    card.appendChild(el('div', 'card-title', this.T('teach.title')));
    const list = el('div', 'pau-teach-list');
    list.appendChild(el('p', null, this.T('teach.one')));
    list.appendChild(el('p', null, this.T('teach.two')));
    list.appendChild(el('p', null, this.T('teach.three')));
    card.appendChild(list);
    return card;
  }

  _togglePlay() {
    if (this.playing) {
      this._stop();
      return;
    }
    this.playing = true;
    this.playBtn.textContent = this.T('controls.pause');
    const self = this;
    this._timer = setInterval(function () {
      let next = self.hour + 24;
      if (next > HOUR_MAX) next = 0;
      self.hour = next;
      self.slider.set(next);
      self._render();
    }, 500);
  }

  _stop() {
    this.playing = false;
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
    if (this.playBtn) this.playBtn.textContent = this.T('controls.play');
  }

  _render() {
    const s = snapshot(this.hour);
    for (let i = 0; i < this._jumps.length; i++) {
      const jump = this._jumps[i];
      const on = this.hour === jump.hour;
      jump.el.className = on ? 'btn primary' : 'btn';
    }
    this.viewport.innerHTML = '';
    const view = el('div', 'atom-view');
    view.appendChild(el('div', 'atom-banner', this.T('board.banner')));
    view.appendChild(this._plant(s));
    view.appendChild(this._risk(s));
    view.appendChild(this._rank(s));
    view.appendChild(this._modes(s));
    view.appendChild(this._stages());
    this.viewport.appendChild(view);
  }

  _plant(s) {
    const card = el('div', 'atom-card');
    card.appendChild(el('h3', null, this.T('board.plantTitle', { hour: String(Math.round(s.hour)) })));
    const tank = el('div', 'psa-flow');
    tank.appendChild(this._box('ST', 'tank', this.T('parts.ST'), this.T('state.tank')));
    card.appendChild(tank);
    card.appendChild(this._pair(s));
    card.appendChild(el('p', null, this.T('board.logic')));
    return card;
  }

  _pair(s) {
    const wrap = el('div', 'psa-flow');
    wrap.appendChild(this._box('POA', s.a.mode, this.T('parts.POA'), this.T('state.' + s.a.mode)));
    wrap.appendChild(this._box('POB', s.b.mode, this.T('parts.POB'), this.T('state.' + s.b.mode)));
    wrap.appendChild(this._box('HEA', 'run', this.T('parts.HEA'), this.T('state.hx')));
    wrap.appendChild(this._box('HEB', 'run', this.T('parts.HEB'), this.T('state.hx')));
    return wrap;
  }

  _box(id, mode, name, state) {
    const box = el('div', 'psa-box ' + (id === 'ST' ? 'tank' : mode));
    box.appendChild(el('b', null, name));
    box.appendChild(el('span', null, state));
    return box;
  }

  _risk(s) {
    const card = el('div', 'atom-card');
    card.appendChild(el('h3', null, this.T('board.riskTitle')));
    const big = el('div', 'psa-big');
    big.appendChild(el('b', null, sci(s.risk)));
    big.appendChild(el('span', null, this.T('board.riskUnit')));
    card.appendChild(big);
    card.appendChild(this._chart(s.hour));
    const legend = el('div', 'psa-legend');
    legend.appendChild(el('span', 'psa-key live', this.T('board.live')));
    legend.appendChild(el('span', 'psa-key lag', this.T('board.lag')));
    card.appendChild(legend);
    card.appendChild(el('p', null, this.T('board.' + s.chapter, {
      live: sci(s.risk),
      run: sci(s.a.mode === 'run' ? s.pumpA : s.pumpB),
    })));
    if (s.lag) card.appendChild(el('p', 'why-line', this.T('board.lag' + (s.lag === 'miss' ? 'Miss' : 'Hold'))));
    return card;
  }

  _chart(hour) {
    const curve = riskCurve();
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 600 150');
    svg.setAttribute('class', 'psa-chart');
    const minLog = -10.5;
    const maxLog = -4.5;
    const left = 36;
    const right = 590;
    const top = 12;
    const bottom = 128;
    svg.appendChild(this._poly(curve.live, curve.step, minLog, maxLog, left, right, top, bottom, '#7fd4ff', false));
    svg.appendChild(this._poly(curve.lag, curve.step, minLog, maxLog, left, right, top, bottom, '#ffb020', true));
    const x = left + (right - left) * (hour / HOUR_MAX);
    const mark = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    mark.setAttribute('x1', String(x));
    mark.setAttribute('x2', String(x));
    mark.setAttribute('y1', String(top));
    mark.setAttribute('y2', String(bottom));
    mark.setAttribute('stroke', '#f4f7fb');
    mark.setAttribute('stroke-width', '1.5');
    svg.appendChild(mark);
    this._axis(svg, left, bottom, '0 h');
    this._axis(svg, right - 36, bottom, '1440 h');
    return svg;
  }

  _axis(svg, x, y, text) {
    const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    label.setAttribute('x', String(x));
    label.setAttribute('y', String(y + 16));
    label.setAttribute('fill', '#8ea0b8');
    label.setAttribute('font-size', '12');
    label.textContent = text;
    svg.appendChild(label);
  }

  _poly(values, step, minLog, maxLog, left, right, top, bottom, color, dashed) {
    let d = '';
    for (let i = 0; i < values.length; i++) {
      const v = values[i] > 0 ? values[i] : 1e-16;
      const log = Math.log(v) / Math.LN10;
      const x = left + (right - left) * ((i * step) / HOUR_MAX);
      let y = top + (bottom - top) * ((maxLog - log) / (maxLog - minLog));
      if (y < top) y = top;
      if (y > bottom) y = bottom;
      d += (i === 0 ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1) + ' ';
    }
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', color);
    path.setAttribute('stroke-width', '2.5');
    if (dashed) path.setAttribute('stroke-dasharray', '6 4');
    return path;
  }

  _rank(s) {
    const card = el('div', 'atom-card');
    card.appendChild(el('h3', null, this.T('board.rankTitle')));
    if (s.a.mode === 'fail') card.appendChild(el('p', 'atom-note', this.T('board.out')));
    for (let i = 0; i < s.ranks.length; i++) {
      const group = s.ranks[i];
      const row = el('div', 'psa-rank');
      row.appendChild(el('i', null, String(i + 1)));
      const names = [];
      for (let j = 0; j < group.ids.length; j++) names.push(this.T('parts.' + group.ids[j]));
      row.appendChild(el('span', null, names.join(', ')));
      card.appendChild(row);
    }
    return card;
  }

  _modes(s) {
    const card = el('div', 'atom-card');
    card.appendChild(el('h3', null, this.T('board.modeTitle')));
    const modes = modesFor(s.a.mode);
    const row = el('div', 'psa-modes');
    for (let i = 0; i < MODE_KEYS.length; i++) {
      const key = MODE_KEYS[i];
      const bit = el('div', 'psa-mode ' + modes[key]);
      bit.appendChild(el('strong', null, this.T('modes.' + key)));
      bit.appendChild(el('span', null, this.T('modes.' + modes[key])));
      row.appendChild(bit);
    }
    card.appendChild(row);
    card.appendChild(el('p', null, this.T('board.modeNote')));
    return card;
  }

  _stages() {
    const card = el('div', 'atom-card');
    card.appendChild(el('h3', null, this.T('board.stageTitle')));
    const row = el('div', 'why-row');
    for (let n = 1; n <= 4; n++) {
      const bit = el('div', 'why-bit' + (n === 4 ? ' psa-now' : ''));
      bit.appendChild(el('strong', null, String(n)));
      bit.appendChild(el('span', null, this.T('board.stage' + n)));
      row.appendChild(bit);
    }
    card.appendChild(row);
    return card;
  }

  unmount() { this._stop(); }
}

export default {
  id: 'living_psa',
  icon: '⟳',
  navKey: 'modules.living_psa.navTitle',
  titleKey: 'modules.living_psa.title',
  descKey: 'modules.living_psa.desc',
  create: function (ctx) { return new LivingPsaInstance(ctx); },
};
