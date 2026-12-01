// Deterministic frame export hooks (used by scripts/render.mjs through Playwright).
// Every frame is a pure function of t = frame / fps, so renders are repeatable.
import { VIDEO } from './timelineConfig.js';

export function installRenderHooks(stage) {
  window.__video = { ...VIDEO, frames: Math.round(VIDEO.duration * VIDEO.fps) };
  /** Render frame i (HUD always hidden) and return it as a PNG data URL. */
  window.__renderFrame = (i) => {
    stage.renderAt(i / VIDEO.fps, { hud: false });
    return stage.out.toDataURL('image/png');
  };
  /** Render an arbitrary time (used for stills). */
  window.__renderTime = (t) => {
    stage.renderAt(t, { hud: false });
    return stage.out.toDataURL('image/png');
  };
  window.__ready = true;
}
