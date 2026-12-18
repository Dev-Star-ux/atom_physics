export const ENERGY_KEV = 511;

export function explain(state, T) {
  const side = state.source < -8 ? T('info.left') : (state.source > 8 ? T('info.right') : T('info.center'));
  return T('explain', { place: side });
}

export function rows(state, T) {
  const side = state.source < -8 ? T('info.left') : (state.source > 8 ? T('info.right') : T('info.center'));
  return [
    [T('info.photon'), ENERGY_KEV + ' keV'],
    [T('info.angle'), '180°'],
    [T('info.place'), side],
  ];
}
