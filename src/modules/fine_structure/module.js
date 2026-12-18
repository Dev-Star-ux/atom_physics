import { el, principleCard } from '../common/ui.js';

class FineStructureInstance {
  constructor(ctx) {
    this.t = ctx.t;
  }

  T(k) { return this.t('modules.fine_structure.' + k); }

  mount(root) {
    root.classList.add('module-orbital');
    this.viewport = el('div', 'viewport atom-viewport');
    root.appendChild(this.viewport);
    this.panel = el('div', 'panel');
    this.panel.appendChild(principleCard(this.t, 'modules.fine_structure'));
    this.panel.appendChild(this._teach());
    root.appendChild(this.panel);
    this._render();
  }

  _teach() {
    const card = el('div', 'card fin-teach');
    card.appendChild(el('div', 'card-title', this.T('teach.title')));
    const list = el('div', 'pau-teach-list');
    list.appendChild(el('p', null, this.T('teach.one')));
    list.appendChild(el('p', null, this.T('teach.two')));
    list.appendChild(el('p', null, this.T('teach.magnet')));
    card.appendChild(list);
    return card;
  }

  _render() {
    this.viewport.innerHTML = '';
    const view = el('div', 'atom-view');
    view.appendChild(el('div', 'atom-banner', this.T('board.banner')));
    view.appendChild(this._panel('eye', [{ left: 50, label: this.T('board.single'), wide: true }]));
    view.appendChild(this._panel('close', [
      { left: 38, label: this.T('board.d2') },
      { left: 62, label: this.T('board.d1') },
    ]));
    view.appendChild(this._sit());
    this.viewport.appendChild(view);
  }

  _sit() {
    const card = el('div', 'atom-card');
    card.appendChild(el('h3', null, this.T('board.whyTitle')));
    const row = el('div', 'why-row');
    row.appendChild(this._pair(false, this.T('board.against'), this.T('board.d2')));
    row.appendChild(this._pair(true, this.T('board.with'), this.T('board.d1')));
    card.appendChild(row);
    card.appendChild(el('p', null, this.T('board.whyNote')));
    return card;
  }

  _pair(withOrbit, note, wave) {
    const bit = el('div', 'why-bit');
    const orbit = el('div', 'fin-orbit');
    orbit.appendChild(el('b', 'fin-spin' + (withOrbit ? ' with' : ''), withOrbit ? '↑' : '↓'));
    bit.appendChild(orbit);
    bit.appendChild(el('strong', null, wave));
    bit.appendChild(el('span', null, note));
    return bit;
  }

  _panel(key, lines) {
    const card = el('div', 'atom-card');
    card.appendChild(el('h3', null, this.T('board.' + key)));
    const spec = el('div', 'fin-spec');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const mark = el('div', 'fin-line' + (line.wide ? ' wide' : ''));
      mark.style.left = line.left + '%';
      mark.appendChild(el('span', null, line.label));
      spec.appendChild(mark);
    }
    card.appendChild(spec);
    card.appendChild(el('p', null, this.T('board.' + key + 'Note')));
    return card;
  }

  unmount() {}
}

export default {
  id: 'fine_structure',
  icon: '∥',
  navKey: 'modules.fine_structure.navTitle',
  titleKey: 'modules.fine_structure.title',
  descKey: 'modules.fine_structure.desc',
  create: function (ctx) { return new FineStructureInstance(ctx); },
};
