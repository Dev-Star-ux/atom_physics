import * as THREE from 'three';
import { beginScene, mat, clearGroup, textured } from '../app_labs/kit.js';
import { fractionLeft } from './physics.js';

const ATOMS = 36;

export class CarbonScene {
  constructor(container) {
    this.view = beginScene(container, {
      cam: [4.2, 2.6, 5.2],
      target: [0.2, 0.3, 0],
      floor: -1.5,
    });
    this.atoms = new THREE.Group();
    this.view.scene.add(this.atoms);
    this._spots = [];
    this._build();
    const self = this;
    this.view.onFrame = function (t) { self._frame(t); };
  }

  _build() {
    const scene = this.view.scene;
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 2.5, 48), textured('wood', 0x9a3412, { roughness: 0.82 }));
    log.rotation.z = Math.PI / 2;
    log.position.set(-0.2, 0.15, 0);
    scene.add(log);
    const endCap = new THREE.Mesh(new THREE.CircleGeometry(0.42, 48), mat(0xf5e6c8, { roughness: 0.65 }));
    endCap.rotation.y = Math.PI / 2;
    endCap.position.set(1.06, 0.15, 0);
    scene.add(endCap);
    const growth = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.015, 12, 48), mat(0x78350f));
    growth.rotation.y = Math.PI / 2;
    growth.position.set(1.08, 0.15, 0);
    scene.add(growth);
    const growthInner = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.012, 12, 40), mat(0x92400e));
    growthInner.rotation.y = Math.PI / 2;
    growthInner.position.set(1.09, 0.15, 0);
    scene.add(growthInner);
    const stand = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.7), mat(0x44403c));
    stand.position.set(-0.2, -0.35, 0);
    scene.add(stand);
    for (let i = 0; i < ATOMS; i++) {
      const col = i % 6;
      const row = Math.floor(i / 6);
      this._spots.push(new THREE.Vector3(1.55, -0.15 + row * 0.28, -0.55 + col * 0.22));
    }
  }

  setParams(p) {
    if (!p) return;
    const alive = Math.round(ATOMS * fractionLeft(p.years));
    clearGroup(this.atoms);
    this._alive = [];
    for (let i = 0; i < ATOMS; i++) {
      const on = i < alive;
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(on ? 0.07 : 0.035, 10, 8),
        mat(on ? 0x4ade80 : 0x334155, { emissive: on ? 0x16a34a : 0x000000, emissiveIntensity: on ? 0.7 : 0 })
      );
      m.position.copy(this._spots[i]);
      m.userData.on = on;
      m.userData.base = this._spots[i].y;
      this.atoms.add(m);
      if (on) this._alive.push(m);
    }
  }

  _frame(t) {
    if (!this._alive) return;
    for (let i = 0; i < this._alive.length; i++) {
      const m = this._alive[i];
      m.position.y = m.userData.base + Math.sin(t * 2 + i) * 0.03;
    }
  }

  setPaused(v) { this.view.setPaused(v); }
  resize() { this.view.resize(); }
  dispose() { this.view.dispose(); }
}
