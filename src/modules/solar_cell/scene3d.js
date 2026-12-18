import * as THREE from 'three';
import { beginScene, mat, addMesh, textured, surface } from '../app_labs/kit.js';
import { aboveGap, waveColor, current } from './physics.js';

export class SolarScene {
  constructor(container) {
    this.view = beginScene(container, {
      cam: [4.8, 3.2, 6.2],
      target: [0, 0.6, 0],
      floor: -1.2,
    });
    this.nm = 550;
    this.intensity = 70;
    this.photons = [];
    this.electrons = [];
    this._build();
    const self = this;
    this.view.onFrame = function (t) { self._frame(t); };
  }

  _build() {
    const scene = this.view.scene;
    const sun = addMesh(scene, new THREE.SphereGeometry(0.55, 48, 36), mat(0xfde047, { emissive: 0xf59e0b, emissiveIntensity: 1.1 }));
    sun.position.set(-3.2, 2.8, -1.2);
    const corona = addMesh(scene, new THREE.SphereGeometry(0.85, 32, 24), mat(0xfde68a, { transparent: true, opacity: 0.22, emissive: 0xfbbf24, emissiveIntensity: 0.6, depthWrite: false }));
    corona.position.copy(sun.position);

    this.panel = new THREE.Group();
    scene.add(this.panel);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.6, 0.08), textured('metal', 0xe2e8f0, { metalness: 0.65, roughness: 0.28 }));
    this.panel.add(frame);
    const cells = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 1.42, 0.04),
      new THREE.MeshStandardMaterial({ map: surface('solar'), roughness: 0.35, metalness: 0.45 })
    );
    cells.position.z = 0.05;
    this.panel.add(cells);
    this.panel.position.set(-0.35, 1.2, 0);
    this.panel.rotation.x = -0.42;

    const pole = addMesh(scene, new THREE.CylinderGeometry(0.07, 0.09, 1.35, 24), textured('metal', 0x94a3b8, { metalness: 0.7, roughness: 0.3 }));
    pole.position.set(-0.35, 0.15, 0);

    const lamp = new THREE.Group();
    scene.add(lamp);
    lamp.position.set(2.35, 0, 0);
    const lampStand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.9, 16), textured('metal', 0x64748b, { metalness: 0.6, roughness: 0.35 }));
    lampStand.position.y = 0.35;
    lamp.add(lampStand);
    this.bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 24), mat(0xfff7d6, { emissive: 0xfacc15, emissiveIntensity: 0, roughness: 0.2 }));
    this.bulb.position.y = 1.05;
    lamp.add(this.bulb);
    const envelope = new THREE.Mesh(new THREE.SphereGeometry(0.28, 32, 24), mat(0xe0f2fe, { transparent: true, opacity: 0.18, roughness: 0.05, depthWrite: false }));
    envelope.position.y = 1.05;
    lamp.add(envelope);
    this.glow = new THREE.Mesh(new THREE.SphereGeometry(0.48, 24, 18), mat(0xfde047, { transparent: true, opacity: 0, emissive: 0xfacc15, emissiveIntensity: 0.5, depthWrite: false }));
    this.glow.position.y = 1.05;
    lamp.add(this.glow);

    for (let i = 0; i < 10; i++) {
      const p = addMesh(scene, new THREE.SphereGeometry(0.06, 8, 8), mat(0xfde047, { emissive: 0xfacc15, emissiveIntensity: 0.8 }));
      p.userData.u = Math.random();
      this.photons.push(p);
    }
    for (let i = 0; i < 6; i++) {
      const e = addMesh(scene, new THREE.SphereGeometry(0.045, 8, 8), mat(0x7dd3fc, { emissive: 0x38bdf8, emissiveIntensity: 0.7 }));
      e.userData.u = i / 6;
      this.electrons.push(e);
    }
  }

  setParams(p) {
    if (!p) return;
    this.nm = p.wavelength;
    this.intensity = p.intensity;
    const color = waveColor(p.wavelength);
    for (let i = 0; i < this.photons.length; i++) {
      this.photons[i].material.color.setHex(color);
      this.photons[i].material.emissive.setHex(color);
    }
  }

  _frame(t) {
    const on = aboveGap(this.nm);
    const amp = current(this.nm, this.intensity) / 100;
    const from = new THREE.Vector3(-3.2, 2.6, -1.2);
    const panel = new THREE.Vector3(-0.2, 1.3, 0.2);
    const past = new THREE.Vector3(1.1, 0.7, 0.5);
    for (let i = 0; i < this.photons.length; i++) {
      const speed = 0.15 + this.intensity / 400;
      let u = this.photons[i].userData.u + 0.008 * speed;
      if (u > 1) u = 0;
      this.photons[i].userData.u = u;
      if (on) this.photons[i].position.lerpVectors(from, panel, u);
      else this.photons[i].position.lerpVectors(from, past, u);
      this.photons[i].visible = (i / 10) < (0.25 + this.intensity / 140);
    }
    const wireA = new THREE.Vector3(0.7, 0.85, 0);
    const wireB = new THREE.Vector3(2.3, 0.85, 0);
    for (let i = 0; i < this.electrons.length; i++) {
      this.electrons[i].visible = on && amp > 0.02;
      let u = (this.electrons[i].userData.u + 0.01 * (0.3 + amp)) % 1;
      this.electrons[i].userData.u = u;
      this.electrons[i].position.lerpVectors(wireA, wireB, u);
      this.electrons[i].position.y += Math.sin(t * 4 + i) * 0.04;
    }
    this.bulb.material.emissiveIntensity = on ? 0.2 + amp * 1.4 : 0;
    this.glow.material.opacity = on ? 0.08 + amp * 0.35 : 0;
  }

  setPaused(v) { this.view.setPaused(v); }
  resize() { this.view.resize(); }
  dispose() { this.view.dispose(); }
}
