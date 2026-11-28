// Settings: your name, tracks, subjects and topics, plus backups.

import { useRef, useState } from "react";
import { useStore } from "../store/StoreContext";
import { PageHead, Panel } from "../components/ui";
import { uid } from "../lib/id";
import { today } from "../lib/dates";
import { createDefaultData } from "../lib/defaults";
import type { AppData } from "../types";
import { supabase } from "../lib/supabase";

export default function Settings() {
  const { data, update, replaceAll, status } = useStore();
  const fileInput = useRef<HTMLInputElement>(null);

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `study-hq-backup-${today()}.json`;
    a.click();
  };

  const importBackup = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as AppData;
      if (parsed.version !== 1 || !Array.isArray(parsed.subjects)) throw new Error("Not a Study HQ backup");
      if (confirm("Replace ALL current data with this backup? Your current data will be lost.")) replaceAll(parsed);
    } catch (e) {
      alert(`Could not import: ${(e as Error).message}`);
    }
  };

  return (
    <>
      <PageHead title="Settings" />
      <div className="stack" style={{ gap: 16 }}>
        <Panel title="You">
          <div className="form">
            <label className="field">Name on your player card
              <input value={data.settings.playerName} onChange={(e) => update((d) => { d.settings.playerName = e.target.value; })} />
            </label>
            <label className="field">Start date (rivals race from here)
              <input type="date" value={data.settings.startDate} max={today()}
                onChange={(e) => e.target.value && update((d) => { d.settings.startDate = e.target.value; })} />
            </label>
          </div>
        </Panel>

        <Panel title="Tracks" action={
          <button className="btn small" onClick={() => update((d) => { d.tracks.push({ id: uid(), name: "New track", color: "#f472b6", weight: 1 }); })}>+ Track</button>
        }>
          <p className="small muted" style={{ marginTop: 0 }}>Weight = how much a track counts toward your Overall rating.</p>
          {data.tracks.map((t) => (
            <div key={t.id} className="list-item">
              <input type="color" value={t.color} onChange={(e) => update((d) => { d.tracks.find((x) => x.id === t.id)!.color = e.target.value; })}
                style={{ width: 36, height: 32, padding: 2 }} />
              <input className="grow" value={t.name} onChange={(e) => update((d) => { d.tracks.find((x) => x.id === t.id)!.name = e.target.value; })} />
              <label className="small muted row" style={{ gap: 6 }}>Weight
                <input type="number" min={0} max={10} value={t.weight} style={{ width: 64 }}
                  onChange={(e) => update((d) => { d.tracks.find((x) => x.id === t.id)!.weight = Number(e.target.value); })} />
              </label>
              <button className="btn ghost small danger" onClick={() => {
                if (data.subjects.some((s) => s.trackId === t.id)) return alert("Move or delete this track's subjects first.");
                update((d) => { d.tracks = d.tracks.filter((x) => x.id !== t.id); });
              }}>✕</button>
            </div>
          ))}
        </Panel>

        <Panel title="Subjects & topics">
          {data.tracks.map((track) => (
            <div key={track.id} style={{ marginBottom: 18 }}>
              <div className="row between" style={{ marginBottom: 6 }}>
                <div className="row" style={{ gap: 8 }}><span className="dot" style={{ background: track.color }} /><h3>{track.name}</h3></div>
                <button className="btn small" onClick={() => update((d) => { d.subjects.push({ id: uid(), trackId: track.id, name: "New subject", weeklyTargetHours: 2 }); })}>+ Subject</button>
              </div>
              {data.subjects.filter((s) => s.trackId === track.id).map((s) => <SubjectEditor key={s.id} id={s.id} />)}
            </div>
          ))}
        </Panel>

        <Panel title="Account">
          <div className="row between">
            <span className="small muted">Your data is stored in your private Supabase cloud and syncs between devices.</span>
            <button className="btn" onClick={async () => {
              if (status !== "saved" && !confirm("Some changes have not been uploaded yet. Log out anyway?")) return;
              await supabase.auth.signOut();
            }}>Log out</button>
          </div>
        </Panel>

        <Panel title="Backup">
          <p className="small muted" style={{ marginTop: 0 }}>
            Download everything as a file, or restore from one. Uploaded files in the Library are not included in the backup file.
          </p>
          <div className="row">
            <button className="btn" onClick={exportBackup}>Download backup</button>
            <button className="btn" onClick={() => fileInput.current?.click()}>Restore backup…</button>
            <input ref={fileInput} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importBackup(e.target.files[0])} />
            <button className="btn danger" onClick={() => {
              if (confirm("Delete ALL data and start fresh? Download a backup first if unsure.") && confirm("Really delete everything?")) replaceAll(createDefaultData());
            }}>Reset everything</button>
          </div>
        </Panel>
      </div>
    </>
  );
}

function SubjectEditor({ id }: { id: string }) {
  const { data, update } = useStore();
  const [open, setOpen] = useState(false);
  const [newTopic, setNewTopic] = useState("");
  const s = data.subjects.find((x) => x.id === id)!;
  const topics = data.topics.filter((t) => t.subjectId === id);
  const edit = (fn: (subject: typeof s) => void) => update((d) => fn(d.subjects.find((x) => x.id === id)!));

  return (
    <div style={{ borderBottom: "1px solid var(--line)", padding: "8px 0" }}>
      <div className="row">
        <button className="btn ghost small" onClick={() => setOpen((o) => !o)}>{open ? "▾" : "▸"}</button>
        <input value={s.name} onChange={(e) => edit((x) => { x.name = e.target.value; })} style={{ flex: 1, minWidth: 140 }} />
        <select value={s.trackId} onChange={(e) => edit((x) => { x.trackId = e.target.value; })}>
          {data.tracks.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <label className="small muted row" style={{ gap: 6 }}>h/week
          <input type="number" min={0} step={0.5} value={s.weeklyTargetHours} style={{ width: 64 }}
            onChange={(e) => edit((x) => { x.weeklyTargetHours = Number(e.target.value); })} />
        </label>
        <button className="btn ghost small danger" onClick={() => {
          const used = data.sessions.some((x) => x.subjectId === id) || data.tests.some((x) => x.subjectId === id) || data.materials.some((x) => x.subjectId === id);
          if (!confirm(used ? `"${s.name}" has logged sessions, tests or materials. Delete it and all of them?` : `Delete "${s.name}"?`)) return;
          update((d) => {
            d.subjects = d.subjects.filter((x) => x.id !== id);
            d.topics = d.topics.filter((x) => x.subjectId !== id);
            d.sessions = d.sessions.filter((x) => x.subjectId !== id);
            d.tests = d.tests.filter((x) => x.subjectId !== id);
            d.materials = d.materials.filter((x) => x.subjectId !== id);
            d.deadlines.forEach((x) => { if (x.subjectId === id) delete x.subjectId; });
            d.goals.forEach((x) => { if (x.subjectId === id) delete x.subjectId; });
          });
        }}>✕</button>
      </div>
      {open && (
        <div style={{ paddingLeft: 40, paddingTop: 6 }}>
          {topics.map((t) => (
            <div key={t.id} className="row" style={{ marginBottom: 6 }}>
              <input value={t.name} style={{ flex: 1 }} onChange={(e) => update((d) => { d.topics.find((x) => x.id === t.id)!.name = e.target.value; })} />
              <button className="btn ghost small danger" onClick={() => update((d) => { d.topics = d.topics.filter((x) => x.id !== t.id); })}>✕</button>
            </div>
          ))}
          <form className="row" onSubmit={(e) => {
            e.preventDefault();
            if (!newTopic.trim()) return;
            update((d) => { d.topics.push({ id: uid(), subjectId: id, name: newTopic.trim(), mastery: 0, masteryLog: [] }); });
            setNewTopic("");
          }}>
            <input placeholder="New topic" value={newTopic} onChange={(e) => setNewTopic(e.target.value)} style={{ flex: 1 }} />
            <button className="btn small">Add topic</button>
          </form>
        </div>
      )}
    </div>
  );
}
