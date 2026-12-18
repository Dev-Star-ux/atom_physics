// Textbook figure: a bombardment particle meeting a thin target slice.
// Each nucleus is drawn as a disk of area σ. The slice has thickness dx.
import { createDualCanvas } from '../common/teachPlots.js';

function rng(seed) {
  let a = seed | 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class CrossSectionFigure {
  constructor(host) {
    this.density = 45;
    this.radius = 10;
    this.paused = false;
    const self = this;
    this._canvas = createDualCanvas(host, function (ctx, w, h, phase) {
      self._draw(ctx, w, h, phase);
    });
  }

  setParams(p) {
    if (!p) return;
    if (p.density != null) this.density = p.density;
    if (p.radius != null) this.radius = p.radius;
  }

  setPaused(v) {
    this.paused = !!v;
    this._canvas.setPaused(v);
  }

  resize() { this._canvas.resize(); }

  dispose() { this._canvas.dispose(); }

  _disks(slab) {
    const n = Math.max(4, Math.min(16, Math.round(3 + this.density / 9)));
    const rad = 7 + this.radius * 0.85;
    const rand = rng(Math.round(this.density) * 17 + Math.round(this.radius));
    const disks = [];
    for (let i = 0; i < n; i++) {
      disks.push({
        x: slab.x + rad + 8 + rand() * Math.max(8, slab.w - rad * 2 - 16),
        y: slab.y + rad + 8 + rand() * Math.max(8, slab.h - rad * 2 - 16),
        r: rad,
      });
    }
    return disks;
  }

  _draw(ctx, w, h, phase) {
    if (!w || !h) return;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#05070d';
    ctx.fillRect(0, 0, w, h);

    const title = 'Interaction of a bombardment particle with a target';
    ctx.fillStyle = '#eaf0fb';
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(title, 18, 28);
    ctx.fillStyle = '#8092b4';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('The disk is the effective area σ. A hit in this slice is not certain — only probable.', 18, 48);

    const slab = {
      x: Math.round(w * 0.34),
      y: 78,
      w: Math.round(w * 0.42),
      h: Math.max(160, h - 168),
    };
    const disks = this._disks(slab);
    const beamY = slab.y + slab.h * 0.42;
    const travel = ((phase * 70) % (slab.x + slab.w + 40));
    const px = 24 + travel;

    ctx.strokeStyle = 'rgba(253,224,71,0.35)';
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(28, beamY);
    ctx.lineTo(slab.x + slab.w + 36, beamY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(59,130,246,0.16)';
    ctx.strokeStyle = 'rgba(96,165,250,0.85)';
    ctx.lineWidth = 2;
    ctx.fillRect(slab.x, slab.y, slab.w, slab.h);
    ctx.strokeRect(slab.x, slab.y, slab.w, slab.h);

    for (let i = 0; i < disks.length; i++) {
      const d = disks[i];
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(59,130,246,0.55)';
      ctx.fill();
      ctx.strokeStyle = '#93c5fd';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    const marked = disks[0];
    if (marked) {
      ctx.beginPath();
      ctx.arc(marked.x, marked.y, marked.r, 0, Math.PI * 2);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.font = '700 14px system-ui, sans-serif';
      ctx.fillText('σ', marked.x - 6, marked.y + 5);
      this._callout(ctx, marked.x + marked.r, marked.y - marked.r, marked.x + marked.r + 16, marked.y - marked.r - 28, 'effective area σ');
    }

    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(Math.min(px, slab.x + slab.w + 28), beamY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText('bombardment particle', 28, beamY - 16);

    const bracketX = slab.x + slab.w + 16;
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(bracketX, slab.y);
    ctx.lineTo(bracketX + 10, slab.y);
    ctx.moveTo(bracketX, slab.y);
    ctx.lineTo(bracketX, slab.y + slab.h);
    ctx.moveTo(bracketX, slab.y + slab.h);
    ctx.lineTo(bracketX + 10, slab.y + slab.h);
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('dx', bracketX + 14, slab.y + slab.h / 2);

    ctx.fillStyle = '#93c5fd';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('target slice   area A', slab.x + 12, slab.y + 22);

    ctx.fillStyle = 'rgba(10,17,34,0.92)';
    const boxY = h - 62;
    ctx.fillRect(16, boxY, w - 32, 46);
    ctx.strokeStyle = '#334155';
    ctx.strokeRect(16, boxY, w - 32, 46);
    ctx.fillStyle = '#eaf0fb';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('Chance of a hit in this slice  =  n · σ · dx', 28, boxY + 18);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('Mean free path  λ = 1 / (n σ)     Transmission through thickness L:  T = exp(−L / λ)', 28, boxY + 36);
  }

  _callout(ctx, x1, y1, x2, y2, text) {
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText(text, x2 + 4, y2 + 4);
  }
}
