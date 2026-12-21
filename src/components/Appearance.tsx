// Appearance (in Settings): theme presets, accent colour, font, text size and
// background. Every change shows immediately and is saved to your account,
// so all your devices look the same.

import { useState } from "react";
import { useStore } from "../store/StoreContext";
import { Panel } from "./ui";
import { forgetFileUrl } from "./RivalAvatar";
import { uid } from "../lib/id";
import {
  BUILT_IN_BACKGROUNDS, DEFAULT_APPEARANCE, FONTS, TEXT_SIZES, THEMES, appearanceOf, shrinkBackground,
  type Appearance as Look
} from "../lib/appearance";

export default function Appearance() {
  const { data, update, backend } = useStore();
  const look = appearanceOf(data.settings.appearance);
  const [busy, setBusy] = useState(false);
  const theme = THEMES.find((t) => t.id === look.theme) ?? THEMES[0];

  const oldPhotoKey = look.background.kind === "photo" ? look.background.key : undefined;
  /** Saves a change; if it replaces your uploaded photo, the old file is deleted. */
  const set = (change: Partial<Look>) => {
    update((d) => { d.settings.appearance = { ...appearanceOf(d.settings.appearance), ...change }; });
    const next = change.background;
    if (next && oldPhotoKey && !(next.kind === "photo" && next.key === oldPhotoKey)) {
      forgetFileUrl(oldPhotoKey);
      backend.deleteFile(oldPhotoKey).catch(() => undefined);
    }
  };
  const dim = look.background.kind === "none" ? 60 : look.background.dim;
  const blur = look.background.kind === "none" ? 0 : look.background.blur;

  const upload = async (file: File) => {
    if (!file.type.startsWith("image/")) return alert("Please choose an image file.");
    setBusy(true);
    try {
      const image = await shrinkBackground(file);
      const key = `background-${uid()}.jpg`;
      await backend.putFile(key, image); // private, in your own storage
      set({ background: { kind: "photo", key, dim: Math.max(dim, 40), blur } });
    } catch (e) {
      alert(`Could not upload the image: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title="Appearance">
      <p className="small muted" style={{ marginTop: 0 }}>Changes show straight away and are saved to your account (same look on every device).</p>

      <h3 style={{ margin: "14px 0 8px" }}>Theme</h3>
      <div className="swatches">
        {THEMES.map((t) => (
          <button key={t.id} className="swatch" aria-pressed={look.theme === t.id} onClick={() => set({ theme: t.id })}>
            <span className="chip" style={{ background: t.palette.bg, display: "grid", placeItems: "center" }}>
              <span style={{ width: 40, height: 22, borderRadius: 6, background: t.palette.panel, border: `1px solid ${t.palette.line}`, display: "grid", placeItems: "center" }}>
                <span style={{ width: 18, height: 6, borderRadius: 3, background: t.palette.accent }} />
              </span>
            </span>
            {t.label}
          </button>
        ))}
      </div>

      <h3 style={{ margin: "16px 0 8px" }}>Accent colour</h3>
      <div className="row">
        <input type="color" aria-label="Accent colour" value={look.accent ?? theme.palette.accent}
          onChange={(e) => set({ accent: e.target.value })} style={{ width: 56, height: 36, padding: 2 }} />
        <span className="small muted">{look.accent ? "Your own colour" : `${theme.label}'s colour`}</span>
        {look.accent && <button className="btn small ghost" onClick={() => set({ accent: undefined })}>Use theme colour</button>}
      </div>

      <div className="row" style={{ marginTop: 16, gap: 24, alignItems: "flex-start" }}>
        <div>
          <h3 style={{ margin: "0 0 8px" }}>Font</h3>
          <div className="row" style={{ gap: 6 }}>
            {FONTS.map((f) => (
              <button key={f.id} className={`btn small ${look.font === f.id ? "primary" : ""}`} aria-pressed={look.font === f.id}
                style={{ fontFamily: f.stack }} onClick={() => set({ font: f.id })}>{f.label}</button>
            ))}
          </div>
        </div>
        <div>
          <h3 style={{ margin: "0 0 8px" }}>Text size</h3>
          <div className="row" style={{ gap: 6 }}>
            {TEXT_SIZES.map((s) => (
              <button key={s.label} className={`btn small ${look.textSize === s.value ? "primary" : ""}`} aria-pressed={look.textSize === s.value}
                onClick={() => set({ textSize: s.value })}>{s.label}</button>
            ))}
          </div>
        </div>
      </div>

      <h3 style={{ margin: "16px 0 8px" }}>Background</h3>
      <div className="swatches">
        <button className="swatch" aria-pressed={look.background.kind === "none"} onClick={() => set({ background: { kind: "none" } })}>
          <span className="chip" style={{ background: "var(--bg)" }} />None
        </button>
        {BUILT_IN_BACKGROUNDS.map((b) => (
          <button key={b.id} className="swatch" aria-pressed={look.background.kind === "builtin" && look.background.id === b.id}
            onClick={() => set({ background: { kind: "builtin", id: b.id, dim: look.background.kind === "none" ? 0 : dim, blur: 0 } })}>
            <span className="chip" style={{ background: `${b.css}, var(--bg)` }} />{b.label}
          </button>
        ))}
        <label className="swatch" aria-pressed={look.background.kind === "photo"} style={{ cursor: busy ? "wait" : "pointer" }}>
          <span className="chip" style={{ display: "grid", placeItems: "center", fontSize: "1.3rem" }}>{busy ? "…" : "📷"}</span>
          {look.background.kind === "photo" ? "Change photo" : "Your photo"}
          <input type="file" accept="image/*" hidden disabled={busy}
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) upload(f); }} />
        </label>
      </div>
      {look.background.kind !== "none" && (
        <div className="row" style={{ marginTop: 12, gap: 24 }}>
          <label className="field" style={{ maxWidth: 260 }}>Dim ({dim}%): keeps text readable
            <input type="range" min={0} max={90} value={dim}
              onChange={(e) => look.background.kind !== "none" && set({ background: { ...look.background, dim: Number(e.target.value) } })} />
          </label>
          <label className="field" style={{ maxWidth: 260 }}>Blur ({blur} px)
            <input type="range" min={0} max={20} value={blur}
              onChange={(e) => look.background.kind !== "none" && set({ background: { ...look.background, blur: Number(e.target.value) } })} />
          </label>
        </div>
      )}

      <div style={{ marginTop: 16 }}>
        <button className="btn small ghost" onClick={() => set({ ...DEFAULT_APPEARANCE })}>Reset to default look</button>
      </div>
    </Panel>
  );
}
