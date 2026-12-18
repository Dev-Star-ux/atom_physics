import * as THREE from 'three';
import { beginScene, mat, addMesh, textured } from '../app_labs/kit.js';
import { signal } from './physics.js';

function arrow() {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.32, 16), mat(0x38bdf8, { emissive: 0x0284c7, emissiveIntensity: 0.45 }));
  shaft.position.y = 0.16;
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 20), mat(0xe0f2fe, { emissive: 0x7dd3fc, emissiveIntensity: 0.55 }));
  head.position.y = 0.34;
  g.add(shaft);
  g.add(head);
  return g;
}

export class MriScene {
  constructor(container) {
    this.view = beginScene(container, {
      cam: [5.4, 2.2, 4.6],
      target: [0, 0.2, 0],
      floor: -1.8,
    });
    this.cv = document.createElement('canvas');
    this.cv.width = 200;
    this.cv.height = 200;
    this.ctx = this.cv.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.cv);
    this.spins = [];
    this.field = 1.5;
    this.rf = 64;
    this._build();
    const self = this;
    this.view.onFrame = function (t) { self._frame(t); };
    this._paint(1);
  }

  _build() {
    const scene = this.view.scene;
    const shell = addMesh(scene, new THREE.CylinderGeometry(1.95, 1.95, 1.15, 64, 1, true), textured('plastic', 0xf8fafc, { metalness: 0.25, roughness: 0.35, side: THREE.DoubleSide }));
    shell.rotation.x = Math.PI / 2;
    shell.position.y = 0.15;
    const bore = addMesh(scene, new THREE.TorusGeometry(1.42, 0.34, 28, 80), textured('metal', 0xe8eef5, { metalness: 0.78, roughness: 0.22 }));
    bore.position.y = 0.15;
    const boreInner = addMesh(scene, new THREE.CylinderGeometry(1.05, 1.05, 1.05, 48, 1, true), mat(0x0f172a, { roughness: 0.8, side: THREE.DoubleSide }));
    boreInner.rotation.x = Math.PI / 2;
    boreInner.position.y = 0.15;
    const bed = addMesh(scene, new THREE.BoxGeometry(0.72, 0.1, 3.6), textured('plastic', 0xe2e8f0, { roughness: 0.6 }));
    bed.position.set(0, -0.95, 0.15);
    const pad = addMesh(scene, new THREE.BoxGeometry(0.62, 0.06, 2.4), mat(0x93c5fd, { roughness: 0.8 }));
    pad.position.set(0, -0.87, 0.2);
    const body = addMesh(scene, new THREE.CapsuleGeometry(0.32, 1.15, 12, 24), textured('skin', 0xf0c2aa, { transparent: true, opacity: 0.55, roughness: 0.7, depthWrite: false }));
    body.rotation.x = Math.PI / 2;
    body.position.set(0, -0.55, 0.2);
    const skull = addMesh(scene, new THREE.SphereGeometry(0.3, 28, 22), textured('skin', 0xf0c2aa, { transparent: true, opacity: 0.55, roughness: 0.65, depthWrite: false }));
    skull.position.set(0, -0.48, 1.05);

    this.spinRoot = new THREE.Group();
    this.spinRoot.position.set(0, -0.15, 0);
    scene.add(this.spinRoot);
    const spots = [[-0.22, 0.1], [0, 0.16], [0.22, 0.1], [-0.16, -0.12], [0.16, -0.12], [0, -0.28], [0, 0.38]];
    for (let i = 0; i < spots.length; i++) {
      const a = arrow();
      a.position.set(spots[i][0], 0, spots[i][1]);
      a.userData.phase = i * 0.7;
      this.spinRoot.add(a);
      this.spins.push(a);
    }

    const monitor = addMesh(scene, new THREE.BoxGeometry(0.14, 1.45, 1.45), textured('plastic', 0x0f172a, { roughness: 0.4, metalness: 0.15 }));
    monitor.position.set(2.55, 0.45, -1.35);
    const face = addMesh(scene, new THREE.PlaneGeometry(1.05, 1.05), new THREE.MeshBasicMaterial({ map: this.tex }));
    face.position.set(2.42, 0.5, -1.4);
    face.rotation.y = -Math.PI / 2;
  }

  _paint(sig) {
    const c = this.ctx;
    const w = this.cv.width;
    c.fillStyle = '#020617';
    c.fillRect(0, 0, w, w);
    c.strokeStyle = 'rgba(148,163,184,0.35)';
    c.strokeRect(8, 8, w - 16, w - 16);
    const g = c.createRadialGradient(w * 0.48, w * 0.46, 8, w * 0.5, w * 0.48, 70);
    const a = Math.max(0, Math.min(1, sig));
    g.addColorStop(0, 'rgba(253,224,71,' + (0.15 + a * 0.85) + ')');
    g.addColorStop(0.45, 'rgba(56,189,248,' + (0.05 + a * 0.55) + ')');
    g.addColorStop(1, 'rgba(2,6,23,0)');
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(w * 0.5, w * 0.48, 62, 74, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = 'rgba(226,232,240,' + (0.15 + a * 0.8) + ')';
    c.font = '600 16px sans-serif';
    c.textAlign = 'center';
    c.fillText(a > 0.45 ? 'slice' : 'no signal', w / 2, w - 28);
    this.tex.needsUpdate = true;
  }

  setParams(p) {
    if (!p) return;
    this.field = p.field;
    this.rf = p.rf;
    this._paint(signal(p.field, p.rf));
  }

  _frame(t) {
    const s = signal(this.field, this.rf);
    const w = 0.4 + this.field * 1.1;
    for (let i = 0; i < this.spins.length; i++) {
      const a = this.spins[i];
      a.rotation.y = t * w + a.userData.phase;
      a.rotation.z = (1 - s) * 0.15 + s * 1.15;
    }
  }

  setPaused(v) { this.view.setPaused(v); }
  resize() { this.view.resize(); }
  dispose() { this.tex.dispose(); this.view.dispose(); }
}
