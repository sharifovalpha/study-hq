// ---------------------------------------------------------------------------
// Lab: an interactive 2D / 3D space for linear algebra.
//
//  - Left: the drawing (drag to rotate in 3D, scroll/pinch to zoom, right-drag
//    or two fingers to move). View buttons jump to front / top / side.
//  - Right: what's in the space. Add vectors, points, lines, planes and
//    operations (u + v, u × v, span …). Each one shows its results.
//  - Axes: how far each axis goes, grid spacing, labels, which axis is "up".
//  - Scenes: save the setup with a name, reopen it later on any device.
//
// The scene you're working on is also kept in this browser, so switching
// page doesn't lose it. "Save" stores it in your account.
// This page (and three.js) loads only when you open it.
// ---------------------------------------------------------------------------

import { useEffect, useMemo, useState } from "react";
import LabCanvas, { type ViewName } from "../components/lab/LabCanvas";
import { PageHead, Panel } from "../components/ui";
import { uid } from "../lib/id";
import {
  DEFAULT_AXES, OPS, PALETTE, evaluateScene, newScene, type AxesSettings, type Dim, type LabObject, type OpKind, type Scene
} from "../lib/labScene";
import { EXAMPLES } from "../lib/labExamples";
import { useStore } from "../store/StoreContext";

const DRAFT_KEY = "studyhq.lab.draft";

/** The scene you were working on (kept in this browser between visits). */
function loadDraft(): Scene {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (raw) {
      const s = JSON.parse(raw) as Scene;
      if (s && Array.isArray(s.objects) && s.axes) return { ...s, axes: { ...DEFAULT_AXES, ...s.axes } };
    }
  } catch { /* a broken draft: start fresh */ }
  return EXAMPLES[0].make(uid());
}

const copy = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

/** The next free name in a series: u, v, w, a, b … or P1, P2 … */
function nextName(scene: Scene, kind: LabObject["kind"]): string {
  const used = new Set(scene.objects.map((o) => o.name));
  const series: Record<LabObject["kind"], string[]> = {
    vector: ["u", "v", "w", "a", "b", "c", "p", "q", "s", "t"],
    point: ["A", "B", "C", "D", "E", "F", "G", "H"],
    line: [], plane: [], op: []
  };
  const free = series[kind].find((n) => !used.has(n));
  if (free) return free;
  const prefix = { vector: "v", point: "P", line: "L", plane: "Π", op: "r" }[kind];
  for (let i = 1; ; i++) if (!used.has(`${prefix}${i}`)) return `${prefix}${i}`;
}

export default function Lab() {
  const { data, update } = useStore();
  const saved = data.labScenes ?? [];
  const [scene, setScene] = useState<Scene>(loadDraft);
  const [view, setView] = useState<{ name: ViewName; n: number }>({ name: "3d", n: 0 });
  const [showAxes, setShowAxes] = useState(false);
  const [note, setNote] = useState("");

  // Keep the working scene in this browser.
  useEffect(() => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(scene));
  }, [scene]);

  const result = useMemo(() => evaluateScene(scene), [scene]);
  const savedVersion = saved.find((s) => s.id === scene.id);
  const unsaved = !savedVersion || JSON.stringify(savedVersion) !== JSON.stringify(scene);

  // --- Changing the scene ---
  const change = (fn: (s: Scene) => void) => setScene((prev) => { const next = copy(prev); fn(next); return next; });
  const changeObj = (id: string, fn: (o: LabObject) => void) => change((s) => { const o = s.objects.find((x) => x.id === id); if (o) fn(o); });

  const addObject = (kind: LabObject["kind"], op?: OpKind) => change((s) => {
    const base = { id: uid(), name: nextName(s, kind), color: PALETTE[s.objects.length % PALETTE.length], visible: true };
    const zero: [string, string, string] = ["0", "0", "0"];
    let o: LabObject;
    if (kind === "vector") o = { ...base, kind, v: ["1", "1", s.dim === 3 ? "1" : "0"], tail: zero };
    else if (kind === "point") o = { ...base, kind, v: ["1", "2", s.dim === 3 ? "1" : "0"] };
    else if (kind === "line") o = { ...base, kind, mode: "pointDir", a: ["0", "1", "0"], b: ["1", "1", s.dim === 3 ? "1" : "0"] };
    else if (kind === "plane") o = { ...base, kind, mode: "equation", a: ["1", "1", "1"], b: ["0", "0", "1"], c: ["0", "1", "0"], d: "2" };
    else {
      // An operation starts with the most recent vectors (or lines/planes) as its inputs.
      const want = op === "intersect" ? ["line", "plane"] : op === "distance" ? ["point", "line", "plane"] : ["vector", "point"];
      const count = op === "scale" ? 1 : op === "triple" ? 3 : 2;
      // Only operations that give a vector (u + v, k·u, u × v …) can be used as vectors.
      const givesVector = (x: LabObject) => x.kind !== "op" || ["sum", "diff", "scale", "cross", "combo"].includes(x.op);
      let refs = s.objects.filter((x) => givesVector(x) && want.includes(x.kind === "op" ? "vector" : x.kind)).map((x) => x.id).slice(-count);
      if (op === "distance") {
        const pt = [...s.objects].reverse().find((x) => x.kind === "point");
        const other = [...s.objects].reverse().find((x) => x.id !== pt?.id && ["point", "line", "plane"].includes(x.kind));
        refs = [pt?.id, other?.id].filter(Boolean) as string[];
      }
      o = { ...base, kind: "op", op: op!, refs, k: "2", coeffs: [1, 1, 1] };
    }
    s.objects.push(o);
  });

  const removeObject = (id: string) => change((s) => { s.objects = s.objects.filter((o) => o.id !== id); });
  const moveObject = (id: string, by: -1 | 1) => change((s) => {
    const i = s.objects.findIndex((o) => o.id === id);
    const j = i + by;
    if (i < 0 || j < 0 || j >= s.objects.length) return;
    [s.objects[i], s.objects[j]] = [s.objects[j], s.objects[i]];
  });

  // --- Saving and opening scenes ---
  const flash = (text: string) => { setNote(text); window.setTimeout(() => setNote(""), 2500); };
  const save = () => {
    const name = scene.name.trim() || "Untitled scene";
    const toSave = { ...copy(scene), name };
    update((d) => {
      d.labScenes ??= [];
      const i = d.labScenes.findIndex((s) => s.id === toSave.id);
      if (i >= 0) d.labScenes[i] = toSave;
      else d.labScenes.unshift(toSave);
    });
    setScene(toSave);
    flash(`Saved "${name}"`);
  };
  const saveAsNew = () => {
    const toSave = { ...copy(scene), id: uid(), name: `${scene.name.trim() || "Untitled scene"} (copy)` };
    update((d) => { d.labScenes = [toSave, ...(d.labScenes ?? [])]; });
    setScene(toSave);
    flash(`Saved "${toSave.name}"`);
  };
  const open = (id: string) => {
    if (unsaved && scene.objects.length > 0 && !confirm("Open another scene? Changes to this one that you haven't saved will be lost.")) return;
    if (id.startsWith("example:")) {
      const ex = EXAMPLES.find((e) => e.id === id.slice(8));
      if (ex) setScene(ex.make(uid()));
    } else {
      const s = saved.find((x) => x.id === id);
      if (s) setScene({ ...copy(s), axes: { ...DEFAULT_AXES, ...s.axes } });
    }
    setView((v) => ({ name: "3d", n: v.n + 1 }));
  };
  const fresh = () => {
    if (unsaved && scene.objects.length > 0 && !confirm("Start an empty scene? Changes you haven't saved will be lost.")) return;
    setScene(newScene(uid(), "Untitled scene", scene.dim));
  };
  const removeSaved = () => {
    if (!savedVersion || !confirm(`Delete the saved scene "${savedVersion.name}"? This can't be undone.`)) return;
    update((d) => { d.labScenes = (d.labScenes ?? []).filter((s) => s.id !== scene.id); });
    flash("Deleted from your saved scenes (still open here)");
  };

  const setDim = (dim: Dim) => change((s) => { s.dim = dim; });
  const ops = OPS.filter((o) => o.dims.includes(scene.dim));

  return (
    <>
      <PageHead title="Lab" subtitle="Linear algebra you can see: vectors, lines, planes and span, in 2D or 3D." />

      {/* Scene bar: name, open, save */}
      <div className="lab-bar">
        <input className="lab-name" value={scene.name} aria-label="Scene name" placeholder="Scene name"
          onChange={(e) => change((s) => { s.name = e.target.value; })} />
        <select value="" aria-label="Open a scene" onChange={(e) => e.target.value && open(e.target.value)}>
          <option value="">Open…</option>
          {saved.length > 0 && (
            <optgroup label="Your scenes">
              {saved.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </optgroup>
          )}
          <optgroup label="Examples">
            {EXAMPLES.map((e) => <option key={e.id} value={`example:${e.id}`}>{e.name}</option>)}
          </optgroup>
        </select>
        <button className="btn primary" onClick={save} disabled={!unsaved}>{savedVersion ? (unsaved ? "Save" : "Saved") : "Save"}</button>
        {savedVersion && <button className="btn" onClick={saveAsNew}>Save as new</button>}
        <button className="btn" onClick={fresh}>New</button>
        {savedVersion && <button className="btn ghost" onClick={removeSaved}>Delete</button>}
        {note && <span className="small muted">{note}</span>}
      </div>

      <div className="lab-layout">
        {/* The drawing */}
        <div className="lab-stage">
          <div className="lab-stage-bar">
            <div className="tabs" style={{ margin: 0 }}>
              <button className={scene.dim === 2 ? "active" : ""} onClick={() => setDim(2)}>2D</button>
              <button className={scene.dim === 3 ? "active" : ""} onClick={() => setDim(3)}>3D</button>
            </div>
            <div className="row" style={{ gap: 4 }}>
              {(scene.dim === 3 ? (["3d", "front", "top", "side"] as ViewName[]) : (["3d"] as ViewName[])).map((v) => (
                <button key={v} className="btn small" onClick={() => setView((p) => ({ name: v, n: p.n + 1 }))}>
                  {scene.dim === 2 ? "Reset view" : { "3d": "3D view", front: "Front", top: "Top", side: "Side" }[v]}
                </button>
              ))}
              <button className={`btn small ${showAxes ? "primary" : ""}`} onClick={() => setShowAxes((x) => !x)}>Axes ⚙</button>
            </div>
          </div>
          {showAxes && <AxesEditor axes={scene.axes} dim={scene.dim} onChange={(fn) => change((s) => fn(s.axes))} />}
          <LabCanvas dim={scene.dim} axes={scene.axes} drawings={result.drawings} view={view} />
          <p className="small muted lab-hint">
            {scene.dim === 3 ? "Drag to rotate · scroll or pinch to zoom · right-drag or two fingers to move." : "Scroll or pinch to zoom · drag to move."}
            {" "}Numbers can be typed like 1/2, sqrt(3), 2pi or -3.5.
          </p>
        </div>

        {/* What's in the space */}
        <div className="lab-side">
          <Panel title="Add">
            <div className="row" style={{ gap: 6 }}>
              <button className="btn small" onClick={() => addObject("vector")}>+ Vector</button>
              <button className="btn small" onClick={() => addObject("point")}>+ Point</button>
              <button className="btn small" onClick={() => addObject("line")}>+ Line</button>
              {scene.dim === 3 && <button className="btn small" onClick={() => addObject("plane")}>+ Plane</button>}
              <select value="" aria-label="Add an operation" onChange={(e) => e.target.value && addObject("op", e.target.value as OpKind)}>
                <option value="">+ Operation…</option>
                {ops.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
              </select>
            </div>
          </Panel>

          {scene.objects.length === 0 && <p className="muted small">Empty space. Add a vector to start, or open an example.</p>}

          {scene.objects.map((o, i) => (
            <ObjectCard key={o.id} o={o} index={i} scene={scene}
              rows={result.info[o.id] ?? []} error={result.errors[o.id]}
              onChange={(fn) => changeObj(o.id, fn)} onRemove={() => removeObject(o.id)} onMove={(by) => moveObject(o.id, by)} />
          ))}
        </div>
      </div>
    </>
  );
}

// --- One object or operation: its inputs and results ------------------------------------

function ObjectCard({ o, index, scene, rows, error, onChange, onRemove, onMove }: {
  o: LabObject; index: number; scene: Scene; rows: { label: string; value: string }[]; error?: string;
  onChange: (fn: (o: LabObject) => void) => void; onRemove: () => void; onMove: (by: -1 | 1) => void;
}) {
  const dim = scene.dim;
  const title = o.kind === "op" ? OPS.find((x) => x.id === o.op)?.label ?? "Operation" : { vector: "Vector", point: "Point", line: "Line", plane: "Plane" }[o.kind];
  const opInfo = o.kind === "op" ? OPS.find((x) => x.id === o.op) : undefined;
  const wrongDim = (o.kind === "plane" && dim === 2) || (opInfo && !opInfo.dims.includes(dim));

  return (
    <div className={`lab-obj ${o.visible ? "" : "hidden"}`} style={{ borderLeftColor: o.color }}>
      <div className="lab-obj-head">
        <input type="color" value={o.color} aria-label="Colour" onChange={(e) => onChange((x) => { x.color = e.target.value; })} />
        <input className="lab-obj-name" value={o.name} aria-label="Name" maxLength={8} onChange={(e) => onChange((x) => { x.name = e.target.value; })} />
        <span className="small muted">{title}</span>
        <span style={{ flex: 1 }} />
        <button className="btn ghost small" title={o.visible ? "Hide" : "Show"} onClick={() => onChange((x) => { x.visible = !x.visible; })}>{o.visible ? "👁" : "◌"}</button>
        <button className="btn ghost small" title="Move up" disabled={index === 0} onClick={() => onMove(-1)}>↑</button>
        <button className="btn ghost small" title="Move down" disabled={index === scene.objects.length - 1} onClick={() => onMove(1)}>↓</button>
        <button className="btn ghost small" title="Remove" onClick={onRemove}>✕</button>
      </div>

      {o.kind === "vector" && (
        <>
          <VecInput label="Components" v={o.v} dim={dim} onChange={(k, t) => onChange((x) => { if (x.kind === "vector") x.v[k] = t; })} />
          <VecInput label="Starts at" v={o.tail} dim={dim} onChange={(k, t) => onChange((x) => { if (x.kind === "vector") x.tail[k] = t; })} />
        </>
      )}
      {o.kind === "point" && <VecInput label="Coordinates" v={o.v} dim={dim} onChange={(k, t) => onChange((x) => { if (x.kind === "point") x.v[k] = t; })} />}
      {o.kind === "line" && (
        <>
          <ModeSelect value={o.mode} options={[["pointDir", "Point + direction"], ["twoPoints", "Through two points"]]}
            onChange={(m) => onChange((x) => { if (x.kind === "line") x.mode = m as typeof x.mode; })} />
          <VecInput label={o.mode === "pointDir" ? "Point" : "Point A"} v={o.a} dim={dim} onChange={(k, t) => onChange((x) => { if (x.kind === "line") x.a[k] = t; })} />
          <VecInput label={o.mode === "pointDir" ? "Direction" : "Point B"} v={o.b} dim={dim} onChange={(k, t) => onChange((x) => { if (x.kind === "line") x.b[k] = t; })} />
        </>
      )}
      {o.kind === "plane" && dim === 3 && (
        <>
          <ModeSelect value={o.mode} options={[["equation", "ax + by + cz = d"], ["pointNormal", "Point + normal"], ["threePoints", "Through three points"]]}
            onChange={(m) => onChange((x) => { if (x.kind === "plane") x.mode = m as typeof x.mode; })} />
          {o.mode === "equation" && (
            <div className="lab-eq">
              {(["x", "y", "z"] as const).map((name, k) => (
                <span key={name} className="row" style={{ gap: 4 }}>
                  <input className="lab-num" value={o.a[k]} aria-label={`Coefficient of ${name}`} onChange={(e) => onChange((x) => { if (x.kind === "plane") x.a[k] = e.target.value; })} />
                  <span>{name}{k < 2 ? " +" : " ="}</span>
                </span>
              ))}
              <input className="lab-num" value={o.d} aria-label="d" onChange={(e) => onChange((x) => { if (x.kind === "plane") x.d = e.target.value; })} />
            </div>
          )}
          {o.mode === "pointNormal" && (
            <>
              <VecInput label="Point" v={o.b} dim={dim} onChange={(k, t) => onChange((x) => { if (x.kind === "plane") x.b[k] = t; })} />
              <VecInput label="Normal" v={o.a} dim={dim} onChange={(k, t) => onChange((x) => { if (x.kind === "plane") x.a[k] = t; })} />
            </>
          )}
          {o.mode === "threePoints" && (
            <>
              <VecInput label="Point A" v={o.a} dim={dim} onChange={(k, t) => onChange((x) => { if (x.kind === "plane") x.a[k] = t; })} />
              <VecInput label="Point B" v={o.b} dim={dim} onChange={(k, t) => onChange((x) => { if (x.kind === "plane") x.b[k] = t; })} />
              <VecInput label="Point C" v={o.c} dim={dim} onChange={(k, t) => onChange((x) => { if (x.kind === "plane") x.c[k] = t; })} />
            </>
          )}
        </>
      )}
      {o.kind === "op" && !wrongDim && <OpInputs o={o} scene={scene} index={index} onChange={onChange} />}

      {opInfo && <p className="small muted" style={{ margin: "6px 0 0" }}>{opInfo.help}</p>}
      {wrongDim
        ? <p className="small lab-error">This needs 3D: switch to 3D above the drawing.</p>
        : error
          ? <p className="small lab-error">{error}</p>
          : rows.length > 0 && (
            <dl className="lab-results">
              {rows.map((r, i) => (
                <div key={i}><dt>{r.label}</dt><dd>{r.value}</dd></div>
              ))}
            </dl>
          )}
    </div>
  );
}

/** Choosing an operation's inputs (only things listed above it), plus k or the sliders. */
function OpInputs({ o, scene, index, onChange }: {
  o: Extract<LabObject, { kind: "op" }>; scene: Scene; index: number; onChange: (fn: (o: LabObject) => void) => void;
}) {
  const earlier = scene.objects.slice(0, index);
  const kinds: Record<OpKind, string[]> = {
    sum: ["vector", "point", "op"], diff: ["vector", "point", "op"], scale: ["vector", "point", "op"], dot: ["vector", "point", "op"],
    cross: ["vector", "point", "op"], triple: ["vector", "point", "op"], combo: ["vector", "point", "op"], span: ["vector", "point", "op"],
    intersect: ["line", "plane", "op"], distance: ["point", "line", "plane"]
  };
  // Operations that don't give a vector can't be used as inputs.
  const usable = earlier.filter((x) => kinds[o.op].includes(x.kind) && (x.kind !== "op" || ["sum", "diff", "scale", "cross", "combo"].includes(x.op)));
  const slots = { sum: 2, diff: 2, scale: 1, dot: 2, cross: 2, triple: 3, combo: o.refs.length >= 3 ? 3 : 2, span: Math.min(4, Math.max(1, o.refs.length)), intersect: 2, distance: 2 }[o.op];
  const setRef = (i: number, id: string) => onChange((x) => {
    if (x.kind !== "op") return;
    const refs = [...x.refs];
    refs[i] = id;
    x.refs = refs.filter(Boolean); // "Choose…" empties a slot
  });
  const canGrow = (o.op === "combo" && o.refs.length === 2) || (o.op === "span" && o.refs.length < 4 && o.refs.length === slots);

  if (usable.length === 0) return <p className="small muted">Add the {o.op === "intersect" ? "lines or planes" : o.op === "distance" ? "point and line/plane" : "vectors"} first (above this).</p>;

  return (
    <div className="lab-op">
      {Array.from({ length: slots }, (_, i) => (
        <div key={i} className="row" style={{ gap: 6 }}>
          {o.op === "combo" && (
            <span className="lab-slider">
              <input type="range" min={-3} max={3} step={0.1} value={o.coeffs[i] ?? 1} aria-label={`Coefficient ${i + 1}`}
                onChange={(e) => onChange((x) => { if (x.kind === "op") x.coeffs[i] = Number(e.target.value); })} />
              <b>{(o.coeffs[i] ?? 1).toFixed(1)}</b>·
            </span>
          )}
          <select value={o.refs[i] ?? ""} onChange={(e) => setRef(i, e.target.value)} aria-label={`Input ${i + 1}`}>
            <option value="">Choose…</option>
            {usable.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
          {o.op === "scale" && i === 0 && (
            <label className="row small" style={{ gap: 4 }}>k = <input className="lab-num" value={o.k} onChange={(e) => onChange((x) => { if (x.kind === "op") x.k = e.target.value; })} /></label>
          )}
          {(o.op === "span" || o.op === "combo") && i === slots - 1 && i >= (o.op === "combo" ? 2 : 1) && (
            <button className="btn ghost small" title="Remove this input" onClick={() => onChange((x) => { if (x.kind === "op") x.refs = x.refs.slice(0, i); })}>−</button>
          )}
        </div>
      ))}
      {canGrow && (
        <button className="btn ghost small" onClick={() => onChange((x) => {
          if (x.kind !== "op") return;
          const next = usable.find((u) => !x.refs.includes(u.id));
          if (next) x.refs = [...x.refs, next.id];
        })}>+ another vector</button>
      )}
    </div>
  );
}

/** Two or three boxes for x, y (, z). */
function VecInput({ label, v, dim, onChange }: { label: string; v: [string, string, string]; dim: Dim; onChange: (k: number, text: string) => void }) {
  return (
    <div className="lab-vec">
      <span className="small muted">{label}</span>
      <span className="lab-vec-boxes">
        ({(dim === 2 ? [0, 1] : [0, 1, 2]).map((k) => (
          <span key={k}>
            <input className="lab-num" value={v[k]} aria-label={`${label} ${"xyz"[k]}`} onChange={(e) => onChange(k, e.target.value)} />
            {k < dim - 1 ? "," : ""}
          </span>
        ))})
      </span>
    </div>
  );
}

function ModeSelect({ value, options, onChange }: { value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <select className="lab-mode" value={value} onChange={(e) => onChange(e.target.value)} aria-label="How to define it">
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
}

// --- Axis settings ---------------------------------------------------------------------

function AxesEditor({ axes, dim, onChange }: { axes: AxesSettings; dim: Dim; onChange: (fn: (a: AxesSettings) => void) => void }) {
  const same = axes.range[0] === axes.range[1] && (dim === 2 || axes.range[1] === axes.range[2]);
  const [separate, setSeparate] = useState(!same);
  const clamp = (n: number) => Math.min(1000, Math.max(0.5, n || 1));
  return (
    <div className="lab-axes">
      <div className="row" style={{ gap: 12 }}>
        {separate ? (
          (dim === 2 ? [0, 1] : [0, 1, 2]).map((k) => (
            <label key={k} className="field" style={{ minWidth: 80, flex: 0 }}>
              {"xyz"[k]} from −/to +
              <input type="number" min={0.5} step={1} value={axes.range[k]} onChange={(e) => onChange((a) => { a.range[k] = clamp(Number(e.target.value)); })} />
            </label>
          ))
        ) : (
          <label className="field" style={{ minWidth: 110, flex: 0 }}>
            Axes go from −/to +
            <input type="number" min={0.5} step={1} value={axes.range[0]} onChange={(e) => onChange((a) => { const r = clamp(Number(e.target.value)); a.range = [r, r, r]; })} />
          </label>
        )}
        <label className="field" style={{ minWidth: 90, flex: 0 }}>
          Grid step
          <input type="number" min={0.1} step={0.5} value={axes.step} onChange={(e) => onChange((a) => { a.step = Math.max(0.1, Number(e.target.value) || 1); })} />
        </label>
        {dim === 3 && (
          <label className="field" style={{ minWidth: 110, flex: 0 }}>
            Up axis
            <select value={axes.up} onChange={(e) => onChange((a) => { a.up = e.target.value as "z" | "y"; })}>
              <option value="z">z up (maths)</option>
              <option value="y">y up (graphics)</option>
            </select>
          </label>
        )}
      </div>
      <div className="row small" style={{ gap: 14, marginTop: 8 }}>
        <label className="row" style={{ gap: 4 }}>
          <input type="checkbox" checked={separate} onChange={(e) => {
            setSeparate(e.target.checked);
            if (!e.target.checked) onChange((a) => { a.range = [a.range[0], a.range[0], a.range[0]]; });
          }} /> Different range per axis
        </label>
        <label className="row" style={{ gap: 4 }}><input type="checkbox" checked={axes.grid} onChange={(e) => onChange((a) => { a.grid = e.target.checked; })} /> Grid</label>
        <label className="row" style={{ gap: 4 }}><input type="checkbox" checked={axes.ticks} onChange={(e) => onChange((a) => { a.ticks = e.target.checked; })} /> Numbers</label>
        <label className="row" style={{ gap: 4 }}><input type="checkbox" checked={axes.labels} onChange={(e) => onChange((a) => { a.labels = e.target.checked; })} /> Axis names</label>
        {dim === 3 && <label className="row" style={{ gap: 4 }}><input type="checkbox" checked={axes.box} onChange={(e) => onChange((a) => { a.box = e.target.checked; })} /> Box</label>}
      </div>
    </div>
  );
}
