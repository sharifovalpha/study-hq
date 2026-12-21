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
import { MASTERY_LEVELS, MASTERY_MAX, SESSION_SIZES, sizeLevel, type SessionSize } from "../lib/mastery";
import { daysBetween, niceDate, today } from "../lib/dates";
import { LATE_AFTER_DAYS, UNVERIFIED_CREDIT, checkLimits, isLate, timedMinutes } from "../lib/integrity";
import { formatHours, subjectColor, subjectName } from "../lib/stats";
import { activeTopics, findTopic, topicName } from "../lib/topics";
import {
  deleteSession, logSession, percentToMastery, testBasedMastery, testPercent, validateSession, TESTS_FOR_MASTERY
} from "../lib/sessions";

const MASTERY_HELP = MASTERY_LEVELS; // what each level 0–10 means

export default function Log() {
  return (
    <>
      <PageHead title="Log" subtitle="Record what you actually did. Honest data = honest scores." />
      {/* Test results and topic mastery history live on the Stats page. */}
      <Sessions />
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
  // Minutes measured by the timer (null = typed in). Timed minutes count fully, typed-in ones 75%.
  const [timerMinutes, setTimerMinutes] = useState<number | null>(null);
  // How much material this session covered (bigger = more mastery points).
  const [size, setSize] = useState<SessionSize>("medium");

  // "Log 47 min" on the timer: fill in the minutes and date, then let you add the rest.
  const logFromTimer = (mins: number, startedOn: string) => {
    setMinutes(mins);
    setDate(startedOn);
    setFromTimer(true);
    setTimerMinutes(mins);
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
    const input = { subjectId, topicText, date, minutes, note, testPercent: percent, manualMastery, size, timedMinutes: timerMinutes ?? undefined };
    const error = validateSession(input) ?? checkLimits(data, input);
    if (error) return alert(error);
    // Saves the session, its test (if any) and its mastery rating together.
    update((d) => { logSession(d, input); });
    const level = preview ? preview.level : manualMastery;
    setSaved(`Saved · mastery ${level}/${MASTERY_MAX}${preview ? " (from tests)" : ""}`);
    setNote("");
    setTestText("");
    setManualMastery(null);
    setFromTimer(false);
    setTimerMinutes(null);
    setSize("medium");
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
          <label className="field">Size of material finished
            <select value={size} onChange={(e) => setSize(e.target.value as SessionSize)}
              title="How much content you FINISHED this session (not how long it took). Bigger = more mastery points.">
              {SESSION_SIZES.map((z) => (
                <option key={z.id} value={z.id}>{z.level} · {z.example} (×{z.multiplier})</option>
              ))}
            </select>
          </label>
          <label className="field">Date <input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} /></label>
          <label className="field">Minutes <input type="number" min={1} step={1} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} /></label>
          <div className="small" style={{ flexBasis: "100%", color: timerMinutes ? "var(--good)" : "var(--muted)" }}>
            {timerMinutes
              ? <>✓ {timerMinutes} min measured by the timer: counts fully{minutes > timerMinutes && <> (the extra {minutes - timerMinutes} min typed in count {UNVERIFIED_CREDIT * 100}%)</>}.</>
              : <>Typed-in time counts {UNVERIFIED_CREDIT * 100}% on your card and in the race. Use the timer above to count fully.</>}
            {daysBetween(date, today()) > LATE_AFTER_DAYS && (
              <div style={{ color: "var(--warn)" }}>This is more than {LATE_AFTER_DAYS} days ago: it will be marked as a late log on your card.</div>
            )}
          </div>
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
                    Mastery → <b>{preview.level}/{MASTERY_MAX}</b> ({MASTERY_HELP[preview.level]}), set automatically from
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
                  {Array.from({ length: MASTERY_MAX + 1 }, (_, v) => v).map((v) => (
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
          your % rounded to the nearest 10 (85% → 9, 72% → 7). Size = how much content you
          finished (1 = a short test … 5 = several chapters), not how long it took. Each size up earns 2× the points.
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
                    {rating?.size && rating.size !== "medium" && ` · size ${sizeLevel(rating.size)}`}
                    {s.loggedOn && (timedMinutes(s) >= s.minutes ? " · ✓ timed" : timedMinutes(s) > 0 ? " · partly timed" : " · typed")}
                    {isLate(s) && " · late"}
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
