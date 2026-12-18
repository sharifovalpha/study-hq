// History views shown on the Stats page: every test result you've logged,
// and each topic's current mastery level. (New tests and ratings are entered
// with a study session on the Log page.)

import { useState } from "react";
import { useStore } from "../store/StoreContext";
import { Panel } from "./ui";
import { niceDate } from "../lib/dates";
import { subjectColor, subjectName } from "../lib/stats";
import { activeTopics, topicName } from "../lib/topics";
import { testPercent } from "../lib/sessions";
import { MASTERY_LEVELS, MASTERY_MAX } from "../lib/mastery";

const MASTERY_HELP = MASTERY_LEVELS; // what each level 0–10 means

/** All test results (read-only). New tests are entered in a study session. */
export function TestResults() {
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
export function MasteryOverview() {
  const { data } = useStore();
  const [trackId, setTrackId] = useState(data.tracks[0]?.id ?? "");

  return (
    <Panel title="Topic mastery">
      <p className="small muted" style={{ marginTop: 0 }}>
        Levels are set by your study sessions: automatically from tests, or by you when there was no test.
        {MASTERY_HELP.map((label, level) => `${level} ${label}`).join(" · ")}.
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
                  <div className="mastery" aria-label={`${t.name}: mastery ${t.mastery} of ${MASTERY_MAX}`}>
                    {Array.from({ length: MASTERY_MAX }, (_, i) => i + 1).map((v) => (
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
