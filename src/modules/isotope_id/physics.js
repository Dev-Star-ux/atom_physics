// Same kinetic energy, so the bend radius grows as the square root of mass.
// The 3D picture stretches the gaps so Ne-20, Ne-21, and Ne-22 can be told apart.
// The readout ratio is the true sqrt(m/20).

export const ISOTOPES = [
  { a: 20, pct: 90.48, name: 'Ne-20', color: 0x22d3ee },
  { a: 21, pct: 0.27, name: 'Ne-21', color: 0xfbbf24 },
  { a: 22, pct: 9.25, name: 'Ne-22', color: 0xc084fc },
];

export function trueRatio(a) {
  return Math.sqrt(a / 20);
}

export function displayRadius(a, field) {
  const b = Math.max(0.4, field);
  const stretch = 1 + (trueRatio(a) - 1) * 8;
  return (2.35 / b) * stretch;
}

export function explain(state, T) {
  return T('explain', { field: state.field.toFixed(2) });
}

export function rows(state, T) {
  const lines = [];
  for (let i = 0; i < ISOTOPES.length; i++) {
    const iso = ISOTOPES[i];
    lines.push([iso.name, iso.pct + '%   $\\sqrt{m/20}=' + trueRatio(iso.a).toFixed(3) + '$']);
  }
  lines.push([T('info.field'), state.field.toFixed(2) + ' T']);
  return lines;
}
