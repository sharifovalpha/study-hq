// ---------------------------------------------------------------------------
// Shows an uploaded HTML file (e.g. an interactive tutorial) inside the app.
//
// Safety: the page runs in a sandboxed <iframe> with "allow-scripts" but WITHOUT
// "allow-same-origin". That gives it its own walled-off origin, so its scripts
// (sliders, buttons, canvas…) work, but they cannot read your login session or
// your data. Never add "allow-same-origin" here: together with "allow-scripts"
// it would let the page escape the sandbox.
//
// Limits: the HTML must be a single self-contained file. Images or CSS stored
// as separate files next to it are not uploaded with it, and the page's own
// localStorage is unavailable inside the sandbox.
// ---------------------------------------------------------------------------

import { useEffect, useState } from "react";
import { useStore } from "../store/StoreContext";
import type { Material } from "../types";

export function isHtml(m: Material): boolean {
  return m.fileType === "text/html" || /\.html?$/i.test(m.fileName ?? "");
}

export default function HtmlViewer({ material, onClose }: { material: Material; onClose: () => void }) {
  const { backend } = useStore();
  const [html, setHtml] = useState<string | null>(null);
  const [error, setError] = useState("");

  // Load the file's text from storage.
  useEffect(() => {
    let cancelled = false;
    backend
      .getFile(material.fileKey!)
      .then(async (blob) => {
        if (cancelled) return;
        if (!blob) return setError("This file could not be loaded. Check your internet connection.");
        setHtml(await blob.text());
      })
      .catch(() => !cancelled && setError("This file could not be loaded. Check your internet connection."));
    return () => {
      cancelled = true;
    };
  }, [backend, material.fileKey]);

  // Close with the Escape key.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="viewer" role="dialog" aria-label={material.title}>
      <div className="viewer-bar">
        <strong className="grow truncate">{material.title}</strong>
        <button className="btn" onClick={onClose}>✕ Close</button>
      </div>
      {error ? (
        <div className="empty">{error}</div>
      ) : html === null ? (
        <div className="empty">Loading…</div>
      ) : (
        <iframe
          title={material.title}
          srcDoc={html}
          sandbox="allow-scripts allow-forms allow-popups allow-modals allow-downloads"
        />
      )}
    </div>
  );
}
