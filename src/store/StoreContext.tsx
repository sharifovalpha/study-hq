// ---------------------------------------------------------------------------
// The app's shared state. Any screen can call useStore() to read `data` or
// change it with `update(draft => { ...change draft... })`.
// Every change is saved automatically a moment later.
// ---------------------------------------------------------------------------

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { AppData } from "../types";
import { createDefaultData } from "../lib/defaults";
import { browserBackend, type Backend } from "./backend";

interface StoreValue {
  data: AppData;
  backend: Backend;
  update: (change: (draft: AppData) => void) => void;
  replaceAll: (data: AppData) => void;
  saving: boolean;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children, backend = browserBackend }: { children: ReactNode; backend?: Backend }) {
  const [data, setData] = useState<AppData | null>(null);
  const [saving, setSaving] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  // Load once when the app opens; create starter data the very first time.
  useEffect(() => {
    backend.load().then((loaded) => {
      const d = loaded ?? createDefaultData();
      setData(d);
      if (!loaded) backend.save(d);
    });
  }, [backend]);

  const scheduleSave = useCallback(
    (next: AppData) => {
      setSaving(true);
      window.clearTimeout(timer.current);
      // Wait 400 ms so typing in a field does not save on every key press.
      timer.current = window.setTimeout(async () => {
        await backend.save(next);
        setSaving(false);
      }, 400);
    },
    [backend]
  );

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
    (next: AppData) => {
      setData(next);
      scheduleSave(next);
    },
    [scheduleSave]
  );

  if (!data) return <div className="loading">Loading…</div>;

  return (
    <StoreContext.Provider value={{ data, backend, update, replaceAll, saving }}>{children}</StoreContext.Provider>
  );
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore must be used inside StoreProvider");
  return value;
}
