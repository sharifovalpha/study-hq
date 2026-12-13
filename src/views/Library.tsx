// Library: every learning material (files, links, YouTube) in one place,
// organised by track → subject → topic.

import { useMemo, useState, type FormEvent } from "react";
import { useStore } from "../store/StoreContext";
import { activeSubjects } from "../lib/subjects";
import { PageHead, Panel, SubjectSelect } from "../components/ui";
import TopicCombobox from "../components/TopicCombobox";
import { resolveTopic, topicName } from "../lib/topics";
import { subjectColor, subjectName, youtubeId } from "../lib/stats";
import { uid } from "../lib/id";
import { today } from "../lib/dates";
import type { Material, MaterialKind } from "../types";
import HtmlViewer, { isHtml } from "../components/HtmlViewer";

const MAX_FILE_MB = 50;

export default function Library() {
  const { data, update, backend } = useStore();
  const [trackFilter, setTrackFilter] = useState("all");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [search, setSearch] = useState("");
  const [adding, setAdding] = useState(false);
  const [viewing, setViewing] = useState<Material | null>(null);

  const shown = useMemo(() => {
    const q = search.toLowerCase();
    return data.materials
      .filter((m) => {
        const subject = data.subjects.find((s) => s.id === m.subjectId);
        if (trackFilter !== "all" && subject?.trackId !== trackFilter) return false;
        if (subjectFilter && m.subjectId !== subjectFilter) return false;
        if (q && !`${m.title} ${m.note ?? ""} ${m.fileName ?? ""}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [data, trackFilter, subjectFilter, search]);

  const open = async (m: Material) => {
    // HTML pages are shown inside the app in a safe "sandbox" (see HtmlViewer).
    if (m.kind === "file" && m.fileKey && isHtml(m)) {
      setViewing(m);
      return;
    }
    if (m.kind === "file" && m.fileKey) {
      // Open the tab immediately (browsers block tabs opened after a delay),
      // then point it at the file once it has loaded from storage.
      const tab = window.open("", "_blank");
      const url = await backend.getFileUrl(m.fileKey);
      if (url && tab) tab.location.href = url;
      else {
        tab?.close();
        alert("This file could not be found. It may have been stored on another device.");
      }
    } else if (m.url) {
      window.open(m.url, "_blank", "noopener");
    }
  };

  const remove = async (m: Material) => {
    if (!confirm(`Delete "${m.title}"? This cannot be undone.`)) return;
    if (m.fileKey) await backend.deleteFile(m.fileKey);
    update((d) => {
      d.materials = d.materials.filter((x) => x.id !== m.id);
    });
  };

  return (
    <>
      <PageHead title="Library" subtitle={`${data.materials.length} materials, all in one place`}>
        <button className="btn primary" onClick={() => setAdding((a) => !a)}>
          {adding ? "Close" : "+ Add material"}
        </button>
      </PageHead>

      {adding && <AddMaterial onDone={() => setAdding(false)} />}
      {viewing && <HtmlViewer material={viewing} onClose={() => setViewing(null)} />}

      <div className="tabs">
        <button className={trackFilter === "all" ? "active" : ""} onClick={() => { setTrackFilter("all"); setSubjectFilter(""); }}>
          All
        </button>
        {data.tracks.map((t) => (
          <button key={t.id} className={trackFilter === t.id ? "active" : ""} onClick={() => { setTrackFilter(t.id); setSubjectFilter(""); }}>
            <span className="dot" style={{ background: t.color, marginRight: 6 }} />
            {t.name}
          </button>
        ))}
      </div>
      <div className="row" style={{ marginBottom: 16 }}>
        {trackFilter !== "all" && (
          <select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
            <option value="">All subjects</option>
            {data.subjects.filter((s) => s.trackId === trackFilter).map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        )}
        <input placeholder="Search…" value={search} onChange={(e) => setSearch(e.target.value)} style={{ flex: 1, minWidth: 160 }} />
      </div>

      {shown.length === 0 ? (
        <Panel>
          <div className="empty">
            {data.materials.length === 0 ? "No materials yet. Add your first lecture notes, a YouTube video or a useful website." : "Nothing matches this filter."}
          </div>
        </Panel>
      ) : (
        <div className="materials">
          {shown.map((m) => (
            <MaterialCard key={m.id} m={m} onOpen={() => open(m)} onDelete={() => remove(m)} />
          ))}
        </div>
      )}
    </>
  );
}

function MaterialCard({ m, onOpen, onDelete }: { m: Material; onOpen: () => void; onDelete: () => void }) {
  const { data } = useStore();
  const [thumbFailed, setThumbFailed] = useState(false);
  const yt = m.kind === "youtube" && m.url ? youtubeId(m.url) : null;
  const topic = m.topicId ? topicName(data, m.topicId) : "";
  const icon = m.kind === "file" ? (isHtml(m) ? "🌐" : m.fileType?.includes("pdf") ? "📄" : m.fileType?.startsWith("video") ? "🎬" : m.fileType?.startsWith("image") ? "🖼️" : "📎") : "🔗";
  return (
    <div className="material">
      <div className="thumb" onClick={onOpen} style={{ cursor: "pointer" }}>
        {yt && !thumbFailed ? (
          <img src={`https://img.youtube.com/vi/${yt}/mqdefault.jpg`} alt="" loading="lazy" onError={() => setThumbFailed(true)} />
        ) : yt ? "▶️" : icon}
      </div>
      <div className="body">
        <div className="title" onClick={onOpen}>{m.title}</div>
        <div className="row small muted" style={{ gap: 6 }}>
          <span className="dot" style={{ background: subjectColor(data, m.subjectId) }} />
          {subjectName(data, m.subjectId)}
          {topic && <> · {topic}</>}
        </div>
        {m.note && <div className="small muted">{m.note}</div>}
        <div className="row between small muted" style={{ marginTop: "auto" }}>
          <span>{m.kind === "file" ? `${((m.fileSize ?? 0) / 1e6).toFixed(1)} MB` : m.kind === "youtube" ? "YouTube" : "Link"}</span>
          <button className="btn ghost small danger" onClick={onDelete}>Delete</button>
        </div>
      </div>
    </div>
  );
}

function AddMaterial({ onDone }: { onDone: () => void }) {
  const { data, update, backend } = useStore();
  const [kind, setKind] = useState<"link" | "file">("link");
  const [subjectId, setSubjectId] = useState(activeSubjects(data)[0]?.id ?? "");
  // What you typed in the Topic box; becomes a topic (new or existing) when you click Add.
  const [topicText, setTopicText] = useState("");
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [note, setNote] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const created: Material[] = [];
      if (kind === "link") {
        if (!url.trim()) return;
        const fixed = /^https?:\/\//.test(url) ? url.trim() : `https://${url.trim()}`;
        const k: MaterialKind = youtubeId(fixed) ? "youtube" : "link";
        created.push({
          id: uid(), subjectId, kind: k, url: fixed,
          title: title.trim() || new URL(fixed).hostname, note: note || undefined, createdAt: new Date().toISOString()
        });
      } else {
        for (const f of files) {
          if (f.size > MAX_FILE_MB * 1e6) {
            alert(`${f.name} is larger than ${MAX_FILE_MB} MB. Put big videos on YouTube or Google Drive and add the link instead.`);
            continue;
          }
          const key = `${uid()}-${f.name}`;
          await backend.putFile(key, f);
          created.push({
            id: uid(), subjectId, kind: "file", fileKey: key, fileName: f.name,
            fileSize: f.size, fileType: f.type, title: files.length === 1 && title.trim() ? title.trim() : f.name.replace(/\.[^.]+$/, ""),
            note: note || undefined, createdAt: new Date().toISOString()
          });
        }
      }
      if (created.length) {
        update((d) => {
          // Find or create the topic once, then attach it to everything just added.
          const topicId = resolveTopic(d, subjectId, topicText);
          d.materials.push(...created.map((m) => ({ ...m, topicId })));
        });
        onDone();
      }
    } catch (err) {
      alert(`${(err as Error).message}\n\nCheck your internet connection and try again.`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ marginBottom: 20 }}>
      <Panel title="Add material">
        <div className="tabs">
          <button className={kind === "link" ? "active" : ""} onClick={() => setKind("link")}>Link / YouTube</button>
          <button className={kind === "file" ? "active" : ""} onClick={() => setKind("file")}>Upload files</button>
        </div>
        <form className="form" onSubmit={submit}>
          {kind === "link" ? (
            <label className="field" style={{ flexBasis: "100%" }}>URL
              <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://youtube.com/watch?v=… or any website" required />
            </label>
          ) : (
            <label className="field" style={{ flexBasis: "100%" }}>Files (PDF, images, slides, short videos · max {MAX_FILE_MB} MB each)
              <input type="file" multiple onChange={(e) => setFiles(Array.from(e.target.files ?? []))} required />
            </label>
          )}
          <label className="field">Title (optional)
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. 3Blue1Brown – Eigenvectors" />
          </label>
          <label className="field">Subject
            <SubjectSelect value={subjectId} onChange={(v) => { setSubjectId(v); setTopicText(""); }} />
          </label>
          <label className="field">Topic
            <TopicCombobox subjectId={subjectId} value={topicText} onChange={setTopicText} />
          </label>
          <label className="field" style={{ flexBasis: "100%" }}>Note (optional)
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Why it's useful, which part to watch…" />
          </label>
          <button className="btn primary" disabled={busy}>{busy ? "Saving…" : "Add"}</button>
        </form>
        <p className="small muted" style={{ marginBottom: 0 }}>Added {today()}. Large videos work best as YouTube or Google Drive links.</p>
      </Panel>
    </div>
  );
}
