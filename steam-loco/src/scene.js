// Stage: low-res WebGL render → nearest-neighbour upscale → labels/HUD on top.
import * as THREE from 'three';
import { VIDEO, CAMERA, CAMERA_DRIFT } from './timelineConfig.js';
import { sample, SCENERY_PERIOD } from './mechanics.js';
import { BOX, makeGradient } from './voxel.js';
import { createLocomotive } from './locomotive.js';
import { drawLabels, drawHUD, drawCaptions } from './labels.js';
import { hash3, lerp, mod, easeInOutCubic } from './util.js';

// ---------------------------------------------------------------------------
//  Scenery: one period of landscape (exactly 5 wheel turns long), drawn 5× side
//  by side and scrolled by the distance travelled, so the loop is seamless.
// ---------------------------------------------------------------------------
function buildScenery(scene) {
  const L = SCENERY_PERIOD;
  const grad = makeGradient();
  const mat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad });
  const blocks = []; // [x, y, z, sx, sy, sz, hex]
  const add = (x, y, z, sx, sy, sz, hex) => blocks.push([x, y, z, sx, sy, sz, hex]);

  const NX = 55, TX = L / NX; // ≈ 4 units per tile, exact fit
  for (let i = 0; i < NX; i++) {
    const x = i * TX + TX / 2;
    // ground tiles
    for (let z = -196; z <= 100; z += 4) {
      const h = hash3(i, z, 1);
      if (Math.abs(z) <= 12) { add(x, -2.75, z, TX, 2, 4, h > 0.5 ? 0x8b8478 : 0x7b756b); continue; } // ballast
      if (Math.abs(z) <= 16) { add(x, -3.5, z, TX, 2, 4, h > 0.5 ? 0x6fae5a : 0x66a453); continue; }
      const g = h > 0.85 ? 0x8ccc6e : h > 0.5 ? 0x7cc46a : h > 0.15 ? 0x72ba60 : 0x68b058;
      add(x, -4, z, TX, 2, 4, g);
      const f = hash3(i, z, 2);
      if (f > 0.94 && z > -150) add(x + (hash3(i, z, 3) - 0.5) * 2, -2.5, z, 1, 1, 1, f > 0.97 ? 0xffe066 : 0xffffff); // flowers
      else if (f > 0.86 && z > -150) add(x, -2.5, z, 1.2, 1, 1.2, 0x5aa04a); // tufts
    }
    // sleepers
    add(x, -1.5, 0, 2, 1, 22, hash3(i, 9) > 0.5 ? 0x6b4a2f : 0x5d4029);
    // fence along the far side
    if (i % 2 === 0) add(x, 1.5, -24, 1, 9, 1, 0x8a6a45);
    add(x, 3.5, -24, TX, 1, 0.6, 0x9c7a50); add(x, 0.5, -24, TX, 1, 0.6, 0x9c7a50);
  }
  // telegraph poles (5 per period) with wires
  for (let k = 0; k < 5; k++) {
    const x = (k + 0.5) * (L / 5);
    add(x, 12, -32, 1.4, 30, 1.4, 0x6b4a2f);
    add(x, 25, -32, 1, 1, 9, 0x6b4a2f);
    for (const dz of [-3.5, 3.5]) add(x, 26, -32 + dz, 0.8, 1, 0.8, 0xdfe8ef);
  }
  for (const dz of [-3.5, 3.5]) add(L / 2, 26.2, -32 + dz, L, 0.3, 0.3, 0x2b2d33);
  // trees behind the line, bushes in front
  for (let k = 0; k < 26; k++) {
    const x = hash3(k, 11) * L, z = -40 - hash3(k, 12) * 120, hgt = 6 + Math.floor(hash3(k, 13) * 8), r = 4 + Math.floor(hash3(k, 14) * 3);
    add(x, hgt / 2 - 3, z, 2, hgt, 2, 0x7a5230);
    for (let dx = -r; dx <= r; dx += 2) for (let dy = -r; dy <= r; dy += 2) for (let dz = -r; dz <= r; dz += 2) {
      if (Math.hypot(dx, dy * 1.2, dz) > r + 0.3) continue;
      const shade = hash3(k * 7 + dx, dy, dz);
      add(x + dx, hgt - 1 + r + dy, z + dz, 2, 2, 2, shade > 0.66 ? 0x58b85a : shade > 0.33 ? 0x46a24c : 0x3a8a42);
    }
  }
  for (let k = 0; k < 14; k++) {
    const x = hash3(k, 21) * L, z = 26 + hash3(k, 22) * 50;
    for (let dx = -2; dx <= 2; dx += 2) for (let dz = -2; dz <= 2; dz += 2) if (hash3(k, dx, dz) > 0.3) add(x + dx, -1.5 + (dx === 0 && dz === 0 ? 2 : 0), z + dz, 2, 2, 2, hash3(k, dx, dz + 1) > 0.5 ? 0x4fae55 : 0x3f9b4a);
  }
  // rolling hills and far mountains (stepped voxel columns)
  for (let x = 0; x < L; x += 8) for (let z = -210; z >= -330; z -= 8) {
    const n = Math.sin((x / L) * Math.PI * 2 * 2 + z * 0.03) * 0.5 + Math.sin((x / L) * Math.PI * 2 * 3 + 1.7) * 0.5;
    const h = Math.max(2, Math.round((10 + 14 * n + (z < -260 ? 24 : 0)) / 4) * 4);
    const far = z < -260;
    add(x + 4, h / 2 - 4, z, 8, h, 8, far ? (h > 34 ? 0xf2f6f8 : 0x6f9aa6) : hash3(x, z) > 0.5 ? 0x5f9f5e : 0x569456);
  }
  // clouds
  for (let k = 0; k < 6; k++) {
    const x = hash3(k, 31) * L, y = 95 + hash3(k, 32) * 40, z = -260 - hash3(k, 33) * 60;
    for (let j = 0; j < 7; j++) add(x + (hash3(k, j, 1) - 0.5) * 30, y + (hash3(k, j, 2) - 0.5) * 6, z + (hash3(k, j, 3) - 0.5) * 10, 10 + hash3(k, j) * 10, 6, 8, 0xffffff);
  }

  const mesh = new THREE.InstancedMesh(BOX, mat, blocks.length * 5);
  const m = new THREE.Matrix4(), c = new THREE.Color();
  let n = 0;
  for (const copy of [-2, -1, 0, 1, 2]) for (const [x, y, z, sx, sy, sz, hex] of blocks) {
    m.makeScale(sx, sy, sz).setPosition(x + copy * L, y, z);
    mesh.setMatrixAt(n, m); mesh.setColorAt(n, c.setHex(hex)); n++;
  }
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const container = new THREE.Group(); container.add(mesh); scene.add(container);

  // rails don't need to scroll (they look identical everywhere)
  for (const z of [7, -7]) {
    const rail = new THREE.Mesh(BOX, new THREE.MeshToonMaterial({ color: 0xaab4bf, gradientMap: grad }));
    rail.scale.set(5 * L, 1, 1); rail.position.set(0, -1, z); rail.receiveShadow = true;
    scene.add(rail);
  }
  return {
    update(dist) {
      let o = mod(dist, L);
      if (L - o < 1e-6) o = 0; // exact loop seam
      container.position.x = -o;
    },
  };
}

// ---------------------------------------------------------------------------
export function cameraAt(t) {
  const k = CAMERA;
  let i = 0;
  while (i < k.length - 2 && t > k[i + 1].t) i++;
  const a = k[i], b = k[i + 1];
  const u = easeInOutCubic((t - a.t) / Math.max(1e-6, b.t - a.t));
  const pos = a.pos.map((v, j) => lerp(v, b.pos[j], u));
  const target = a.target.map((v, j) => lerp(v, b.target[j], u));
  const fov = lerp(a.fov, b.fov, u);
  const d = CAMERA_DRIFT, w1 = (2 * Math.PI) / d.periodA, w2 = (2 * Math.PI) / d.periodB;
  pos[0] += Math.sin(t * w1) * d.amount;
  pos[1] += Math.sin(t * w2) * d.amount * 0.4;
  pos[2] += Math.cos(t * w1) * d.amount;
  return { pos, target, fov };
}

export function createStage() {
  const W = VIDEO.width / VIDEO.pixelScale, H = VIDEO.height / VIDEO.pixelScale;
  const glCanvas = document.createElement('canvas');
  glCanvas.width = W; glCanvas.height = H;
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.BasicShadowMap;

  const out = document.createElement('canvas');
  out.width = VIDEO.width; out.height = VIDEO.height;
  const ctx = out.getContext('2d');

  const scene = new THREE.Scene();
  const sky = document.createElement('canvas'); sky.width = 2; sky.height = 128;
  const sg = sky.getContext('2d'), gr = sg.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, '#4fa9f0'); gr.addColorStop(0.55, '#9fd8ff'); gr.addColorStop(1, '#e4f6ff');
  sg.fillStyle = gr; sg.fillRect(0, 0, 2, 128);
  const skyTex = new THREE.CanvasTexture(sky); skyTex.colorSpace = THREE.SRGBColorSpace; skyTex.magFilter = THREE.NearestFilter;
  scene.background = skyTex;
  scene.fog = new THREE.Fog(0xd6f0ff, 230, 520);

  scene.add(new THREE.HemisphereLight(0xd8f0ff, 0x6a8a55, 1.25));
  const sun = new THREE.DirectionalLight(0xfff0d0, 2.2);
  sun.position.set(-50, 110, 80);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110, near: 10, far: 400 });
  sun.shadow.bias = -0.0015;
  scene.add(sun, sun.target);

  const camera = new THREE.PerspectiveCamera(46, W / H, 1, 1400);
  const scenery = buildScenery(scene);
  const loco = createLocomotive(scene);
  const proj = new THREE.Vector3();

  function renderAt(t, { hud = false, hudInfo = {}, overlays = true } = {}) {
    const M = sample(t);
    scenery.update(M.dist);
    loco.update(t, M);
    const c = cameraAt(t);
    camera.position.set(...c.pos);
    camera.fov = c.fov; camera.updateProjectionMatrix();
    camera.lookAt(...c.target);
    renderer.render(scene, camera);

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(glCanvas, 0, 0, VIDEO.width, VIDEO.height);
    const anchors = {};
    for (const name of ['boiler', 'valve', 'cylinder', 'wheels']) {
      loco.anchorWorld(name, proj).project(camera);
      anchors[name] = { x: (proj.x * 0.5 + 0.5) * VIDEO.width, y: (-proj.y * 0.5 + 0.5) * VIDEO.height };
    }
    if (overlays) { drawLabels(ctx, t, anchors); drawCaptions(ctx, t); }
    if (hud) drawHUD(ctx, t, hudInfo);
    return M;
  }

  return { renderAt, out, renderer, scene, camera, loco };
}
