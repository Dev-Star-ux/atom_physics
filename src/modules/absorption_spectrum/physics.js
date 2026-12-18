// Visible lines used to show that emission and absorption share the same wavelengths.
// Positions are mapped across 380–720 nm.

export const GASES = [
  {
    id: 'hydrogen',
    lines: [
      { nm: 656, color: '#ff5a5a', name: 'Hα' },
      { nm: 486, color: '#3d9bff', name: 'Hβ' },
      { nm: 434, color: '#8eb6ff', name: 'Hγ' },
    ],
  },
  {
    id: 'helium',
    lines: [
      { nm: 668, color: '#ff7a45', name: '668' },
      { nm: 588, color: '#ffe14a', name: '588' },
      { nm: 502, color: '#5dcc6a', name: '502' },
      { nm: 447, color: '#6aa6ff', name: '447' },
    ],
  },
  {
    id: 'sodium',
    lines: [
      { nm: 589, color: '#ffe14a', name: 'D' },
    ],
  },
];

export function lineLeft(nm) {
  return (nm - 380) / (720 - 380) * 100;
}
