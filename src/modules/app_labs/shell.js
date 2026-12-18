// One mount path for every "Applications using atomic physics" lab:
// Principle, sliders, a readout, a draggable legend, and a 3D scene.
import { el, principleCard, sceneLegend, paramSlider } from '../common/ui.js';
import { fillMath } from '../common/latex.js';

export function defineApp(spec) {
  class Instance {
    constructor(ctx) {
      this.t = ctx.t;
      this.state = Object.assign({}, spec.initial);
    }

    T(k, v) {
      return this.t('modules.' + spec.id + '.' + k, v);
    }

    mount(root) {
      const self = this;
      root.classList.add('module-orbital');
      this.viewport = el('div', 'viewport');
      this.viewport.appendChild(el('div', 'hint', this.T('hint')));
      root.appendChild(this.viewport);
      this.panel = el('div', 'panel');
      this.panel.appendChild(principleCard(this.t, 'modules.' + spec.id, { open: true }));
      this.panel.appendChild(this._controls());
      root.appendChild(this.panel);
      sceneLegend(this.viewport, this.t('common.legend'), spec.legend.map(function (it) {
        return { color: it.color, label: self.T('legend.' + it.key) };
      }));
      const host = el('div', 'view-host view-host-3d');
      this.viewport.appendChild(host);
      this._explain = el('div', 'scene-explain');
      this.viewport.appendChild(this._explain);
      try {
        this.scene = new spec.Scene(host);
        this.scene.setParams(this.state);
      } catch (err) {
        console.error(err);
        this.scene = null;
      }
      const pause = el('button', 'viewport-btn pause-btn', this.t('common.pause'));
      pause.type = 'button';
      let paused = false;
      pause.onclick = function () {
        paused = !paused;
        if (self.scene && self.scene.setPaused) self.scene.setPaused(paused);
        pause.textContent = paused ? self.t('common.resume') : self.t('common.pause');
      };
      this.viewport.appendChild(pause);
      this._resize = function () { if (self.scene && self.scene.resize) self.scene.resize(); };
      window.addEventListener('resize', this._resize);
      requestAnimationFrame(this._resize);
      this._refresh();
      if (spec.live) this._timer = setInterval(function () { self._refresh(); }, 200);
    }

    _controls() {
      const self = this;
      const card = el('div', 'card');
      card.appendChild(el('div', 'card-title', this.T('controls.title')));
      const lead = el('p', 'figure-note');
      fillMath(lead, this.T('controls.lead'));
      card.appendChild(lead);
      const sliders = spec.sliders || [];
      for (let i = 0; i < sliders.length; i++) {
        (function (s) {
          paramSlider(card, {
            label: self.T('controls.' + s.key),
            unit: s.unit || '',
            min: s.min,
            max: s.max,
            step: s.step,
            value: self.state[s.key],
            decimals: s.decimals,
            help: self.T('controls.' + s.key + 'Help'),
            onInput: function (v) {
              self.state[s.key] = v;
              if (self.scene && self.scene.setParams) self.scene.setParams(self.state);
              self._refresh();
            },
          });
        })(sliders[i]);
      }
      this._info = el('table', 'info');
      card.appendChild(this._info);
      return card;
    }

    _refresh() {
      if (!this._info || typeof spec.rows !== 'function') return;
      const rows = spec.rows(this.state, this.T.bind(this), this.scene);
      this._info.innerHTML = '';
      if (this._explain && typeof spec.explain === 'function') {
        fillMath(this._explain, spec.explain(this.state, this.T.bind(this), this.scene));
      }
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
      if (this._timer) clearInterval(this._timer);
      if (this._resize) window.removeEventListener('resize', this._resize);
      if (this.scene && this.scene.dispose) this.scene.dispose();
    }
  }

  return {
    id: spec.id,
    icon: spec.icon,
    navKey: 'modules.' + spec.id + '.navTitle',
    titleKey: 'modules.' + spec.id + '.title',
    descKey: 'modules.' + spec.id + '.desc',
    create: function (ctx) { return new Instance(ctx); },
  };
}
