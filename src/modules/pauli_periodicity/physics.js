// Ground-state orbital filling for Z = 1…36.
// Aufbau order, then Hund (spread parallel spins) and Pauli (pair with the opposite spin).
// Chromium and copper use their real configurations, which Hund's rule explains.

const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };

export const SUBSHELLS = [
  { id: '1s', n: 1, kind: 's', orbitals: 1 },
  { id: '2s', n: 2, kind: 's', orbitals: 1 },
  { id: '2p', n: 2, kind: 'p', orbitals: 3 },
  { id: '3s', n: 3, kind: 's', orbitals: 1 },
  { id: '3p', n: 3, kind: 'p', orbitals: 3 },
  { id: '4s', n: 4, kind: 's', orbitals: 1 },
  { id: '3d', n: 3, kind: 'd', orbitals: 5 },
  { id: '4p', n: 4, kind: 'p', orbitals: 3 },
];

export const ELEMENTS = [
  null,
  { z: 1, sym: 'H', name: 'Hydrogen', period: 1, group: 1 },
  { z: 2, sym: 'He', name: 'Helium', period: 1, group: 18 },
  { z: 3, sym: 'Li', name: 'Lithium', period: 2, group: 1 },
  { z: 4, sym: 'Be', name: 'Beryllium', period: 2, group: 2 },
  { z: 5, sym: 'B', name: 'Boron', period: 2, group: 13 },
  { z: 6, sym: 'C', name: 'Carbon', period: 2, group: 14 },
  { z: 7, sym: 'N', name: 'Nitrogen', period: 2, group: 15 },
  { z: 8, sym: 'O', name: 'Oxygen', period: 2, group: 16 },
  { z: 9, sym: 'F', name: 'Fluorine', period: 2, group: 17 },
  { z: 10, sym: 'Ne', name: 'Neon', period: 2, group: 18 },
  { z: 11, sym: 'Na', name: 'Sodium', period: 3, group: 1 },
  { z: 12, sym: 'Mg', name: 'Magnesium', period: 3, group: 2 },
  { z: 13, sym: 'Al', name: 'Aluminium', period: 3, group: 13 },
  { z: 14, sym: 'Si', name: 'Silicon', period: 3, group: 14 },
  { z: 15, sym: 'P', name: 'Phosphorus', period: 3, group: 15 },
  { z: 16, sym: 'S', name: 'Sulfur', period: 3, group: 16 },
  { z: 17, sym: 'Cl', name: 'Chlorine', period: 3, group: 17 },
  { z: 18, sym: 'Ar', name: 'Argon', period: 3, group: 18 },
  { z: 19, sym: 'K', name: 'Potassium', period: 4, group: 1 },
  { z: 20, sym: 'Ca', name: 'Calcium', period: 4, group: 2 },
  { z: 21, sym: 'Sc', name: 'Scandium', period: 4, group: 3 },
  { z: 22, sym: 'Ti', name: 'Titanium', period: 4, group: 4 },
  { z: 23, sym: 'V', name: 'Vanadium', period: 4, group: 5 },
  { z: 24, sym: 'Cr', name: 'Chromium', period: 4, group: 6 },
  { z: 25, sym: 'Mn', name: 'Manganese', period: 4, group: 7 },
  { z: 26, sym: 'Fe', name: 'Iron', period: 4, group: 8 },
  { z: 27, sym: 'Co', name: 'Cobalt', period: 4, group: 9 },
  { z: 28, sym: 'Ni', name: 'Nickel', period: 4, group: 10 },
  { z: 29, sym: 'Cu', name: 'Copper', period: 4, group: 11 },
  { z: 30, sym: 'Zn', name: 'Zinc', period: 4, group: 12 },
  { z: 31, sym: 'Ga', name: 'Gallium', period: 4, group: 13 },
  { z: 32, sym: 'Ge', name: 'Germanium', period: 4, group: 14 },
  { z: 33, sym: 'As', name: 'Arsenic', period: 4, group: 15 },
  { z: 34, sym: 'Se', name: 'Selenium', period: 4, group: 16 },
  { z: 35, sym: 'Br', name: 'Bromine', period: 4, group: 17 },
  { z: 36, sym: 'Kr', name: 'Krypton', period: 4, group: 18 },
];

export const Z_MAX = 36;

function blankOrbitals(n) {
  const boxes = [];
  for (let i = 0; i < n; i++) boxes.push({ up: false, down: false, up2: false, ghost: false });
  return boxes;
}

function cloneShells(shells) {
  return shells.map(function (s) {
    return {
      id: s.id,
      n: s.n,
      kind: s.kind,
      boxes: s.boxes.map(function (b) {
        return { up: b.up, down: b.down, up2: !!b.up2, ghost: !!b.ghost };
      }),
    };
  });
}

function countBoxes(boxes) {
  let n = 0;
  for (let i = 0; i < boxes.length; i++) {
    if (boxes[i].up) n += 1;
    if (boxes[i].down) n += 1;
    if (boxes[i].up2) n += 1;
  }
  return n;
}

export function superDigits(n) {
  return String(n).split('').map(function (ch) { return SUP[ch] || ch; }).join('');
}

function configFrom(shells) {
  const parts = [];
  for (let i = 0; i < shells.length; i++) {
    const c = countBoxes(shells[i].boxes);
    if (!c) continue;
    parts.push(shells[i].id + superDigits(c));
  }
  return parts.join(' ');
}

function placeAufbau(Z) {
  const shells = SUBSHELLS.map(function (s) {
    return { id: s.id, n: s.n, kind: s.kind, boxes: blankOrbitals(s.orbitals) };
  });
  let left = Z;
  let last = null;
  for (let s = 0; s < shells.length && left > 0; s++) {
    const boxes = shells[s].boxes;
    for (let i = 0; i < boxes.length && left > 0; i++) {
      boxes[i].up = true;
      left -= 1;
      last = { shell: shells[s].id, index: i, spin: 'up', paired: false };
    }
    for (let i = 0; i < boxes.length && left > 0; i++) {
      boxes[i].down = true;
      left -= 1;
      last = { shell: shells[s].id, index: i, spin: 'down', paired: true };
    }
  }
  return { shells: shells, last: last };
}

function applyException(model, z) {
  const shells = model.shells;
  const s4 = shells.filter(function (s) { return s.id === '4s'; })[0];
  const d3 = shells.filter(function (s) { return s.id === '3d'; })[0];
  if (!s4 || !d3) return model;
  if (z === 24) {
    s4.boxes[0].down = false;
    d3.boxes[4].up = true;
    model.last = { shell: '3d', index: 4, spin: 'up', paired: false, exception: 'cr' };
  } else if (z === 29) {
    s4.boxes[0].down = false;
    d3.boxes[4].down = true;
    model.last = { shell: '3d', index: 4, spin: 'down', paired: true, exception: 'cu' };
  }
  return model;
}

export function buildAtom(Z) {
  const z = Math.max(1, Math.min(Z_MAX, Z | 0));
  const model = placeAufbau(z);
  if (z === 24 || z === 29) applyException(model, z);
  const element = ELEMENTS[z];
  const above = elementAbove(element);
  return {
    z: z,
    element: element,
    above: above,
    shells: model.shells,
    last: model.last,
    config: configFrom(model.shells),
    demo: demoOf(model.shells, element),
  };
}

export function elementAbove(element) {
  if (!element) return null;
  let found = null;
  for (let z = 1; z < element.z; z++) {
    const other = ELEMENTS[z];
    if (other.group === element.group) found = other;
  }
  return found;
}

function demoOf(shells, element) {
  let chosen = null;
  for (let i = shells.length - 1; i >= 0; i--) {
    const count = countBoxes(shells[i].boxes);
    const cap = shells[i].boxes.length * 2;
    if (shells[i].boxes.length > 1 && count > 0 && count < cap) {
      chosen = shells[i];
      break;
    }
  }
  if (!chosen) {
    return {
      example: true,
      titleShell: '2p',
      elementName: 'Carbon',
      count: 2,
      orbitalCount: 3,
      arrangements: arrangements(3, 2),
    };
  }
  const count = countBoxes(chosen.boxes);
  return {
    example: false,
    titleShell: chosen.id,
    elementName: element.name,
    count: count,
    orbitalCount: chosen.boxes.length,
    arrangements: arrangements(chosen.boxes.length, count),
  };
}

export function arrangements(orbitalCount, electrons) {
  const correct = blankOrbitals(orbitalCount);
  let left = electrons;
  for (let i = 0; i < orbitalCount && left > 0; i++) {
    correct[i].up = true;
    left -= 1;
  }
  for (let i = 0; i < orbitalCount && left > 0; i++) {
    correct[i].down = true;
    left -= 1;
  }

  const hundBad = blankOrbitals(orbitalCount);
  left = electrons;
  for (let i = 0; i < orbitalCount && left > 0; i++) {
    hundBad[i].up = true;
    left -= 1;
    if (left > 0) {
      hundBad[i].down = true;
      left -= 1;
    }
  }

  const pauliBad = blankOrbitals(orbitalCount);
  left = electrons;
  if (left >= 2) {
    pauliBad[0].up = true;
    pauliBad[0].up2 = true;
    left -= 2;
  } else if (left === 1) {
    pauliBad[0].up = true;
    pauliBad[0].ghost = true;
    left = 0;
  }
  for (let i = 1; i < orbitalCount && left > 0; i++) {
    pauliBad[i].up = true;
    left -= 1;
    if (left > 0) {
      pauliBad[i].down = true;
      left -= 1;
    }
  }

  return { correct: correct, hundBad: hundBad, pauliBad: pauliBad };
}

export function outerCount(atom) {
  let maxN = 1;
  for (let i = 0; i < atom.shells.length; i++) {
    if (countBoxes(atom.shells[i].boxes) > 0 && atom.shells[i].n > maxN) maxN = atom.shells[i].n;
  }
  let n = 0;
  for (let i = 0; i < atom.shells.length; i++) {
    if (atom.shells[i].n === maxN) n += countBoxes(atom.shells[i].boxes);
  }
  return n;
}

export { cloneShells };
