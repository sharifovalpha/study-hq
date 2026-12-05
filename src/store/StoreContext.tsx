// ---------------------------------------------------------------------------
// The app's shared state. Any screen can call useStore() to read `data` or
// change it with `update(draft => { ...change draft... })`.
//
// Saving: every change is copied to this device instantly, then uploaded a
// moment later. If the upload fails (e.g. no internet) it is retried
// automatically, and the status in the sidebar says "Offline".
// ---------------------------------------------------------------------------

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { AppData } from "../types";
import { createDefaultData } from "../lib/defaults";
import { browserBackend, getBrowserFile, type Backend } from "./backend";
import { tidyData } from "../lib/topics";

export type SyncStatus = "saved" | "saving" | "offline";

interface StoreValue {
  data: AppData;
  backend: Backend;
  update: (change: (draft: AppData) => void) => void;
  replaceAll: (data: AppData) => void;
  status: SyncStatus;
}

const StoreContext = createContext<StoreValue | null>(null);

/**
 * First login on a device that was used before the cloud existed:
 * take the data saved in this browser (and its uploaded files) to the cloud.
 */
async function importBrowserData(backend: Backend): Promise<AppData | null> {
  if (backend === browserBackend) return null;
  const local = await browserBackend.load();
  if (!local) return null;
  for (const m of local.materials) {
    if (!m.fileKey) continue;
    const blob = await getBrowserFile(m.fileKey);
    if (blob) await backend.putFile(m.fileKey, blob);
  }
  return local;
}

export function StoreProvider({ children, backend = browserBackend }: { children: ReactNode; backend?: Backend }) {
  const [data, setData] = useState<AppData | null>(null);
  const [status, setStatus] = useState<SyncStatus>("saved");
  const [loadError, setLoadError] = useState("");
  const timer = useRef<number | undefined>(undefined);
  const latest = useRef<AppData | null>(null);
  const dirty = useRef(false);

  // Upload the latest data. On failure, try again in 20 seconds.
  const flush = useCallback(async () => {
    if (!latest.current || !dirty.current) return;
    const snapshot = latest.current;
    setStatus("saving");
    try {
      await backend.save(snapshot);
      if (latest.current === snapshot) {
        dirty.current = false;
        setStatus("saved");
      }
    } catch {
      setStatus("offline");
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(flush, 20_000);
    }
  }, [backend]);

  const scheduleSave = useCallback(
    (next: AppData) => {
      latest.current = next;
      dirty.current = true;
      backend.cache?.(next); // instant copy on this device
      setStatus("saving");
      window.clearTimeout(timer.current);
      // Wait 600 ms so typing in a field does not upload on every key press.
      timer.current = window.setTimeout(flush, 600);
    },
    [backend, flush]
  );

  // Load once when the app opens.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // tidyData fills in anything missing from older versions of your data (never deletes).
        const raw = await backend.load();
        const loaded = raw ? tidyData(raw) : null;
        if (cancelled) return;
        if (loaded) {
          latest.current = loaded;
          setData(loaded);
          backend.cache?.(loaded);
          // If the tidy-up changed your settings (e.g. a new rival seed), save
          // now so your other device picks up the SAME settings instead of
          // inventing its own.
          if (JSON.stringify(raw!.settings) !== JSON.stringify(loaded.settings)) {
            scheduleSave(loaded);
            // Remove photo files that are no longer assigned to anyone.
            const kept = new Set(Object.values(loaded.settings.photos ?? {}));
            for (const key of Object.values(raw!.settings.photos ?? {})) {
              if (key && !kept.has(key)) backend.deleteFile(key).catch(() => undefined);
            }
          }
          return;
        }
        const imported = await importBrowserData(backend);
        const first = imported ? tidyData(imported) : createDefaultData();
        if (cancelled) return;
        setData(first);
        scheduleSave(first);
      } catch (e) {
        setLoadError((e as Error).message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [backend, scheduleSave]);

  // When you come back to the app (switch tab/window, unlock phone), fetch
  // changes made on your other device – unless this device has unsaved edits.
  useEffect(() => {
    const refresh = async () => {
      if (document.visibilityState !== "visible") return;
      if (dirty.current) return void flush();
      try {
        const fetched = await backend.load();
        const remote = fetched ? tidyData(fetched) : null;
        if (remote && latest.current && remote.updatedAt > latest.current.updatedAt && !dirty.current) {
          latest.current = remote;
          setData(remote);
          backend.cache?.(remote);
        }
      } catch {
        // Offline: keep what we have.
      }
    };
    const onOnline = () => void flush();
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    window.addEventListener("online", onOnline);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", onOnline);
    };
  }, [backend, flush]);

  const update = useCallback(
    (change: (draft: AppData) => void) => {
      setData((prev) => {
        if (!prev) return prev;
        // Work on a copy so React notices the change.
        const draft = structuredClone(prev);
        change(draft);
        draft.updatedAt = new Date().toISOString();
        scheduleSave(draft);
        return draft;
      });
    },
    [scheduleSave]
  );

  const replaceAll = useCallback(
    (incoming: AppData) => {
      // Used when restoring a backup file, which may be from an older version.
      const next = tidyData(incoming);
      next.updatedAt = new Date().toISOString();
      setData(next);
      scheduleSave(next);
    },
    [scheduleSave]
  );

  if (loadError)
    return (
      <div className="loading stack" style={{ textAlign: "center", padding: 20 }}>
        <div>Could not load your data.</div>
        <div className="small muted">{loadError}</div>
        <button className="btn" onClick={() => window.location.reload()}>Try again</button>
      </div>
    );
  if (!data) return <div className="loading">Loading your data…</div>;

  return (
    <StoreContext.Provider value={{ data, backend, update, replaceAll, status }}>{children}</StoreContext.Provider>
  );
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore must be used inside StoreProvider");
  return value;
}
