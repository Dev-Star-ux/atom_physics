import * as THREE from 'three';
import { beginScene, mat, addMesh, textured } from '../app_labs/kit.js';
import { paintRadiograph, report } from './physics.js';

export class XrayScene {
  constructor(container) {
    this.view = beginScene(container, {
      cam: [0.2, 2.6, 8.6],
      target: [0, 0.15, 0],
      floor: -2.15,
    });
    this.cv = document.createElement('canvas');
    this.cv.width = 280;
    this.cv.height = 380;
    this.ctx = this.cv.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.cv);
    this._build();
    const self = this;
    this.view.onFrame = function (t) { self._frame(t); };
  }

  _build() {
    const scene = this.view.scene;
    const housing = addMesh(scene, new THREE.CylinderGeometry(0.34, 0.4, 1.35, 48), textured('metal', 0xd5dde6, { metalness: 0.72, roughness: 0.32 }));
    housing.rotation.z = Math.PI / 2;
    housing.position.set(-3.7, 0.35, 0);
    const collar = addMesh(scene, new THREE.CylinderGeometry(0.18, 0.28, 0.42, 40), textured('metal', 0x94a3b8, { metalness: 0.8, roughness: 0.25 }));
    collar.rotation.z = Math.PI / 2;
    collar.position.set(-2.85, 0.35, 0);
    const port = addMesh(scene, new THREE.CircleGeometry(0.14, 32), mat(0xfde68a, { emissive: 0xfbbf24, emissiveIntensity: 0.9 }));
    port.position.set(-2.62, 0.35, 0);
    port.rotation.y = Math.PI / 2;
    const stand = addMesh(scene, new THREE.CylinderGeometry(0.08, 0.1, 1.5, 20), textured('metal', 0x64748b, { metalness: 0.6, roughness: 0.35 }));
    stand.position.set(-3.7, -0.85, 0);
    const table = addMesh(scene, new THREE.BoxGeometry(2.2, 0.08, 1.1), textured('plastic', 0xe2e8f0, { roughness: 0.55 }));
    table.position.set(0, -1.15, 0);

    const skin = textured('skin', 0xf1c3ad, { transparent: true, opacity: 0.42, roughness: 0.72, depthWrite: false });
    const pts = [
      [0.22, -1.0], [0.34, -0.72], [0.4, -0.2], [0.48, 0.25], [0.42, 0.62], [0.24, 0.95], [0.2, 1.15],
    ];
    const curve = pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); });
    this.body = addMesh(scene, new THREE.LatheGeometry(curve, 48), skin);
    this.body.position.y = 0.05;
    this.body.renderOrder = 2;
    const head = addMesh(scene, new THREE.SphereGeometry(0.28, 32, 24), skin);
    head.position.set(0, 1.28, 0);
    head.scale.set(0.85, 1.05, 0.9);
    head.renderOrder = 2;

    this.spine = addMesh(scene, new THREE.CylinderGeometry(0.07, 0.09, 1.35, 20), mat(0xf8fafc, { roughness: 0.35 }));
    this.spine.position.set(0, 0.15, 0.02);
    for (let i = 0; i < 8; i++) {
      const disc = addMesh(scene, new THREE.CylinderGeometry(0.11, 0.11, 0.06, 16), mat(0xf1f5f9, { roughness: 0.4 }));
      disc.position.set(0, -0.45 + i * 0.18, 0.02);
    }
    for (let i = 0; i < 6; i++) {
      const rib = addMesh(scene, new THREE.TorusGeometry(0.4, 0.028, 12, 36, Math.PI * 1.15), mat(0xf8fafc, { roughness: 0.35 }));
      rib.rotation.y = Math.PI / 2;
      rib.rotation.z = Math.PI;
      rib.position.set(0, 0.55 - i * 0.2, 0.05);
    }

    const screen = addMesh(scene, new THREE.PlaneGeometry(1.55, 2.1), new THREE.MeshBasicMaterial({ map: this.tex }));
    screen.position.set(3.05, 0.2, 0);
    screen.rotation.y = -Math.PI / 2;
    const frame = addMesh(scene, new THREE.BoxGeometry(0.1, 2.35, 1.8), textured('plastic', 0x1e293b, { roughness: 0.45, metalness: 0.2 }));
    frame.position.set(3.18, 0.2, 0);
    const stand2 = addMesh(scene, new THREE.BoxGeometry(0.12, 1.2, 0.5), textured('metal', 0x475569, { metalness: 0.55, roughness: 0.35 }));
    stand2.position.set(3.18, -1.05, 0);

    this.beam = addMesh(scene, new THREE.CylinderGeometry(0.05, 0.55, 5.6, 16, 1, true), mat(0xfde047, {
      transparent: true, opacity: 0.14, emissive: 0xfacc15, emissiveIntensity: 0.4, side: THREE.DoubleSide, depthWrite: false,
    }));
    this.beam.rotation.z = Math.PI / 2;
    this.beam.position.set(0.15, 0.35, 0);
  }

  setParams(p) {
    if (!p) return;
    paintRadiograph(this.ctx, this.cv.width, this.cv.height, p.energy);
    this.tex.needsUpdate = true;
    const r = report(p.energy);
    const glow = 0.15 + Math.min(0.55, r.soft * 1.4);
    this.beam.material.opacity = 0.08 + glow;
  }

  _frame(t) {
    this.beam.material.emissiveIntensity = 0.25 + Math.sin(t * 6) * 0.08;
  }

  setPaused(v) { this.view.setPaused(v); }
  resize() { this.view.resize(); }
  dispose() { this.tex.dispose(); this.view.dispose(); }
}
