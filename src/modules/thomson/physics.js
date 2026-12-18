// Thomson (1904): positive charge is spread through a sphere of radius R.
// An electron inside feels a restoring force proportional to its distance
// from the centre, so it oscillates through the atom. There is no nucleus.

export function thomsonOmega(radius) {
  const R = Math.max(0.6, radius);
  return 1.7 / Math.pow(R, 1.5);
}
