import { describe, expect, it } from "vitest";
import { DEFAULT_APPEARANCE, THEMES, appearanceOf, cssVariables, textOn } from "../appearance";

describe("appearance", () => {
  it("defaults to the original Midnight look for older data", () => {
    expect(appearanceOf(undefined)).toEqual(DEFAULT_APPEARANCE);
    const v = cssVariables(appearanceOf(undefined));
    expect(v["--bg"]).toBe("#0b1120");
    expect(v["--accent"]).toBe("#38bdf8");
    expect(v["--text-size"]).toBe("15px");
  });

  it("uses your own accent colour over the theme's, with readable button text", () => {
    const v = cssVariables(appearanceOf({ theme: "light", accent: "#111111" }));
    expect(v["--bg"]).toBe(THEMES.find((t) => t.id === "light")!.palette.bg);
    expect(v["--accent"]).toBe("#111111");
    expect(v["--on-accent"]).toBe("#ffffff");
    expect(textOn("#ffd60a")).toBe("#0b1120"); // dark text on yellow
  });

  it("scales the text size and sets the font", () => {
    const v = cssVariables(appearanceOf({ textSize: 1.27, font: "mono" }));
    expect(v["--text-size"]).toBe("19.05px");
    expect(v["--font"]).toContain("JetBrains Mono");
  });

  it("gives every theme readable text (strong contrast with its panels)", () => {
    const lum = (hex: string) => {
      const n = parseInt(hex.slice(1), 16);
      const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((x) => { const s = x / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    };
    const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
    for (const t of THEMES) {
      expect(ratio(t.palette.text, t.palette.panel)).toBeGreaterThan(7); //  main text
      expect(ratio(t.palette.muted, t.palette.panel)).toBeGreaterThan(4.5); // grey text
    }
  });
});
