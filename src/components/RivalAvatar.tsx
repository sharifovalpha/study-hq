// ---------------------------------------------------------------------------
// RivalAvatar: a round photo with a coloured ring, one colour per person.
// Without an uploaded photo it shows initials instead.
//
// Photos are stored privately in your Supabase storage (Settings → Rival
// photos). The browser is given a temporary private link to show them; links
// are remembered for 50 minutes so photos don't reload on every screen.
// ---------------------------------------------------------------------------

import { useEffect, useState } from "react";
import { useStore } from "../store/StoreContext";
import type { Backend } from "../store/backend";
import { personColor, personName, type PersonId } from "../lib/rivals";

const INITIALS: Record<PersonId, string> = { you: "You", below: "B", near: "N", perfect: "P", above: "A", far: "F" };

// Remembered links: file key → { url, when it was fetched }.
const urlCache = new Map<string, { url: Promise<string | null>; at: number }>();
const LINK_LIFETIME_MS = 50 * 60 * 1000;

/** A displayable link for a stored file, or null while loading / if missing. */
export function useFileUrl(backend: Backend, key?: string): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!key) return setUrl(null);
    let cached = urlCache.get(key);
    if (!cached || Date.now() - cached.at > LINK_LIFETIME_MS) {
      cached = { url: backend.getFileUrl(key), at: Date.now() };
      urlCache.set(key, cached);
    }
    let alive = true;
    cached.url.then((u) => alive && setUrl(u)).catch(() => alive && setUrl(null));
    return () => {
      alive = false;
    };
  }, [backend, key]);
  return url;
}

/** Forget a remembered link (after a photo is replaced or removed). */
export function forgetFileUrl(key?: string) {
  if (key) urlCache.delete(key);
}

export default function RivalAvatar({ id, size = 40 }: { id: PersonId; size?: number }) {
  const { data, backend } = useStore();
  const url = useFileUrl(backend, data.settings.photos?.[id]);
  const color = personColor(id);
  return (
    <span
      className="avatar"
      title={personName(id)}
      style={{ width: size, height: size, borderColor: color, fontSize: size * (id === "you" ? 0.3 : 0.42) }}
    >
      {url ? <img src={url} alt={personName(id)} /> : <span style={{ color }}>{INITIALS[id]}</span>}
    </span>
  );
}

/**
 * Shrinks a photo to a 256×256 square (cropped from the centre) as a JPEG.
 * Keeps uploads small (~20–40 KB) so they load fast and use little storage.
 */
export async function squarePhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, 256, 256);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not process the photo."))), "image/jpeg", 0.85)
  );
}
