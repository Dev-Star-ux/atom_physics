// Proton MRI. The resonant frequency is the gyromagnetic ratio times B.
export const GAMMA_MHZ_PER_T = 42.58;

export function resonanceMHz(tesla) {
  return GAMMA_MHZ_PER_T * tesla;
}

export function signal(tesla, rfMHz) {
  const f0 = resonanceMHz(tesla);
  const d = (rfMHz - f0) / 3.2;
  return Math.exp(-d * d);
}

export function explain(state, T) {
  const f0 = resonanceMHz(state.field);
  const s = signal(state.field, state.rf);
  let word = T('info.off');
  if (s > 0.55) word = T('info.on');
  else if (s > 0.12) word = T('info.near');
  return T('explain', {
    field: state.field.toFixed(1),
    freq: f0.toFixed(1),
    rf: state.rf.toFixed(1),
    match: word,
  });
}

export function rows(state, T) {
  const f0 = resonanceMHz(state.field);
  const s = signal(state.field, state.rf);
  let match = T('info.off');
  if (s > 0.55) match = T('info.on');
  else if (s > 0.12) match = T('info.near');
  return [
    [T('info.resonance'), f0.toFixed(1) + ' MHz'],
    [T('info.rf'), state.rf.toFixed(1) + ' MHz'],
    [T('info.signal'), Math.round(s * 100) + '%'],
    [T('info.match'), match],
  ];
}
