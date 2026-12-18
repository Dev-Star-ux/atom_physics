import * as THREE from 'three';
import { beginScene, mat, addMesh, clearGroup, textured } from '../app_labs/kit.js';

export class PetScene {
  constructor(container) {
    this.view = beginScene(container, {
      cam: [5.2, 3.4, 5.4],
      target: [0, 0.2, 0],
      floor: -2.1,
    });
    this.source = 0;
    this._cool = 0;
    this.blocks = [];
    this._build();
    const self = this;
    this.view.onFrame = function (t) { self._frame(t); };
  }

  _build() {
    const scene = this.view.scene;
    const gantry = addMesh(scene, new THREE.TorusGeometry(1.95, 0.42, 24, 80), textured('plastic', 0xf8fafc, { metalness: 0.2, roughness: 0.38 }));
    this.body = addMesh(scene, new THREE.CapsuleGeometry(0.52, 1.7, 16, 28), textured('skin', 0xf0c2aa, { transparent: true, opacity: 0.45, roughness: 0.65, depthWrite: false }));
    this.body.rotation.x = Math.PI / 2;
    this.body.position.y = 0.05;

    this.ring = new THREE.Group();
    scene.add(this.ring);
    const n = 24;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const block = addMesh(this.ring, new THREE.BoxGeometry(0.22, 0.28, 0.18), mat(0xfef3c7, { emissive: 0x78350f, emissiveIntensity: 0.15, roughness: 0.25, metalness: 0.1 }));
      block.position.set(Math.cos(a) * 1.72, Math.sin(a) * 1.72, 0);
      block.lookAt(0, 0, 0);
      this.blocks.push(block);
    }

    this.tumor = addMesh(scene, new THREE.SphereGeometry(0.16, 18, 14), mat(0xf43f5e, { emissive: 0xfb7185, emissiveIntensity: 0.8 }));
    this.photons = new THREE.Group();
    scene.add(this.photons);
    this.lines = new THREE.Group();
    scene.add(this.lines);
    const bed = addMesh(scene, new THREE.BoxGeometry(1.05, 0.1, 3.3), textured('plastic', 0xe2e8f0, { roughness: 0.55 }));
    bed.position.set(0, -1.15, 0);
  }

  setParams(p) {
    if (!p) return;
    this.source = p.source / 100;
    this.tumor.position.set(this.source * 0.7, 0.15, 0);
  }

  _flash(dir) {
    let best = 0;
    let bestDot = -2;
    for (let i = 0; i < this.blocks.length; i++) {
      const p = this.blocks[i].position;
      const d = (p.x * dir.x + p.y * dir.y) / 1.85;
      if (d > bestDot) { bestDot = d; best = i; }
    }
    const b = this.blocks[best];
    b.material.emissive.setHex(0xfde047);
    b.material.emissiveIntensity = 0.9;
    b.userData.until = this.view.t + 0.28;
  }

  _frame(t) {
    for (let i = 0; i < this.blocks.length; i++) {
      const b = this.blocks[i];
      if (b.userData.until && t > b.userData.until) {
        b.material.emissive.setHex(0x020617);
        b.material.emissiveIntensity = 0.2;
        b.userData.until = 0;
      }
    }
    this._cool -= 0.016;
    if (this._cool > 0) return;
    this._cool = 0.45;
    const ang = Math.random() * Math.PI;
    const dir = new THREE.Vector3(Math.cos(ang), Math.sin(ang), (Math.random() - 0.5) * 0.15).normalize();
    const origin = this.tumor.position.clone();
    const a = origin.clone().addScaledVector(dir, 1.7);
    const b = origin.clone().addScaledVector(dir, -1.7);
    const geo = new THREE.BufferGeometry().setFromPoints([b, a]);
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.85 }));
    this.lines.add(line);
    while (this.lines.children.length > 14) {
      const old = this.lines.children[0];
      this.lines.remove(old);
      old.geometry.dispose();
      old.material.dispose();
    }
    this._flash(dir);
    this._flash(dir.clone().multiplyScalar(-1));
    clearGroup(this.photons);
    const p1 = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), mat(0xfef08a, { emissive: 0xfacc15, emissiveIntensity: 1 }));
    const p2 = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), mat(0xfef08a, { emissive: 0xfacc15, emissiveIntensity: 1 }));
    p1.position.copy(a);
    p2.position.copy(b);
    this.photons.add(p1);
    this.photons.add(p2);
  }

  setPaused(v) { this.view.setPaused(v); }
  resize() { this.view.resize(); }
  dispose() { this.view.dispose(); }
}
