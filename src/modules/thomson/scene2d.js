import { createDualCanvas } from '../common/teachPlots.js';
import { thomsonOmega } from './physics.js';

export class Thomson2D {
  constructor(host) {
    this.n = 3;
    this.radius = 2.4;
    this.speed = 1;
    this.paused = false;
    this._axes = [];
    this._seed(this.n);
    const self = this;
    this._canvas = createDualCanvas(host, function (ctx, w, h, phase) {
      self._draw(ctx, w, h, phase);
    });
  }

  _seed(n) {
    this._axes = [];
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI + 0.4;
      this._axes.push({ ang: ang, amp: 0.45 + (i % 3) * 0.15, phase: i * 1.3 });
    }
  }

  setParams(p) {
    if (!p) return;
    if (p.n != null && Math.round(p.n) !== this.n) {
      this.n = Math.round(p.n);
      this._seed(this.n);
    }
    if (p.radius != null) this.radius = p.radius;
    if (p.speed != null) this.speed = p.speed;
  }

  setPaused(v) {
    this.paused = !!v;
    this._canvas.setPaused(v);
  }

  resize() { this._canvas.resize(); }
  dispose() { this._canvas.dispose(); }

  _draw(ctx, w, h, phase) {
    if (!w || !h) return;
    ctx.fillStyle = '#05070d';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#eaf0fb';
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText("Thomson's atomic model", 18, 28);
    ctx.fillStyle = '#8092b4';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('Positive charge is spread through the whole sphere. Electrons oscillate inside it.', 18, 48);

    const cx = w * 0.46;
    const cy = h * 0.56;
    const R = Math.min(w, h) * 0.28 * (this.radius / 2.4);
    const grd = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R);
    grd.addColorStop(0, 'rgba(253,224,71,0.45)');
    grd.addColorStop(1, 'rgba(251,191,36,0.08)');
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fillStyle = grd;
    ctx.fill();
    ctx.strokeStyle = 'rgba(253,224,71,0.8)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = 'rgba(253,224,71,0.55)';
    ctx.font = '16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      ctx.fillText('+', cx + Math.cos(a) * R * 0.55, cy + Math.sin(a) * R * 0.55);
    }

    const wOsc = thomsonOmega(this.radius);
    for (let i = 0; i < this._axes.length; i++) {
      const e = this._axes[i];
      const s = Math.cos(wOsc * phase * this.speed + e.phase) * e.amp;
      const x = cx + Math.cos(e.ang) * s * R;
      const y = cy + Math.sin(e.ang) * s * R;
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#7dd3fc';
      ctx.fill();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#fde047';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('No nucleus — the + charge is the pudding', 18, h - 28);
  }
}
