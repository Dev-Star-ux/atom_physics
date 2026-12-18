// Teaching plant: vessel, containment, diesels, feedwater, and spray trains.
import * as THREE from 'three';
import { beginScene } from '../app_labs/kit.js';
import { placeLabel } from '../common/sceneVisuals.js';

function mat(color) {
  return new THREE.MeshStandardMaterial({ color: color, roughness: 0.42, metalness: 0.22 });
}

const LABELS = {
  'EDG-A': 'Diesel A',
  'EDG-B': 'Diesel B',
  'AFW-MDP-A': 'Feed pump A',
  'AFW-MDP-B': 'Feed pump B',
  'AFW-TDP': 'Turbine pump',
  'CSS-A': 'Spray A',
  'CSS-B': 'Spray B',
};

export class PlantScene {
  constructor(host, onPick) {
    this.stage = beginScene(host, { cam: [9.2, 4.6, 10], target: [0, 0.6, 0], floor: -1.15 });
    this.parts = {};
    this._onPick = onPick || null;
    this._ray = new THREE.Raycaster();
    this._pointer = new THREE.Vector2();
    const scene = this.stage.scene;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(2.3, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x8fb4d4, transparent: true, opacity: 0.16, roughness: 0.2, metalness: 0.05, side: THREE.DoubleSide })
    );
    dome.position.y = -0.2;
    scene.add(dome);
    const vessel = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.78, 2.1, 28), mat(0xb7c4d4));
    vessel.position.y = 0.15;
    vessel.castShadow = true;
    scene.add(vessel);
    scene.add(placeLabel('Reactor', 0, 1.7, 0, '#e8eef6', 1.1));
    this._add('EDG-A', -3.4, -0.55, 1.5, 0xd4b06a, 1.15, 0.7, 0.8);
    this._add('EDG-B', -3.4, -0.55, -1.5, 0xd4b06a, 1.15, 0.7, 0.8);
    this._add('AFW-MDP-A', 3.0, -0.7, 1.6, 0x4aa3c8, 0.9, 0.55, 0.7);
    this._add('AFW-MDP-B', 3.0, -0.7, 0.45, 0x4aa3c8, 0.9, 0.55, 0.7);
    this._add('AFW-TDP', 3.0, -0.7, -0.9, 0x7eb6d4, 0.9, 0.55, 0.7);
    this._add('CSS-A', 0.15, -0.75, 3.1, 0x6fbf8f, 0.8, 0.5, 0.8);
    this._add('CSS-B', 0.15, -0.75, -3.1, 0x6fbf8f, 0.8, 0.5, 0.8);
    this._bindPick();
  }

  _bindPick() {
    const self = this;
    const node = this.stage.renderer.domElement;
    let down = null;
    node.addEventListener('pointerdown', function (e) {
      down = { x: e.clientX, y: e.clientY };
    });
    node.addEventListener('pointerup', function (e) {
      if (!self._onPick || !down) return;
      const moved = Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y);
      down = null;
      if (moved > 6) return;
      const rect = node.getBoundingClientRect();
      self._pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      self._pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      self._ray.setFromCamera(self._pointer, self.stage.camera);
      const meshes = Object.keys(self.parts).map(function (id) { return self.parts[id].mesh; });
      const hit = self._ray.intersectObjects(meshes, false)[0];
      if (hit && hit.object && hit.object.userData.id) self._onPick(hit.object.userData.id);
    });
  }

  _add(id, x, y, z, color, w, h, d) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
    mesh.position.set(x, y, z);
    mesh.userData.id = id;
    mesh.castShadow = true;
    this.stage.scene.add(mesh);
    const label = placeLabel(LABELS[id], x, y + h * 0.5 + 0.45, z, '#e8eef6', 0.85);
    this.stage.scene.add(label);
    this.parts[id] = { mesh: mesh, color: color };
  }

  setState(plant) {
    const out = (plant && plant.out) || {};
    const focus = plant && plant.focus;
    const parts = this.parts;
    Object.keys(parts).forEach(function (id) {
      const part = parts[id];
      const selected = focus === id;
      part.mesh.material.color.set(out[id] ? 0xd25a4a : part.color);
      if (!part.mesh.material.emissive) part.mesh.material.emissive = new THREE.Color(0x000000);
      part.mesh.material.emissive.set(out[id] ? 0x4a140e : (selected ? 0x6a5420 : 0x000000));
    });
  }

  resize() {
    if (this.stage.resize) this.stage.resize();
  }

  dispose() {
    if (this.stage.dispose) this.stage.dispose();
  }
}
