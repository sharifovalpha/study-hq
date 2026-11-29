// ---------------------------------------------------------------------------
// Cloud backend: stores your data in Supabase so it is safe and shared between
// laptop and phone.
//
// It also keeps a copy in this browser ("cache"), so:
//   - the app still opens without internet (e.g. on a train), and
//   - changes made offline are uploaded once you are back online.
// ---------------------------------------------------------------------------

import type { AppData } from "../types";
import type { Backend } from "./backend";
import { FILES_BUCKET, supabase } from "../lib/supabase";

export function createCloudBackend(userId: string): Backend {
  const cacheKey = `study-hq-cache-${userId}`;
  // Files live in a folder named after your user id; the storage security
  // rule only allows you into your own folder.
  const filePath = (key: string) => `${userId}/${key}`;

  const readCache = (): AppData | null => {
    try {
      const raw = localStorage.getItem(cacheKey);
      return raw ? (JSON.parse(raw) as AppData) : null;
    } catch {
      return null;
    }
  };

  return {
    name: "Cloud",

    cache(data) {
      try {
        localStorage.setItem(cacheKey, JSON.stringify(data));
      } catch {
        // Storage full or blocked: the cloud copy still works.
      }
    },

    async load() {
      const cached = readCache();
      const { data: row, error } = await supabase
        .from("app_state")
        .select("data")
        .eq("user_id", userId)
        .maybeSingle();

      // No internet or server problem: use the copy in this browser.
      if (error) {
        if (cached) return cached;
        throw new Error(`Could not reach the cloud: ${error.message}`);
      }
      const remote = (row?.data as AppData | undefined) ?? null;

      // If this device has newer, not-yet-uploaded changes, keep them
      // (they will be uploaded on the next save).
      if (cached && (!remote || cached.updatedAt > remote.updatedAt)) return cached;
      return remote;
    },

    async save(data) {
      const { error } = await supabase
        .from("app_state")
        .upsert({ user_id: userId, data, updated_at: new Date().toISOString() });
      if (error) throw new Error(error.message);
    },

    async putFile(key, file) {
      const { error } = await supabase.storage.from(FILES_BUCKET).upload(filePath(key), file, {
        contentType: file.type || "application/octet-stream",
        upsert: true
      });
      if (error) throw new Error(`Upload failed: ${error.message}`);
    },

    async getFileUrl(key) {
      // A temporary private link that works for one hour.
      const { data, error } = await supabase.storage.from(FILES_BUCKET).createSignedUrl(filePath(key), 3600);
      return error ? null : data.signedUrl;
    },

    async getFile(key) {
      const { data, error } = await supabase.storage.from(FILES_BUCKET).download(filePath(key));
      return error ? null : data;
    },

    async deleteFile(key) {
      await supabase.storage.from(FILES_BUCKET).remove([filePath(key)]);
    }
  };
}
