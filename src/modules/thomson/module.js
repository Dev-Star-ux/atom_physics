import { ThomsonScene } from './scene3d.js';
import { Thomson2D } from './scene2d.js';
import { thomsonOmega } from './physics.js';
import { el, principleCard, sceneLegend, paramSlider } from '../common/ui.js';
import { fillMath } from '../common/latex.js';
import { mountDualView, wireDualPause } from '../common/dualView.js';

class ThomsonInstance {
  constructor(ctx) {
    this.t = ctx.t;
    this.state = { n: 3, radius: 2.4, speed: 1 };
  }

  T(k, v) {
    return this.t('modules.thomson.' + k, v);
  }

  mount(root) {
    const self = this;
    root.classList.add('module-orbital');
    this.viewport = el('div', 'viewport');
    this.viewport.appendChild(el('div', 'hint', this.T('hint')));
    root.appendChild(this.viewport);
    this.panel = el('div', 'panel');
    this.panel.appendChild(principleCard(this.t, 'modules.thomson'));
    this.panel.appendChild(this._buildParamCard());
    root.appendChild(this.panel);
    sceneLegend(this.viewport, this.t('common.legend'), [
      { color: '#fbbf24', label: this.T('legend.pudding') },
      { color: '#7dd3fc', label: this.T('legend.electron') },
    ]);
    this.dual = mountDualView(this.viewport, {
      t: this.t,
      initial: '3d',
      create2D: function (host) {
        const s = new Thomson2D(host);
        s.setParams(self.state);
        return s;
      },
      create3D: function (host) {
        const s = new ThomsonScene(host);
        s.setParams(self.state);
        return s;
      },
    });
    wireDualPause(this.viewport, this.dual, this.t);
    this._resize = function () { self.dual.resize(); };
    window.addEventListener('resize', this._resize);
    this._refresh();
  }

  _buildParamCard() {
    const self = this;
    const card = el('div', 'card');
    card.appendChild(el('div', 'card-title', this.T('controls.title')));
    const lead = el('p', 'figure-note');
    fillMath(lead, this.T('controls.lead'));
    card.appendChild(lead);
    paramSlider(card, {
      label: this.T('controls.electrons'),
      min: 1,
      max: 6,
      step: 1,
      value: this.state.n,
      decimals: 0,
      help: this.T('controls.electronsHelp'),
      onInput: function (v) {
        self.state.n = Math.round(v);
        self.dual.setParams(self.state);
        self._refresh();
      },
    });
    paramSlider(card, {
      label: this.T('controls.radius'),
      min: 1.4,
      max: 3.4,
      step: 0.1,
      value: this.state.radius,
      decimals: 1,
      help: this.T('controls.radiusHelp'),
      onInput: function (v) {
        self.state.radius = v;
        self.dual.setParams(self.state);
        self._refresh();
      },
    });
    paramSlider(card, {
      label: this.T('controls.speed'),
      min: 0.3,
      max: 2,
      step: 0.1,
      value: this.state.speed,
      decimals: 1,
      onInput: function (v) {
        self.state.speed = v;
        self.dual.setParams(self.state);
      },
    });
    this._info = el('table', 'info');
    card.appendChild(this._info);
    return card;
  }

  _refresh() {
    const w = thomsonOmega(this.state.radius);
    const rows = [
      [this.T('info.force'), this.T('info.forceValue')],
      [this.T('info.period'), (2 * Math.PI / w).toFixed(2)],
    ];
    this._info.innerHTML = '';
    for (let i = 0; i < rows.length; i++) {
      const tr = el('tr');
      tr.appendChild(el('td', 'k', rows[i][0]));
      const v = el('td', 'v');
      fillMath(v, rows[i][1]);
      tr.appendChild(v);
      this._info.appendChild(tr);
    }
  }

  unmount() {
    if (this._resize) window.removeEventListener('resize', this._resize);
    if (this.dual) this.dual.dispose();
  }
}

export default {
  id: 'thomson',
  icon: '🟣',
  navKey: 'modules.thomson.navTitle',
  titleKey: 'modules.thomson.title',
  descKey: 'modules.thomson.desc',
  create(ctx) {
    return new ThomsonInstance(ctx);
  },
};
