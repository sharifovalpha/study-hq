// ---------------------------------------------------------------------------
// Where data is kept. The rest of the app only talks to the `Backend`
// interface, so switching from browser storage to Supabase (cloud sync)
// later means writing one new backend, not changing every screen.
// ---------------------------------------------------------------------------

import type { AppData } from "../types";

export interface Backend {
  name: string;
  load(): Promise<AppData | null>;
  save(data: AppData): Promise<void>;
  putFile(key: string, file: Blob): Promise<void>;
  /** A URL the browser can open to view/download the file. */
  getFileUrl(key: string): Promise<string | null>;
  deleteFile(key: string): Promise<void>;
  /** The file's contents (used to show HTML pages inside the app). */
  getFile(key: string): Promise<Blob | null>;
  /** Optional: keep an instant local copy (used by the cloud backend for offline use). */
  cache?(data: AppData): void;
}

// --- Browser backend --------------------------------------------------------
// App data (small JSON) goes in localStorage. Files (can be many MB) go in
// IndexedDB, the browser's built-in database for larger things.

const DATA_KEY = "study-hq-data";
const DB_NAME = "study-hq-files";
const STORE = "files";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function withStore<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** Reads an uploaded file from this browser's storage (used to move files to the cloud). */
export async function getBrowserFile(key: string): Promise<Blob | undefined> {
  return withStore<Blob | undefined>("readonly", (s) => s.get(key));
}

export const browserBackend: Backend = {
  name: "This browser",
  async load() {
    try {
      const raw = localStorage.getItem(DATA_KEY);
      return raw ? (JSON.parse(raw) as AppData) : null;
    } catch {
      return null;
    }
  },
  async save(data) {
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
  },
  async putFile(key, file) {
    await withStore("readwrite", (s) => s.put(file, key));
  },
  async getFileUrl(key) {
    const blob = await withStore<Blob | undefined>("readonly", (s) => s.get(key));
    return blob ? URL.createObjectURL(blob) : null;
  },
  async deleteFile(key) {
    await withStore("readwrite", (s) => s.delete(key));
  },
  async getFile(key) {
    return (await getBrowserFile(key)) ?? null;
  }
};
