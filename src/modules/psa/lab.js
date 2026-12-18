// Shared mount for the PSA teaching labs: principle, controls, a 2D picture,
// and a 3D plant view where the lab asks for one.
import { el, principleCard, paramSlider } from '../common/ui.js';
import { fillMath } from '../common/latex.js';
import { bindDrag } from '../../dragDialog.js';
import { PlantScene } from './scene.js';

export function definePsa(spec) {
  class Instance {
    constructor(ctx) {
      this.t = ctx.t;
      this.state = Object.assign({}, spec.initial);
      this.view = '2d';
    }

    T(k, v) {
      return this.t('modules.' + spec.id + '.' + k, v);
    }

    mount(root) {
      const self = this;
      root.classList.add('module-orbital');
      this.viewport = el('div', 'viewport psa-viewport');
      this.viewport.appendChild(el('div', 'hint', this.T('hint')));
      root.appendChild(this.viewport);
      this.panel = el('div', 'panel');
      this.panel.appendChild(principleCard(this.t, 'modules.' + spec.id, { open: true }));
      this.panel.appendChild(this._controls());
      root.appendChild(this.panel);

      this.stage = el('div', 'psa-stage');
      this.viewport.appendChild(this.stage);
      this.canvas = document.createElement('canvas');
      this.canvas.className = 'psa-canvas';
      this.stage.appendChild(this.canvas);
      this.host3d = el('div', 'view-host view-host-3d');
      this.host3d.style.display = 'none';
      this.stage.appendChild(this.host3d);
      this.explain = el('div', 'scene-explain psa-caption');
      this.viewport.appendChild(this.explain);

      if (spec.view3d) {
        const row = el('div', 'psa-view-row');
        this.btn2 = el('button', 'btn', this.T('view2d'));
        this.btn3 = el('button', 'btn', this.T('view3d'));
        this.btn2.type = 'button';
        this.btn3.type = 'button';
        this.btn2.onclick = function () { self._setView('2d'); };
        this.btn3.onclick = function () { self._setView('3d'); };
        row.appendChild(this.btn2);
        row.appendChild(this.btn3);
        this.viewport.appendChild(row);
        try {
          const selfPick = this;
          this.scene = new PlantScene(this.host3d, spec.pick ? function (id) {
            selfPick.state.focus = id;
            selfPick._draw();
          } : null);
        } catch (err) {
          console.error(err);
          this.scene = null;
        }
      }

      if (spec.pick) {
        this.canvas.style.cursor = 'pointer';
        this.canvas.addEventListener('click', function (ev) {
          const rect = self.canvas.getBoundingClientRect();
          const x = ev.clientX - rect.left;
          const y = ev.clientY - rect.top;
          const hits = self._hits || [];
          for (let i = hits.length - 1; i >= 0; i--) {
            const hit = hits[i];
            if (x >= hit.x && x <= hit.x + hit.w && y >= hit.y && y <= hit.y + hit.h) {
              self.state.focus = hit.id;
              self._draw();
              return;
            }
          }
        });
      }
      if (spec.explainRisk) {
        const tab = el('button', 'psa-explain-tab', 'Explain');
        tab.type = 'button';
        tab.onclick = function () { self._openStory(); };
        this.viewport.appendChild(tab);
      }
      this._resize = function () { self._draw(); };
      window.addEventListener('resize', this._resize);
      this._setView(this.view);
      requestAnimationFrame(this._resize);
    }

    unmount() {
      window.removeEventListener('resize', this._resize);
      if (this.scene && this.scene.dispose) this.scene.dispose();
      if (this._story) this._story.remove();
    }

    _openStory() {
      if (this._story) this._story.remove();
      const parts = spec.story ? spec.story(this.state) : [];
      const pop = el('div', 'psa-story');
      pop.setAttribute('role', 'dialog');
      const head = el('div', 'psa-story-head');
      head.appendChild(el('div', 'psa-story-title', 'Why the risk is this number'));
      const close = el('button', 'btn', 'Close');
      close.type = 'button';
      const self = this;
      close.onclick = function () { pop.remove(); self._story = null; };
      head.appendChild(close);
      pop.appendChild(head);
      const body = el('div', 'psa-story-body');
      parts.forEach(function (line) {
        body.appendChild(el('p', 'psa-story-p', line));
      });
      pop.appendChild(body);
      document.body.appendChild(pop);
      bindDrag(pop, head);
      this._story = pop;
    }

    _setView(view) {
      this.view = view;
      const three = view === '3d' && this.scene;
      this.canvas.style.display = three ? 'none' : 'block';
      this.host3d.style.display = three ? 'block' : 'none';
      if (this.btn2) this.btn2.classList.toggle('active', view === '2d');
      if (this.btn3) this.btn3.classList.toggle('active', view === '3d');
      this._draw();
    }

    _controls() {
      const self = this;
      const card = el('div', 'card');
      card.appendChild(el('div', 'card-title', this.T('controls.title')));
      (spec.choices || []).forEach(function (ch) {
        const row = el('div', 'psa-choice');
        row.appendChild(el('div', 'figure-note', self.T('controls.' + ch.key)));
        ch.options.forEach(function (opt) {
          const b = el('button', 'btn', self.T('controls.' + opt));
          b.type = 'button';
          b.dataset.choice = ch.key;
          b.dataset.value = opt;
          b.onclick = function () {
            self.state[ch.key] = opt;
            self._draw();
          };
          row.appendChild(b);
        });
        card.appendChild(row);
      });
      (spec.sliders || []).forEach(function (s) {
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
            self._draw();
          },
        });
      });
      (spec.toggles || []).forEach(function (key) {
        const b = el('button', 'btn psa-toggle', self.T('controls.' + key));
        b.type = 'button';
        b.dataset.part = key;
        b.onclick = function () {
          self.state[key] = !self.state[key];
          if (spec.pick) self.state.focus = key;
          b.classList.toggle('active', !!self.state[key]);
          self._draw();
        };
        card.appendChild(b);
      });
      this.readout = el('div', 'psa-readout');
      card.appendChild(this.readout);
      return card;
    }

    _draw() {
      const rect = this.stage.getBoundingClientRect();
      const w = Math.max(320, Math.floor(rect.width));
      const h = Math.max(280, Math.floor(rect.height));
      const result = spec.compute(this.state);
      const buttons = this.panel.querySelectorAll('[data-choice]');
      for (let i = 0; i < buttons.length; i++) {
        const b = buttons[i];
        b.classList.toggle('active', this.state[b.dataset.choice] === b.dataset.value);
      }
      this._hits = result.hits || [];
      this.readout.textContent = '';
      (result.lines || []).forEach(function (line) {
        const p = el('p', 'psa-line');
        fillMath(p, line);
        this.readout.appendChild(p);
      }, this);
      if (result.detail) {
        const box = el('div', 'psa-detail');
        box.appendChild(el('div', 'psa-detail-title', result.detail.title));
        result.detail.lines.forEach(function (line) {
          box.appendChild(el('p', 'psa-detail-line', line));
        });
        this.readout.appendChild(box);
      }
      const toggles = this.panel.querySelectorAll('.psa-toggle');
      for (let i = 0; i < toggles.length; i++) {
        const b = toggles[i];
        b.classList.toggle('selected', this.state.focus === b.dataset.part);
      }
      fillMath(this.explain, result.explain || '');
      if (this.view === '3d' && this.scene) {
        this.scene.setState(result.plant || {});
        this.scene.resize();
        return;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(w * dpr);
      this.canvas.height = Math.floor(h * dpr);
      this.canvas.style.width = w + 'px';
      this.canvas.style.height = h + 'px';
      const c = this.canvas.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, w, h);
      spec.draw(c, w, h, this.state, result);
    }
  }

  return {
    id: spec.id,
    icon: spec.icon || '◈',
    group: 'psa',
    navKey: 'modules.' + spec.id + '.navTitle',
    titleKey: 'modules.' + spec.id + '.title',
    descKey: 'modules.' + spec.id + '.desc',
    create: function (ctx) { return new Instance(ctx); },
  };
}
