import { el, principleCard } from '../common/ui.js';

class StimulatedInstance {
  constructor(ctx) {
    this.t = ctx.t;
  }

  T(k) { return this.t('modules.stimulated_emission.' + k); }

  mount(root) {
    root.classList.add('module-orbital');
    this.viewport = el('div', 'viewport atom-viewport');
    root.appendChild(this.viewport);
    this.panel = el('div', 'panel');
    this.panel.appendChild(principleCard(this.t, 'modules.stimulated_emission'));
    this.panel.appendChild(this._teach());
    root.appendChild(this.panel);
    this._render();
  }

  _teach() {
    const card = el('div', 'card stm-teach');
    card.appendChild(el('div', 'card-title', this.T('teach.title')));
    const list = el('div', 'pau-teach-list');
    list.appendChild(el('p', null, this.T('teach.absorb')));
    list.appendChild(el('p', null, this.T('teach.spont')));
    list.appendChild(el('p', null, this.T('teach.stim')));
    card.appendChild(list);
    return card;
  }

  _render() {
    this.viewport.innerHTML = '';
    const view = el('div', 'atom-view');
    view.appendChild(el('div', 'atom-banner', this.T('board.banner')));
    view.appendChild(this._story('absorb', false, true, 0));
    view.appendChild(this._story('spont', true, false, 1));
    view.appendChild(this._story('stim', true, true, 2));
    view.appendChild(this._inversion());
    view.appendChild(this._laser());
    this.viewport.appendChild(view);
  }

  _story(key, startUp, photonIn, photonsOut) {
    const card = el('div', 'atom-card');
    card.appendChild(el('h3', null, this.T('board.' + key)));
    const row = el('div', 'stm-row');
    if (photonIn) row.appendChild(this._photon(this.T('board.photon')));
    row.appendChild(this._atom(startUp));
    row.appendChild(el('div', 'stm-arrow', '→'));
    row.appendChild(this._atom(!startUp));
    for (let i = 0; i < photonsOut; i++) row.appendChild(this._photon(this.T('board.photon')));
    card.appendChild(row);
    card.appendChild(el('p', null, this.T('board.' + key + 'Note')));
    return card;
  }

  _atom(excited) {
    const atom = el('div', 'stm-atom' + (excited ? ' up' : ' down'));
    atom.appendChild(el('i', 'stm-nucleus'));
    atom.appendChild(el('i', 'stm-electron'));
    atom.appendChild(el('span', null, excited ? this.T('board.excited') : this.T('board.ground')));
    return atom;
  }

  _photon(label) {
    return el('div', 'stm-photon', label);
  }

  _inversion() {
    const card = el('div', 'atom-card');
    card.appendChild(el('h3', null, this.T('board.invertTitle')));
    const row = el('div', 'why-row');
    row.appendChild(this._crowd(false, this.T('board.invertRest'), this.T('board.invertRestNote')));
    row.appendChild(this._crowd(true, this.T('board.invertHot'), this.T('board.invertHotNote')));
    card.appendChild(row);
    card.appendChild(el('p', null, this.T('board.invertNote')));
    return card;
  }

  _crowd(mostlyUp, title, note) {
    const bit = el('div', 'why-bit');
    bit.appendChild(el('strong', null, title));
    const atoms = el('div', 'stm-atoms crowd');
    for (let i = 0; i < 5; i++) atoms.appendChild(this._atom(mostlyUp ? i < 4 : i === 0));
    bit.appendChild(atoms);
    bit.appendChild(el('span', null, note));
    return bit;
  }

  _laser() {
    const card = el('div', 'atom-card');
    card.appendChild(el('h3', null, this.T('board.laser')));
    const row = el('div', 'stm-cavity');
    row.appendChild(el('div', 'stm-mirror', this.T('board.mirror')));
    const atoms = el('div', 'stm-atoms');
    for (let i = 0; i < 5; i++) atoms.appendChild(this._atom(true));
    row.appendChild(atoms);
    row.appendChild(el('div', 'stm-mirror partial', this.T('board.partial')));
    row.appendChild(el('div', 'stm-beam', this.T('board.beam')));
    card.appendChild(row);
    card.appendChild(el('p', null, this.T('board.laserNote')));
    return card;
  }

  unmount() {}
}

export default {
  id: 'stimulated_emission',
  icon: '◎',
  navKey: 'modules.stimulated_emission.navTitle',
  titleKey: 'modules.stimulated_emission.title',
  descKey: 'modules.stimulated_emission.desc',
  create: function (ctx) { return new StimulatedInstance(ctx); },
};
