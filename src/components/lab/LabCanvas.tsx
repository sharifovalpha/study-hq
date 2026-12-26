// ---------------------------------------------------------------------------
// LabCanvas: draws a Lab scene with three.js (a 3D graphics library).
//
//  - 3D: a perspective camera you rotate (drag), zoom (scroll / pinch) and
//    move (right-drag / two fingers). View buttons jump to front/top/side.
//  - 2D: a flat camera looking straight down at the x–y plane (no rotating).
//  - Coordinates are the maths ones; "up" is z (or y, if you choose that).
//  - Colours follow your theme (they're read from the CSS variables).
//
// This file is loaded only when you open the Lab page, so three.js doesn't
// slow down the rest of the app.
// ---------------------------------------------------------------------------

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { CSS2DObject, CSS2DRenderer } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import type { AxesSettings, Dim, Drawing } from "../../lib/labScene";
import { nice, type Vec } from "../../lib/linalg";

export type ViewName = "3d" | "front" | "top" | "side";

interface Props {
  dim: Dim;
  axes: AxesSettings;
  drawings: Drawing[];
  /** Changes when a view button is pressed (the number makes repeated presses work). */
  view: { name: ViewName; n: number };
}

const AXIS_COLORS = ["#f87171", "#4ade80", "#60a5fa"]; // x red, y green, z blue (the usual convention)

/** A CSS colour from the current theme. */
function themeColor(name: string, fallback: string): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

const v3 = (p: Vec) => new THREE.Vector3(p[0], p[1], p[2]);

/** A floating text label (an HTML element that follows a 3D point). */
function label(text: string, at: THREE.Vector3, color: string, className = "lab-label"): CSS2DObject {
  const el = document.createElement("div");
  el.className = className;
  el.textContent = text;
  el.style.color = color;
  const obj = new CSS2DObject(el);
  obj.position.copy(at);
  return obj;
}

/** A solid rod between two points (lines in WebGL are only 1 pixel wide, so we use thin cylinders). */
function rod(a: THREE.Vector3, b: THREE.Vector3, radius: number, material: THREE.Material): THREE.Mesh | null {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  if (len < 1e-9) return null;
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 10), material);
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

/** A cone (arrow head) at `tip`, pointing along `dir`. */
function cone(tip: THREE.Vector3, dir: THREE.Vector3, length: number, radius: number, material: THREE.Material): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.ConeGeometry(radius, length, 16), material);
  const d = dir.clone().normalize();
  mesh.position.copy(tip).addScaledVector(d, -length / 2);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  return mesh;
}

/** A dashed line between two points. */
function dashed(a: THREE.Vector3, b: THREE.Vector3, color: string, size: number): THREE.Line {
  const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
  const line = new THREE.Line(geo, new THREE.LineDashedMaterial({ color, dashSize: size * 0.04, gapSize: size * 0.03 }));
  line.computeLineDistances();
  return line;
}

/** Frees the GPU memory and label elements of everything in a group, then empties it. */
function clearGroup(group: THREE.Group) {
  group.traverse((obj) => {
    if (obj instanceof CSS2DObject) obj.element.remove();
    const mesh = obj as THREE.Mesh;
    mesh.geometry?.dispose?.();
    const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
    else mat?.dispose?.();
  });
  group.clear();
}

export default function LabCanvas({ dim, axes, drawings, view }: Props) {
  const holder = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  // Everything three.js needs, kept between renders.
  const three = useRef<{
    renderer: THREE.WebGLRenderer;
    labels: CSS2DRenderer;
    scene: THREE.Scene;
    axesGroup: THREE.Group;
    objectsGroup: THREE.Group;
    camera: THREE.PerspectiveCamera | THREE.OrthographicCamera;
    controls: OrbitControls | null;
    render: () => void;
  } | null>(null);

  const size = Math.max(...axes.range.slice(0, dim));

  // 1. Set up the renderer once.
  useEffect(() => {
    const el = holder.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    el.appendChild(renderer.domElement);
    const labels = new CSS2DRenderer();
    labels.domElement.className = "lab-labels";
    el.appendChild(labels.domElement);

    const scene = new THREE.Scene();
    const axesGroup = new THREE.Group();
    const objectsGroup = new THREE.Group();
    scene.add(axesGroup, objectsGroup);
    scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    const sun = new THREE.DirectionalLight(0xffffff, 0.9);
    sun.position.set(3, -4, 6);
    scene.add(sun);

    const state = {
      renderer, labels, scene, axesGroup, objectsGroup,
      camera: new THREE.PerspectiveCamera(45, 1, 0.1, 1000) as THREE.PerspectiveCamera | THREE.OrthographicCamera,
      controls: null as OrbitControls | null,
      render: () => {
        renderer.render(scene, state.camera);
        labels.render(scene, state.camera);
      }
    };
    three.current = state;

    // Keep the drawing the size of its box.
    const resize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      renderer.setSize(w, h);
      labels.setSize(w, h);
      const cam = state.camera;
      if (cam instanceof THREE.PerspectiveCamera) cam.aspect = w / h;
      else {
        const half = (cam.top - cam.bottom) / 2;
        cam.left = (-half * w) / h;
        cam.right = (half * w) / h;
      }
      cam.updateProjectionMatrix();
      state.render();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);

    return () => {
      observer.disconnect();
      state.controls?.dispose();
      clearGroup(axesGroup);
      clearGroup(objectsGroup);
      renderer.dispose();
      renderer.domElement.remove();
      labels.domElement.remove();
      three.current = null;
    };
  }, []);

  // 2. Camera and controls: rebuilt when switching 2D/3D, the up axis, or a view button.
  useEffect(() => {
    const t = three.current;
    if (!t) return;
    const el = holder.current!;
    const w = el.clientWidth || 1;
    const h = el.clientHeight || 1;
    t.controls?.dispose();
    const dist = size * 3.4;
    let camera: THREE.PerspectiveCamera | THREE.OrthographicCamera;
    if (dim === 2) {
      const half = size * 1.15;
      camera = new THREE.OrthographicCamera((-half * w) / h, (half * w) / h, half, -half, -1000, 1000);
      camera.position.set(0, 0, 100);
      camera.up.set(0, 1, 0);
    } else {
      camera = new THREE.PerspectiveCamera(45, w / h, size * 0.01, size * 100);
      const zUp = axes.up === "z";
      camera.up.set(0, zUp ? 0 : 1, zUp ? 1 : 0);
      // Where the camera sits for each view (maths coordinates).
      const spots: Record<ViewName, Vec> = zUp
        ? { "3d": [0.62, -0.52, 0.42], front: [0, -1, 0.0001], top: [0, -0.0001, 1], side: [1, 0, 0.0001] }
        : { "3d": [0.62, 0.42, 0.52], front: [0, 0.0001, 1], top: [0, 1, 0.0001], side: [1, 0.0001, 0] };
      const s = new THREE.Vector3(...spots[view.name]).normalize().multiplyScalar(dist);
      camera.position.copy(s);
    }
    camera.lookAt(0, 0, 0);
    t.camera = camera;
    const controls = new OrbitControls(camera, t.renderer.domElement);
    controls.enableRotate = dim === 3;
    controls.enableDamping = false;
    controls.screenSpacePanning = true;
    controls.addEventListener("change", t.render);
    t.controls = controls;
    t.render();
  }, [dim, axes.up, size, view]);

  // 3. Axes, grid, ticks and box: rebuilt when the axis settings change.
  useEffect(() => {
    const t = three.current;
    if (!t) return;
    clearGroup(t.axesGroup);
    const text = themeColor("--text", "#e5e7eb");
    const muted = themeColor("--muted", "#94a3b8");
    const line = themeColor("--line", "#334155");
    const r = axes.range;
    const shown = dim === 2 ? 2 : 3;
    const rad = size * 0.0045;

    // Grid on the x–y plane (the floor).
    if (axes.grid) {
      const pts: THREE.Vector3[] = [];
      const step = Math.max(axes.step, size / 60); // never thousands of lines
      for (let x = Math.ceil(-r[0] / step) * step; x <= r[0] + 1e-9; x += step) pts.push(new THREE.Vector3(x, -r[1], 0), new THREE.Vector3(x, r[1], 0));
      for (let y = Math.ceil(-r[1] / step) * step; y <= r[1] + 1e-9; y += step) pts.push(new THREE.Vector3(-r[0], y, 0), new THREE.Vector3(r[0], y, 0));
      const grid = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: line, transparent: true, opacity: 0.8 }));
      t.axesGroup.add(grid);
    }

    // The axes with arrow heads, names and tick numbers.
    for (let k = 0; k < shown; k++) {
      const color = AXIS_COLORS[k];
      const mat = new THREE.MeshBasicMaterial({ color });
      const a = new THREE.Vector3();
      const b = new THREE.Vector3();
      a.setComponent(k, -r[k]);
      b.setComponent(k, r[k]);
      const shaft = rod(a, b, rad, mat);
      if (shaft) t.axesGroup.add(shaft);
      const dir = new THREE.Vector3().setComponent(k, 1);
      t.axesGroup.add(cone(b.clone().addScaledVector(dir, size * 0.06), dir, size * 0.06, size * 0.018, mat));
      if (axes.labels) t.axesGroup.add(label("xyz"[k], b.clone().addScaledVector(dir, size * 0.12), color, "lab-label lab-axis"));
      if (axes.ticks && axes.step > 0) {
        const count = Math.floor(r[k] / axes.step);
        const every = Math.max(1, Math.ceil(count / (dim === 3 ? 5 : 10))); // at most ~5 (3D) or ~10 (2D) numbers each side
        for (let i = -count; i <= count; i++) {
          if (i === 0 || i % every !== 0) continue;
          const at = new THREE.Vector3().setComponent(k, i * axes.step);
          // Nudge the number off the axis so it doesn't sit on the line.
          const off = new THREE.Vector3().setComponent(k === 0 ? 1 : 0, -size * 0.04);
          if (dim === 3 && k === 2) off.set(-size * 0.04, -size * 0.04, 0);
          t.axesGroup.add(label(nice(i * axes.step), at.add(off), muted, "lab-label lab-tick"));
        }
      }
    }
    if (axes.labels) t.axesGroup.add(label("O", new THREE.Vector3(-size * 0.04, -size * 0.04, 0), muted, "lab-label lab-tick"));

    // The edges of the visible box (3D only).
    if (dim === 3 && axes.box) {
      const box = new THREE.Box3(new THREE.Vector3(-r[0], -r[1], -r[2]), new THREE.Vector3(r[0], r[1], r[2]));
      t.axesGroup.add(new THREE.Box3Helper(box, new THREE.Color(text).multiplyScalar(0.5)));
    }
    t.render();
  }, [axes, dim, size]);

  // 4. Your objects: rebuilt whenever the scene changes.
  useEffect(() => {
    const t = three.current;
    if (!t) return;
    clearGroup(t.objectsGroup);
    const g = t.objectsGroup;
    const rad = size * 0.009;
    for (const d of drawings) {
      if (d.type === "arrow") {
        const from = v3(d.from);
        const to = v3(d.to);
        const dir = new THREE.Vector3().subVectors(to, from);
        const len = dir.length();
        if (len < 1e-9) {
          g.add(new THREE.Mesh(new THREE.SphereGeometry(rad * 1.6, 12, 12), new THREE.MeshBasicMaterial({ color: d.color })));
          continue;
        }
        const head = Math.min(len * 0.35, size * 0.07);
        const mat = new THREE.MeshLambertMaterial({ color: d.color });
        const neck = to.clone().addScaledVector(dir.clone().normalize(), -head);
        if (d.dashed) g.add(dashed(from, neck, d.color, size));
        else {
          const shaft = rod(from, neck, d.thin ? rad * 0.55 : rad, mat);
          if (shaft) g.add(shaft);
        }
        g.add(cone(to, dir, head, (d.thin ? 0.7 : 1) * size * 0.024, mat));
        if (d.label) g.add(label(d.label, to.clone().addScaledVector(dir.normalize(), size * 0.05), d.color));
      } else if (d.type === "point") {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(size * 0.02, 16, 16), new THREE.MeshLambertMaterial({ color: d.color }));
        dot.position.copy(v3(d.at));
        g.add(dot);
        if (d.label) g.add(label(d.label, v3(d.at).add(new THREE.Vector3(size * 0.035, size * 0.035, size * 0.035)), d.color));
      } else if (d.type === "segment") {
        if (d.dashed) g.add(dashed(v3(d.a), v3(d.b), d.color, size));
        else {
          const m = rod(v3(d.a), v3(d.b), rad * 0.5, new THREE.MeshLambertMaterial({ color: d.color }));
          if (m) g.add(m);
        }
      } else if (d.type === "polygon") {
        // A flat, see-through shape (convex: drawn as a fan of triangles) with an outline.
        const pts = d.points.map(v3);
        const pos: number[] = [];
        for (let i = 1; i + 1 < pts.length; i++) for (const p of [pts[0], pts[i], pts[i + 1]]) pos.push(p.x, p.y, p.z);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: d.color, transparent: true, opacity: d.opacity, side: THREE.DoubleSide, depthWrite: false })));
        g.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: d.color, transparent: true, opacity: 0.7 })));
      } else if (d.type === "arc") {
        // The angle between two directions, as an arc around `center`.
        const a = v3(d.a).normalize();
        const b = v3(d.b).normalize();
        const ang = a.angleTo(b);
        const axis = new THREE.Vector3().crossVectors(a, b);
        if (axis.lengthSq() < 1e-12) axis.set(0, 0, 1);
        axis.normalize();
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i <= 32; i++) pts.push(a.clone().applyAxisAngle(axis, (ang * i) / 32).multiplyScalar(d.radius).add(v3(d.center)));
        g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: d.color })));
        if (d.label) g.add(label(d.label, pts[16].clone().multiplyScalar(1.35), d.color, "lab-label lab-tick"));
      }
    }
    t.render();
  }, [drawings, size]);

  if (failed) {
    return <div className="lab-canvas empty">Your browser couldn't start 3D graphics (WebGL). Try another browser or turn on hardware acceleration.</div>;
  }
  return <div className="lab-canvas" ref={holder} />;
}
