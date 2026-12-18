export const GAP_EV = 1.12;

export function photonEv(nm) {
  return 1239.8 / Math.max(200, nm);
}

export function aboveGap(nm) {
  return photonEv(nm) >= GAP_EV;
}

export function current(nm, intensity) {
  if (!aboveGap(nm)) return 0;
  return intensity;
}

export function waveColor(nm) {
  if (nm < 450) return 0x7c3aed;
  if (nm < 500) return 0x2563eb;
  if (nm < 570) return 0x22c55e;
  if (nm < 600) return 0xeab308;
  if (nm < 750) return 0xf97316;
  return 0x7f1d1d;
}

export function explain(state, T) {
  const e = photonEv(state.wavelength);
  return T('explain', {
    nm: String(Math.round(state.wavelength)),
    energy: e.toFixed(2),
    state: aboveGap(state.wavelength) ? T('info.conducting') : T('info.dark'),
  });
}

export function rows(state, T) {
  const e = photonEv(state.wavelength);
  const on = aboveGap(state.wavelength);
  return [
    [T('info.energy'), e.toFixed(2) + ' eV'],
    [T('info.gap'), GAP_EV.toFixed(2) + ' eV'],
    [T('info.current'), on ? Math.round(current(state.wavelength, state.intensity)) + '%' : '0%'],
    [T('info.state'), on ? T('info.conducting') : T('info.dark')],
  ];
}
