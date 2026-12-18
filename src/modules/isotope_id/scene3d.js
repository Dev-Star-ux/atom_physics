import * as THREE from 'three';
import { beginScene, mat, clearGroup, textured } from '../app_labs/kit.js';
import { ISOTOPES, displayRadius } from './physics.js';

function arc(radius) {
  const pts = [];
  const n = 56;
  for (let i = 0; i <= n; i++) {
    const a = -Math.PI / 2 + Math.PI * (i / n);
    pts.push(new THREE.Vector3(Math.cos(a) * radius, 0.08, radius + Math.sin(a) * radius));
  }
  return new THREE.CatmullRomCurve3(pts);
}

export class IsotopeScene {
  constructor(container) {
    this.view = beginScene(container, {
      cam: [3.2, 4.2, 2.2],
      target: [0.2, 0.2, 2.4],
      floor: -1.4,
    });
    this.beams = new THREE.Group();
    this.view.scene.add(this.beams);
    this._build();
  }

  _build() {
    const scene = this.view.scene;
    const source = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.4, 0.5), textured('metal', 0x94a3b8, { metalness: 0.7, roughness: 0.3 }));
    source.position.set(0, 0.25, -0.15);
    scene.add(source);
    const yoke = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.7, 0.35), textured('metal', 0x475569, { metalness: 0.75, roughness: 0.28 }));
    yoke.position.set(-1.15, 0.2, 2.1);
    scene.add(yoke);
    const north = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.22, 1.8), mat(0x60a5fa, { emissive: 0x1d4ed8, emissiveIntensity: 0.35, metalness: 0.4, roughness: 0.3 }));
    north.position.set(0.15, 0.85, 2.1);
    const south = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.22, 1.8), mat(0xf87171, { emissive: 0xb91c1c, emissiveIntensity: 0.35, metalness: 0.4, roughness: 0.3 }));
    south.position.set(0.15, -0.55, 2.1);
    scene.add(north);
    scene.add(south);
    this.plate = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.3, 1), mat(0x0f172a));
    this.plate.position.set(0.15, 0.35, 5);
    scene.add(this.plate);
  }

  setParams(p) {
    if (!p) return;
    clearGroup(this.beams);
    let zNear = 99;
    let zFar = 0;
    for (let i = 0; i < ISOTOPES.length; i++) {
      const iso = ISOTOPES[i];
      const r = displayRadius(iso.a, p.field);
      const thick = 0.018 + 0.055 * Math.sqrt(iso.pct / 90.48);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(arc(r), 60, thick, 8, false),
        mat(iso.color, { emissive: iso.color, emissiveIntensity: 0.45 })
      );
      this.beams.add(tube);
      const spot = new THREE.Mesh(
        new THREE.SphereGeometry(0.05 + thick, 12, 10),
        mat(iso.color, { emissive: iso.color, emissiveIntensity: 0.9 })
      );
      const z = 2 * r;
      spot.position.set(0.02, 0.12, z);
      this.beams.add(spot);
      if (z < zNear) zNear = z;
      if (z > zFar) zFar = z;
    }
    this.plate.position.z = (zNear + zFar) / 2;
    this.plate.scale.z = Math.max(1.2, (zFar - zNear) + 0.8);
  }

  setPaused() {}
  resize() { this.view.resize(); }
  dispose() { this.view.dispose(); }
}
