import * as THREE from 'three';
import { beginScene, mat, addMesh, clearGroup, textured } from '../app_labs/kit.js';
import { fraction, alarmOn } from './physics.js';

export class SmokeScene {
  constructor(container) {
    this.view = beginScene(container, {
      cam: [3.4, 2.4, 4.2],
      target: [0, 0.4, 0],
      floor: -1.5,
    });
    this.smoke = 0;
    this.tracks = new THREE.Group();
    this.ions = new THREE.Group();
    this.puffs = new THREE.Group();
    this.view.scene.add(this.tracks);
    this.view.scene.add(this.ions);
    this.view.scene.add(this.puffs);
    this._build();
    const self = this;
    this.view.onFrame = function (t) { self._frame(t); };
  }

  _build() {
    const scene = this.view.scene;
    const housing = addMesh(scene, new THREE.CylinderGeometry(1.2, 1.2, 0.22, 64), textured('plastic', 0xf8fafc, { roughness: 0.45 }));
    housing.position.y = 1.42;
    const dome = addMesh(scene, new THREE.SphereGeometry(1.15, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), textured('plastic', 0xf1f5f9, { roughness: 0.4, side: THREE.DoubleSide }));
    dome.position.y = 1.5;
    const ceiling = addMesh(scene, new THREE.BoxGeometry(3.4, 0.12, 2.4), textured('concrete', 0xe7e5e4, { roughness: 0.85 }));
    ceiling.position.y = 1.72;
    const chamber = addMesh(scene, new THREE.CylinderGeometry(0.85, 0.85, 0.9, 24, 1, true), mat(0xbae6fd, {
      transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false,
    }));
    chamber.position.y = 0.45;
    this.plus = addMesh(scene, new THREE.CylinderGeometry(0.7, 0.7, 0.05, 24), mat(0xfca5a5, { emissive: 0xef4444, emissiveIntensity: 0.2 }));
    this.plus.position.y = 0.82;
    this.minus = addMesh(scene, new THREE.CylinderGeometry(0.7, 0.7, 0.05, 24), mat(0x93c5fd, { emissive: 0x2563eb, emissiveIntensity: 0.2 }));
    this.minus.position.y = 0.08;
    this.source = addMesh(scene, new THREE.SphereGeometry(0.08, 12, 10), mat(0xfbbf24, { emissive: 0xf59e0b, emissiveIntensity: 0.8 }));
    this.source.position.set(0, 0.45, 0);
    this.led = addMesh(scene, new THREE.SphereGeometry(0.1, 12, 10), mat(0x22c55e, { emissive: 0x16a34a, emissiveIntensity: 0.9 }));
    this.led.position.set(0.7, 1.4, 0.55);
    this.light = new THREE.PointLight(0x22c55e, 0.4, 4);
    this.light.position.copy(this.led.position);
    scene.add(this.light);
  }

  setParams(p) {
    if (!p) return;
    this.smoke = p.smoke;
    const s = p.smoke / 100;
    const reach = 0.75 * (1 - 0.72 * s);
    clearGroup(this.tracks);
    const n = 10;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2;
      const dir = new THREE.Vector3(Math.cos(ang), (i % 2 ? 0.35 : -0.2), Math.sin(ang)).normalize();
      const end = this.source.position.clone().addScaledVector(dir, reach);
      const geo = new THREE.BufferGeometry().setFromPoints([this.source.position.clone(), end]);
      this.tracks.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.8 })));
    }
    clearGroup(this.ions);
    const count = Math.max(0, Math.round(12 * fraction(p.smoke)));
    for (let i = 0; i < count; i++) {
      const ion = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), mat(0x7dd3fc, { emissive: 0x38bdf8, emissiveIntensity: 0.6 }));
      const ang = (i / Math.max(1, count)) * Math.PI * 2;
      ion.position.set(Math.cos(ang) * 0.28, 0.2 + (i % 5) * 0.1, Math.sin(ang) * 0.28);
      ion.userData.base = ion.position.y;
      this.ions.add(ion);
    }
    clearGroup(this.puffs);
    const puffs = Math.round(s * 8);
    for (let i = 0; i < puffs; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.12 + s * 0.08, 8, 8), mat(0x94a3b8, {
        transparent: true, opacity: 0.15 + s * 0.35, depthWrite: false,
      }));
      puff.position.set((Math.random() - 0.5) * 0.8, 0.3 + Math.random() * 0.5, (Math.random() - 0.5) * 0.8);
      this.puffs.add(puff);
    }
    const alarm = alarmOn(p.smoke);
    this.led.material.color.setHex(alarm ? 0xef4444 : 0x22c55e);
    this.led.material.emissive.setHex(alarm ? 0xb91c1c : 0x16a34a);
    this.light.color.setHex(alarm ? 0xef4444 : 0x22c55e);
  }

  _frame(t) {
    const alarm = alarmOn(this.smoke);
    this.led.material.emissiveIntensity = alarm ? 0.5 + Math.sin(t * 12) * 0.5 : 0.7;
    for (let i = 0; i < this.ions.children.length; i++) {
      const ion = this.ions.children[i];
      ion.position.y = ion.userData.base + ((t * 0.25 + i * 0.1) % 0.55);
    }
  }

  setPaused(v) { this.view.setPaused(v); }
  resize() { this.view.resize(); }
  dispose() { this.view.dispose(); }
}
