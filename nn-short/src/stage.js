// 3D stage: the 2D layers (picture, equation, title) are planes at different depths in a
// star field; a camera flies between them. Bloom adds glow. Output = 1080×1920 canvas.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { VIDEO, COLORS, SHOTS, SCENES, WHIP, PUNCH, HIT } from './config.js';
import { lerp, easeInOut, clamp, hash } from './util.js';
import { beatPulse } from './common.js';

const Wd = VIDEO.width, Ht = VIDEO.height, FOV = 40;
const BASE = Ht / 2 / Math.tan((FOV / 2) * Math.PI / 180); // distance at which the frame fills the screen
const DEPTH = { vis: 0, eq: 70, title: 130 };

export function createStage() {
  const canvas = document.createElement('canvas');
  canvas.width = Wd; canvas.height = Ht;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, alpha: false });
  renderer.setPixelRatio(1); renderer.setSize(Wd, Ht, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FOV, Wd / Ht, 10, 40000);

  // backdrop gradient far away
  const g = document.createElement('canvas'); g.width = 4; g.height = 256;
  const gc = g.getContext('2d'), gr = gc.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#02050f'); gr.addColorStop(0.6, '#050c22'); gr.addColorStop(1, '#08142f');
  gc.fillStyle = gr; gc.fillRect(0, 0, 4, 256);
  const gt = new THREE.CanvasTexture(g); gt.colorSpace = THREE.SRGBColorSpace;
  scene.background = gt; // screen-space gradient: never shows an edge

  // star field in depth (true parallax)
  const N = 4200, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const z = -300 - Math.pow(hash(i, 3), 0.7) * 8000, spread = (BASE - z) / BASE;
    pos[i * 3] = (hash(i, 1) - 0.5) * Wd * 1.8 * spread; pos[i * 3 + 1] = (hash(i, 2) - 0.5) * Ht * 1.6 * spread; pos[i * 3 + 2] = z;
    const c = hash(i, 4) < 0.08 ? [1, 0.83, 0.45] : hash(i, 5) < 0.3 ? [0.4, 0.85, 1] : [0.85, 0.9, 1];
    const b = 0.35 + 0.65 * hash(i, 6);
    col.set(c.map((v) => v * b), i * 3);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const dot = document.createElement('canvas'); dot.width = dot.height = 32;
  const dc = dot.getContext('2d'), dg = dc.createRadialGradient(16, 16, 0, 16, 16, 16);
  dg.addColorStop(0, 'rgba(255,255,255,1)'); dg.addColorStop(0.3, 'rgba(255,255,255,0.6)'); dg.addColorStop(1, 'rgba(255,255,255,0)');
  dc.fillStyle = dg; dc.fillRect(0, 0, 32, 32);
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 9, map: new THREE.CanvasTexture(dot), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
  scene.add(stars);

  // the three content layers
  const layers = {};
  for (const [name, z] of Object.entries(DEPTH)) {
    const c = document.createElement('canvas'); c.width = Wd; c.height = Ht;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(Wd, Ht), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
    const k = (BASE - z) / BASE; // keep each layer's on-screen size as designed when the camera is centred
    m.scale.set(k, k, 1); m.position.z = z; m.renderOrder = z;
    scene.add(m);
    layers[name] = { canvas: c, ctx: c.getContext('2d'), tex };
  }

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(Wd / 2, Ht / 2), 0.3, 0.35, 0.8);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  function shotAt(t) {
    const sc = SCENES.find((s) => t >= s.start && t < s.end) || SCENES[SCENES.length - 1];
    const S = SHOTS[sc.index], D = sc.end - sc.start;
    const u = sc.index === 10 ? easeInOut(clamp((t - sc.start) / (HIT - sc.start))) : easeInOut(clamp((t - sc.start) / D));
    const c = Object.fromEntries(Object.keys(S.from).map((k) => [k, lerp(S.from[k], S.to[k], u)]));
    if (sc.index === 10 && t > HIT) { c.dist += 0.02 * (t - HIT); c.yaw += 2.5 * (t - HIT); }
    // whip into the next scene and out of the previous cut
    const nxt = SCENES[sc.index + 1], dir = sc.index % 2 ? 1 : -1;
    if (nxt && t > nxt.start - WHIP.before) c.yaw += dir * WHIP.yaw * Math.pow((t - (nxt.start - WHIP.before)) / WHIP.before, 2);
    if (sc.index > 0 && t - sc.start < WHIP.after) c.yaw += dir * WHIP.yaw * Math.pow(1 - (t - sc.start) / WHIP.after, 2);
    c.dist *= 1 - PUNCH.dist * beatPulse(t);
    return c;
  }
  const isWhip = (t) => SCENES.some((s) => s.index > 0 && t > s.start - WHIP.before - 0.02 && t < s.start + WHIP.after);

  function place(t) {
    const c = shotAt(t), r = BASE * c.dist;
    const yaw = c.yaw * Math.PI / 180, pitch = c.pitch * Math.PI / 180;
    const target = new THREE.Vector3(c.x, c.y, 0);
    camera.position.set(target.x + r * Math.sin(yaw) * Math.cos(pitch), target.y + r * Math.sin(pitch), r * Math.cos(yaw) * Math.cos(pitch));
    camera.up.set(Math.sin(c.roll * Math.PI / 180), Math.cos(c.roll * Math.PI / 180), 0);
    camera.lookAt(target);
    bloom.strength = 0.3 + PUNCH.bloom * beatPulse(t);
  }
  function upload() { for (const l of Object.values(layers)) l.tex.needsUpdate = true; }

  return { canvas, layers, place, upload, composer, isWhip };
}
