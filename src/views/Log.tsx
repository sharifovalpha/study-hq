// Log: record what you actually did – study sessions, test results and how
// well you know each topic. This is the raw data behind stats, card and rivals.

import { useState, type FormEvent } from "react";
import { useStore } from "../store/StoreContext";
import { PageHead, Panel, SubjectSelect } from "../components/ui";
import TopicCombobox from "../components/TopicCombobox";
import { activeTopics, cleanTopicName, findTopic, resolveTopic, topicName } from "../lib/topics";
import { niceDate, today } from "../lib/dates";
import { formatHours, subjectColor, subjectName } from "../lib/stats";
import { uid } from "../lib/id";

export default function Log() {
  const [tab, setTab] = useState<"session" | "test" | "mastery">("session");
  return (
    <>
      <PageHead title="Log" subtitle="Record what you actually did. Honest data = honest scores." />
      <div className="tabs">
        <button className={tab === "session" ? "active" : ""} onClick={() => setTab("session")}>Study session</button>
        <button className={tab === "test" ? "active" : ""} onClick={() => setTab("test")}>Test result</button>
        <button className={tab === "mastery" ? "active" : ""} onClick={() => setTab("mastery")}>Topic mastery</button>
      </div>
      {tab === "session" && <Sessions />}
      {tab === "test" && <Tests />}
      {tab === "mastery" && <Mastery />}
    </>
  );
}

function Sessions() {
  const { data, update } = useStore();
  const [subjectId, setSubjectId] = useState(data.subjects[0]?.id ?? "");
  // What you typed in the Topic box. Turned into a topic (new or existing) when you save.
  const [topicText, setTopicText] = useState("");
  const [date, setDate] = useState(today());
  const [minutes, setMinutes] = useState(50);
  const [note, setNote] = useState("");

  const add = (e: FormEvent) => {
    e.preventDefault();
    if (minutes <= 0) return;
    update((d) => {
      // Finds the topic you typed, or creates it under this subject if it is new.
      const topicId = resolveTopic(d, subjectId, topicText);
      d.sessions.push({ id: uid(), subjectId, topicId, date, minutes, note: note || undefined });
    });
    setNote("");
  };

  const recent = [...data.sessions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);

  return (
    <div className="grid two">
      <Panel title="Log a study session">
        <form className="form" onSubmit={add}>
          <label className="field">Subject <SubjectSelect value={subjectId} onChange={(v) => { setSubjectId(v); setTopicText(""); }} /></label>
          <label className="field">Topic <TopicCombobox subjectId={subjectId} value={topicText} onChange={setTopicText} /></label>
          <label className="field">Date <input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} /></label>
          <label className="field">Minutes <input type="number" min={5} step={5} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} /></label>
          <div className="row" style={{ flexBasis: "100%", gap: 6 }}>
            {[25, 50, 90, 120].map((m) => (
              <button type="button" key={m} className="btn small" onClick={() => setMinutes(m)}>{m} min</button>
            ))}
          </div>
          <label className="field" style={{ flexBasis: "100%" }}>Note (optional)
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="What did you cover?" />
          </label>
          <button className="btn primary">Log session</button>
        </form>
      </Panel>
      <Panel title="Recent sessions">
        <div className="list">
          {recent.length === 0 && <div className="empty">Nothing logged yet.</div>}
          {recent.map((s) => (
            <div key={s.id} className="list-item">
              <span className="dot" style={{ background: subjectColor(data, s.subjectId) }} />
              <div className="grow">
                <div className="truncate">{subjectName(data, s.subjectId)}{s.topicId && ` · ${topicName(data, s.topicId)}`}</div>
                <div className="small muted truncate">{niceDate(s.date)}{s.note && ` · ${s.note}`}</div>
              </div>
              <span>{formatHours(s.minutes / 60)}</span>
              <button className="btn ghost small danger" onClick={() => update((d) => { d.sessions = d.sessions.filter((x) => x.id !== s.id); })}>✕</button>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function Tests() {
  const { data, update } = useStore();
  const [subjectId, setSubjectId] = useState(data.subjects[0]?.id ?? "");
  // What you typed in the Topic box. Turned into a topic (new or existing) when you save.
  const [topicText, setTopicText] = useState("");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(today());
  const [score, setScore] = useState(0);
  const [maxScore, setMaxScore] = useState(100);

  const add = (e: FormEvent) => {
    e.preventDefault();
    if (maxScore <= 0 || score < 0 || score > maxScore) return alert("Score must be between 0 and the maximum.");
    update((d) => {
      const topicId = resolveTopic(d, subjectId, topicText);
      d.tests.push({ id: uid(), subjectId, topicId, title: title.trim() || "Practice test", date, score, maxScore });
    });
    setTitle("");
  };

  const recent = [...data.tests].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);

  return (
    <div className="grid two">
      <Panel title="Log a test or quiz">
        <p className="small muted" style={{ marginTop: 0 }}>
          Testing yourself is one of the best ways to learn, and results are 40% of your player card.
          Past papers, problem sheets and quizzes all count.
        </p>
        <form className="form" onSubmit={add}>
          <label className="field" style={{ flexBasis: "100%" }}>Name
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Past paper 2024 Q1–5" />
          </label>
          <label className="field">Subject <SubjectSelect value={subjectId} onChange={(v) => { setSubjectId(v); setTopicText(""); }} /></label>
          <label className="field">Topic <TopicCombobox subjectId={subjectId} value={topicText} onChange={setTopicText} /></label>
          <label className="field">Date <input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} /></label>
          <label className="field" style={{ maxWidth: 100 }}>Score <input type="number" min={0} value={score} onChange={(e) => setScore(Number(e.target.value))} /></label>
          <label className="field" style={{ maxWidth: 100 }}>Out of <input type="number" min={1} value={maxScore} onChange={(e) => setMaxScore(Number(e.target.value))} /></label>
          <button className="btn primary">Log result</button>
        </form>
      </Panel>
      <Panel title="Recent results">
        <div className="list">
          {recent.length === 0 && <div className="empty">No results yet.</div>}
          {recent.map((t) => {
            const pct = Math.round((t.score / t.maxScore) * 100);
            return (
              <div key={t.id} className="list-item">
                <span className="dot" style={{ background: subjectColor(data, t.subjectId) }} />
                <div className="grow">
                  <div className="truncate">{t.title}</div>
                  <div className="small muted">{subjectName(data, t.subjectId)} · {niceDate(t.date)} · {t.score}/{t.maxScore}</div>
                </div>
                <span className={`pill ${pct >= 80 ? "good" : pct >= 60 ? "warn" : "bad"}`}>{pct}%</span>
                <button className="btn ghost small danger" onClick={() => update((d) => { d.tests = d.tests.filter((x) => x.id !== t.id); })}>✕</button>
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}

const MASTERY_HELP = ["Not started", "Seen it", "Understand examples", "Can solve standard problems", "Can solve hard problems", "Could teach it"];

function Mastery() {
  const { data, update } = useStore();
  const [trackId, setTrackId] = useState(data.tracks[0]?.id ?? "");

  const setMastery = (topicId: string, value: number) =>
    update((d) => {
      const t = d.topics.find((x) => x.id === topicId)!;
      t.mastery = value;
      t.masteryLog.push({ date: today(), value });
    });

  return (
    <div className="stack" style={{ gap: 16 }}>
      <RateTopic />
      <Panel title="How well do you know each topic?">
        <p className="small muted" style={{ marginTop: 0 }}>
          0 {MASTERY_HELP[0]} · 1 {MASTERY_HELP[1]} · 2 {MASTERY_HELP[2]} · 3 {MASTERY_HELP[3]} · 4 {MASTERY_HELP[4]} · 5 {MASTERY_HELP[5]}.
        </p>
        <div className="tabs">
          {data.tracks.map((t) => (
            <button key={t.id} className={trackId === t.id ? "active" : ""} onClick={() => setTrackId(t.id)}>{t.name}</button>
          ))}
        </div>
        <div className="grid two">
          {data.subjects.filter((s) => s.trackId === trackId).map((s) => (
            <div key={s.id}>
              <h3 style={{ marginBottom: 6 }}>{s.name}</h3>
              {/* Archived topics are hidden here; their history is kept. */}
              {activeTopics(data, s.id).map((t) => (
                <div key={t.id} className="list-item" style={{ padding: "6px 0" }}>
                  <div className="grow truncate" title={MASTERY_HELP[t.mastery]}>
                    {t.name}{t.custom && <span className="muted small"> · yours</span>}
                  </div>
                  <div className="mastery">
                    {[1, 2, 3, 4, 5].map((v) => (
                      <button key={v} className={t.mastery >= v ? "on" : ""} title={MASTERY_HELP[v]}
                        onClick={() => setMastery(t.id, t.mastery === v ? v - 1 : v)} aria-label={`${t.name} mastery ${v}`} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

/** Find any topic – or type a brand-new one – and rate it 0–5 in one step. */
function RateTopic() {
  const { data, update } = useStore();
  const [subjectId, setSubjectId] = useState(data.subjects[0]?.id ?? "");
  const [topicText, setTopicText] = useState("");
  const [level, setLevel] = useState<number | null>(null);
  const [saved, setSaved] = useState("");

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!topicText.trim()) return alert("Type a topic first.");
    if (level === null) return alert("Pick a level from 0 to 5.");
    // The name as it will be saved (an existing topic keeps its own spelling).
    const name = findTopic(data, subjectId, topicText)?.name ?? cleanTopicName(topicText);
    update((d) => {
      // Creates the topic if it is new (or restores it if it was archived).
      const topicId = resolveTopic(d, subjectId, topicText)!;
      const t = d.topics.find((x) => x.id === topicId)!;
      t.mastery = level;
      t.masteryLog.push({ date: today(), value: level });
    });
    setSaved(`Saved: ${name} → ${level}/5`);
    setTopicText("");
    setLevel(null);
  };

  return (
    <Panel title="Rate a topic">
      <form className="form" onSubmit={save}>
        <label className="field">Subject
          <SubjectSelect value={subjectId} onChange={(v) => { setSubjectId(v); setTopicText(""); }} />
        </label>
        <label className="field" style={{ flex: 2 }}>Topic (find one or type a new one)
          <TopicCombobox subjectId={subjectId} value={topicText} onChange={setTopicText} placeholder="e.g. Taylor series" />
        </label>
        <div className="field" style={{ flexBasis: "100%" }}>
          Level {level !== null && <span>– {MASTERY_HELP[level]}</span>}
          <div className="row" style={{ gap: 6 }}>
            {[0, 1, 2, 3, 4, 5].map((v) => (
              <button type="button" key={v} className={`btn small ${level === v ? "primary" : ""}`} onClick={() => setLevel(v)}>{v}</button>
            ))}
          </div>
        </div>
        <button className="btn primary">Save rating</button>
        {saved && <span className="small" style={{ color: "var(--good)" }}>{saved}</span>}
      </form>
    </Panel>
  );
}
