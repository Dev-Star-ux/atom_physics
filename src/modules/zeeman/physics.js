// Normal Zeeman effect: a spectral line splits into three when a magnetic field is applied.
// The side lines sit ±μB B away from the centre. μB = 5.788×10⁻⁵ eV/T.

export const MU_B_EV = 5.788e-5;
export const HC_EV_NM = 1239.8;
export const LINE_NM = 643.8;

export function shiftEv(fieldT) {
  return MU_B_EV * Math.max(0, fieldT);
}

export function shiftNm(fieldT, lineNm) {
  const lambda = lineNm == null ? LINE_NM : lineNm;
  const dE = shiftEv(fieldT);
  const e = HC_EV_NM / lambda;
  return lambda * dE / e;
}
