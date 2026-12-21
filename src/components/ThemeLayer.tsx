// ThemeLayer: puts your chosen look on the page (Settings → Appearance) and
// draws the background behind everything: a built-in pattern or your photo,
// with a dim layer (keeps text readable) and optional blur.

import { useEffect } from "react";
import { useStore } from "../store/StoreContext";
import { useFileUrl } from "./RivalAvatar";
import { BUILT_IN_BACKGROUNDS, appearanceOf, applyAppearance } from "../lib/appearance";

export default function ThemeLayer() {
  const { data, backend } = useStore();
  const look = appearanceOf(data.settings.appearance);
  const bg = look.background;
  const photoUrl = useFileUrl(backend, bg.kind === "photo" ? bg.key : undefined);

  // Re-apply whenever your look changes (also when it syncs from another device).
  const signature = JSON.stringify(look);
  useEffect(() => applyAppearance(look), [signature]); // eslint-disable-line react-hooks/exhaustive-deps

  if (bg.kind === "none") return null;
  const art =
    bg.kind === "builtin"
      ? { background: BUILT_IN_BACKGROUNDS.find((b) => b.id === bg.id)?.css }
      : photoUrl ? { backgroundImage: `url("${photoUrl}")` } : {};
  return (
    <div className="app-bg" aria-hidden="true">
      <div className="art" style={{ ...art, filter: bg.blur ? `blur(${bg.blur}px)` : undefined }} />
      <div className="dim" style={{ opacity: bg.dim / 100 }} />
    </div>
  );
}
