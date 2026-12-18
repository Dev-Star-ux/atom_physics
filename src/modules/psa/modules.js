// PSA teaching labs. Each picture uses plain names and a diagram of the law.
import { definePsa } from './lab.js';
import { backdrop, card, text, wrap, meter, arrow, named } from './paint.js';
import {
  quantify, cutSets, quantifyCuts, importance, sci, systemProbs,
  hazardWeibull, standbyUnavail, redundant, markovTwo,
  gammaPosterior, betaPosterior, uncertainty, allowedOutage, componentReport, INITIATORS,
} from './engine.js';

function outList(state, keys) {
  const out = [];
  keys.forEach(function (k) { if (state[k]) out.push(k); });
  return out;
}

const PLANT_KEYS = ['EDG-A', 'EDG-B', 'AFW-MDP-A', 'AFW-MDP-B', 'AFW-TDP', 'CSS-A', 'CSS-B'];

const ROLE = {
  'EDG-A': 'Diesel A starts when the grid is lost and powers the motor-driven pumps. Emergency power is lost only when both diesels fail, or when one cause fails both together.',
  'EDG-B': 'Diesel B is the second backup supply. If diesel A is already out, this diesel is all that stands between a loss of offsite power and a station blackout.',
  'AFW-MDP-A': 'Feed pump A is an electric pump that sends water to the steam generators after a trip. Feedwater is lost only when every pump is lost.',
  'AFW-MDP-B': 'Feed pump B is the second electric feed pump. One pump is enough. The system fails when this pump, pump A, and the turbine pump are all unavailable.',
  'AFW-TDP': 'The turbine pump is driven by steam, not by the diesels. During a station blackout it is the only feed pump that can still run.',
  'CSS-A': 'Spray train A cools the containment after the core is damaged. It does not prevent core damage. It lowers the chance of a large early release.',
  'CSS-B': 'Spray train B is the second spray train. Containment spray is lost only when both trains fail, or when one cause fails both.',
};

const PATH_WHY = {
  SGTR: 'A ruptured steam-generator tube leaks past the containment wall, so this whole share is also a large early release.',
  LOOP: 'Offsite power is gone. The core is damaged if the diesels fail and the turbine pump cannot feed the steam generators.',
  TRANS: 'Reactor trips are common. Damage follows only when feedwater and then feed-and-bleed both fail, but the trips are frequent enough that the product is still large.',
  LOFW: 'Normal feedwater is already lost, so only the auxiliary pumps and feed-and-bleed remain.',
  SLOCA: 'A small pipe break needs high-pressure injection and then recirculation. The break itself is rare.',
  MLOCA: 'A medium break needs injection and recirculation, and it is rarer than the small break.',
  LLOCA: 'A large break is the rarest initiator. Low-pressure injection and recirculation have to fail.',
};

function componentCard(id, isOut, limit) {
  const rep = componentReport(id);
  const times = rep.baseCdf > 0 ? rep.cdf / rep.baseCdf : 1;
  const aot = allowedOutage(id, limit);
  const hours = isFinite(aot.hours) ? aot.hours.toFixed(0) + ' hours' : 'there is no extra core-damage risk';
  const modes = rep.events.map(function (e) { return named(e.id) + ' (' + sci(e.p) + ')'; }).join('; ');
  const lines = [
    ROLE[id] || named(id),
    isOut ? 'It is out of service, so each of those failures is treated as certain. That is already inside the total above.' : 'It is in service. On a demand it is unavailable about ' + (rep.q * 100).toFixed(1) + '% of the time.',
    'Ways it fails: ' + modes + '.',
  ];
  if (Math.abs(rep.cdf - rep.baseCdf) / Math.max(rep.baseCdf, 1e-12) < 0.05) {
    lines.push('Taking it out barely moves core damage, from ' + sci(rep.baseCdf) + ' to ' + sci(rep.cdf) + '. It does move the large early release, from ' + sci(rep.baseLerf) + ' to ' + sci(rep.lerf) + '.');
  } else {
    lines.push('Taking it out raises core damage from ' + sci(rep.baseCdf) + ' to ' + sci(rep.cdf) + ' (' + times.toFixed(1) + ' times). At this limit it may stay out for about ' + hours + '.');
  }
  return { title: named(id), lines: lines };
}

function riskStory(state) {
  const out = outList(state, PLANT_KEYS);
  const now = quantify(null, out);
  const base = quantify();
  const parts = [
    'Core damage, ' + sci(now.cdf) + ' per reactor-year, is the sum of every path that damages the core. It is not one accident. Each share below is one initiator multiplied by the chance the safety functions on that path fail.',
  ];
  now.contrib.forEach(function (row) {
    parts.push(named(row.key) + ' is ' + row.percent.toFixed(0) + '% of the total (' + sci(row.freq) + '). ' + (PATH_WHY[row.key] || ''));
  });
  const rest = Math.max(0, now.cdf - now.bypass);
  parts.push('Large early release is ' + sci(now.lerf) + '. Tube rupture contributes ' + sci(now.bypass) + ' directly, because that leak leaves containment. The other core damage, ' + sci(rest) + ', is multiplied by the chance containment then fails, ' + (now.cfp * 100).toFixed(2) + '%. Sprays working keep that chance near 0.5%. Sprays failed raise it to about 10%.');
  if (!out.length) {
    parts.push('Nothing shown is out of service, so this is the full-plant total, ' + sci(base.cdf) + '. Take a diesel or the turbine pump out and the blackout paths grow. Take a spray train out and core damage stays almost still, while the large early release moves.');
  } else {
    const times = base.cdf > 0 ? now.cdf / base.cdf : 1;
    parts.push(out.map(named).join(', ') + (out.length > 1 ? ' are' : ' is') + ' out of service, so those failures are certain. Core damage moves from ' + sci(base.cdf) + ' at the full plant to ' + sci(now.cdf) + ' now, ' + times.toFixed(1) + ' times. Large early release moves from ' + sci(base.lerf) + ' to ' + sci(now.lerf) + '.');
  }
  return parts;
}

function cutPhrase(ids) {
  return ids.map(named).join(' and ');
}

export const PSA_MODULES = [
  definePsa({
    id: 'psa_overview',
    icon: '①',
    initial: { level: 1 },
    sliders: [{ key: 'level', min: 1, max: 3, step: 1, decimals: 0 }],
    compute: function (s) {
      const r = quantify();
      const level = Math.round(s.level);
      const lesson = [
        'Level 1 asks: is the core damaged, and how often?',
        'Level 2 asks: if the core is damaged, does the containment hold?',
        'Level 3 asks: if material escapes, who is affected?',
      ][level - 1];
      return {
        lines: [
          'Core damage ' + sci(r.cdf) + ' per reactor-year',
          'Large early release ' + sci(r.lerf) + ' per reactor-year',
          'Largest share: ' + named(r.contrib[0].key),
        ],
        explain: lesson,
        result: r,
      };
    },
    draw: function (c, w, h, state, pack) {
      backdrop(c, w, h);
      const r = pack.result;
      const levels = [
        ['1', 'Core damage', 'Safety systems succeed or the core is damaged.', 'CDF'],
        ['2', 'Containment', 'The damaged core stays inside, or material escapes.', 'LERF'],
        ['3', 'People and land', 'The release is followed through weather and population.', 'Dose'],
      ];
      const selected = Math.round(state.level);
      const narrow = w < 700;
      const leftW = narrow ? w - 36 : Math.min(400, w * 0.46);
      levels.forEach(function (row, i) {
        const y = 16 + i * 74;
        const on = selected === i + 1;
        card(c, 18, y, leftW, 66, {
          fill: on ? 'rgba(63,167,214,0.22)' : 'rgba(255,255,255,0.04)',
          stroke: on ? '#7dd3fc' : 'rgba(255,255,255,0.1)',
        });
        text(c, row[0], 32, y + 14, { size: 20, weight: '700', color: on ? '#7dd3fc' : '#8aa0b4' });
        text(c, row[1], 60, y + 12, { size: 15, weight: '700' });
        wrap(c, row[2], 60, y + 34, leftW - 78, { size: 12, color: '#c5d0de' });
      });
      const blockY = narrow ? 16 + 3 * 74 + 8 : 16;
      const x = narrow ? 18 : 18 + leftW + 16;
      const mw = narrow ? (w - 48) / 2 : w - x - 18;
      card(c, x, blockY, mw, 70, { fill: 'rgba(216,164,65,0.12)', stroke: '#d9a441' });
      text(c, 'Core damage', x + 12, blockY + 10, { size: 12, color: '#d9a441' });
      text(c, sci(r.cdf), x + 12, blockY + 30, { size: 22, weight: '700' });
      const x2 = narrow ? x + mw + 12 : x;
      const y2 = narrow ? blockY : blockY + 82;
      card(c, x2, y2, mw, 70, { fill: 'rgba(200,80,60,0.12)', stroke: '#e07a68' });
      text(c, 'Large early release', x2 + 12, y2 + 10, { size: 12, color: '#e07a68' });
      text(c, sci(r.lerf), x2 + 12, y2 + 30, { size: 22, weight: '700' });
      const listX = narrow ? 18 : x;
      const listW = narrow ? w - 40 : w - x - 28;
      const listY = narrow ? blockY + 86 : blockY + 168;
      text(c, 'Where the risk comes from', listX, listY, { size: 14, weight: '700' });
      r.contrib.slice(0, 4).forEach(function (row, i) {
        meter(c, listX, listY + 26 + i * 46, listW, named(row.key), row.percent.toFixed(0) + '%', row.percent / 100, '#3fa7d6');
      });
    },
  }),

  definePsa({
    id: 'psa_reliability',
    icon: 'λ',
    initial: { lambda: 1e-4, tau: 720, beta: 0.05, n: 2, shape: 1 },
    sliders: [
      { key: 'lambda', min: 1e-6, max: 1e-3, step: 1e-6, decimals: 6 },
      { key: 'tau', min: 24, max: 2160, step: 24, decimals: 0, unit: ' h' },
      { key: 'beta', min: 0, max: 0.3, step: 0.01, decimals: 2 },
      { key: 'n', min: 1, max: 4, step: 1, decimals: 0 },
      { key: 'shape', min: 0.5, max: 3, step: 0.1, decimals: 1 },
    ],
    compute: function (s) {
      const q = standbyUnavail(s.lambda, s.tau, 0.001);
      const sys = redundant(Math.round(s.n), q, s.beta);
      return {
        lines: [
          'One standby train is unavailable about ' + sci(q) + ' of the time',
          Math.round(s.n) + ' trains together are unavailable about ' + sci(sys),
        ],
        explain: 'A longer wait between tests leaves a failed standby train hidden. Common cause keeps a floor under the benefit of extra trains.',
        q: q, sys: sys,
      };
    },
    draw: function (c, w, h, state, pack) {
      backdrop(c, w, h);
      text(c, 'Failure rate through the life of a part', 28, 18, { size: 18, weight: '700' });
      const left = 48;
      const right = w - 36;
      const top = 70;
      const bot = h * 0.58;
      c.strokeStyle = 'rgba(255,255,255,0.18)';
      c.beginPath();
      c.moveTo(left, top);
      c.lineTo(left, bot);
      c.lineTo(right, bot);
      c.stroke();
      c.strokeStyle = '#7dd3fc';
      c.lineWidth = 3;
      c.beginPath();
      for (let i = 0; i <= 90; i++) {
        const t = 200 + i * 90;
        const hz = hazardWeibull(t, 8000, state.shape) + hazardWeibull(14000 - t, 9000, 2.4) * 0.2;
        const x = left + i * ((right - left) / 90);
        const y = bot - Math.min(1, hz * 3500) * (bot - top - 10);
        if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.stroke();
      text(c, 'early life', left, bot + 10, { size: 12, color: '#9fb0c6' });
      text(c, 'useful life', (left + right) / 2, bot + 10, { size: 12, align: 'center', color: '#9fb0c6' });
      text(c, 'wear-out', right, bot + 10, { size: 12, align: 'right', color: '#9fb0c6' });
      const n = Math.round(state.n);
      const slot = Math.min(120, (w - 48) / (n + 1.6));
      for (let i = 0; i < n; i++) {
        const x = 24 + i * slot;
        card(c, x, bot + 40, slot - 10, 58, { fill: 'rgba(63,167,214,0.12)', stroke: '#3fa7d6' });
        text(c, 'Train ' + (i + 1), x + 10, bot + 50, { size: 13, weight: '700' });
        text(c, 'standby', x + 10, bot + 70, { size: 12, color: '#9fb0c6' });
      }
      const cx = 24 + n * slot;
      card(c, cx, bot + 40, w - cx - 24, 58, { fill: 'rgba(200,80,60,0.14)', stroke: '#e07a68' });
      text(c, 'Common cause', cx + 10, bot + 50, { size: 13, weight: '700' });
      wrap(c, (state.beta * 100).toFixed(0) + '% of failures hit every train', cx + 10, bot + 70, w - cx - 44, { size: 12, color: '#f0c2ba' });
    },
  }),

  definePsa({
    id: 'psa_fault_tree',
    icon: '⌂',
    initial: { system: 'AFW', method: 'mcub' },
    choices: [
      { key: 'system', options: ['AFW', 'EPS'] },
      { key: 'method', options: ['rare', 'mcub', 'exact'] },
    ],
    compute: function (s) {
      const cuts = cutSets(s.system);
      const q = quantifyCuts(cuts, s.method);
      const names = { rare: 'rare-event sum', mcub: 'upper bound', exact: 'corrected sum' };
      return {
        lines: [
          'Chance the system is failed: ' + sci(q),
          'Counted with the ' + names[s.method],
          'Most important combination: ' + cutPhrase(cuts[0].ids),
        ],
        explain: s.system === 'AFW'
          ? 'Feedwater is lost only when every pump is lost, or when one common failure takes them together.'
          : 'Emergency power is lost when both diesels fail, or when one common failure takes both.',
        cuts: cuts, q: q,
      };
    },
    draw: function (c, w, h, state, pack) {
      backdrop(c, w, h);
      const title = state.system === 'AFW' ? 'Feedwater is lost' : 'Emergency power is lost';
      card(c, w / 2 - 130, 18, 260, 48, { fill: 'rgba(200,80,60,0.18)', stroke: '#e07a68' });
      text(c, title, w / 2, 32, { size: 16, weight: '700', align: 'center' });
      const branches = state.system === 'AFW'
        ? ['All three pumps fail', 'Motor pumps fail together and the turbine pump fails', 'One cause fails every pump']
        : ['Diesel A and diesel B both fail', 'One cause fails both diesels'];
      branches.forEach(function (label, i) {
        const x = 20 + i * ((w - 40) / branches.length);
        const bw = (w - 40) / branches.length - 10;
        arrow(c, w / 2, 66, x + bw / 2, 100, '#7aa2c4');
        card(c, x, 104, bw, 88, { fill: 'rgba(63,167,214,0.1)', stroke: '#3fa7d6' });
        wrap(c, label, x + 8, 114, bw - 16, { size: 12 });
      });
      text(c, 'Smallest combinations that fail the system', 20, 208, { size: 14, weight: '700' });
      pack.cuts.slice(0, 4).forEach(function (cut, i) {
        const y = 234 + i * 58;
        card(c, 16, y, w - 32, 50, { fill: i === 0 ? 'rgba(216,164,65,0.14)' : 'rgba(255,255,255,0.04)', stroke: i === 0 ? '#d9a441' : 'rgba(255,255,255,0.1)' });
        wrap(c, cutPhrase(cut.ids), 28, y + 8, w - 120, { size: 12 });
        text(c, sci(cut.p), w - 28, y + 16, { size: 13, weight: '700', align: 'right', color: '#d9a441' });
      });
    },
  }),

  definePsa({
    id: 'psa_event_tree',
    icon: '⑂',
    initial: { initiator: 'LOOP' },
    choices: [{ key: 'initiator', options: ['TRANS', 'LOFW', 'LOOP', 'SGTR', 'SLOCA'] }],
    compute: function (s) {
      const r = quantify();
      const rows = r.rows.filter(function (row) { return row.key === s.initiator && row.end === 'CD'; })
        .sort(function (a, b) { return b.freq - a.freq; });
      const sum = rows.reduce(function (a, row) { return a + row.freq; }, 0);
      return {
        lines: [
          named(s.initiator) + ' happens ' + sci(INITIATORS[s.initiator]) + ' times per reactor-year',
          'Core damage from this tree: ' + sci(sum),
          rows[0] ? 'Worst path: ' + rows[0].failed.map(named).join(', then ') + ' fails' : 'No core-damage path',
        ],
        explain: 'Start at the accident. Each box asks whether the next safety function works. A red path ends in core damage.',
        rows: rows, sum: sum,
      };
    },
    draw: function (c, w, h, state, pack) {
      backdrop(c, w, h);
      text(c, named(state.initiator), 28, 16, { size: 20, weight: '700' });
      text(c, 'Each box asks whether that safety function works', 28, 44, { size: 13, color: '#9fb0c6' });
      const questions = {
        TRANS: ['RPS', 'AFW', 'FB'],
        LOFW: ['RPS', 'AFW', 'FB'],
        LOOP: ['RPS', 'EPS', 'AFW', 'AFW_SBO', 'FB'],
        SGTR: ['RPS', 'AFW', 'SGTR_MIT'],
        SLOCA: ['RPS', 'HPI', 'RECIRC'],
      }[state.initiator] || ['RPS', 'AFW'];
      const ask = {
        RPS: 'Does the reactor trip?',
        AFW: 'Does feedwater work?',
        FB: 'Does feed and bleed work?',
        EPS: 'Does emergency power work?',
        AFW_SBO: 'Does the turbine pump work?',
        SGTR_MIT: 'Is the tube rupture stopped?',
        HPI: 'Does high-pressure injection work?',
        RECIRC: 'Does recirculation work?',
      };
      const stack = w < 640 || questions.length > 3;
      let pathY = 168;
      if (stack) {
        questions.forEach(function (id, i) {
          const y = 68 + i * 46;
          card(c, 18, y, w - 36, 40, { fill: 'rgba(63,167,214,0.12)', stroke: '#3fa7d6' });
          text(c, (i + 1) + '.  ' + (ask[id] || named(id)), 30, y + 12, { size: 13, weight: '700' });
        });
        pathY = 68 + questions.length * 46 + 12;
      } else {
        const gap = (w - 40) / questions.length;
        questions.forEach(function (id, i) {
          const x = 20 + i * gap;
          card(c, x, 74, gap - 14, 78, { fill: 'rgba(63,167,214,0.12)', stroke: '#3fa7d6' });
          text(c, 'Question ' + (i + 1), x + 10, 84, { size: 11, color: '#9fb0c6' });
          wrap(c, ask[id] || named(id), x + 10, 102, gap - 28, { size: 13, weight: '700' });
        });
      }
      text(c, 'Paths that end in core damage', 20, pathY, { size: 14, weight: '700' });
      pack.rows.slice(0, 4).forEach(function (row, i) {
        const y = pathY + 26 + i * 50;
        const label = row.failed.length ? row.failed.map(named).join(', then ') + ' fails' : 'No function fails';
        meter(c, 20, y, w - 40, label, sci(row.freq), pack.sum ? row.freq / pack.sum : 0, i === 0 ? '#e07a68' : '#3fa7d6');
      });
    },
  }),

  definePsa({
    id: 'psa_importance',
    icon: '↕',
    initial: { pick: 0 },
    sliders: [{ key: 'pick', min: 0, max: 5, step: 1, decimals: 0 }],
    compute: function (s) {
      const ids = ['EDG-CCF', 'OP-FB', 'AFW-TDP-FS', 'AFW-CCF-ALL', 'RPS-FAIL', 'OP-RECIRC'];
      const id = ids[Math.round(s.pick)] || ids[0];
      const m = importance(id);
      const rows = ids.map(function (eventId) { return importance(eventId); });
      return {
        lines: [
          named(id),
          'Share of the risk: ' + (m.fv * 100).toFixed(1) + '%',
          'Risk rises ' + m.raw.toFixed(1) + ' times if this failure is certain',
        ],
        explain: 'The gold row is the failure you are looking at. A long bar means that failure carries a large share of the core-damage risk.',
        m: m, ids: ids, rows: rows,
      };
    },
    draw: function (c, w, h, state, pack) {
      backdrop(c, w, h);
      text(c, 'Which failure carries the risk', 28, 18, { size: 18, weight: '700' });
      pack.rows.forEach(function (m, i) {
        const id = m.id;
        const y = 58 + i * 62;
        const on = id === pack.m.id;
        card(c, 20, y, w - 40, 52, { fill: on ? 'rgba(216,164,65,0.16)' : 'rgba(255,255,255,0.04)', stroke: on ? '#d9a441' : 'rgba(255,255,255,0.1)' });
        text(c, named(id), 36, y + 8, { size: 14, weight: '700' });
        meter(c, 36, y + 26, w - 80, 'share of CDF', (m.fv * 100).toFixed(1) + '%', Math.min(1, m.fv * 4), on ? '#d9a441' : '#3fa7d6');
      });
    },
  }),

  definePsa({
    id: 'psa_uncertainty',
    icon: 'σ',
    initial: { samples: 80 },
    sliders: [{ key: 'samples', min: 40, max: 200, step: 20, decimals: 0 }],
    compute: function (s) {
      const u = uncertainty(Math.round(s.samples), 7);
      return {
        lines: [
          'Single number ' + sci(u.base),
          'Middle of the samples ' + sci(u.p50),
          'Most results sit between ' + sci(u.p05) + ' and ' + sci(u.p95),
        ],
        explain: 'The failure data are uncertain. Each bar is a possible core-damage frequency. The spread is the uncertainty.',
        u: u,
      };
    },
    draw: function (c, w, h, state, pack) {
      backdrop(c, w, h);
      text(c, 'Possible values of the core-damage frequency', 28, 18, { size: 18, weight: '700' });
      const vals = pack.u.vals;
      const lo = vals[0];
      const hi = vals[vals.length - 1];
      const bins = 16;
      const counts = new Array(bins).fill(0);
      vals.forEach(function (v) {
        const k = Math.min(bins - 1, Math.floor((Math.log(v) - Math.log(lo)) / Math.max(Math.log(hi) - Math.log(lo), 1e-9) * bins));
        counts[k] += 1;
      });
      const peak = Math.max.apply(null, counts);
      const base = h - 70;
      counts.forEach(function (n, i) {
        const bw = (w - 80) / bins;
        const bh = peak ? (n / peak) * (h - 160) : 0;
        card(c, 40 + i * bw, base - bh, bw - 6, bh, { fill: '#3fa7d6', stroke: '#3fa7d6', r: 4 });
      });
      text(c, 'lower', 40, base + 12, { size: 12, color: '#9fb0c6' });
      text(c, 'higher core-damage frequency', w - 40, base + 12, { size: 12, align: 'right', color: '#9fb0c6' });
    },
  }),

  definePsa({
    id: 'psa_markov',
    icon: '↻',
    initial: { lambda: 0.02, mu: 0.2, hours: 24 },
    sliders: [
      { key: 'lambda', min: 0.001, max: 0.08, step: 0.001, decimals: 3, unit: ' /h' },
      { key: 'mu', min: 0.02, max: 0.5, step: 0.01, decimals: 2, unit: ' /h' },
      { key: 'hours', min: 1, max: 72, step: 1, decimals: 0, unit: ' h' },
    ],
    compute: function (s) {
      const m = markovTwo(s.lambda, s.mu, s.hours);
      return {
        lines: [
          'Both pumps running: ' + (m.p[0] * 100).toFixed(1) + '%',
          'One pump failed: ' + (m.p[1] * 100).toFixed(1) + '%',
          'Both failed: ' + (m.p[2] * 100).toFixed(1) + '%',
        ],
        explain: 'Repair can bring a failed pump back. The picture shows how likely each arrangement is after the chosen time.',
        m: m,
      };
    },
    draw: function (c, w, h, state, pack) {
      backdrop(c, w, h);
      text(c, 'Two pumps, with repair', 28, 18, { size: 18, weight: '700' });
      const names = [
        ['Both running', 'The system can still remove heat.', '#5dcaa0'],
        ['One failed', 'The remaining pump is carrying the load.', '#d9a441'],
        ['Both failed', 'There is no pump left.', '#e07a68'],
      ];
      const stack = w < 560;
      names.forEach(function (row, i) {
        const x = stack ? 18 : 20 + i * ((w - 28) / 3);
        const y = stack ? 58 + i * 92 : 64;
        const bw = stack ? w - 36 : (w - 28) / 3 - 12;
        const bh = stack ? 82 : 150;
        card(c, x, y, bw, bh, { fill: 'rgba(255,255,255,0.04)', stroke: row[2] });
        text(c, row[0], x + 12, y + 10, { size: 15, weight: '700' });
        wrap(c, row[1], x + 12, y + 32, bw - 90, { size: 12, color: '#c5d0de' });
        text(c, (pack.m.p[i] * 100).toFixed(0) + '%', x + bw - 14, y + 12, { size: 22, weight: '700', align: 'right', color: row[2] });
      });
      text(c, 'A failure moves toward both failed. A repair moves back.', 20, stack ? 58 + 3 * 92 + 8 : 236, { size: 13, color: '#9fb0c6' });
    },
  }),

  definePsa({
    id: 'psa_bayes',
    icon: 'P',
    initial: { failures: 1, hours: 8000, demands: 20, demandFails: 1 },
    sliders: [
      { key: 'failures', min: 0, max: 6, step: 1, decimals: 0 },
      { key: 'hours', min: 500, max: 20000, step: 100, decimals: 0, unit: ' h' },
      { key: 'demands', min: 5, max: 80, step: 1, decimals: 0 },
      { key: 'demandFails', min: 0, max: 8, step: 1, decimals: 0 },
    ],
    compute: function (s) {
      const priorMean = 2e-5;
      const g = gammaPosterior(1, 1 / priorMean, s.failures, s.hours);
      const b = betaPosterior(0.5, 0.5, Math.min(s.demandFails, s.demands), s.demands);
      return {
        lines: [
          'Before plant data: ' + sci(priorMean) + ' failures per hour',
          'After ' + s.failures + ' failures in ' + s.hours + ' hours: ' + sci(g.mean) + ' per hour',
          'Chance of failing on a demand: ' + (b.mean * 100).toFixed(1) + '%',
        ],
        explain: 'The industry number is the starting belief. Hours with no failure pull it down. A failure pulls it up.',
        g: g, priorMean: priorMean,
      };
    },
    draw: function (c, w, h, state, pack) {
      backdrop(c, w, h);
      text(c, 'The failure rate learns from the plant', 28, 18, { size: 18, weight: '700' });
      const scale = pack.priorMean * 4;
      card(c, 24, 70, w - 48, 90, { fill: 'rgba(255,255,255,0.04)' });
      text(c, 'Starting belief', 40, 84, { size: 14, weight: '700' });
      meter(c, 40, 112, w - 88, 'industry rate', sci(pack.priorMean) + ' /h', pack.priorMean / scale, '#8aa0b4');
      card(c, 24, 180, w - 48, 90, { fill: 'rgba(216,164,65,0.12)', stroke: '#d9a441' });
      text(c, 'After this plant’s experience', 40, 194, { size: 14, weight: '700' });
      meter(c, 40, 222, w - 88, 'updated rate', sci(pack.g.mean) + ' /h', Math.min(1, pack.g.mean / scale), '#d9a441');
    },
  }),

  definePsa({
    id: 'psa_risk_monitor',
    icon: '⚠',
    view3d: true,
    pick: true,
    explainRisk: true,
    initial: { limit: 1e-6, focus: '' },
    sliders: [{ key: 'limit', min: 1e-7, max: 1e-5, step: 1e-7, decimals: 7 }],
    toggles: PLANT_KEYS,
    story: riskStory,
    compute: function (s) {
      const out = outList(s, PLANT_KEYS);
      const r = quantify(null, out);
      const basePack = quantify();
      const plant = { out: {}, focus: s.focus || '' };
      out.forEach(function (k) { plant.out[k] = true; });
      const lines = [
        'Core damage now ' + sci(r.cdf) + ', compared with ' + sci(basePack.cdf) + ' at full plant',
        'Large early release now ' + sci(r.lerf),
      ];
      if (!s.focus) lines.push('Click a component to read what it does.');
      return {
        lines: lines,
        explain: out.length
          ? named(out[0]) + ' is out of service. Open Explain to see why the total moved.'
          : 'Everything shown is in service. Open Explain to see why the total is this number.',
        result: r, plant: plant, base: basePack.cdf, detail: s.focus ? componentCard(s.focus, !!s[s.focus], s.limit) : null,
      };
    },
    draw: function (c, w, h, state, pack) {
      backdrop(c, w, h);
      text(c, 'The plant as it is right now', 22, 14, { size: 18, weight: '700' });
      const rise = pack.base > 0 ? pack.result.cdf / pack.base : 1;
      const half = (w - 52) / 2;
      card(c, 18, 46, half, 68, { fill: 'rgba(63,167,214,0.12)', stroke: '#3fa7d6' });
      text(c, 'Full plant', 30, 56, { size: 12, color: '#9fb0c6' });
      text(c, sci(pack.base), 30, 74, { size: 22, weight: '700' });
      card(c, 30 + half, 46, half, 68, { fill: 'rgba(200,80,60,0.14)', stroke: '#e07a68' });
      text(c, 'This configuration  ×' + rise.toFixed(1), 42 + half, 56, { size: 12, color: '#f0c2ba' });
      text(c, sci(pack.result.cdf), 42 + half, 74, { size: 22, weight: '700' });
      const cols = w < 560 ? 2 : 4;
      const hits = [];
      PLANT_KEYS.forEach(function (k, i) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const cw = (w - 28) / cols;
        const x = 14 + col * cw;
        const y = 128 + row * 64;
        const bw = cw - 8;
        const out = !!state[k];
        const on = state.focus === k;
        card(c, x, y, bw, 56, {
          fill: out ? 'rgba(200,80,60,0.22)' : 'rgba(61,186,122,0.12)',
          stroke: on ? '#d9a441' : (out ? '#e07a68' : '#5dcaa0'),
          width: on ? 2 : 1,
        });
        wrap(c, named(k), x + 10, y + 8, bw - 20, { size: 13, weight: '700' });
        text(c, out ? 'Out of service' : 'In service', x + 10, y + 32, { size: 12, color: out ? '#f0c2ba' : '#b7e4cf' });
        hits.push({ id: k, x: x, y: y, w: bw, h: 56 });
      });
      pack.hits = hits;
      const detail = pack.detail;
      const top = 128 + Math.ceil(PLANT_KEYS.length / cols) * 64 + 8;
      card(c, 14, top, w - 28, Math.max(120, h - top - 14), { fill: 'rgba(255,255,255,0.04)', stroke: detail ? '#d9a441' : 'rgba(255,255,255,0.1)' });
      if (!detail) {
        wrap(c, 'Click a diesel, a pump, or a spray train. The card here says what that equipment does and how the total changes if it is taken out.', 28, top + 16, w - 56, { size: 14, color: '#c5d0de' });
        return;
      }
      text(c, detail.title, 28, top + 12, { size: 16, weight: '700' });
      let y = top + 36;
      detail.lines.forEach(function (line) {
        y = wrap(c, line, 28, y, w - 56, { size: 13, color: '#d5deea' }) + 8;
      });
    },
  }),

  definePsa({
    id: 'psa_surrogate',
    icon: '◎',
    initial: { edg: 8e-4, opfb: 0.05 },
    sliders: [
      { key: 'edg', min: 1e-4, max: 4e-3, step: 1e-4, decimals: 4 },
      { key: 'opfb', min: 0.01, max: 0.15, step: 0.005, decimals: 3 },
    ],
    compute: function (s) {
      const overrides = { 'EDG-CCF': s.edg, 'OP-FB': s.opfb };
      const real = quantify(overrides).cdf;
      const base = quantify().cdf;
      const dEdg = (quantify({ 'EDG-CCF': 8e-4 * 1.1 }).cdf - base) / (8e-5);
      const dFb = (quantify({ 'OP-FB': 0.055 }).cdf - base) / 0.005;
      const guess = base + dEdg * (s.edg - 8e-4) + dFb * (s.opfb - 0.05);
      const gap = Math.abs(guess - real) / Math.max(real, 1e-12);
      return {
        lines: [
          'Full model: ' + sci(real),
          'Fast stand-in: ' + sci(guess),
          gap < 0.15 ? 'The stand-in is close to the model.' : 'The stand-in is drifting away from the model.',
        ],
        explain: 'The gold bar is a straight-line guess. It stays close while the inputs stay near the point it was fitted.',
        real: real, guess: guess,
      };
    },
    draw: function (c, w, h, state, pack) {
      backdrop(c, w, h);
      text(c, 'The full model and a fast stand-in', 28, 18, { size: 18, weight: '700' });
      const scale = 8e-5;
      card(c, 24, 70, w - 48, 100, { fill: 'rgba(63,167,214,0.1)', stroke: '#3fa7d6' });
      text(c, 'Full PSA model', 40, 84, { size: 15, weight: '700' });
      meter(c, 40, 116, w - 88, 'core damage frequency', sci(pack.real), Math.min(1, pack.real / scale), '#3fa7d6');
      card(c, 24, 190, w - 48, 100, { fill: 'rgba(216,164,65,0.12)', stroke: '#d9a441' });
      text(c, 'Fast stand-in', 40, 204, { size: 15, weight: '700' });
      meter(c, 40, 236, w - 88, 'straight-line guess', sci(pack.guess), Math.min(1, Math.max(0, pack.guess) / scale), '#d9a441');
    },
  }),

  definePsa({
    id: 'psa_anomaly',
    icon: '∿',
    initial: { drift: 0.2, noise: 0.15 },
    sliders: [
      { key: 'drift', min: 0, max: 1, step: 0.05, decimals: 2 },
      { key: 'noise', min: 0.02, max: 0.4, step: 0.02, decimals: 2 },
    ],
    compute: function (s) {
      const alarm = s.drift > 0.45;
      return {
        lines: [alarm ? 'The signal has left the normal band.' : 'The signal is still inside the normal band.'],
        explain: alarm
          ? 'The slow climb, not one noisy point, is what crosses the limit.'
          : 'Ordinary noise stays inside the band. Raise the drift until the line climbs through the limit.',
        alarm: alarm,
      };
    },
    draw: function (c, w, h, state) {
      backdrop(c, w, h);
      text(c, state.drift > 0.45 ? 'Alarm: the signal left the band' : 'Watching a normal signal', 28, 18, { size: 18, weight: '700', color: state.drift > 0.45 ? '#e07a68' : '#e8eef6' });
      const mid = h * 0.55;
      const limit = mid - 70;
      c.fillStyle = 'rgba(61,186,122,0.08)';
      c.fillRect(36, limit, w - 72, mid + 70 - limit);
      c.strokeStyle = '#e07a68';
      c.setLineDash([6, 5]);
      c.beginPath();
      c.moveTo(36, limit);
      c.lineTo(w - 36, limit);
      c.stroke();
      c.setLineDash([]);
      text(c, 'alarm limit', w - 40, limit - 18, { size: 12, align: 'right', color: '#e07a68' });
      c.strokeStyle = '#7dd3fc';
      c.lineWidth = 2.5;
      c.beginPath();
      for (let i = 0; i < 90; i++) {
        const x = 36 + i * ((w - 72) / 89);
        const drift = i > 45 ? state.drift * (i - 45) / 45 : 0;
        const y = mid - (Math.sin(i * 0.45) * state.noise + drift) * 90;
        if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.stroke();
    },
  }),

  definePsa({
    id: 'psa_maintenance',
    icon: '⚙',
    initial: { threshold: 0.6, wear: 0.4 },
    sliders: [
      { key: 'threshold', min: 0.2, max: 0.9, step: 0.05, decimals: 2 },
      { key: 'wear', min: 0.1, max: 0.9, step: 0.05, decimals: 2 },
    ],
    compute: function (s) {
      const repair = s.wear >= s.threshold;
      return {
        lines: [repair ? 'Repair now. Wear has crossed the line.' : 'Keep running. Wear is still below the line.'],
        explain: 'The gold line is the repair decision. Move wear across it and the policy changes from watch to repair.',
        repair: repair,
      };
    },
    draw: function (c, w, h, state, pack) {
      backdrop(c, w, h);
      text(c, pack.repair ? 'Repair this part' : 'Keep this part in service', 28, 18, { size: 20, weight: '700', color: pack.repair ? '#e07a68' : '#5dcaa0' });
      const x0 = 48;
      const x1 = w - 48;
      const y = h * 0.48;
      card(c, x0, y - 18, x1 - x0, 36, { fill: 'rgba(255,255,255,0.05)' });
      const fillW = state.wear * (x1 - x0);
      card(c, x0, y - 18, Math.max(8, fillW), 36, { fill: pack.repair ? '#e07a68' : '#3fa7d6', stroke: 'transparent', r: 8 });
      const tx = x0 + state.threshold * (x1 - x0);
      c.strokeStyle = '#d9a441';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(tx, y - 48);
      c.lineTo(tx, y + 48);
      c.stroke();
      text(c, 'repair if wear passes here', tx, y - 68, { size: 13, align: 'center', color: '#d9a441' });
      text(c, 'new', x0, y + 32, { size: 12, color: '#9fb0c6' });
      text(c, 'worn out', x1, y + 32, { size: 12, align: 'right', color: '#9fb0c6' });
    },
  }),

  definePsa({
    id: 'psa_diagnosis',
    icon: '?',
    initial: { pressure: 0.3, level: 0.7, radiation: 0.2 },
    sliders: [
      { key: 'pressure', min: 0, max: 1, step: 0.05, decimals: 2 },
      { key: 'level', min: 0, max: 1, step: 0.05, decimals: 2 },
      { key: 'radiation', min: 0, max: 1, step: 0.05, decimals: 2 },
    ],
    compute: function (s) {
      const loca = s.pressure * 0.7 + (1 - s.level) * 0.5;
      const sgtr = s.radiation * 0.8 + (1 - s.level) * 0.3;
      const trip = (1 - s.pressure) * 0.2 + s.level * 0.2;
      const sum = loca + sgtr + trip;
      const best = loca >= sgtr && loca >= trip ? 'a loss of coolant' : (sgtr >= trip ? 'a steam-generator tube rupture' : 'an ordinary trip');
      return {
        lines: ['The symptoms point most strongly to ' + best + '.'],
        explain: 'Falling pressure with a falling level points to a pipe break. Radiation on the steam side points to a tube rupture.',
        loca: loca / sum, sgtr: sgtr / sum, trip: trip / sum, best: best,
      };
    },
    draw: function (c, w, h, state, pack) {
      backdrop(c, w, h);
      text(c, 'What the control room is seeing', 28, 18, { size: 18, weight: '700' });
      const symptoms = [
        ['Pressure falling', state.pressure],
        ['Water level holding', state.level],
        ['Steam-side radiation', state.radiation],
      ];
      symptoms.forEach(function (row, i) {
        meter(c, 20, 56 + i * 50, w - 40, row[0], (row[1] * 100).toFixed(0) + '%', row[1], '#7dd3fc');
      });
      const faults = [
        ['Loss of coolant', pack.loca],
        ['Tube rupture', pack.sgtr],
        ['Ordinary trip', pack.trip],
      ];
      text(c, 'Likely fault', 20, 214, { size: 14, weight: '700' });
      faults.forEach(function (row, i) {
        const y = 240 + i * 62;
        const on = row[1] === Math.max(pack.loca, pack.sgtr, pack.trip);
        card(c, 18, y, w - 36, 54, { fill: on ? 'rgba(216,164,65,0.16)' : 'rgba(255,255,255,0.04)', stroke: on ? '#d9a441' : 'rgba(255,255,255,0.1)' });
        text(c, row[0], 32, y + 10, { size: 14, weight: '700' });
        text(c, (row[1] * 100).toFixed(0) + '%', w - 32, y + 16, { size: 16, align: 'right', color: '#d9a441' });
      });
    },
  }),

  definePsa({
    id: 'psa_model_viewer',
    icon: '▣',
    view3d: true,
    initial: {},
    toggles: PLANT_KEYS,
    compute: function (s) {
      const out = outList(s, PLANT_KEYS);
      const plant = { out: {} };
      out.forEach(function (k) { plant.out[k] = true; });
      const q = systemProbs(null, out);
      return {
        lines: [
          'Emergency power unavailable ' + (q.EPS * 100).toFixed(2) + '% of demands',
          'Feedwater unavailable ' + (q.AFW * 100).toFixed(3) + '% of demands',
          out.length ? 'Out of service: ' + out.map(named).join(', ') : 'Every shown component is in service.',
        ],
        explain: 'Green equipment is available. Red equipment has been taken out. The numbers are the chance the system it belongs to is then failed.',
        plant: plant,
      };
    },
    draw: function (c, w, h, state) {
      backdrop(c, w, h);
      text(c, 'Same plant, seen as a map', 28, 18, { size: 18, weight: '700' });
      text(c, 'Open the 3D plant to walk around it. Red means out of service.', 28, 46, { size: 13, color: '#9fb0c6' });
      const groups = [
        ['Diesels', ['EDG-A', 'EDG-B']],
        ['Feedwater', ['AFW-MDP-A', 'AFW-MDP-B', 'AFW-TDP']],
        ['Containment spray', ['CSS-A', 'CSS-B']],
      ];
      const cols = w < 620 ? 1 : 3;
      groups.forEach(function (group, gi) {
        const x = cols === 1 ? 18 : 18 + gi * ((w - 28) / 3);
        const bw = cols === 1 ? w - 36 : (w - 28) / 3 - 10;
        const top = cols === 1 ? 78 + gi * 150 : 86;
        text(c, group[0], x, top, { size: 14, weight: '700', color: '#7dd3fc' });
        group[1].forEach(function (k, i) {
          const out = !!state[k];
          const y = top + 24 + i * (cols === 1 ? 40 : 68);
          card(c, x, y, bw, cols === 1 ? 34 : 58, { fill: out ? 'rgba(200,80,60,0.2)' : 'rgba(61,186,122,0.12)', stroke: out ? '#e07a68' : '#5dcaa0' });
          text(c, named(k), x + 10, y + 8, { size: 13, weight: '700' });
          if (cols !== 1) text(c, out ? 'Out of service' : 'Available', x + 10, y + 30, { size: 12, color: out ? '#f0c2ba' : '#b7e4cf' });
        });
      });
    },
  }),
];
