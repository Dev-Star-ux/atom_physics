// Drawing kit for the PSA labs: cards, arrows, and named bars.

export const NAME = {
  TRANS: 'Reactor trip',
  LOFW: 'Loss of feedwater',
  LOOP: 'Loss of offsite power',
  SGTR: 'Tube rupture',
  SLOCA: 'Small pipe break',
  MLOCA: 'Medium pipe break',
  LLOCA: 'Large pipe break',
  'EDG-A': 'Diesel A',
  'EDG-B': 'Diesel B',
  'EDG-CCF': 'Both diesels fail together',
  'AFW-MDP-A': 'Feed pump A',
  'AFW-MDP-B': 'Feed pump B',
  'AFW-TDP': 'Turbine-driven pump',
  'AFW-TDP-FS': 'Turbine pump fails to start',
  'AFW-TDP-FR': 'Turbine pump fails while running',
  'AFW-TDP-MNT': 'Turbine pump is in maintenance',
  'AFW-CCF-MDP': 'Both motor pumps fail together',
  'AFW-CCF-ALL': 'All feed pumps fail together',
  'AFW-MDA-FS': 'Feed pump A fails to start',
  'AFW-MDA-FR': 'Feed pump A fails while running',
  'AFW-MDA-MNT': 'Feed pump A is in maintenance',
  'AFW-MDB-FS': 'Feed pump B fails to start',
  'AFW-MDB-FR': 'Feed pump B fails while running',
  'AFW-MDB-MNT': 'Feed pump B is in maintenance',
  'EDG-A-FS': 'Diesel A fails to start',
  'EDG-A-FR': 'Diesel A fails while running',
  'EDG-A-MNT': 'Diesel A is in maintenance',
  'EDG-B-FS': 'Diesel B fails to start',
  'EDG-B-FR': 'Diesel B fails while running',
  'EDG-B-MNT': 'Diesel B is in maintenance',
  'OP-FB': 'Operator misses feed and bleed',
  'OP-RECIRC': 'Operator misses recirculation',
  'OP-DEPRESS': 'Operator misses depressurisation',
  'RPS-FAIL': 'Reactor fails to trip',
  'CSS-A': 'Spray train A',
  'CSS-B': 'Spray train B',
  RPS: 'Reactor trip',
  AFW: 'Feedwater',
  FB: 'Feed and bleed',
  EPS: 'Emergency power',
  AFW_SBO: 'Turbine pump during blackout',
  HPI: 'High-pressure injection',
  LPI: 'Low-pressure injection',
  RECIRC: 'Recirculation',
  SGTR_MIT: 'Rupture is stopped',
};

export function named(id) {
  return NAME[id] || id;
}

export function backdrop(c, w, h) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#121826');
  g.addColorStop(1, '#0b1018');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
}

export function round(c, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + rad, y);
  c.arcTo(x + w, y, x + w, y + h, rad);
  c.arcTo(x + w, y + h, x, y + h, rad);
  c.arcTo(x, y + h, x, y, rad);
  c.arcTo(x, y, x + w, y, rad);
  c.closePath();
}

export function card(c, x, y, w, h, opt) {
  const o = opt || {};
  round(c, x, y, w, h, o.r || 14);
  c.fillStyle = o.fill || 'rgba(255,255,255,0.04)';
  c.fill();
  c.strokeStyle = o.stroke || 'rgba(255,255,255,0.12)';
  c.lineWidth = o.width || 1;
  c.stroke();
}

export function text(c, str, x, y, opt) {
  const o = opt || {};
  c.fillStyle = o.color || '#e8eef6';
  c.font = (o.weight || '500') + ' ' + (o.size || 14) + 'px Segoe UI, sans-serif';
  c.textAlign = o.align || 'left';
  c.textBaseline = o.base || 'top';
  c.fillText(str, x, y);
}

export function wrap(c, str, x, y, maxW, opt) {
  const o = opt || {};
  const size = o.size || 13;
  c.font = (o.weight || '500') + ' ' + size + 'px Segoe UI, sans-serif';
  const words = String(str).split(' ');
  const lines = [];
  let line = '';
  for (let i = 0; i < words.length; i++) {
    const trial = line ? line + ' ' + words[i] : words[i];
    if (c.measureText(trial).width > maxW && line) {
      lines.push(line);
      line = words[i];
    } else {
      line = trial;
    }
  }
  if (line) lines.push(line);
  lines.forEach(function (ln, i) {
    text(c, ln, x, y + i * (size + 4), o);
  });
  return y + lines.length * (size + 4);
}

export function heading(c, title, subtitle, w) {
  text(c, title, 28, 18, { size: 20, weight: '700' });
  if (subtitle) wrap(c, subtitle, 28, 46, w - 56, { size: 13, color: '#9fb0c6' });
}

export function bar(c, x, y, w, h, frac, color) {
  round(c, x, y, w, h, h / 2);
  c.fillStyle = 'rgba(255,255,255,0.08)';
  c.fill();
  const fw = Math.max(0, Math.min(1, frac)) * w;
  if (fw > 2) {
    round(c, x, y, Math.max(fw, h), h, h / 2);
    c.fillStyle = color;
    c.fill();
  }
}

export function meter(c, x, y, w, label, value, frac, color) {
  text(c, label, x, y, { size: 13, color: '#d5deea' });
  text(c, value, x + w, y, { size: 13, weight: '700', align: 'right', color: color });
  bar(c, x, y + 20, w, 10, frac, color);
}

export function arrow(c, x1, y1, x2, y2, color) {
  c.strokeStyle = color || '#7aa2c4';
  c.fillStyle = color || '#7aa2c4';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
  const ang = Math.atan2(y2 - y1, x2 - x1);
  c.beginPath();
  c.moveTo(x2, y2);
  c.lineTo(x2 - 8 * Math.cos(ang - 0.4), y2 - 8 * Math.sin(ang - 0.4));
  c.lineTo(x2 - 8 * Math.cos(ang + 0.4), y2 - 8 * Math.sin(ang + 0.4));
  c.closePath();
  c.fill();
}
