import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { setupScene, setupRenderer, addStudioLights, addFloorGrid, attachGlow, placeLabel } from '../common/sceneVisuals.js';
import { thomsonOmega } from './physics.js';

export class ThomsonScene {
  constructor(container) {
    this.container = container;
    this.scene = setupScene();
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
    this.camera.position.set(4.2, 2.4, 7.2);
    this.renderer = setupRenderer(container);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.target.set(0, 0, 0);
    addStudioLights(this.scene);
    addFloorGrid(this.scene, 16, -3.2);
    this.paused = false;
    this.n = 3;
    this.radius = 2.4;
    this.speed = 1;
    this._t = 0;
    this.electrons = [];
    this.eGroup = new THREE.Group();
    this.scene.add(this.eGroup);
    this._buildSphere();
    this._rebuildElectrons();
    this._alive = true;
    this._animate = this._animate.bind(this);
    this._animate();
    this.resize();
  }

  _buildSphere() {
    this.ball = new THREE.Mesh(
      new THREE.SphereGeometry(1, 48, 36),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.22,
        roughness: 0.4,
        metalness: 0,
        depthWrite: false,
      })
    );
    this.ball.scale.setScalar(this.radius);
    this.scene.add(this.ball);
    this.wire = new THREE.Mesh(
      new THREE.SphereGeometry(1.01, 24, 16),
      new THREE.MeshBasicMaterial({ color: 0xfde68a, wireframe: true, transparent: true, opacity: 0.35 })
    );
    this.wire.scale.setScalar(this.radius);
    this.scene.add(this.wire);
    this.label = placeLabel('positive charge fills the atom', 0, 3.15, 0);
    this.scene.add(this.label);
  }

  _rebuildElectrons() {
    while (this.eGroup.children.length) this.eGroup.remove(this.eGroup.children[0]);
    this.electrons = [];
    for (let i = 0; i < this.n; i++) {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 16, 16),
        new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 0.6 })
      );
      attachGlow(mesh, 0x7dd3fc, 0.55);
      const axis = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      this.eGroup.add(mesh);
      this.electrons.push({
        mesh: mesh,
        axis: axis,
        amp: 0.35 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  setParams(p) {
    if (!p) return;
    if (p.n != null && Math.round(p.n) !== this.n) {
      this.n = Math.round(p.n);
      this._rebuildElectrons();
    }
    if (p.radius != null) {
      this.radius = p.radius;
      this.ball.scale.setScalar(this.radius);
      this.wire.scale.setScalar(this.radius);
      this.label.position.y = this.radius + 0.7;
    }
    if (p.speed != null) this.speed = p.speed;
  }

  setPaused(v) { this.paused = !!v; }

  _animate() {
    if (!this._alive) return;
    this._raf = requestAnimationFrame(this._animate);
    if (!this.paused) {
      this._t += 0.016 * this.speed;
      const w = thomsonOmega(this.radius);
      for (let i = 0; i < this.electrons.length; i++) {
        const e = this.electrons[i];
        const s = Math.cos(w * this._t + e.phase) * e.amp * this.radius;
        e.mesh.position.copy(e.axis).multiplyScalar(s);
      }
    }
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  resize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  dispose() {
    this._alive = false;
    if (this._raf) cancelAnimationFrame(this._raf);
    this.controls.dispose();
    this.renderer.dispose();
    const node = this.renderer.domElement;
    if (node && node.parentNode) node.parentNode.removeChild(node);
  }
}
