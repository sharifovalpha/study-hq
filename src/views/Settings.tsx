// Settings: your name, tracks, subjects and topics, plus backups.

import { useRef, useState, type FormEvent } from "react";
import { useStore } from "../store/StoreContext";
import { PageHead, Panel } from "../components/ui";
import { uid } from "../lib/id";
import { today } from "../lib/dates";
import { createEmptyData } from "../lib/defaults";
import type { AppData } from "../types";
import { supabase } from "../lib/supabase";
import { subjectHasData } from "../lib/subjects";
import AppearancePanel from "../components/Appearance";
import RivalAvatar, { forgetFileUrl, squarePhoto } from "../components/RivalAvatar";
import { PEOPLE, RIVAL_IDS, personName, rivalsOn, type PersonId, type RivalId } from "../lib/rivals";
import { LENGTHS, TONES, lengthOf, toneOf, type TalkLength, type TalkTone } from "../lib/talkTones";
import { AI_LENGTHS, PERSONA_MAX, aiLengthOf, suggestedPersona, type AiLength } from "../lib/ai";
import {
  activeTopics, archivedTopics, cleanTopicName, describeUsage, findTopic, removeTopic, renameTopic, resolveTopic, topicUsage
} from "../lib/topics";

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

        <AppearancePanel />

        <Panel title="Tracks" action={
          <button className="btn small" onClick={() => update((d) => { d.tracks.push({ id: uid(), name: "New track", color: "#f472b6", weight: 1 }); })}>+ Track</button>
        }>
          <p className="small muted" style={{ marginTop: 0 }}>
            Weight = how much a track counts toward your Overall rating. When a track is finished, mark it
            completed: everything you logged stays, it just stops counting from that day.
          </p>
          {data.tracks.filter((t) => !t.completedAt).map((t) => (
            <div key={t.id} className="list-item">
              <input type="color" value={t.color} onChange={(e) => update((d) => { d.tracks.find((x) => x.id === t.id)!.color = e.target.value; })}
                style={{ width: 36, height: 32, padding: 2 }} />
              <input className="grow" value={t.name} onChange={(e) => update((d) => { d.tracks.find((x) => x.id === t.id)!.name = e.target.value; })} />
              <label className="small muted row" style={{ gap: 6 }}>Weight
                <input type="number" min={0} max={10} value={t.weight} style={{ width: 64 }}
                  onChange={(e) => update((d) => { d.tracks.find((x) => x.id === t.id)!.weight = Number(e.target.value); })} />
              </label>
              <button className="btn small" title="Finished? Keep its history, stop counting it" onClick={() => {
                if (!confirm(`Mark the track "${t.name}" as completed?\n\nAll its hours, tests, mastery and past cards stay. From today its subjects no longer count toward your targets and won't appear in the forms. You can reopen it any time.`)) return;
                update((d) => { d.tracks.find((x) => x.id === t.id)!.completedAt = today(); });
              }}>✓ Complete</button>
              {/* Delete only for an empty track, so history can never be lost by accident. */}
              {!data.subjects.some((s) => s.trackId === t.id) && (
                <button className="btn ghost small danger" aria-label={`Delete ${t.name}`} onClick={() => {
                  if (confirm(`Delete the empty track "${t.name}"?`)) update((d) => { d.tracks = d.tracks.filter((x) => x.id !== t.id); });
                }}>✕</button>
              )}
            </div>
          ))}
          {data.tracks.some((t) => t.completedAt) && (
            <div style={{ marginTop: 12 }}>
              <div className="small muted" style={{ marginBottom: 4 }}>Completed (history kept)</div>
              {data.tracks.filter((t) => t.completedAt).map((t) => (
                <div key={t.id} className="row muted" style={{ marginBottom: 4 }}>
                  <span className="dot" style={{ background: t.color }} />
                  <span className="grow">{t.name} <span className="pill good">✓ {t.completedAt}</span></span>
                  <button className="btn small" onClick={() => update((d) => { delete d.tracks.find((x) => x.id === t.id)!.completedAt; })}>Reopen</button>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel title="Subjects & topics">
          {data.tracks.filter((track) => !track.completedAt).map((track) => (
            <div key={track.id} style={{ marginBottom: 18 }}>
              <div className="row between" style={{ marginBottom: 6 }}>
                <div className="row" style={{ gap: 8 }}><span className="dot" style={{ background: track.color }} /><h3>{track.name}</h3></div>
                <button className="btn small" onClick={() => update((d) => { d.subjects.push({ id: uid(), trackId: track.id, name: "New subject", weeklyTargetHours: 2 }); })}>+ Subject</button>
              </div>
              {data.subjects.filter((s) => s.trackId === track.id && !s.completedAt).map((s) => <SubjectEditor key={s.id} id={s.id} />)}
              {data.subjects.some((s) => s.trackId === track.id && s.completedAt) && (
                <div style={{ paddingTop: 8 }}>
                  <div className="small muted" style={{ marginBottom: 4 }}>Completed (history kept)</div>
                  {data.subjects.filter((s) => s.trackId === track.id && s.completedAt).map((s) => (
                    <div key={s.id} className="row muted" style={{ marginBottom: 4 }}>
                      <span className="grow">{s.name} <span className="pill good">✓ {s.completedAt}</span></span>
                      <button className="btn small" onClick={() => update((d) => { delete d.subjects.find((x) => x.id === s.id)!.completedAt; })}>Reopen</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </Panel>

        <RivalSettings />

        {/* Names, photos and AI only matter while rivals are switched on. */}
        {rivalsOn(data) && <RivalPhotos />}

        {rivalsOn(data) && <RivalPersonalities />}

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
              if (confirm("Delete ALL data and start fresh? Download a backup first if unsure.") && confirm("Really delete everything?")) replaceAll(createEmptyData());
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
  const s = data.subjects.find((x) => x.id === id)!;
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
        <button className="btn small" title="Finished? Keep its history, stop counting it" onClick={() => {
          if (!confirm(`Mark "${s.name}" as completed?\n\nIts hours, tests, mastery and past cards stay. From today it no longer counts toward your targets and won't appear in the forms. You can reopen it any time.`)) return;
          edit((x) => { x.completedAt = today(); });
        }}>✓ Complete</button>
        {/* Delete only when nothing has been logged, so no history can be lost. */}
        {!subjectHasData(data, id) && (
          <button className="btn ghost small danger" aria-label={`Delete ${s.name}`} onClick={() => {
            if (!confirm(`Delete "${s.name}"? Nothing has been logged for it yet.`)) return;
            update((d) => {
              d.subjects = d.subjects.filter((x) => x.id !== id);
              d.topics = d.topics.filter((x) => x.subjectId !== id);
              d.deadlines.forEach((x) => { if (x.subjectId === id) delete x.subjectId; });
              d.goals.forEach((x) => { if (x.subjectId === id) delete x.subjectId; });
            });
          }}>✕</button>
        )}
      </div>
      {open && <TopicManager subjectId={id} />}
    </div>
  );
}

/**
 * The topics of one subject.
 *  - Built-in topics are shown but fixed.
 *  - Your own topics can be renamed (no duplicates allowed) or deleted.
 *  - Deleting a topic that is used anywhere archives it instead, so no history is lost.
 */
function TopicManager({ subjectId }: { subjectId: string }) {
  const { data, update } = useStore();
  const [newTopic, setNewTopic] = useState("");
  const active = activeTopics(data, subjectId);
  const archived = archivedTopics(data, subjectId);

  const add = (e: FormEvent) => {
    e.preventDefault();
    const name = cleanTopicName(newTopic);
    if (!name) return;
    const existing = findTopic(data, subjectId, name);
    if (existing && !existing.archived) return alert(`"${existing.name}" already exists in this subject.`);
    update((d) => { resolveTopic(d, subjectId, name); }); // creates it, or restores an archived one
    setNewTopic("");
  };

  const remove = (topicId: string) => {
    const topic = data.topics.find((t) => t.id === topicId)!;
    const used = describeUsage(topicUsage(data, topicId));
    const message = used
      ? `"${topic.name}" is used by ${used}.\n\nIt will be ARCHIVED: hidden from suggestions and scores, but your history keeps its name. You can restore it below. Continue?`
      : `Delete "${topic.name}"? It isn't used anywhere.`;
    if (!confirm(message)) return;
    update((d) => { removeTopic(d, topicId); });
  };

  return (
    <div style={{ paddingLeft: 40, paddingTop: 6 }}>
      {active.map((t) =>
        t.custom ? (
          <div key={t.id} className="row" style={{ marginBottom: 6 }}>
            <TopicNameInput topicId={t.id} name={t.name} />
            <button className="btn ghost small danger" title="Delete topic" onClick={() => remove(t.id)}>✕</button>
          </div>
        ) : (
          <div key={t.id} className="row" style={{ marginBottom: 6, minHeight: 36 }}>
            <span className="grow">{t.name}</span>
            <span className="pill">built-in</span>
          </div>
        )
      )}
      <form className="row" onSubmit={add}>
        <input placeholder="New topic" value={newTopic} onChange={(e) => setNewTopic(e.target.value)} style={{ flex: 1 }} />
        <button className="btn small">Add topic</button>
      </form>
      {archived.length > 0 && (
        <div style={{ marginTop: 10 }}>
          <div className="small muted" style={{ marginBottom: 4 }}>Archived (kept for your history)</div>
          {archived.map((t) => (
            <div key={t.id} className="row muted" style={{ marginBottom: 4 }}>
              <span className="grow">{t.name}</span>
              <button className="btn small" onClick={() => update((d) => { d.topics.find((x) => x.id === t.id)!.archived = false; })}>
                Restore
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Text field for renaming one of your topics. The new name is checked and saved
 * when you leave the field or press Enter (not on every key press), so a
 * half-typed name can never clash with another topic.
 */
function TopicNameInput({ topicId, name }: { topicId: string; name: string }) {
  const { data, update } = useStore();
  const [text, setText] = useState(name);

  const commit = () => {
    if (text === name) return;
    // First check the new name on a throw-away copy of your data…
    const error = renameTopic(structuredClone(data), topicId, text);
    if (error) {
      alert(error);
      setText(name); // put the old name back
      return;
    }
    // …and only if it is fine, rename it for real (saved + synced).
    update((d) => { renameTopic(d, topicId, text); });
  };

  return (
    <input
      value={text}
      style={{ flex: 1 }}
      aria-label="Topic name"
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); if (e.key === "Escape") setText(name); }}
    />
  );
}

/**
 * Rivals on/off, plus how their built-in trash talk sounds (tone) and how
 * much they say (length). New accounts start with rivals off.
 */
function RivalSettings() {
  const { data, update } = useStore();
  const on = rivalsOn(data);
  const tone = toneOf(data.settings.talkTone);
  const length = lengthOf(data.settings.talkLength);
  return (
    <Panel title="Rivals">
      <p className="small muted" style={{ marginTop: 0 }}>
        Race against five made-up rivals who study on your free hours. Each day they send a short message about
        how the race is going: always about studying, never about you as a person.
      </p>
      <label className="row" style={{ gap: 8, cursor: "pointer", marginBottom: on ? 14 : 0 }}>
        <input type="checkbox" checked={on} onChange={(e) => update((d) => { d.settings.rivalsOn = e.target.checked; })} />
        <b>Race against rivals</b>
      </label>
      {on && (
        <>
          <div className="grid two" style={{ gap: 12 }}>
            <label className="field">Tone of their messages
              <select value={tone} onChange={(e) => update((d) => { d.settings.talkTone = e.target.value as TalkTone; })}>
                {TONES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
              <span className="small muted">e.g. "{TONES.find((t) => t.id === tone)!.example}"</span>
            </label>
            <label className="field">Message length
              <select value={length} onChange={(e) => update((d) => { d.settings.talkLength = e.target.value as TalkLength; })}>
                {LENGTHS.map((l) => <option key={l.id} value={l.id}>{l.label}: {l.example}</option>)}
              </select>
            </label>
          </div>
          <label className="row small" style={{ marginTop: 12, gap: 8, cursor: "pointer" }}>
            <input type="checkbox" checked={data.settings.popups !== false}
              onChange={(e) => update((d) => { d.settings.popups = e.target.checked; })} />
            Show a rival's message when I open the app
          </label>
          <p className="small muted" style={{ marginBottom: 0 }}>Rivals with AI switched on write their own messages instead.</p>
        </>
      )}
    </Panel>
  );
}

/**
 * Your rivals: a name and a photo for each of the five rivals (plus your own
 * photo). Photos are shrunk to a small square and stored PRIVATELY in your
 * Supabase storage. Nothing here reveals a rival's level.
 */
function RivalPhotos() {
  const { data, update, backend } = useStore();
  const [busy, setBusy] = useState<PersonId | null>(null);

  const upload = async (id: PersonId, file: File) => {
    if (!file.type.startsWith("image/")) return alert("Please choose an image file.");
    setBusy(id);
    try {
      const photo = await squarePhoto(file);
      const key = `photo-${id}-${uid()}.jpg`;
      await backend.putFile(key, photo);
      const old = data.settings.photos?.[id];
      update((d) => { d.settings.photos = { ...d.settings.photos, [id]: key }; });
      if (old) {
        forgetFileUrl(old);
        backend.deleteFile(old).catch(() => undefined); // tidy up the replaced photo
      }
    } catch (e) {
      alert(`Could not upload the photo: ${(e as Error).message}`);
    } finally {
      setBusy(null);
    }
  };

  const remove = (id: PersonId) => {
    const key = data.settings.photos?.[id];
    if (!key || !confirm(`Remove the photo for ${personName(data, id)}?`)) return;
    update((d) => {
      const photos = { ...d.settings.photos };
      delete photos[id];
      d.settings.photos = photos;
    });
    forgetFileUrl(key);
    backend.deleteFile(key).catch(() => undefined);
  };

  return (
    <Panel title="Your rivals">
      <p className="small muted" style={{ marginTop: 0 }}>
        Name your five rivals and give everyone a photo. Their levels are secret: nothing here tells you who is
        stronger. Photos are stored privately in your own cloud storage, cropped to a square. Under your photo you
        can set a race name; your player card keeps the name above.
      </p>
      <div className="photo-grid">
        {PEOPLE.map((id) => (
          <div key={id} className="photo-slot">
            <RivalAvatar id={id} size={72} />
            {id === "you" ? (
              <input
                aria-label="Your name in the race"
                placeholder={data.settings.playerName && data.settings.playerName !== "Me" ? data.settings.playerName : "Race name"}
                value={data.settings.raceName ?? ""}
                maxLength={24}
                style={{ width: "100%", textAlign: "center", padding: "4px 6px" }}
                onChange={(e) => update((d) => { d.settings.raceName = e.target.value; })}
              />
            ) : (
              <input
                aria-label={`Name for ${personName(data, id)}`}
                placeholder={personName(data, id)}
                value={data.settings.rivalNames?.[id] ?? ""}
                maxLength={24}
                style={{ width: "100%", textAlign: "center", padding: "4px 6px" }}
                onChange={(e) => update((d) => { d.settings.rivalNames = { ...d.settings.rivalNames, [id]: e.target.value }; })}
              />
            )}
            <div className="row" style={{ gap: 4, justifyContent: "center" }}>
              <label className="btn small" style={{ cursor: "pointer" }}>
                {busy === id ? "Uploading…" : data.settings.photos?.[id] ? "Change" : "Upload"}
                <input type="file" accept="image/*" hidden disabled={busy !== null}
                  onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) upload(id, f); }} />
              </label>
              {data.settings.photos?.[id] && (
                <button className="btn ghost small danger" aria-label={`Remove photo for ${personName(data, id)}`} onClick={() => remove(id)}>✕</button>
              )}
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

/**
 * Rival personalities (AI): switch AI on per rival and describe their
 * character. With AI on, that rival writes its own daily trash talk, answers
 * your trash talk, and can chat with you. Replies come from Claude through
 * your Supabase function, limited to a daily allowance.
 */
function RivalPersonalities() {
  const { data, update } = useStore();
  const setPersona = (id: RivalId, change: { ai?: boolean; description?: string }) =>
    update((d) => {
      const current = d.settings.personas?.[id] ?? { ai: false, description: "" };
      d.settings.personas = { ...d.settings.personas, [id]: { ...current, ...change } };
    });

  return (
    <Panel title="Rival personalities (AI)">
      <p className="small muted" style={{ marginTop: 0 }}>
        Switch AI on for a rival and describe their character. They'll then write their own daily trash talk, answer your
        trash talk, and chat with you (💬 on the Rivals page). Replies come from Claude: your messages and race stats
        (never their levels) are sent to Anthropic to write them. Limited to a daily number of AI replies.
      </p>
      <label className="field" style={{ maxWidth: 320, marginBottom: 12 }}>AI reply length (chat and comebacks)
        <select value={aiLengthOf(data)} onChange={(e) => update((d) => { d.settings.aiLength = e.target.value as AiLength; })}>
          {AI_LENGTHS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
        </select>
      </label>
      {RIVAL_IDS.map((id) => {
        const p = data.settings.personas?.[id] ?? { ai: false, description: "" };
        const suggestion = suggestedPersona(personName(data, id));
        return (
          <div key={id} className="persona-row">
            <div className="row" style={{ gap: 10 }}>
              <RivalAvatar id={id} size={34} />
              <strong className="grow">{personName(data, id)}</strong>
              <label className="row small" style={{ gap: 6, cursor: "pointer" }}>
                <input type="checkbox" checked={p.ai} onChange={(e) => setPersona(id, { ai: e.target.checked })} />
                AI persona
              </label>
            </div>
            {p.ai && (
              <>
                <textarea
                  rows={5}
                  maxLength={PERSONA_MAX}
                  aria-label={`Personality of ${personName(data, id)}`}
                  placeholder="Describe their character: how they talk, what they care about, how they'd tease you…"
                  value={p.description}
                  onChange={(e) => setPersona(id, { description: e.target.value })}
                />
                <div className="small muted" style={{ textAlign: "right" }}>
                  {p.description.length.toLocaleString()} / {PERSONA_MAX.toLocaleString()} characters
                </div>
                {suggestion && p.description !== suggestion && (
                  <button className="btn small" onClick={() => setPersona(id, { description: suggestion })}>
                    Use suggested personality for {personName(data, id)}
                  </button>
                )}
              </>
            )}
          </div>
        );
      })}
    </Panel>
  );
}
