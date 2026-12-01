// Voxel helpers: build models from unit cubes, render them as InstancedMeshes,
// animate "peeling" cutaways, and draw deterministic particle voxels.
import * as THREE from 'three';
import { clamp, hash3, easeInCubic } from './util.js';

export const BOX = new THREE.BoxGeometry(1, 1, 1);

/** 4-step toon ramp → flat, stepped pixel-art shading. */
export function makeGradient() {
  const tex = new THREE.DataTexture(new Uint8Array([90, 150, 205, 255]), 4, 1, THREE.RedFormat);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}
const GRADIENT = makeGradient();

export function makeMaterials() {
  return {
    solid: new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: GRADIENT }),
    glow: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    glass: new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: GRADIENT, transparent: true, opacity: 0.6, depthWrite: false }),
  };
}

const call = (v, x, y, z) => (typeof v === 'function' ? v(x, y, z) : v);

export class VoxelSet {
  constructor() { this.map = new Map(); }
  add(x, y, z, color, kind = 'solid') {
    if (color == null) { this.map.delete(`${x},${y},${z}`); return this; }
    this.map.set(`${x},${y},${z}`, { x, y, z, color, kind });
    return this;
  }
  remove(x, y, z) { this.map.delete(`${x},${y},${z}`); return this; }
  has(x, y, z) { return this.map.has(`${x},${y},${z}`); }
  /** Inclusive integer box. color/kind may be functions (x,y,z). */
  box(x0, x1, y0, y1, z0, z1, color, kind = 'solid', hollow = false) {
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
      if (hollow && x > x0 && x < x1 && y > y0 && y < y1 && z > z0 && z < z1) continue;
      this.add(x, y, z, call(color, x, y, z), call(kind, x, y, z));
    }
    return this;
  }
  /** Cylinder along 'x' | 'y' | 'z', from a0..a1, centred on (c1, c2); shell if inner >= 0. */
  cyl(axis, a0, a1, c1, c2, r, color, kind = 'solid', inner = -1) {
    const R = Math.ceil(r);
    for (let a = a0; a <= a1; a++) for (let u = -R; u <= R; u++) for (let w = -R; w <= R; w++) {
      const d = Math.hypot(u, w);
      if (d > r || d <= inner) continue;
      let x, y, z;
      if (axis === 'x') { x = a; y = c1 + u; z = c2 + w; }
      else if (axis === 'y') { x = c1 + u; y = a; z = c2 + w; }
      else { x = c1 + u; y = c2 + w; z = a; }
      this.add(x, y, z, call(color, x, y, z), call(kind, x, y, z));
    }
    return this;
  }
  /** Straight voxel line between two points (rounded to the grid). */
  line(p0, p1, color, kind = 'solid') {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(p1[0] - p0[0]), Math.abs(p1[1] - p0[1]), Math.abs(p1[2] - p0[2]))));
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const x = Math.round(p0[0] + (p1[0] - p0[0]) * u), y = Math.round(p0[1] + (p1[1] - p0[1]) * u), z = Math.round(p0[2] + (p1[2] - p0[2]) * u);
      this.add(x, y, z, call(color, x, y, z), kind);
    }
    return this;
  }
  /** Mirror every voxel z → -z (used to build the right-hand side). */
  mirrored() {
    const s = new VoxelSet();
    for (const v of this.map.values()) s.add(v.x, v.y, -v.z, v.color, v.kind === 'cut' ? 'solid' : v.kind);
    return s;
  }
}

const _c = new THREE.Color();
const _m = new THREE.Matrix4();

/**
 * Turn a VoxelSet into a Group of InstancedMeshes (one per kind).
 * kinds: solid | glow | glass | cut (cut = solid voxels that can peel away).
 */
export function buildVoxels(set, mats, { jitter = 0.07, shadows = true } = {}) {
  const group = new THREE.Group();
  const lists = {};
  for (const v of set.map.values()) (lists[v.kind] ||= []).push(v);
  const meshes = {};
  for (const [kind, list] of Object.entries(lists)) {
    const mat = kind === 'cut' ? mats.solid : mats[kind];
    const mesh = new THREE.InstancedMesh(BOX, mat, list.length);
    list.forEach((v, i) => {
      _m.makeTranslation(v.x, v.y, v.z);
      mesh.setMatrixAt(i, _m);
      _c.setHex(v.color).multiplyScalar(1 + (hash3(v.x, v.y, v.z) - 0.5) * 2 * jitter);
      mesh.setColorAt(i, _c);
    });
    if (shadows && kind !== 'glass' && kind !== 'glow') { mesh.castShadow = true; mesh.receiveShadow = true; }
    mesh.computeBoundingSphere();
    group.add(mesh);
    meshes[kind] = mesh;
  }
  return { group, meshes, lists };
}

/**
 * Peeling cutaway: voxels of a 'cut' mesh fly off one by one as progress goes 0 → 1,
 * and fly back as it returns to 0. Fully deterministic (depends only on progress).
 */
export class Peeler {
  constructor(mesh, list, { order, dir = [0.3, 0.7, 1], spread = 16 }) {
    this.mesh = mesh;
    this.list = list;
    this.tau = list.map((v) => clamp(order(v)));
    this.jit = list.map((v) => [hash3(v.x, v.y, v.z + 7) - 0.5, hash3(v.x + 3, v.y, v.z) - 0.5, hash3(v.x, v.y + 5, v.z)]);
    this.dir = dir; this.spread = spread; this.last = -1;
  }
  set(p) {
    if (Math.abs(p - this.last) < 1e-5) return;
    this.last = p;
    const a = this.mesh.instanceMatrix.array, [dx, dy, dz] = this.dir;
    this.list.forEach((v, i) => {
      const q = clamp((p - this.tau[i] * 0.7) / 0.3);
      const e = easeInCubic(q) * this.spread, j = this.jit[i];
      const s = q >= 1 ? 0 : 1 - q * 0.6;
      const o = i * 16;
      a[o] = s; a[o + 5] = s; a[o + 10] = s;
      a[o + 12] = v.x + (dx + j[0]) * e;
      a[o + 13] = v.y + (dy + j[1]) * e;
      a[o + 14] = v.z + (dz * (0.6 + j[2])) * e;
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** A pool of particle voxels rebuilt from scratch every frame (deterministic). */
export class ParticleLayer {
  constructor(parent, capacity, material, { shadow = false } = {}) {
    this.mesh = new THREE.InstancedMesh(BOX, material, capacity);
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < capacity; i++) this.mesh.setColorAt(i, _c.setRGB(1, 1, 1));
    this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    this.mesh.castShadow = shadow;
    this.mesh.count = 0;
    this.cap = capacity;
    this.n = 0;
    parent.add(this.mesh);
  }
  begin() { this.n = 0; }
  /** color: THREE.Color (linear); k = brightness multiplier. */
  push(x, y, z, s, color, k = 1) {
    if (this.n >= this.cap || s <= 0.01) return;
    const a = this.mesh.instanceMatrix.array, o = this.n * 16;
    a[o] = s; a[o + 1] = 0; a[o + 2] = 0; a[o + 3] = 0;
    a[o + 4] = 0; a[o + 5] = s; a[o + 6] = 0; a[o + 7] = 0;
    a[o + 8] = 0; a[o + 9] = 0; a[o + 10] = s; a[o + 11] = 0;
    a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1;
    const c = this.mesh.instanceColor.array, p = this.n * 3;
    c[p] = color.r * k; c[p + 1] = color.g * k; c[p + 2] = color.b * k;
    this.n++;
  }
  end() {
    this.mesh.count = this.n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor.needsUpdate = true;
  }
}

/** Hex → linear THREE.Color (cached palette helper). */
export const col = (hex) => new THREE.Color().setHex(hex);
