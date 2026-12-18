import * as THREE from 'three';
import { beginScene, mat, addMesh, textured } from '../app_labs/kit.js';
import { kOf, stepPower } from './physics.js';

export class PlantScene {
  constructor(container) {
    this.view = beginScene(container, {
      cam: [8.5, 4.2, 8.2],
      target: [0.4, 1.1, 0],
      floor: -1.6,
      grid: 28,
    });
    this.rod = 50;
    this.k = 1;
    this.power = 0.55;
    this.fuels = [];
    this.rods = [];
    this._build();
    const self = this;
    this.view.onFrame = function () { self._frame(); };
  }

  _build() {
    const scene = this.view.scene;
    const hall = addMesh(scene, new THREE.CylinderGeometry(1.75, 1.9, 2.5, 64, 1, true, 0.9, Math.PI * 1.25), textured('concrete', 0xe7e5e4, {
      roughness: 0.88, side: THREE.DoubleSide,
    }));
    hall.position.set(-1.5, 0.55, 0);
    const dome = addMesh(scene, new THREE.SphereGeometry(1.72, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), textured('concrete', 0xf5f5f4, { roughness: 0.75 }));
    dome.position.set(-1.5, 1.7, 0);

    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2;
      const fuel = addMesh(scene, new THREE.CylinderGeometry(0.08, 0.08, 1.15, 20), mat(0xf97316, { emissive: 0xea580c, emissiveIntensity: 0.5 }));
      fuel.position.set(-1.5 + Math.cos(ang) * 0.45, 0.35, Math.sin(ang) * 0.45);
      this.fuels.push(fuel);
    }
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + 0.4;
      const rod = addMesh(scene, new THREE.CylinderGeometry(0.045, 0.045, 1.3, 8), mat(0x334155, { metalness: 0.6 }));
      rod.position.set(-1.5 + Math.cos(ang) * 0.22, 1.15, Math.sin(ang) * 0.22);
      rod.userData.x = rod.position.x;
      rod.userData.z = rod.position.z;
      this.rods.push(rod);
    }

    const pipe = addMesh(scene, new THREE.CylinderGeometry(0.1, 0.1, 2.2, 10), mat(0x64748b, { metalness: 0.5 }));
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(0.7, 1.35, 0);

    this.turbine = new THREE.Group();
    scene.add(this.turbine);
    this.turbine.position.set(2.5, 0.85, 0);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 10), mat(0xe2e8f0, { metalness: 0.7 }));
    shaft.rotation.z = Math.PI / 2;
    this.turbine.add(shaft);
    for (let i = 0; i < 8; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 0.16), mat(0xbae6fd, { metalness: 0.4 }));
      blade.position.y = 0.32;
      const wrap = new THREE.Group();
      wrap.rotation.x = (i / 8) * Math.PI * 2;
      wrap.add(blade);
      this.turbine.add(wrap);
    }

    const pts = [];
    for (let i = 0; i <= 28; i++) {
      const u = i / 14;
      const r = 0.55 + Math.pow(u - 0.35, 2) * 2.4;
      pts.push(new THREE.Vector2(r, u * 3.1));
    }
    const tower = addMesh(scene, new THREE.LatheGeometry(pts, 48), textured('concrete', 0xe7e5e4, { side: THREE.DoubleSide, roughness: 0.9 }));
    tower.position.set(-4.2, -1.55, 1.6);

    this.steam = [];
    for (let i = 0; i < 8; i++) {
      const puff = addMesh(scene, new THREE.SphereGeometry(0.12, 8, 8), mat(0xe2e8f0, { transparent: true, opacity: 0.35, depthWrite: false }));
      puff.userData.u = i / 8;
      this.steam.push(puff);
    }
  }

  setParams(p) {
    if (!p) return;
    this.rod = p.rod;
    this.k = kOf(p.rod);
  }

  _frame() {
    const dt = this.view.paused ? 0 : 0.016;
    this.k = kOf(this.rod);
    this.power = stepPower(this.power, this.k, dt);
    const inserted = this.rod / 100;
    for (let i = 0; i < this.rods.length; i++) {
      this.rods[i].position.y = 1.35 - inserted * 1.15;
    }
    for (let i = 0; i < this.fuels.length; i++) {
      this.fuels[i].material.emissiveIntensity = 0.15 + this.power * 1.3;
    }
    this.turbine.rotation.x += 0.02 + this.power * 0.18;
    for (let i = 0; i < this.steam.length; i++) {
      const puff = this.steam[i];
      puff.userData.u = (puff.userData.u + 0.004 + this.power * 0.01) % 1;
      const u = puff.userData.u;
      puff.position.set(-4.2 + Math.sin(u * 6) * 0.15, 1.5 + u * 1.6, 1.6);
      puff.material.opacity = this.power * (1 - u) * 0.45;
    }
  }

  setPaused(v) { this.view.setPaused(v); }
  resize() { this.view.resize(); }
  dispose() { this.view.dispose(); }
}
