// ============================================================================
//  LOCOMOTIVE: a voxel 0-6-0 tank engine with outside cylinders.
//  Four assemblies (for the exploded view): boiler, valve chests, cylinders,
//  rods & wheels. All motion comes from mechanics.sample(t).
// ============================================================================
import * as THREE from 'three';
import { VoxelSet, buildVoxels, makeMaterials, Peeler, ParticleLayer, col } from './voxel.js';
import { GEO, PUFFS, theta, ports, valveDisp, crossheadX, groundSpeed } from './mechanics.js';
import { CUES, LABELS, PULSES } from './timelineConfig.js';
import { clamp, lerp, frac, ramp, lin, hash3, easeInOutCubic, easeOutBack } from './util.js';

const P = {
  iron: 0x2c2f38, iron2: 0x3d4250, ironLight: 0x5b6273, portDark: 0x121419,
  green: 0x1f6b4c, greenDark: 0x16503a, lining: 0xe8c36a,
  brass: 0xd9a441, brassLight: 0xf3cf6e, copper: 0xb8683a, copperDark: 0x6e3a22,
  red: 0xc8402e, redDark: 0x8f2a20, steel: 0xc3ccd6, steelDark: 0x7c8794,
  coal: 0x1c1c22, coal2: 0x2b2b33, smokebox: 0x25272e, smokebox2: 0x32353e, roof: 0x2a2d33,
  water: 0x35c8ec, waterDeep: 0x1f97c8,
};
const C = {
  white: col(0xffffff), steam: col(0xe8fbff), steamDim: col(0xbfe8f8), exhaust: col(0x5f7d8a),
  smoke: col(0xf4f7f8), smoke2: col(0xb9c2c8), bubble: col(0xeaffff),
  fireY: col(0xfff1a0), fireO: col(0xff9a2a), fireR: col(0xff4a1a), ember: col(0xff6a1a),
  gas0: col(0xffb347), gas1: col(0xff5a2a), gas2: col(0x8a5a4a),
};
const TAU = Math.PI * 2;
const angDist = (a, b) => { const d = Math.abs(((a - b) % TAU + TAU) % TAU); return Math.min(d, TAU - d); };

// Polyline helper for steam streams.
function path(pts) {
  const seg = []; let L = 0;
  for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1], pts[i + 1][2] - pts[i][2]); seg.push(l); L += l; }
  return {
    L,
    at(s) {
      let d = clamp(s) * L;
      for (let i = 0; i < seg.length; i++) {
        if (d <= seg[i] || i === seg.length - 1) { const u = seg[i] ? clamp(d / seg[i]) : 0; const a = pts[i], b = pts[i + 1]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }
        d -= seg[i];
      }
      return pts[pts.length - 1];
    },
  };
}

function makeAssembly(name, root, offset) {
  const group = new THREE.Group(); group.name = name; root.add(group);
  return { name, group, mats: makeMaterials(), offset: new THREE.Vector3(...offset), peelers: [] };
}

export function createLocomotive(scene) {
  const root = new THREE.Group(); root.name = 'loco'; scene.add(root);
  const A = {
    boiler: makeAssembly('boiler', root, [0, 40, 0]),
    valveL: makeAssembly('valveL', root, [-4, 28, 22]),
    valveR: makeAssembly('valveR', root, [-4, 28, -22]),
    cylL: makeAssembly('cylL', root, [-2, 12, 32]),
    cylR: makeAssembly('cylR', root, [-2, 12, -32]),
    wheels: makeAssembly('wheels', root, [0, 0, 0]),
  };
  const groupsFor = { boiler: [A.boiler], valve: [A.valveL, A.valveR], cylinder: [A.cylL, A.cylR], wheels: [A.wheels] };

  // ========================= BOILER ASSEMBLY ===============================
  const nearCut = (x, y, z) => (z > 0.5 ? 'cut' : 'solid');
  {
    const B = new VoxelSet();
    // running plate with red valance
    B.box(-30, 25, 13, 13, -10, 10, P.iron);
    for (let x = -30; x <= 25; x++) { B.add(x, 12, 10, P.red); B.add(x, 12, -10, P.red); }
    // firebox (square-topped) + under-plate part
    B.box(-15, -6, 14, 27, -6, 6, (x, y) => (y === 26 ? P.lining : P.green), nearCut, true);
    B.box(-15, -6, 9, 12, -4, 4, P.iron2, 'solid', true);
    // boiler barrel with brass bands
    B.cyl('x', -5, 25, 20, 0, 7, (x) => (x === 2 || x === 13 || x === 24 ? P.brass : P.green), nearCut, 5.2);
    // smokebox, door, saddle
    B.cyl('x', 26, 33, 20, 0, 7.5, P.smokebox, 'solid', 5.6);
    B.cyl('x', 34, 34, 20, 0, 6.4, (x, y, z) => (Math.hypot(y - 20, z) > 5.4 ? P.steelDark : P.smokebox2));
    for (const yy of [17, 23]) for (let z = -5; z <= 1; z++) B.add(35, yy, z, P.steelDark);
    B.add(35, 20, 0, P.brass); B.add(35, 20, 1, P.brass); B.add(35, 20, -1, P.brass);
    B.box(26, 33, 12, 13, -5, 5, P.iron);
    // chimney (copper-capped)
    B.cyl('y', 27, 27, 30, 0, 3.6, P.smokebox);
    B.cyl('y', 28, 34, 30, 0, 2.6, P.smokebox, 'solid', 1.4);
    B.cyl('y', 35, 36, 30, 0, 3.3, P.copper, 'solid', 2.0);
    // steam dome (hollow so we can watch it fill)
    B.cyl('y', 27, 29, 6, 0, 3.4, P.brass, nearCut, 2.4);
    B.cyl('y', 30, 30, 6, 0, 2.7, P.brass, nearCut);
    B.cyl('y', 31, 31, 6, 0, 1.6, P.brassLight);
    // safety valves + whistle
    B.cyl('y', 28, 30, -11, 0, 1.2, P.brass);
    B.cyl('y', 28, 31, -8, 0, 0.6, P.brass); B.cyl('y', 32, 32, -8, 0, 1.3, P.brassLight);
    // cab: spectacle plate, sides with window openings, back, roof
    const cabOpen = (x, y) => x >= -27 && x <= -20 && y >= 23 && y <= 32;
    B.box(-17, -16, 14, 34, -10, 10, (x, y, z) => ((y >= 27 && y <= 31 && Math.abs(z) >= 3 && Math.abs(z) <= 7) ? null : y === 21 ? P.lining : P.green));
    for (const zz of [10, -10]) B.box(-30, -18, 14, 34, zz, zz, (x, y) => (cabOpen(x, y) ? null : (y === 21 || y === 22 && x === -30) ? P.lining : P.green));
    B.box(-30, -30, 14, 34, -10, 10, (x, y, z) => (y >= 27 && y <= 31 && Math.abs(z) <= 6 ? null : P.green));
    for (let x = -31; x <= -15; x++) for (let z = -11; z <= 11; z++) {
      const az = Math.abs(z);
      B.add(x, az <= 8 ? 35 : 34, z, P.roof);
      if (az <= 5) B.add(x, 36, z, P.roof);
    }
    B.box(-26, -21, 17, 19, 11, 11, P.brass); // cab-side brass plate
    // coal bunker
    B.box(-36, -31, 14, 25, -9, 9, P.green, 'solid', true);
    for (let x = -35; x <= -32; x++) for (let z = -8; z <= 8; z++) {
      const h = 26 + Math.floor(hash3(x, z, 3) * 3);
      for (let y = 25; y <= h; y++) B.add(x, y, z, hash3(x, y, z) > 0.5 ? P.coal : P.coal2);
    }
    const built = buildVoxels(B, A.boiler.mats);
    A.boiler.group.add(built.group);
    if (built.meshes.cut) {
      A.boiler.peelers.push(new Peeler(built.meshes.cut, built.lists.cut, {
        order: (v) => 0.15 + 0.55 * (1 - (v.y - 13) / 18) + 0.3 * hash3(v.x, v.y, v.z),
        dir: [0.25, 0.9, 1.1], spread: 22,
      }));
    }
  }

  // ---- boiler interior (only visible while the cutaway is open) -------------
  const interior = new THREE.Group(); A.boiler.group.add(interior);
  const TUBES = [15, 17, 19, 21].map((ty) => [ty, 0]); // fire tubes on the section plane
  const DOME_FILL = [];
  {
    const I = new VoxelSet();
    const isTube = (y, z) => TUBES.some(([ty, tz]) => ty === y && tz === z);
    for (let x = -4; x <= 24; x++) for (let y = 14; y <= 25; y++) for (let z = -5; z <= 0; z++) { // back half only = cross-section
      if (Math.hypot(y - 20, z) >= 5.2) continue;
      if (y <= 23 && !isTube(y, z)) I.add(x, y, z, y < 18 ? P.waterDeep : P.water, 'glass');
    }
    for (const [ty, tz] of TUBES) for (let x = -4; x <= 24; x++) I.add(x, ty, tz, P.copperDark);
    I.cyl('x', 25, 25, 20, 0, 5.2, P.copper);
    // firebox: grate, coal bed, crown sheet, water over the crown
    I.box(-14, -7, 14, 14, -5, 5, P.iron);
    for (let x = -14; x <= -7; x++) for (let z = -5; z <= 5; z++) I.add(x, 15, z, hash3(x, z, 9) > 0.78 ? 0xff7a2a : hash3(x, z) > 0.5 ? P.coal : P.coal2, hash3(x, z, 9) > 0.78 ? 'glow' : 'solid');
    I.box(-14, -7, 24, 24, -5, 5, P.copper);
    I.box(-14, -7, 25, 25, -5, 5, P.water, 'glass');
    // regulator / main steam pipe from the dome to the smokebox
    for (let y = 25; y <= 28; y++) I.add(6, y, -1, P.brass);
    for (let x = 6; x <= 25; x++) I.add(x, 25, -1, P.brass);
    const built = buildVoxels(I, A.boiler.mats, { shadows: false });
    interior.add(built.group);
    for (let y = 29; y >= 27; y--) for (let x = 4; x <= 8; x++) for (let z = -2; z <= 2; z++) if (Math.hypot(x - 6, z) <= 2.4) DOME_FILL.push([x, y, z]);
  }
  const fxBoilerGlow = new ParticleLayer(interior, 900, new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const fxBoilerSolid = new ParticleLayer(interior, 500, new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: A.boiler.mats.solid.gradientMap }));

  // ========================= VALVE CHESTS + CYLINDERS ======================
  const side = {}; // per-side moving parts
  for (const [key, s] of [['L', 1], ['R', -1]]) {
    const left = s === 1;
    const zz = (z) => z * s;
    // ---- valve chest
    const V = new VoxelSet();
    V.box(27, 37, 12, 16, zz(9) < zz(15) ? zz(9) : zz(15), zz(9) < zz(15) ? zz(15) : zz(9),
      (x, y) => (y === 16 ? P.ironLight : P.iron2),
      (x, y, z) => (left && z === 15 ? 'cut' : 'solid'), true);
    for (const px of [28, 29, 35, 36]) for (let z = 11; z <= 13; z++) V.add(px, 12, zz(z), P.portDark); // steam ports
    for (let z = 8; z <= 12; z++) V.add(29, 20, zz(z), P.ironLight);           // live-steam pipe from smokebox
    for (let y = 17; y <= 19; y++) V.add(29, y, zz(12), P.ironLight);
    V.add(29, 17, zz(13), P.brass); V.add(29, 17, zz(11), P.brass);
    for (let y = 17; y <= 18; y++) V.add(33, y, zz(12), P.iron);               // exhaust pipe to blast pipe
    for (let z = 8; z <= 11; z++) V.add(33, 18, zz(z), P.iron);
    const asmV = left ? A.valveL : A.valveR;
    const bv = buildVoxels(V, asmV.mats);
    asmV.group.add(bv.group);
    if (bv.meshes.cut) asmV.peelers.push(new Peeler(bv.meshes.cut, bv.lists.cut, { order: (v) => 0.6 * (1 - (v.y - 12) / 4) + 0.4 * hash3(v.x, v.y), dir: [0.1, 0.5, 1.2], spread: 14 }));
    // moving slide valve + valve rod
    const VM = new VoxelSet();
    for (let x = -3; x <= 3; x++) for (let y = 13; y <= 14; y++) for (let z = 11; z <= 13; z++) VM.add(x, y, zz(z), (y === 13 && Math.abs(x) <= 1) ? 0x6b4a1f : P.brassLight);
    for (let x = -14; x <= -4; x++) VM.add(x, 14, zz(12), P.steel);
    VM.add(-14, 14, zz(13), P.brass); VM.add(-14, 13, zz(12), P.brass);
    const valveMove = buildVoxels(VM, asmV.mats).group; asmV.group.add(valveMove);

    // ---- cylinder
    const asmC = left ? A.cylL : A.cylR;
    const Cy = new VoxelSet();
    Cy.cyl('x', 27, 37, 7, zz(12), 4, (x) => (x === 27 || x === 37 ? P.brass : P.iron2), (x, y, z) => (left && z > 12.5 ? 'cut' : 'solid'), 3);
    Cy.cyl('x', 26, 26, 7, zz(12), 4, P.iron); Cy.cyl('x', 38, 38, 7, zz(12), 4, P.iron);
    Cy.add(25, 7, zz(12), P.brass);
    for (const yy of [9, 5]) for (let x = 15; x <= 25; x++) Cy.add(x, yy, zz(12), P.steel); // slide bars
    Cy.box(14, 14, 4, 10, Math.min(zz(11), zz(13)), Math.max(zz(11), zz(13)), P.iron);       // motion bracket
    const bc = buildVoxels(Cy, asmC.mats);
    asmC.group.add(bc.group);
    if (bc.meshes.cut) asmC.peelers.push(new Peeler(bc.meshes.cut, bc.lists.cut, { order: (v) => 0.5 * (1 - (v.x - 27) / 10) + 0.5 * hash3(v.x, v.y, v.z), dir: [0.2, 0.6, 1.2], spread: 14 }));
    // crosshead + piston rod + piston (moves along x)
    const XM = new VoxelSet();
    XM.box(-1, 1, 6, 8, Math.min(zz(11), zz(13)), Math.max(zz(11), zz(13)), (x, y) => (y === 8 ? P.brass : P.steelDark));
    for (let x = 2; x <= 11; x++) XM.add(x, 7, zz(12), P.steel);
    const xhMove = buildVoxels(XM, asmC.mats).group;
    const pist = new VoxelSet();
    for (const px of [-0.5, 0.5]) for (let u = -3; u <= 3; u++) for (let w = -3; w <= 3; w++) if (Math.hypot(u, w) <= 2.9) pist.add(px, 7 + u, zz(12) + w, P.copper);
    const pistonG = buildVoxels(pist, asmC.mats).group; pistonG.position.x = GEO.pistonRod; xhMove.add(pistonG);
    asmC.group.add(xhMove);

    side[key] = { s, valveMove, xhMove, asmV, asmC };
  }
  // cylinder chamber voxels (left side, visible in the cutaway)
  const CHAMBER = [];
  for (let x = 27; x <= 37; x++) for (let u = -3; u <= 3; u++) for (let w = -3; w <= 3; w++) if (Math.hypot(u, w) <= 3) CHAMBER.push([x, 7 + u, 12 + w]);
  const CHEST = [];
  for (let x = 28; x <= 36; x++) for (let y = 13; y <= 15; y++) for (let z = 10; z <= 14; z++) CHEST.push([x, y, z]);
  const fxCyl = new ParticleLayer(A.cylL.group, CHAMBER.length + 200, new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const fxValve = new ParticleLayer(A.valveL.group, CHEST.length + 300, new THREE.MeshBasicMaterial({ color: 0xffffff }));

  // ========================= RODS & WHEELS ASSEMBLY ========================
  const W = A.wheels;
  {
    const F = new VoxelSet();
    for (const z0 of [4, -5]) F.box(-34, 40, 8, 12, z0, z0 + 1, P.iron);
    F.box(39, 40, 8, 13, -11, 11, P.red); F.box(-36, -35, 8, 13, -11, 11, P.red);
    for (const zb of [7, -7]) {
      F.cyl('x', 41, 42, 11, zb, 1.2, P.iron); F.cyl('x', 43, 43, 11, zb, 1.9, P.steel);
      F.cyl('x', -38, -37, 11, zb, 1.2, P.iron); F.cyl('x', -39, -39, 11, zb, 1.9, P.steel);
    }
    for (const a of GEO.axles) for (const zb of [5, -5]) F.box(a - 2, a + 2, 5, 9, zb, zb, (x, y) => (y === 9 ? P.brass : P.iron2));
    W.group.add(buildVoxels(F, W.mats).group);
  }
  const wheelGroups = GEO.axles.map((ax) => {
    const S = new VoxelSet();
    S.cyl('z', -6, 6, 0, 0, 1, P.steelDark);
    const main = ax === GEO.mainAxle;
    for (const [s, phi] of [[1, 0], [-1, -Math.PI / 2]]) {
      const pinX = Math.round(GEO.crankR * Math.cos(phi)), pinY = Math.round(GEO.crankR * Math.sin(phi));
      for (let x = -8; x <= 8; x++) for (let y = -8; y <= 8; y++) {
        const d = Math.hypot(x, y), ang = Math.atan2(y, x);
        for (const az of [6, 7, 8]) {
          const z = az * s;
          if (d <= 7.2 && d > 5.5) S.add(x, y, z, az === 8 ? P.steel : P.steelDark);
          else if (az === 6 && d > 7.2 && d <= 8.1) S.add(x, y, z, P.steelDark);
          else if (az >= 7 && d <= 5.5) {
            const spoke = (angDist(ang * 10, 0) / 10) * d < 0.6 && d > 1.5; // 10 spokes
            const cw = angDist(ang, phi + Math.PI) < 0.8 && d > 2.2;    // balance weight
            if (d <= 2.0 || spoke || cw) S.add(x, y, z, d <= 1.2 && az === 8 ? P.brass : cw && az === 8 ? P.redDark : P.red);
          }
        }
        if (Math.hypot(x - pinX, y - pinY) <= 1.5) S.add(x, y, 9 * s, P.red); // crank boss
      }
      const pinEnd = main ? 13 : 10;
      for (let az = 9; az <= pinEnd; az++) S.add(pinX, pinY, az * s, P.steel);
      if (main) { // return crank → eccentric pin
        const a = phi - GEO.advance - Math.PI / 2;
        S.line([pinX, pinY, 13 * s], [Math.round(GEO.valveTravel * Math.cos(a)), Math.round(GEO.valveTravel * Math.sin(a)), 13 * s], P.steelDark);
      }
    }
    const g = buildVoxels(S, W.mats).group;
    g.position.set(ax, GEO.axleY, 0);
    W.group.add(g);
    return g;
  });
  // coupling rods, connecting rods, eccentric rods (per side)
  const rods = {};
  for (const [key, s] of [['L', 1], ['R', -1]]) {
    const CR = new VoxelSet();
    for (let x = -17; x <= 17; x++) for (const y of [0, 1]) CR.add(x, y, 10 * s, P.steel);
    for (const bx of [-16, 0, 16]) CR.box(bx - 1, bx + 1, -1, 2, 10 * s, 10 * s, P.steelDark);
    const coupling = new THREE.Group(); const cg = buildVoxels(CR, W.mats).group; cg.position.y = -0.5; coupling.add(cg);
    const KR = new VoxelSet();
    for (let x = 0; x <= GEO.rodL; x++) for (const y of [0, 1]) KR.add(x, y, 12 * s, P.steel);
    KR.box(-1, 1, -1, 2, 12 * s, 12 * s, P.steelDark); KR.box(GEO.rodL - 1, GEO.rodL + 1, 0, 1, 12 * s, 12 * s, P.steelDark);
    const conn = new THREE.Group(); const kg = buildVoxels(KR, W.mats).group; kg.position.y = -0.5; conn.add(kg);
    const ER = new VoxelSet();
    for (let x = 0; x <= 18; x++) ER.add(x, 0, 13 * s, P.steelDark);
    const ecc = new THREE.Group(); ecc.add(buildVoxels(ER, W.mats).group);
    W.group.add(coupling, conn, ecc);
    rods[key] = { coupling, conn, ecc, s };
  }

  // ========================= SMOKE (world) =================================
  const fxSmoke = new ParticleLayer(root, 1400, new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: A.boiler.mats.solid.gradientMap }));

  // Anchor points for labels (assembly-local coords).
  const anchors = {
    boiler: { asm: A.boiler, p: new THREE.Vector3(2, 28, 4) },
    valve: { asm: A.valveL, p: new THREE.Vector3(32, 16, 15) },
    cylinder: { asm: A.cylL, p: new THREE.Vector3(32, 7, 16) },
    wheels: { asm: A.wheels, p: new THREE.Vector3(0, 7, 9) },
  };

  // =========================================================================
  //  UPDATE: pure function of t (and the mechanics sample M)
  // =========================================================================
  const tmpV = new THREE.Vector3();
  function update(t, M) {
    // ---- hover + explode
    const hover = ramp(t, CUES.hover) * (1 - ramp(t, CUES.land));
    root.position.y = hover * 7 + Math.sin(t * 2.4) * 0.5 * hover;
    const exOut = easeInOutCubic(lin(t, CUES.explode));
    const exIn = lin(t, CUES.reassemble);
    const ex = exOut * (1 - easeOutBack(exIn));
    for (const a of Object.values(A)) a.group.position.copy(a.offset).multiplyScalar(ex);

    // ---- peeling cutaways
    const boilerPeel = ramp(t, CUES.boilerPeelOpen) * (1 - ramp(t, CUES.boilerPeelClose));
    const valvePeel = ramp(t, CUES.valvePeelOpen) * (1 - ramp(t, CUES.valveCylPeelClose));
    const cylPeel = ramp(t, CUES.cylPeelOpen) * (1 - ramp(t, CUES.valveCylPeelClose));
    A.boiler.peelers.forEach((p) => p.set(boilerPeel));
    A.valveL.peelers.forEach((p) => p.set(valvePeel));
    A.cylL.peelers.forEach((p) => p.set(cylPeel));

    // ---- wheels + linkage (single shared crank angle)
    for (const g of wheelGroups) g.rotation.z = -M.theta;
    for (const [key, sd] of [['L', M.left], ['R', M.right]]) {
      const r = rods[key], parts = side[key];
      const pinX = GEO.mainAxle + sd.pin.x, pinY = GEO.axleY + sd.pin.y;
      r.coupling.position.set(sd.pin.x, pinY, 0);
      const xh = GEO.mainAxle + sd.xh;
      r.conn.position.set(pinX, pinY, 0);
      r.conn.rotation.z = Math.atan2(GEO.axleY - pinY, xh - pinX);
      parts.xhMove.position.x = xh;
      const v = sd.ports.v;
      parts.valveMove.position.x = GEO.valveRest - v;
      // eccentric rod: eccentric pin → valve-rod tail (unexploded coordinates)
      const ea = sd.theta + GEO.advance + Math.PI / 2;
      const ex0 = GEO.mainAxle + GEO.valveTravel * Math.cos(ea), ey0 = GEO.axleY - GEO.valveTravel * Math.sin(ea);
      const ex1 = GEO.valveRest - 14 - v + 0.0, ey1 = 14;
      r.ecc.position.set(ex0, ey0, 0);
      r.ecc.rotation.z = Math.atan2(ey1 - ey0, ex1 - ex0);
      r.ecc.scale.x = Math.hypot(ex1 - ex0, ey1 - ey0) / 18;
    }

    // ---- boiler interior effects
    interior.visible = boilerPeel > 0.02;
    fxBoilerGlow.begin(); fxBoilerSolid.begin();
    if (interior.visible) {
      const flare = 0.35 + 0.65 * ramp(t, CUES.fireFlare);
      const fk = Math.floor(t * 14);
      for (let x = -14; x <= -7; x++) for (let z = -5; z <= 5; z++) {
        const h = Math.floor(flare * (2 + 7 * hash3(x, z, fk)));
        for (let k = 0; k < h; k++) {
          const u = k / Math.max(1, 8 * flare);
          fxBoilerGlow.push(x, 16 + k, z, 1, u < 0.35 ? C.fireY : u < 0.7 ? C.fireO : C.fireR);
        }
      }
      // hot gases through the fire tubes
      const gas = ramp(t, CUES.hotGasFlow);
      TUBES.forEach(([ty, tz], j) => {
        for (let i = 0; i < 12; i++) {
          if (i / 12 >= gas) continue;
          const ph = frac(t * 0.85 + i / 12 + hash3(j, 1) * 0.5);
          const c = ph < 0.4 ? C.gas0 : ph < 0.8 ? C.gas1 : C.gas2;
          fxBoilerGlow.push(-4 + 29 * ph, ty, tz + 1, 0.9, c);
        }
      });
      // boiling: bubbles rise from the tubes to the surface
      const boil = ramp(t, CUES.boiling);
      for (let i = 0; i < 90; i++) {
        if (i / 90 >= boil) continue;
        const bx = Math.round(-3 + 27 * hash3(i, 2)), bz = 1;
        const ph = frac(t * (0.7 + 0.6 * hash3(i, 4)) + hash3(i, 5));
        fxBoilerSolid.push(bx, 15 + 8.5 * ph, bz, 0.55 + 0.3 * ph, C.bubble);
      }
      // steam space: vapour drifts toward the dome
      for (let i = 0; i < 50; i++) {
        if (i / 50 >= boil) continue;
        const x0 = -4 + 28 * hash3(i, 6), ph = frac(t * 0.5 + hash3(i, 7));
        fxBoilerSolid.push(lerp(x0, 6, ph), 24 + (i % 2), 1, 0.8, C.steam);
      }
      // steam dome fills from the top down
      const fill = ramp(t, CUES.domeFill);
      const n = Math.floor(fill * DOME_FILL.length);
      for (let i = 0; i < n; i++) { const [x, y, z] = DOME_FILL[i]; fxBoilerGlow.push(x, y, z, 1, hash3(x, y, Math.floor(t * 8)) > 0.3 ? C.white : C.steam); }
      // pressurised steam heads down the main pipe
      if (fill > 0.6) for (let i = 0; i < 10; i++) { const ph = frac(t * 0.9 + i / 10); fxBoilerGlow.push(6 + 19 * ph, 25, -1 + 0.6, 0.7, C.white); }
    }
    fxBoilerGlow.end(); fxBoilerSolid.end();

    // ---- cylinder + valve chest steam (left side, while cut open)
    fxCyl.begin(); fxValve.begin();
    const L = M.left;
    if (cylPeel > 0.05) {
      const xp = GEO.mainAxle + L.xh + GEO.pistonRod;
      const stateCol = (st, flick) => (st === 'admit' ? (flick ? C.white : C.steam) : st === 'closed' ? C.steamDim : C.exhaust);
      const fk = Math.floor(t * 20);
      for (const [x, y, z] of CHAMBER) {
        if (x > xp + 1) fxCyl.push(x, y, z, 1, stateCol(L.ports.front, hash3(x, y + fk, z) > 0.4));
        else if (x < xp - 1) fxCyl.push(x, y, z, 1, stateCol(L.ports.back, hash3(x, y + fk, z) > 0.4));
      }
    }
    if (valvePeel > 0.05) {
      const vc = GEO.valveRest - L.ports.v;
      const exhaustOpen = L.ports.front === 'exhaust' || L.ports.back === 'exhaust';
      const fk = Math.floor(t * 16);
      for (const [x, y, z] of CHEST) {
        const inValve = Math.abs(x - vc) <= 3.5 && y <= 14 && z >= 11 && z <= 13;
        const inCavity = Math.abs(x - vc) <= 1.5 && y === 13 && z === 12;
        if (inCavity && exhaustOpen) { fxValve.push(x, y, z + 0.2, 0.9, C.exhaust); continue; }
        if (inValve) continue;
        if (z <= 10 || (y === 15 && z <= 12) || (z <= 12 && hash3(x, y, z + fk) > 0.6)) fxValve.push(x, y, z, 0.85, hash3(x, y + fk, z) > 0.5 ? C.white : C.steam);
      }
    }
    // steam streams (deterministic): particle i on a path; visible if its port was open when it was emitted
    const stream = (layer, pts, count, period, active, color, size = 0.8) => {
      const pa = path(pts);
      for (let i = 0; i < count; i++) {
        const ph = frac(t / period - i / count);
        const te = t - ph * period;
        if (!active(te)) continue;
        const [x, y, z] = pa.at(ph);
        layer.push(x, y, z, size * (1 - 0.3 * ph), color);
      }
    };
    const stL = (te) => ports(theta(te));
    if (valvePeel > 0.3) {
      stream(fxValve, [[29, 20, 9], [29, 20, 12], [29, 16.5, 12]], 8, 0.5, () => true, C.white);
      stream(fxValve, [[34, 15, 13], [36, 14, 13], [36, 12, 12]], 6, 0.35, (te) => stL(te).front === 'admit', C.white, 0.9);
      stream(fxValve, [[30, 15, 13], [28, 14, 13], [28, 12, 12]], 6, 0.35, (te) => stL(te).back === 'admit', C.white, 0.9);
      stream(fxValve, [[36, 12, 12], [32, 13, 12], [33, 16, 12], [33, 18, 12], [33, 18, 8]], 10, 0.5, (te) => stL(te).front === 'exhaust', C.exhaust, 0.9);
      stream(fxValve, [[28, 12, 12], [32, 13, 12], [33, 16, 12], [33, 18, 12], [33, 18, 8]], 10, 0.5, (te) => stL(te).back === 'exhaust', C.exhaust, 0.9);
    }
    if (cylPeel > 0.3) {
      stream(fxCyl, [[36, 11, 13], [36, 9, 13], [37, 7, 13]], 5, 0.3, (te) => stL(te).front === 'admit', C.white, 0.9);
      stream(fxCyl, [[28, 11, 13], [28, 9, 13], [27, 7, 13]], 5, 0.3, (te) => stL(te).back === 'admit', C.white, 0.9);
    }
    fxCyl.end(); fxValve.end();

    // ---- chimney exhaust beats (4 per wheel turn), drifting back with the airflow
    fxSmoke.begin();
    const cx = 30 + A.boiler.group.position.x, cy = 37 + A.boiler.group.position.y, cz = A.boiler.group.position.z;
    const LIFE = 1.9;
    for (const e of PUFFS) {
      const age = t - e.t;
      if (age < 0) break;
      if (age > LIFE) continue;
      const drift = Math.min(groundSpeed(e.t), 70) * 0.55;
      for (let j = 0; j < 12; j++) {
        const h1 = hash3(e.seed, j, 1) - 0.5, h2 = hash3(e.seed, j, 2), h3 = hash3(e.seed, j, 3) - 0.5;
        const spread = 3 + 6 * Math.sqrt(age);
        const x = cx + h1 * spread - drift * age;
        const y = cy + (10 + 8 * h2) * age - 2.2 * age * age + 1.5 * h2;
        const z = cz + h3 * spread;
        const life = age / LIFE;
        const s = (1.2 + 2.6 * Math.sqrt(age) * (0.6 + 0.6 * h2)) * (1 - life * life * life);
        fxSmoke.push(x, y, z, s, life < 0.45 ? C.smoke : C.smoke2);
      }
    }
    // whistle jet
    if (t >= CUES.whistle[0] && t < CUES.whistle[1]) {
      const env = ramp(t, [CUES.whistle[0], CUES.whistle[0] + 0.12]) * (1 - ramp(t, [CUES.whistle[1] - 0.35, CUES.whistle[1]]));
      for (let j = 0; j < 36; j++) {
        const ph = frac(t * 2.6 + j / 36), w = hash3(j, 41) - 0.5;
        fxSmoke.push(-8 - ph * 10 + A.boiler.group.position.x, 33 + ph * 9 + A.boiler.group.position.y, w * ph * 4, (0.6 + ph * 1.8) * env, C.smoke);
      }
    }
    fxSmoke.end();

    // ---- label highlights: glow the active assembly, dim the rest
    const inShow = t >= LABELS[0].start - 0.1 && t <= LABELS[LABELS.length - 1].end + 0.1;
    for (const [name, list] of Object.entries(groupsFor)) {
      let act = 0;
      for (const lb of LABELS) if (lb.assembly === name) act = Math.max(act, ramp(t, [lb.start, lb.start + 0.2]) * (1 - ramp(t, [lb.end - 0.05, lb.end + 0.15])));
      const dim = inShow ? lerp(0.5, 1, act) : 1;
      const pulse = act * (0.07 + 0.06 * Math.sin(t * TAU * 2.2));
      let flash = 0;
      for (const p of PULSES) if (p.assembly === name) flash = Math.max(flash, ramp(t, [p.t - 0.06, p.t + 0.08]) * (1 - ramp(t, [p.t + 0.35, p.t + 0.75])));
      const lc = new THREE.Color(LABELS.find((l) => l.assembly === name).color);
      for (const a of list) {
        a.mats.solid.color.setScalar(dim);
        a.mats.solid.emissive.copy(lc).multiplyScalar(pulse + flash * 0.32);
        a.mats.glass.color.setScalar(dim);
      }
    }
  }

  function anchorWorld(name, out = tmpV) {
    const a = anchors[name];
    return a.asm.group.localToWorld(out.copy(a.p));
  }

  return { root, assemblies: A, update, anchorWorld };
}

export { crossheadX, valveDisp };
