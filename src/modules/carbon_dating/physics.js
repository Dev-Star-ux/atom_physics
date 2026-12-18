export const HALF_LIFE_YEARS = 5730;

export function fractionLeft(years) {
  return Math.pow(0.5, years / HALF_LIFE_YEARS);
}

export function explain(state, T) {
  const f = fractionLeft(state.years);
  return T('explain', {
    years: String(Math.round(state.years)),
    left: (f * 100).toFixed(0),
    lives: (state.years / HALF_LIFE_YEARS).toFixed(2),
  });
}

export function rows(state, T) {
  const f = fractionLeft(state.years);
  const lives = state.years / HALF_LIFE_YEARS;
  return [
    [T('info.half'), HALF_LIFE_YEARS + ' y'],
    [T('info.lives'), lives.toFixed(2)],
    [T('info.left'), (f * 100).toFixed(2) + '%'],
  ];
}
