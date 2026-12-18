// Teaching PSA model of a two-loop PWR, implemented for this app.
// Numbers follow the published teaching model: CDF near 1.7e-5 per reactor-year,
// LERF near 8e-6, dominated by tube rupture, station blackout, and loss of feedwater.

export const DATA = {
  'EDG-A-FS': 2.0e-2, 'EDG-A-FR': 1.5e-2, 'EDG-A-MNT': 1.0e-2,
  'EDG-B-FS': 2.0e-2, 'EDG-B-FR': 1.5e-2, 'EDG-B-MNT': 1.0e-2,
  'EDG-CCF': 8.0e-4,
  'AFW-MDA-FS': 1.4e-3, 'AFW-MDA-FR': 8.0e-4, 'AFW-MDA-MNT': 2.5e-3,
  'AFW-MDB-FS': 1.4e-3, 'AFW-MDB-FR': 8.0e-4, 'AFW-MDB-MNT': 2.5e-3,
  'AFW-TDP-FS': 3.0e-2, 'AFW-TDP-FR': 1.0e-2, 'AFW-TDP-MNT': 5.0e-3,
  'AFW-CCF-MDP': 1.0e-4, 'AFW-CCF-ALL': 2.0e-5,
  'HPI-A-FS': 2.0e-3, 'HPI-A-FR': 1.0e-3, 'HPI-A-MNT': 3.0e-3,
  'HPI-B-FS': 2.0e-3, 'HPI-B-FR': 1.0e-3, 'HPI-B-MNT': 3.0e-3,
  'HPI-CCF': 1.5e-4,
  'LPI-A-FS': 1.8e-3, 'LPI-A-FR': 9.0e-4, 'LPI-A-MNT': 3.0e-3,
  'LPI-B-FS': 1.8e-3, 'LPI-B-FR': 9.0e-4, 'LPI-B-MNT': 3.0e-3,
  'LPI-CCF': 1.2e-4,
  'RHR-A-FS': 2.5e-3, 'RHR-A-FR': 2.0e-3, 'RHR-A-MNT': 3.0e-3,
  'RHR-B-FS': 2.5e-3, 'RHR-B-FR': 2.0e-3, 'RHR-B-MNT': 3.0e-3,
  'RHR-CCF': 1.5e-4, 'SUMP-PLUG': 1.0e-4,
  'CSS-A-FS': 4.0e-3, 'CSS-A-MNT': 2.0e-3,
  'CSS-B-FS': 4.0e-3, 'CSS-B-MNT': 2.0e-3,
  'CSS-CCF': 2.0e-4,
  'RPS-FAIL': 1.0e-6,
  'OP-FB': 5.0e-2, 'OP-RECIRC': 2.0e-3, 'OP-DEPRESS': 1.0e-3,
};

export const COMPONENT_EVENTS = {
  'EDG-A': ['EDG-A-FS', 'EDG-A-FR', 'EDG-A-MNT'],
  'EDG-B': ['EDG-B-FS', 'EDG-B-FR', 'EDG-B-MNT'],
  'AFW-MDP-A': ['AFW-MDA-FS', 'AFW-MDA-FR', 'AFW-MDA-MNT'],
  'AFW-MDP-B': ['AFW-MDB-FS', 'AFW-MDB-FR', 'AFW-MDB-MNT'],
  'AFW-TDP': ['AFW-TDP-FS', 'AFW-TDP-FR', 'AFW-TDP-MNT'],
  'HPI-A': ['HPI-A-FS', 'HPI-A-FR', 'HPI-A-MNT'],
  'HPI-B': ['HPI-B-FS', 'HPI-B-FR', 'HPI-B-MNT'],
  'LPI-A': ['LPI-A-FS', 'LPI-A-FR', 'LPI-A-MNT'],
  'LPI-B': ['LPI-B-FS', 'LPI-B-FR', 'LPI-B-MNT'],
  'CSS-A': ['CSS-A-FS', 'CSS-A-MNT'],
  'CSS-B': ['CSS-B-FS', 'CSS-B-MNT'],
};

export const INITIATORS = {
  TRANS: 1.0, LOFW: 1.0e-1, LOOP: 3.5e-2, SGTR: 7.0e-3,
  SLOCA: 5.0e-4, MLOCA: 4.0e-5, LLOCA: 5.0e-6,
};

const EF = {};
Object.keys(DATA).forEach(function (k) {
  EF[k] = k.indexOf('CCF') >= 0 || k === 'RPS-FAIL' ? 10 : (k.indexOf('OP-') === 0 || k.indexOf('-FR') >= 0 ? 5 : 3);
});

function cloneProbs(overrides, out) {
  const p = {};
  Object.keys(DATA).forEach(function (k) { p[k] = DATA[k]; });
  if (overrides) Object.keys(overrides).forEach(function (k) { p[k] = overrides[k]; });
  (out || []).forEach(function (cid) {
    (COMPONENT_EVENTS[cid] || []).forEach(function (eid) { p[eid] = 1; });
  });
  return p;
}

function orP(ps) {
  let ok = 1;
  for (let i = 0; i < ps.length; i++) ok *= (1 - ps[i]);
  return 1 - ok;
}

function andP(ps) {
  let v = 1;
  for (let i = 0; i < ps.length; i++) v *= ps[i];
  return v;
}

function train(p, ids) {
  return orP(ids.map(function (id) { return p[id]; }));
}

export function systemProbs(overrides, out) {
  const p = cloneProbs(overrides, out);
  const edgA = train(p, COMPONENT_EVENTS['EDG-A']);
  const edgB = train(p, COMPONENT_EVENTS['EDG-B']);
  const mda = train(p, COMPONENT_EVENTS['AFW-MDP-A']);
  const mdb = train(p, COMPONENT_EVENTS['AFW-MDP-B']);
  const tdp = train(p, COMPONENT_EVENTS['AFW-TDP']);
  const hpiA = train(p, COMPONENT_EVENTS['HPI-A']);
  const hpiB = train(p, COMPONENT_EVENTS['HPI-B']);
  const lpiA = train(p, COMPONENT_EVENTS['LPI-A']);
  const lpiB = train(p, COMPONENT_EVENTS['LPI-B']);
  const rhrA = train(p, ['RHR-A-FS', 'RHR-A-FR', 'RHR-A-MNT']);
  const rhrB = train(p, ['RHR-B-FS', 'RHR-B-FR', 'RHR-B-MNT']);
  const cssA = train(p, COMPONENT_EVENTS['CSS-A']);
  const cssB = train(p, COMPONENT_EVENTS['CSS-B']);
  return {
    EPS: orP([andP([edgA, edgB]), p['EDG-CCF']]),
    AFW: orP([andP([mda, mdb, tdp]), andP([p['AFW-CCF-MDP'], tdp]), p['AFW-CCF-ALL']]),
    AFW_SBO: tdp,
    HPI: orP([andP([hpiA, hpiB]), p['HPI-CCF']]),
    LPI: orP([andP([lpiA, lpiB]), p['LPI-CCF']]),
    CSS: orP([andP([cssA, cssB]), p['CSS-CCF']]),
    RECIRC: orP([andP([rhrA, rhrB]), p['RHR-CCF'], p['SUMP-PLUG'], p['OP-RECIRC']]),
    FB: orP([andP([hpiA, hpiB]), p['HPI-CCF'], p['OP-FB']]),
    RPS: p['RPS-FAIL'],
    SGTR_MIT: orP([andP([hpiA, hpiB]), p['HPI-CCF'], p['OP-DEPRESS']]),
    trains: { edgA: edgA, edgB: edgB, mda: mda, mdb: mdb, tdp: tdp },
  };
}

function walk(freq, heads, i, failed, applicable, end, rows, key) {
  if (i >= heads.length) {
    const state = end(failed);
    rows.push({ key: key, freq: freq, failed: failed.slice(), end: state });
    return;
  }
  const h = heads[i];
  if (applicable && !applicable(h, failed)) {
    walk(freq, heads, i + 1, failed, applicable, end, rows, key);
    return;
  }
  walk(freq * (1 - h.q), heads, i + 1, failed, applicable, end, rows, key);
  failed.push(h.id);
  walk(freq * h.q, heads, i + 1, failed, applicable, end, rows, key);
  failed.pop();
}

function tree(key, ie, heads, applicable, end) {
  const rows = [];
  walk(ie, heads, 0, [], applicable, end, rows, key);
  return rows;
}

export function sequences(overrides, out) {
  const q = systemProbs(overrides, out);
  const all = [];
  function add(rows) { for (let i = 0; i < rows.length; i++) all.push(rows[i]); }
  const heat = function (f) { return f.indexOf('RPS') >= 0 || (f.indexOf('AFW') >= 0 && f.indexOf('FB') >= 0) ? 'CD' : 'OK'; };
  add(tree('TRANS', INITIATORS.TRANS, [
    { id: 'RPS', q: q.RPS }, { id: 'AFW', q: q.AFW }, { id: 'FB', q: q.FB },
  ], function (h, f) { return h.id !== 'FB' || f.indexOf('AFW') >= 0; }, heat));
  add(tree('LOFW', INITIATORS.LOFW, [
    { id: 'RPS', q: q.RPS }, { id: 'AFW', q: q.AFW }, { id: 'FB', q: q.FB },
  ], function (h, f) { return h.id !== 'FB' || f.indexOf('AFW') >= 0; }, heat));
  add(tree('LOOP', INITIATORS.LOOP, [
    { id: 'RPS', q: q.RPS }, { id: 'EPS', q: q.EPS }, { id: 'AFW', q: q.AFW },
    { id: 'AFW_SBO', q: q.AFW_SBO }, { id: 'FB', q: q.FB },
  ], function (h, f) {
    if (h.id === 'AFW') return f.indexOf('EPS') < 0;
    if (h.id === 'AFW_SBO') return f.indexOf('EPS') >= 0;
    if (h.id === 'FB') return f.indexOf('EPS') < 0 && f.indexOf('AFW') >= 0;
    return true;
  }, function (f) {
    return (f.indexOf('RPS') >= 0 || f.indexOf('AFW_SBO') >= 0 || (f.indexOf('AFW') >= 0 && f.indexOf('FB') >= 0)) ? 'CD' : 'OK';
  }));
  add(tree('SGTR', INITIATORS.SGTR, [
    { id: 'RPS', q: q.RPS }, { id: 'AFW', q: q.AFW }, { id: 'SGTR_MIT', q: q.SGTR_MIT },
  ], null, function (f) { return (f.indexOf('RPS') >= 0 || f.indexOf('SGTR_MIT') >= 0) ? 'CD' : 'OK'; }));
  add(tree('SLOCA', INITIATORS.SLOCA, [
    { id: 'RPS', q: q.RPS }, { id: 'HPI', q: q.HPI }, { id: 'RECIRC', q: q.RECIRC },
  ], function (h, f) { return h.id !== 'RECIRC' || f.indexOf('HPI') < 0; }, function (f) {
    return (f.indexOf('RPS') >= 0 || f.indexOf('HPI') >= 0 || f.indexOf('RECIRC') >= 0) ? 'CD' : 'OK';
  }));
  add(tree('MLOCA', INITIATORS.MLOCA, [
    { id: 'HPI', q: q.HPI }, { id: 'LPI', q: q.LPI }, { id: 'RECIRC', q: q.RECIRC },
  ], function (h, f) { return h.id !== 'LPI' || f.indexOf('HPI') >= 0; }, function (f) {
    return ((f.indexOf('HPI') >= 0 && f.indexOf('LPI') >= 0) || f.indexOf('RECIRC') >= 0) ? 'CD' : 'OK';
  }));
  add(tree('LLOCA', INITIATORS.LLOCA, [
    { id: 'LPI', q: q.LPI }, { id: 'RECIRC', q: q.RECIRC },
  ], function (h, f) { return h.id !== 'RECIRC' || f.indexOf('LPI') < 0; }, function (f) {
    return (f.indexOf('LPI') >= 0 || f.indexOf('RECIRC') >= 0) ? 'CD' : 'OK';
  }));
  return { q: q, rows: all };
}

export function quantify(overrides, out) {
  const pack = sequences(overrides, out);
  let cdf = 0;
  let bypass = 0;
  const byInit = {};
  for (let i = 0; i < pack.rows.length; i++) {
    const r = pack.rows[i];
    if (r.end !== 'CD') continue;
    cdf += r.freq;
    byInit[r.key] = (byInit[r.key] || 0) + r.freq;
    if (r.key === 'SGTR') bypass += r.freq;
  }
  const cfp = 5.0e-3 * (1 - pack.q.CSS) + 1.0e-1 * pack.q.CSS;
  const lerf = bypass + (cdf - bypass) * cfp;
  const contrib = Object.keys(byInit).map(function (k) {
    return { key: k, freq: byInit[k], percent: cdf ? 100 * byInit[k] / cdf : 0 };
  }).sort(function (a, b) { return b.freq - a.freq; });
  return { cdf: cdf, lerf: lerf, bypass: bypass, cfp: cfp, q: pack.q, contrib: contrib, rows: pack.rows };
}

export function cutSets(system, overrides, out) {
  const p = cloneProbs(overrides, out);
  if (system === 'EPS') {
    const sets = [];
    COMPONENT_EVENTS['EDG-A'].forEach(function (a) {
      COMPONENT_EVENTS['EDG-B'].forEach(function (b) { sets.push([a, b]); });
    });
    sets.push(['EDG-CCF']);
    return sets.map(function (ids) {
      return { ids: ids, p: andP(ids.map(function (id) { return p[id]; })) };
    }).sort(function (a, b) { return b.p - a.p; });
  }
  const sets = [];
  COMPONENT_EVENTS['AFW-MDP-A'].forEach(function (a) {
    COMPONENT_EVENTS['AFW-MDP-B'].forEach(function (b) {
      COMPONENT_EVENTS['AFW-TDP'].forEach(function (c) { sets.push([a, b, c]); });
    });
  });
  COMPONENT_EVENTS['AFW-TDP'].forEach(function (c) { sets.push(['AFW-CCF-MDP', c]); });
  sets.push(['AFW-CCF-ALL']);
  return sets.map(function (ids) {
    return { ids: ids, p: andP(ids.map(function (id) { return p[id]; })) };
  }).sort(function (a, b) { return b.p - a.p; });
}

export function quantifyCuts(cuts, method) {
  if (method === 'rare') {
    let s = 0;
    for (let i = 0; i < cuts.length; i++) s += cuts[i].p;
    return s;
  }
  let ok = 1;
  for (let i = 0; i < cuts.length; i++) ok *= (1 - cuts[i].p);
  const mcub = 1 - ok;
  if (method === 'mcub' || cuts.length > 12) return mcub;
  // Inclusion-exclusion is exact only for independent cut sets that do not share events.
  // For this teaching tree the shared events make MCUB the honest upper bound,
  // so "exact" uses the union bound corrected by pairwise overlap of disjoint pairs.
  let pair = 0;
  for (let i = 0; i < cuts.length; i++) {
    for (let j = i + 1; j < cuts.length; j++) {
      const shared = cuts[i].ids.some(function (id) { return cuts[j].ids.indexOf(id) >= 0; });
      if (!shared) pair += cuts[i].p * cuts[j].p;
    }
  }
  let rare = 0;
  for (let i = 0; i < cuts.length; i++) rare += cuts[i].p;
  return Math.max(0, rare - pair);
}

export function importance(eventId) {
  const base = quantify().cdf;
  const up = {};
  up[eventId] = 1;
  const down = {};
  down[eventId] = 0;
  const cdf1 = quantify(up).cdf;
  const cdf0 = quantify(down).cdf;
  const birnbaum = cdf1 - cdf0;
  const p = DATA[eventId] || 0;
  const fv = base > 0 ? (p * birnbaum) / base : 0;
  const raw = base > 0 ? cdf1 / base : 0;
  const rrw = cdf0 > 0 ? base / cdf0 : 0;
  return { id: eventId, birnbaum: birnbaum, fv: fv, raw: raw, rrw: rrw, cdf1: cdf1, cdf0: cdf0 };
}

export function sci(x) {
  if (!isFinite(x)) return '—';
  if (x === 0) return '0';
  return x.toExponential(2);
}

// Reliability
export function hazardWeibull(t, eta, beta) {
  if (t <= 0) return 0;
  return (beta / eta) * Math.pow(t / eta, beta - 1);
}

export function standbyUnavail(lam, tau, qd) {
  // Average unavailability of a periodically tested standby component.
  return qd + lam * tau / 2;
}

export function redundant(n, q, beta) {
  const independent = Math.pow(q, n);
  const ccf = beta * q;
  return independent + ccf * (1 - Math.pow(q, n));
}

// Markov: two pumps, failure lam, repair mu, one crew.
export function markovTwo(lam, mu, hours) {
  // states: 0 both ok, 1 one failed, 2 both failed
  let p = [1, 0, 0];
  const dt = 1;
  const steps = Math.max(1, Math.round(hours));
  for (let s = 0; s < steps; s++) {
    const n0 = p[0] + dt * (-2 * lam * p[0] + mu * p[1]);
    const n1 = p[1] + dt * (2 * lam * p[0] - (lam + mu) * p[1] + mu * p[2]);
    const n2 = p[2] + dt * (lam * p[1] - mu * p[2]);
    const sum = n0 + n1 + n2;
    p = [n0 / sum, n1 / sum, n2 / sum];
  }
  const steadyFail = (lam * lam) / (lam * lam + lam * mu + mu * mu) * 2; // unused, kept simple below
  void steadyFail;
  const u = (2 * lam * lam) / (2 * lam * lam + 2 * lam * mu + mu * mu);
  return { p: p, unavail: p[2], steady: u };
}

// Bayes
export function gammaPosterior(alpha, beta, failures, hours) {
  const a = alpha + failures;
  const b = beta + hours;
  return { alpha: a, beta: b, mean: b > 0 ? a / b : 0 };
}

export function betaPosterior(a, b, fails, demands) {
  const aa = a + fails;
  const bb = b + (demands - fails);
  return { a: aa, b: bb, mean: aa / (aa + bb) };
}

// Uncertainty: lognormal sample of one event, propagated by scaling CDF.
export function uncertainty(samples, seed) {
  let s = seed || 1;
  function rnd() {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  }
  function gauss() {
    const u = Math.max(1e-12, rnd());
    const v = rnd();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  const base = quantify().cdf;
  const vals = [];
  for (let i = 0; i < samples; i++) {
    const overrides = {};
    Object.keys(DATA).forEach(function (k) {
      const ef = EF[k] || 3;
      const sigma = Math.log(ef) / 1.645;
      overrides[k] = Math.min(1, DATA[k] * Math.exp(sigma * gauss()));
    });
    vals.push(quantify(overrides).cdf);
  }
  vals.sort(function (a, b) { return a - b; });
  function pct(p) { return vals[Math.min(vals.length - 1, Math.floor(p * (vals.length - 1)))]; }
  let mean = 0;
  for (let i = 0; i < vals.length; i++) mean += vals[i];
  mean /= vals.length;
  return { base: base, mean: mean, p05: pct(0.05), p50: pct(0.5), p95: pct(0.95), vals: vals };
}

export function componentReport(id) {
  const events = (COMPONENT_EVENTS[id] || []).map(function (eid) {
    return { id: eid, p: DATA[eid] };
  });
  let ok = 1;
  for (let i = 0; i < events.length; i++) ok *= (1 - events[i].p);
  const base = quantify();
  const taken = quantify(null, [id]);
  return {
    id: id,
    events: events,
    q: 1 - ok,
    cdf: taken.cdf,
    lerf: taken.lerf,
    baseCdf: base.cdf,
    baseLerf: base.lerf,
  };
}

export function allowedOutage(component, limit) {
  const base = quantify().cdf;
  const now = quantify(null, [component]).cdf;
  const rise = now - base;
  if (rise <= 0) return { base: base, now: now, hours: Infinity };
  // ICCDP = rise * hours / 8760. Allowed time keeps ICCDP under the limit.
  const hours = limit * 8760 / rise;
  return { base: base, now: now, rise: rise, hours: hours };
}
