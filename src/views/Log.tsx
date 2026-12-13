// Log: record what you actually did. Everything goes through a study session:
//   topic (required) + minutes + optional test % + mastery.
// With a test, mastery is worked out automatically from your tests (no bias);
// without one, you pick it yourself. This is the data behind stats, card and rivals.

import { useState, type FormEvent } from "react";
import { useStore } from "../store/StoreContext";
import { activeSubjects } from "../lib/subjects";
import { PageHead, Panel, SubjectSelect } from "../components/ui";
import TopicCombobox from "../components/TopicCombobox";
import TimerPanel from "../components/TimerPanel";
import { niceDate, today } from "../lib/dates";
import { formatHours, subjectColor, subjectName } from "../lib/stats";
import { activeTopics, findTopic, topicName } from "../lib/topics";
import {
  deleteSession, logSession, percentToMastery, testBasedMastery, testPercent, validateSession, TESTS_FOR_MASTERY
} from "../lib/sessions";

const MASTERY_HELP = ["Not started", "Seen it", "Understand examples", "Can solve standard problems", "Can solve hard problems", "Could teach it"];

export default function Log() {
  const [tab, setTab] = useState<"session" | "tests" | "mastery">("session");
  return (
    <>
      <PageHead title="Log" subtitle="Record what you actually did. Honest data = honest scores." />
      <div className="tabs">
        <button className={tab === "session" ? "active" : ""} onClick={() => setTab("session")}>Study session</button>
        <button className={tab === "tests" ? "active" : ""} onClick={() => setTab("tests")}>Test results</button>
        <button className={tab === "mastery" ? "active" : ""} onClick={() => setTab("mastery")}>Topic mastery</button>
      </div>
      {tab === "session" && <Sessions />}
      {tab === "tests" && <TestResults />}
      {tab === "mastery" && <MasteryOverview />}
    </>
  );
}

function Sessions() {
  const { data, update } = useStore();
  const [subjectId, setSubjectId] = useState(activeSubjects(data)[0]?.id ?? "");
  // What you typed in the Topic box. Turned into a topic (new or existing) when you save.
  const [topicText, setTopicText] = useState("");
  const [date, setDate] = useState(today());
  const [minutes, setMinutes] = useState(50);
  const [note, setNote] = useState("");
  // Kept as text so the box can be empty (= no test this session).
  const [testText, setTestText] = useState("");
  const [manualMastery, setManualMastery] = useState<number | null>(null);
  const [saved, setSaved] = useState("");
  const [fromTimer, setFromTimer] = useState(false);

  // "Log 47 min" on the timer: fill in the minutes and date, then let you add the rest.
  const logFromTimer = (mins: number, startedOn: string) => {
    setMinutes(mins);
    setDate(startedOn);
    setFromTimer(true);
    setSaved("");
    window.setTimeout(() => {
      const topicBox = document.querySelector<HTMLInputElement>(".session-form [role=combobox]");
      topicBox?.scrollIntoView({ behavior: "smooth", block: "center" });
      topicBox?.focus();
    }, 50);
  };

  const hasTest = testText.trim() !== "";
  const percent = hasTest ? Number(testText) : null;
  const topic = findTopic(data, subjectId, topicText);

  // Preview of the automatic mastery: last 3 tests on this topic + this one.
  const preview =
    hasTest && percent !== null && percent >= 0 && percent <= 100
      ? topic
        ? testBasedMastery(data, topic.id, date, { percent, minutes })
        : { level: percentToMastery(percent), average: percent, count: 1 } // brand-new topic: only this test
      : null;

  const add = (e: FormEvent) => {
    e.preventDefault();
    const input = { subjectId, topicText, date, minutes, note, testPercent: percent, manualMastery };
    const error = validateSession(input);
    if (error) return alert(error);
    // Saves the session, its test (if any) and its mastery rating together.
    update((d) => { logSession(d, input); });
    const level = preview ? preview.level : manualMastery;
    setSaved(`Saved · mastery ${level}/5${preview ? " (from tests)" : ""}`);
    setNote("");
    setTestText("");
    setManualMastery(null);
    setFromTimer(false);
  };

  const remove = (id: string) => {
    const hasExtras = data.tests.some((t) => t.sessionId === id) || data.topics.some((t) => t.masteryLog.some((e) => e.sessionId === id));
    if (hasExtras && !confirm("Delete this session? Its test result and mastery rating are deleted too, and the topic goes back to its previous level.")) return;
    update((d) => deleteSession(d, id));
  };

  // Newest first. reverse() puts the most recently added first, so within the same day
  // the session you just logged is at the top (sort keeps that order for equal dates).
  const recent = [...data.sessions].reverse().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);

  return (
    <div className="stack" style={{ gap: 16 }}>
    <TimerPanel onLog={logFromTimer} />
    <div className="grid two">
      <Panel title="Log a study session">
        {fromTimer && (
          <p className="small" style={{ marginTop: 0, color: "var(--good)" }}>
            {minutes} min from the timer filled in. Add the topic and mastery (or a test), then log it.
          </p>
        )}
        <form className="form session-form" onSubmit={add}>
          <label className="field">Subject <SubjectSelect value={subjectId} onChange={(v) => { setSubjectId(v); setTopicText(""); }} /></label>
          <label className="field">Topic (required)
            <TopicCombobox subjectId={subjectId} value={topicText} onChange={setTopicText} placeholder="Type or pick a topic" />
          </label>
          <label className="field">Date <input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} /></label>
          <label className="field">Minutes <input type="number" min={1} step={1} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} /></label>
          <div className="row" style={{ flexBasis: "100%", gap: 6 }}>
            {[25, 50, 90, 120].map((m) => (
              <button type="button" key={m} className="btn small" onClick={() => setMinutes(m)}>{m} min</button>
            ))}
          </div>

          <label className="field" style={{ maxWidth: 170 }}>Test result % (optional)
            <input type="number" min={0} max={100} step="any" inputMode="decimal" value={testText}
              onChange={(e) => setTestText(e.target.value)} placeholder="e.g. 85" />
          </label>

          {/* Mastery: automatic with a test, your choice without one. */}
          <div className="field" style={{ flexBasis: "100%" }}>
            {hasTest ? (
              <div className="mastery-auto">
                {preview ? (
                  <>
                    Mastery → <b>{preview.level}/5</b> ({MASTERY_HELP[preview.level]}), set automatically from
                    {preview.count === 1 ? " this test" : ` your last ${preview.count} tests on this topic`}
                    {preview.count > 1 && <> (weighted average {Math.round(preview.average)}%)</>}.
                  </>
                ) : (
                  "Enter a percentage from 0 to 100."
                )}
              </div>
            ) : (
              <>
                Mastery (required without a test){manualMastery !== null && <span> – {MASTERY_HELP[manualMastery]}</span>}
                <div className="row" style={{ gap: 6 }}>
                  {[0, 1, 2, 3, 4, 5].map((v) => (
                    <button type="button" key={v} title={MASTERY_HELP[v]} aria-pressed={manualMastery === v}
                      className={`btn small ${manualMastery === v ? "primary" : ""}`} onClick={() => setManualMastery(v)}>{v}</button>
                  ))}
                </div>
              </>
            )}
          </div>

          <label className="field" style={{ flexBasis: "100%" }}>Note (optional)
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="What did you cover?" />
          </label>
          <button className="btn primary">Log session</button>
          {saved && <span className="small" style={{ color: "var(--good)" }}>{saved}</span>}
        </form>
        <p className="small muted" style={{ marginBottom: 0 }}>
          With a test, mastery uses your last {TESTS_FOR_MASTERY} tests on the topic (longer sessions count more):
          90%+ → 5 · 75% → 4 · 60% → 3 · 40% → 2 · below → 1.
        </p>
      </Panel>
      <Panel title="Recent sessions">
        <div className="list">
          {recent.length === 0 && <div className="empty">Nothing logged yet.</div>}
          {recent.map((s) => {
            const test = data.tests.find((t) => t.sessionId === s.id);
            const rating = data.topics.flatMap((t) => t.masteryLog).find((e) => e.sessionId === s.id);
            return (
              <div key={s.id} className="list-item">
                <span className="dot" style={{ background: subjectColor(data, s.subjectId) }} />
                <div className="grow">
                  <div className="truncate">{subjectName(data, s.subjectId)}{s.topicId && ` · ${topicName(data, s.topicId)}`}</div>
                  <div className="small muted truncate">
                    {niceDate(s.date)}
                    {test && ` · test ${Math.round(testPercent(test))}%`}
                    {rating && ` · mastery ${rating.value}${rating.source === "test" ? " (auto)" : ""}`}
                    {s.note && ` · ${s.note}`}
                  </div>
                </div>
                <span>{formatHours(s.minutes / 60)}</span>
                <button className="btn ghost small danger" aria-label="Delete session" onClick={() => remove(s.id)}>✕</button>
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
    </div>
  );
}

/** All test results (read-only). New tests are entered in a study session. */
function TestResults() {
  const { data, update } = useStore();
  const all = [...data.tests].reverse().sort((a, b) => b.date.localeCompare(a.date)); // newest first

  return (
    <Panel title="Test results">
      <p className="small muted" style={{ marginTop: 0 }}>
        New test results are entered with a study session. Tests from a session are deleted by deleting that session.
      </p>
      <div className="list">
        {all.length === 0 && <div className="empty">No results yet.</div>}
        {all.map((t) => {
          const pct = Math.round(testPercent(t));
          const session = data.sessions.find((s) => s.id === t.sessionId);
          return (
            <div key={t.id} className="list-item">
              <span className="dot" style={{ background: subjectColor(data, t.subjectId) }} />
              <div className="grow">
                <div className="truncate">{subjectName(data, t.subjectId)}{t.topicId && ` · ${topicName(data, t.topicId)}`}</div>
                <div className="small muted">
                  {niceDate(t.date)} · {session ? `${session.minutes} min session` : `${t.title} (older entry, counts as 60 min)`}
                </div>
              </div>
              <span className={`pill ${pct >= 80 ? "good" : pct >= 60 ? "warn" : "bad"}`}>{pct}%</span>
              {/* Older, separately entered tests can still be deleted here. */}
              {!t.sessionId && (
                <button className="btn ghost small danger" aria-label="Delete test"
                  onClick={() => confirm("Delete this test result?") && update((d) => { d.tests = d.tests.filter((x) => x.id !== t.id); })}>✕</button>
              )}
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

/** Read-only overview of every topic's current level and where it came from. */
function MasteryOverview() {
  const { data } = useStore();
  const [trackId, setTrackId] = useState(data.tracks[0]?.id ?? "");

  return (
    <Panel title="Topic mastery">
      <p className="small muted" style={{ marginTop: 0 }}>
        Levels are set by your study sessions: automatically from tests, or by you when there was no test.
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
            {activeTopics(data, s.id).map((t) => {
              const last = [...t.masteryLog].sort((a, b) => a.date.localeCompare(b.date)).pop();
              const source = !last ? "not rated" : last.source === "test" ? "from tests" : last.source === "manual" ? "your rating" : "older rating";
              return (
                <div key={t.id} className="list-item" style={{ padding: "6px 0" }}>
                  <div className="grow">
                    <div className="truncate">{t.name}</div>
                    <div className="small muted">{source}{last && ` · ${niceDate(last.date)}`}</div>
                  </div>
                  <div className="mastery" aria-label={`${t.name}: mastery ${t.mastery} of 5`}>
                    {[1, 2, 3, 4, 5].map((v) => (
                      <span key={v} className={`mastery-dot ${t.mastery >= v ? "on" : ""}`} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </Panel>
  );
}
