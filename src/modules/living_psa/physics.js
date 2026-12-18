// Living PSA for a small cooling loop, following Chen, Zhang et al.,
// Annals of Nuclear Energy 143 (2020) 107406, Table 4 and the 0–1440 h case.
// Two pumps in parallel, two heat exchangers in parallel, one surge tank in series.
// The loop fails if the tank fails, or both pumps fail, or both heat exchangers fail.
// Weibull mission probability is conditional on having survived to the current hour.

export const HOUR_MAX = 1440;
export const MISSION_H = 24;
const Q_START = 4e-5;
const A_RUN = 3874;
const B_RUN = 5.6106;
const A_SB = 12540;
const B_SB = 5.6106;
const A_HX = 3889.8;
const B_HX = 5.7;
const A_TANK = 50455;
const B_TANK = 2.9661;

function weibullMission(age, a, b) {
  const years = age < 0 ? 0 : age;
  const ahead = Math.pow((years + MISSION_H) / a, b);
  const now = Math.pow(years / a, b);
  const gap = ahead - now;
  if (gap <= 0) return 0;
  return 1 - Math.exp(-gap);
}

function pumpFail(mode, age) {
  if (mode === 'fail') return 1;
  if (mode === 'run') return weibullMission(age, A_RUN, B_RUN);
  const standby = weibullMission(age, A_SB, B_SB);
  return 1 - (1 - Q_START) * (1 - standby);
}

// Real plant: swap at 720 h, pump A fails at 1008 h, repaired as new at 1080 h.
export function plantAt(hour) {
  const h = clampHour(hour);
  if (h < 720) {
    return { a: { mode: 'run', age: h }, b: { mode: 'sb', age: h } };
  }
  const aStandby = 720 * (A_SB / A_RUN);
  const bRunning = 720 * (A_RUN / A_SB);
  if (h < 1008) {
    return {
      a: { mode: 'sb', age: aStandby + (h - 720) },
      b: { mode: 'run', age: bRunning + (h - 720) },
    };
  }
  if (h < 1080) {
    return {
      a: { mode: 'fail', age: aStandby + (1008 - 720) },
      b: { mode: 'run', age: bRunning + (h - 720) },
    };
  }
  return {
    a: { mode: 'sb', age: h - 1080 },
    b: { mode: 'run', age: bRunning + (h - 720) },
  };
}

// A check every 120 h. The swap is on that grid. The failure at 1008 h
// is noticed at 1080 h, and the repair at 1080 h is noticed at 1200 h.
function believedAt(hour) {
  const h = clampHour(hour);
  if (h < 1008 || h >= 1200) return plantAt(h);
  const bRunning = 720 * (A_RUN / A_SB);
  const aStandby = 720 * (A_SB / A_RUN);
  if (h < 1080) {
    return {
      a: { mode: 'sb', age: aStandby + (h - 720) },
      b: { mode: 'run', age: bRunning + (h - 720) },
    };
  }
  return {
    a: { mode: 'fail', age: 0 },
    b: { mode: 'run', age: bRunning + (h - 720) },
  };
}

function clampHour(hour) {
  if (hour < 0) return 0;
  if (hour > HOUR_MAX) return HOUR_MAX;
  return hour;
}

function quantify(pumps, hour) {
  const qa = pumpFail(pumps.a.mode, pumps.a.age);
  const qb = pumpFail(pumps.b.mode, pumps.b.age);
  const hx = weibullMission(hour, A_HX, B_HX);
  const tank = weibullMission(hour, A_TANK, B_TANK);
  const risk = 1 - (1 - tank) * (1 - qa * qb) * (1 - hx * hx);
  return { qa: qa, qb: qb, hx: hx, tank: tank, risk: risk };
}

function fvOf(base, hour, pumps, key) {
  const trial = {
    a: { mode: pumps.a.mode, age: pumps.a.age },
    b: { mode: pumps.b.mode, age: pumps.b.age },
  };
  let hxA = weibullMission(hour, A_HX, B_HX);
  let hxB = hxA;
  let tank = weibullMission(hour, A_TANK, B_TANK);
  if (key === 'POA') trial.a = { mode: 'run', age: 0, perfect: true };
  if (key === 'POB') trial.b = { mode: 'run', age: 0, perfect: true };
  if (key === 'HEA') hxA = 0;
  if (key === 'HEB') hxB = 0;
  if (key === 'ST') tank = 0;
  const qa = trial.a.perfect ? 0 : pumpFail(trial.a.mode, trial.a.age);
  const qb = trial.b.perfect ? 0 : pumpFail(trial.b.mode, trial.b.age);
  const risk = 1 - (1 - tank) * (1 - qa * qb) * (1 - hxA * hxB);
  if (base <= 0) return 0;
  const drop = (base - risk) / base;
  return drop < 0 ? 0 : drop;
}

export function snapshot(hour) {
  const h = clampHour(hour);
  const pumps = plantAt(h);
  const q = quantify(pumps, h);
  const ids = ['ST', 'POA', 'POB', 'HEA', 'HEB'];
  const scored = [];
  for (let i = 0; i < ids.length; i++) {
    const id = ids[i];
    if (id === 'POA' && pumps.a.mode === 'fail') continue;
    if (id === 'POB' && pumps.b.mode === 'fail') continue;
    scored.push({ id: id, fv: fvOf(q.risk, h, pumps, id) });
  }
  scored.sort(function (a, b) { return b.fv - a.fv; });
  const ranks = [];
  for (let i = 0; i < scored.length; i++) {
    const item = scored[i];
    const last = ranks[ranks.length - 1];
    const prev = last && last.ids[last.ids.length - 1];
    const pumps = prev && (prev === 'POA' || prev === 'POB') && (item.id === 'POA' || item.id === 'POB');
    const hx = prev && (prev === 'HEA' || prev === 'HEB') && (item.id === 'HEA' || item.id === 'HEB');
    const bothZero = last && last.fv === 0 && item.fv === 0;
    const close = (pumps || hx) && (bothZero || (last.fv > 0 && item.fv > 0 && last.fv / item.fv < 1.25));
    if (close) last.ids.push(item.id);
    else ranks.push({ ids: [item.id], fv: item.fv });
  }
  const believed = believedAt(h);
  const lag = quantify(believed, h);
  return {
    hour: h,
    a: pumps.a,
    b: pumps.b,
    risk: q.risk,
    tank: q.tank,
    pumpA: q.qa,
    pumpB: q.qb,
    hx: q.hx,
    lagRisk: lag.risk,
    ranks: ranks,
    chapter: chapterOf(h),
    lag: lagOf(h),
  };
}

export function chapterOf(hour) {
  if (hour < 720) return 'early';
  if (hour < 1008) return 'swapped';
  if (hour < 1080) return 'failed';
  return 'repaired';
}

export function lagOf(hour) {
  if (hour >= 1008 && hour < 1080) return 'miss';
  if (hour >= 1080 && hour < 1200) return 'hold';
  return '';
}

export function modesFor(mode) {
  if (mode === 'run') return { FR: 'live', FB: 'off', FS: 'off', UV: 'off' };
  if (mode === 'sb') return { FR: 'off', FB: 'live', FS: 'live', UV: 'off' };
  return { FR: 'off', FB: 'off', FS: 'off', UV: 'certain' };
}

let cachedCurve = null;

export function riskCurve() {
  if (cachedCurve) return cachedCurve;
  const live = [];
  const lag = [];
  for (let h = 0; h <= HOUR_MAX; h += 12) {
    const pumps = plantAt(h);
    const believed = believedAt(h);
    live.push(quantify(pumps, h).risk);
    lag.push(quantify(believed, h).risk);
  }
  cachedCurve = { step: 12, live: live, lag: lag };
  return cachedCurve;
}

const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };

export function sci(x) {
  if (!(x > 0)) return '0';
  const exp = Math.floor(Math.log10(x));
  const man = x / Math.pow(10, exp);
  const digits = String(Math.abs(exp));
  let sup = '';
  for (let i = 0; i < digits.length; i++) sup += SUP[digits.charAt(i)];
  return man.toFixed(2) + ' × 10' + (exp < 0 ? '⁻' : '') + sup;
}
