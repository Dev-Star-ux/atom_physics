// Shared 3D stage for the application labs: lights, orbit, resize, cleanup.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { setupScene, setupRenderer, addStudioLights, addFloorGrid } from '../common/sceneVisuals.js';

export function beginScene(container, opt) {
  const o = opt || {};
  const scene = setupScene();
  const camera = new THREE.PerspectiveCamera(o.fov || 40, 1, 0.1, 250);
  const cam = o.cam || [6, 3.4, 8];
  camera.position.set(cam[0], cam[1], cam[2]);
  const renderer = setupRenderer(container);
  if (THREE.ACESFilmicToneMapping) {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
  }
  if (THREE.SRGBColorSpace && 'outputColorSpace' in renderer) {
    renderer.outputColorSpace = THREE.SRGBColorSpace;
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if (scene.fog) scene.fog.density = 0.006;
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  const tgt = o.target || [0, 0.3, 0];
  controls.target.set(tgt[0], tgt[1], tgt[2]);
  addStudioLights(scene);
  const floorY = o.floor == null ? -2.2 : o.floor;
  addFloorGrid(scene, o.grid || 22, floorY);
  const sun = new THREE.DirectionalLight(0xfff7ed, 0.9);
  sun.position.set(7, 14, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 36;
  sun.shadow.camera.left = -10;
  sun.shadow.camera.right = 10;
  sun.shadow.camera.top = 10;
  sun.shadow.camera.bottom = -10;
  scene.add(sun);
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(16, 72),
    new THREE.MeshStandardMaterial({ color: 0x161d2c, roughness: 0.92, metalness: 0.04 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = floorY + 0.012;
  ground.receiveShadow = true;
  scene.add(ground);
  const api = {
    scene: scene,
    camera: camera,
    renderer: renderer,
    controls: controls,
    container: container,
    paused: false,
    alive: true,
    t: 0,
    onFrame: null,
    setPaused: function (v) { api.paused = !!v; },
    resize: function () {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    },
    dispose: function () {
      api.alive = false;
      if (api._raf) cancelAnimationFrame(api._raf);
      controls.dispose();
      renderer.dispose();
      const node = renderer.domElement;
      if (node && node.parentNode) node.parentNode.removeChild(node);
    },
  };
  function loop() {
    if (!api.alive) return;
    api._raf = requestAnimationFrame(loop);
    if (!api.paused) {
      api.t += 0.016;
      if (api.onFrame) {
        try { api.onFrame(api.t); }
        catch (err) { console.error(err); api.onFrame = null; }
      }
    }
    controls.update();
    renderer.render(scene, camera);
  }
  loop();
  api.resize();
  return api;
}

export function mat(color, extra) {
  return new THREE.MeshStandardMaterial(Object.assign({
    color: color,
    roughness: 0.48,
    metalness: 0.08,
  }, extra || {}));
}

export function addMesh(parent, geometry, material) {
  const mesh = new THREE.Mesh(geometry, material);
  const transparent = material && material.transparent && material.opacity < 0.95;
  mesh.castShadow = !transparent;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

const _tex = {};

function paintSurface(kind, c, n) {
  if (kind === 'metal') {
    c.fillStyle = '#b7c0cc';
    c.fillRect(0, 0, n, n);
    for (let y = 0; y < n; y += 2) {
      c.fillStyle = 'rgba(255,255,255,' + (0.03 + (y % 6) * 0.012) + ')';
      c.fillRect(0, y, n, 1);
    }
    return;
  }
  if (kind === 'wood') {
    const g = c.createLinearGradient(0, 0, 0, n);
    g.addColorStop(0, '#a1623a');
    g.addColorStop(0.5, '#7c3f1d');
    g.addColorStop(1, '#9a5830');
    c.fillStyle = g;
    c.fillRect(0, 0, n, n);
    c.lineWidth = 2;
    for (let i = 0; i < 28; i++) {
      c.strokeStyle = 'rgba(48,20,8,' + (0.15 + (i % 4) * 0.08) + ')';
      c.beginPath();
      c.moveTo(0, i * 18);
      c.bezierCurveTo(140, i * 18 + 10, 320, i * 18 - 8, n, i * 18 + 3);
      c.stroke();
    }
    return;
  }
  if (kind === 'skin') {
    c.fillStyle = '#e8bba0';
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 2500; i++) {
      c.fillStyle = 'rgba(120,72,52,0.045)';
      c.fillRect(Math.random() * n, Math.random() * n, 2, 2);
    }
    return;
  }
  if (kind === 'solar') {
    c.fillStyle = '#071433';
    c.fillRect(0, 0, n, n);
    const cols = 6;
    const rows = 4;
    const cw = n / cols;
    const ch = n / rows;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const grd = c.createLinearGradient(0, r * ch, 0, (r + 1) * ch);
        grd.addColorStop(0, '#2563eb');
        grd.addColorStop(1, '#0b2f86');
        c.fillStyle = grd;
        c.fillRect(col * cw + 4, r * ch + 4, cw - 8, ch - 8);
        c.strokeStyle = 'rgba(226,232,240,0.45)';
        c.lineWidth = 1;
        c.beginPath();
        for (let k = 1; k < 5; k++) {
          const y = r * ch + k * (ch / 5);
          c.moveTo(col * cw + 8, y);
          c.lineTo((col + 1) * cw - 8, y);
        }
        c.stroke();
      }
    }
    c.fillStyle = '#e2e8f0';
    c.fillRect(0, n * 0.5 - 4, n, 8);
    c.fillRect(n * 0.5 - 3, 0, 6, n);
    return;
  }
  if (kind === 'concrete') {
    c.fillStyle = '#d6d3d1';
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 4000; i++) {
      const v = 160 + Math.floor(Math.random() * 70);
      c.fillStyle = 'rgba(' + v + ',' + v + ',' + (v - 4) + ',0.35)';
      c.fillRect(Math.random() * n, Math.random() * n, 2, 2);
    }
    c.strokeStyle = 'rgba(80,80,80,0.25)';
    for (let i = 1; i < 4; i++) {
      c.beginPath();
      c.moveTo(0, (n / 4) * i);
      c.lineTo(n, (n / 4) * i);
      c.stroke();
    }
    return;
  }
  c.fillStyle = '#f8fafc';
  c.fillRect(0, 0, n, n);
  for (let i = 0; i < 800; i++) {
    c.fillStyle = 'rgba(148,163,184,0.08)';
    c.fillRect(Math.random() * n, Math.random() * n, 3, 3);
  }
}

export function surface(kind) {
  if (_tex[kind]) return _tex[kind];
  const n = 512;
  const cv = document.createElement('canvas');
  cv.width = cv.height = n;
  paintSurface(kind, cv.getContext('2d'), n);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  _tex[kind] = tex;
  return tex;
}

export function textured(kind, color, extra) {
  return mat(color, Object.assign({ map: surface(kind) }, extra || {}));
}

export function clearGroup(group) {
  while (group.children.length) {
    const ch = group.children[0];
    group.remove(ch);
    if (ch.geometry) ch.geometry.dispose();
    if (ch.material) {
      const mats = Array.isArray(ch.material) ? ch.material : [ch.material];
      for (let i = 0; i < mats.length; i++) {
        if (mats[i].map) mats[i].map.dispose();
        mats[i].dispose();
      }
    }
  }
}
