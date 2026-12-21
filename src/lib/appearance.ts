// ---------------------------------------------------------------------------
// Appearance: theme presets, your own accent colour, font, text size and a
// background (built-in pattern or your own photo). Saved in your settings, so
// every device looks the same. Also remembered in this browser so the app
// opens in your look straight away (before your data has loaded).
//
// How it works: every colour in the app comes from a few CSS variables
// (--bg, --panel, --text, --accent…, see styles.css). A theme just sets
// those variables on the page.
// ---------------------------------------------------------------------------

export type ThemeId = "midnight" | "light" | "forest" | "ocean" | "sunset" | "contrast";
export type FontId = "modern" | "rounded" | "classic" | "mono";
export type BuiltInBackground = "aurora" | "grid" | "dots" | "stars";

export interface Appearance {
  theme: ThemeId;
  /** Your own accent colour ("#rrggbb"). Missing = the theme's own. */
  accent?: string;
  font: FontId;
  /** Text size multiplier: 0.87 (small) · 1 (normal) · 1.13 (large) · 1.27 (extra large). */
  textSize: number;
  background:
    | { kind: "none" }
    | { kind: "builtin"; id: BuiltInBackground; dim: number; blur: number }
    | { kind: "photo"; key: string; dim: number; blur: number };
}

export const DEFAULT_APPEARANCE: Appearance = { theme: "midnight", font: "modern", textSize: 1, background: { kind: "none" } };

interface Palette {
  bg: string; panel: string; panel2: string; line: string; text: string; muted: string;
  accent: string; good: string; warn: string; bad: string; dark: boolean;
}

export const THEMES: { id: ThemeId; label: string; palette: Palette }[] = [
  { id: "midnight", label: "Midnight", palette: { bg: "#0b1120", panel: "#131c31", panel2: "#1b2640", line: "#26324d", text: "#e5e9f2", muted: "#8b96ad", accent: "#38bdf8", good: "#34d399", warn: "#fbbf24", bad: "#f87171", dark: true } },
  { id: "light", label: "Light", palette: { bg: "#f3f5fa", panel: "#ffffff", panel2: "#eaeef5", line: "#d5dbe7", text: "#111827", muted: "#5b6477", accent: "#0284c7", good: "#059669", warn: "#b45309", bad: "#dc2626", dark: false } },
  { id: "forest", label: "Forest", palette: { bg: "#0b140f", panel: "#122019", panel2: "#192b21", line: "#253a2d", text: "#e4eee7", muted: "#8ea596", accent: "#4ade80", good: "#34d399", warn: "#fbbf24", bad: "#f87171", dark: true } },
  { id: "ocean", label: "Ocean", palette: { bg: "#05121d", panel: "#0b1d2c", panel2: "#11283b", line: "#1c3a51", text: "#e1edf6", muted: "#84a1b6", accent: "#22d3ee", good: "#34d399", warn: "#fbbf24", bad: "#f87171", dark: true } },
  { id: "sunset", label: "Sunset", palette: { bg: "#190e13", panel: "#25151c", panel2: "#311c26", line: "#452838", text: "#f6e7eb", muted: "#b8909c", accent: "#fb923c", good: "#34d399", warn: "#facc15", bad: "#fb7185", dark: true } },
  { id: "contrast", label: "High contrast", palette: { bg: "#000000", panel: "#0b0b0b", panel2: "#181818", line: "#6b6b6b", text: "#ffffff", muted: "#d0d0d0", accent: "#ffd60a", good: "#3dff8b", warn: "#ffb000", bad: "#ff5c5c", dark: true } }
];

/** Fonts. "modern" uses fonts already on your device; the others are loaded from Google Fonts when chosen. */
export const FONTS: { id: FontId; label: string; stack: string; google?: string }[] = [
  { id: "modern", label: "Modern", stack: 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' },
  { id: "rounded", label: "Rounded", stack: '"Nunito", ui-rounded, system-ui, sans-serif', google: "Nunito:wght@400;600;700" },
  { id: "classic", label: "Classic", stack: '"Lora", Georgia, "Times New Roman", serif', google: "Lora:wght@400;600;700" },
  { id: "mono", label: "Mono", stack: '"JetBrains Mono", ui-monospace, Consolas, monospace', google: "JetBrains+Mono:wght@400;600;700" }
];

export const TEXT_SIZES = [
  { value: 0.87, label: "S" },
  { value: 1, label: "M" },
  { value: 1.13, label: "L" },
  { value: 1.27, label: "XL" }
];

/** Built-in backgrounds: drawn with CSS only (no image files), in the theme's own colours. */
export const BUILT_IN_BACKGROUNDS: { id: BuiltInBackground; label: string; css: string }[] = [
  {
    id: "aurora", label: "Aurora",
    css: "radial-gradient(ellipse at 15% 10%, color-mix(in srgb, var(--accent) 35%, transparent), transparent 55%), radial-gradient(ellipse at 85% 85%, color-mix(in srgb, #a855f7 30%, transparent), transparent 55%), radial-gradient(ellipse at 70% 20%, color-mix(in srgb, var(--good) 18%, transparent), transparent 50%)"
  },
  {
    id: "grid", label: "Grid",
    css: "linear-gradient(var(--line) 1px, transparent 1px) 0 0 / 32px 32px, linear-gradient(90deg, var(--line) 1px, transparent 1px) 0 0 / 32px 32px"
  },
  { id: "dots", label: "Dots", css: "radial-gradient(var(--line) 1.5px, transparent 1.5px) 0 0 / 22px 22px" },
  {
    id: "stars", label: "Stars",
    css: "radial-gradient(1.5px 1.5px at 20px 30px, var(--text), transparent), radial-gradient(1px 1px at 90px 120px, var(--muted), transparent), radial-gradient(1.5px 1.5px at 160px 60px, var(--accent), transparent), radial-gradient(1px 1px at 230px 180px, var(--text), transparent), radial-gradient(1px 1px at 60px 200px, var(--muted), transparent) 0 0 / 260px 240px"
  }
];

/** Your look, filling in anything missing (older data has no appearance at all). */
export function appearanceOf(raw: Partial<Appearance> | undefined): Appearance {
  return { ...DEFAULT_APPEARANCE, ...raw, background: raw?.background ?? DEFAULT_APPEARANCE.background };
}

/** Black or white text, whichever is easier to read on this colour. */
export function textOn(hex: string): string {
  const n = parseInt(hex.replace("#", ""), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.4 ? "#0b1120" : "#ffffff";
}

/** All the CSS variables for a look. */
export function cssVariables(a: Appearance): Record<string, string> {
  const p = (THEMES.find((t) => t.id === a.theme) ?? THEMES[0]).palette;
  const accent = a.accent ?? p.accent;
  const font = FONTS.find((f) => f.id === a.font) ?? FONTS[0];
  return {
    "--bg": p.bg, "--panel": p.panel, "--panel-2": p.panel2, "--line": p.line, "--text": p.text, "--muted": p.muted,
    "--accent": accent, "--on-accent": textOn(accent), "--good": p.good, "--warn": p.warn, "--bad": p.bad,
    "--font": font.stack, "--text-size": `${Math.round(15 * a.textSize * 100) / 100}px`
  };
}

const CACHE_KEY = "study-hq-look";

/** Puts a look on the page (colours, font, size). The background layer is drawn by ThemeLayer. */
export function applyAppearance(a: Appearance): void {
  const root = document.documentElement;
  for (const [k, v] of Object.entries(cssVariables(a))) root.style.setProperty(k, v);
  const dark = (THEMES.find((t) => t.id === a.theme) ?? THEMES[0]).palette.dark;
  root.style.colorScheme = dark ? "dark" : "light";
  root.classList.toggle("has-bg", a.background.kind !== "none");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", cssVariables(a)["--bg"]);
  loadFont(a.font);
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(a)); } catch { /* private mode: fine */ }
}

/** The look remembered in this browser (used while the app is still loading). */
export function cachedAppearance(): Appearance | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? appearanceOf(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function loadFont(id: FontId): void {
  const font = FONTS.find((f) => f.id === id);
  if (!font?.google || document.getElementById(`font-${id}`)) return;
  const link = document.createElement("link");
  link.id = `font-${id}`;
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${font.google}&display=swap`;
  document.head.appendChild(link);
}

/**
 * Shrinks a background photo so its longest side is at most 1920 px (JPEG).
 * Keeps uploads to a few hundred KB so they load quickly.
 */
export async function shrinkBackground(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not process the image."))), "image/jpeg", 0.82)
  );
}
