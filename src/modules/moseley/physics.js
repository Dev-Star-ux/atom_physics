// Moseley's law for the Kα line: 1/λ = (3/4) R (Z − 1)².
// The screening constant is 1 because one K electron is left behind.

const R_PER_M = 1.097e7;
const C = 2.99792458e8;

export const Z_MIN = 13;
export const Z_MAX = 30;

export const ELEMENTS = {
  13: 'Al', 14: 'Si', 15: 'P', 16: 'S', 17: 'Cl', 18: 'Ar',
  19: 'K', 20: 'Ca', 21: 'Sc', 22: 'Ti', 23: 'V', 24: 'Cr',
  25: 'Mn', 26: 'Fe', 27: 'Co', 28: 'Ni', 29: 'Cu', 30: 'Zn',
};

export const NAMES = {
  13: 'Aluminium', 14: 'Silicon', 15: 'Phosphorus', 16: 'Sulfur', 17: 'Chlorine', 18: 'Argon',
  19: 'Potassium', 20: 'Calcium', 21: 'Scandium', 22: 'Titanium', 23: 'Vanadium', 24: 'Chromium',
  25: 'Manganese', 26: 'Iron', 27: 'Cobalt', 28: 'Nickel', 29: 'Copper', 30: 'Zinc',
};

export function kAlphaNm(Z) {
  const invM = 0.75 * R_PER_M * (Z - 1) * (Z - 1);
  return 1e9 / invM;
}

export function frequencyHz(Z) {
  const lambdaM = kAlphaNm(Z) * 1e-9;
  return C / lambdaM;
}

export function sqrtFrequency(Z) {
  return Math.sqrt(frequencyHz(Z));
}
