// Ionization current falls as smoke captures the ions the alpha particles made.
export function fraction(smokePercent) {
  const s = Math.max(0, smokePercent) / 100;
  return 1 / (1 + 4 * s);
}

export function alarmOn(smokePercent) {
  return fraction(smokePercent) < 0.45;
}

export function explain(state, T) {
  const f = fraction(state.smoke);
  return T('explain', {
    current: String(Math.round(f * 100)),
    alarm: alarmOn(state.smoke) ? T('info.yes') : T('info.no'),
  });
}

export function rows(state, T) {
  const f = fraction(state.smoke);
  return [
    [T('info.current'), Math.round(f * 100) + '%'],
    [T('info.alarm'), alarmOn(state.smoke) ? T('info.yes') : T('info.no')],
  ];
}
