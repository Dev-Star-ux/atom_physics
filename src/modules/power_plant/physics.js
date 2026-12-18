// A power reactor, not a weapon. Control rods set k near 1.
// Power follows a slow point-kinetics step so the turbine speed is visible.

export function kOf(rodPercent) {
  const rod = Math.max(0, Math.min(100, rodPercent)) / 100;
  return 1.08 - 0.16 * rod;
}

export function stepPower(power, k, dt) {
  const tau = 3.2;
  let next = power + ((k - 1) / tau) * power * dt;
  if (next < 0.05) next = 0.05;
  if (next > 1.25) next = 1.25;
  return next;
}

export function explain(state, T, scene) {
  const k = kOf(state.rod);
  const power = scene && scene.power != null ? scene.power : 0.5;
  let status = T('info.steady');
  if (k > 1.02) status = T('info.rising');
  else if (k < 0.98) status = T('info.falling');
  return T('explain', { k: k.toFixed(3), power: String(Math.round(power * 100)), status: status });
}

export function rows(state, T, scene) {
  const k = kOf(state.rod);
  const power = scene && scene.power != null ? scene.power : 0.5;
  let status = T('info.steady');
  if (k > 1.02) status = T('info.rising');
  else if (k < 0.98) status = T('info.falling');
  return [
    [T('info.k'), k.toFixed(3)],
    [T('info.power'), Math.round(power * 100) + '%'],
    [T('info.status'), status],
  ];
}
