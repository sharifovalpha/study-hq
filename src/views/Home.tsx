// Home: a one-glance summary of today.

import { useMemo } from "react";
import { useStore } from "../store/StoreContext";
import { PageHead, Panel, ProgressBar } from "../components/ui";
import { daysBetween, monthKey, niceDate, today, weekdayIndex } from "../lib/dates";
import { formatHours, goalPace, goalProgress, hoursOn, streak, subjectColor, subjectName } from "../lib/stats";
import { scoreMonth } from "../lib/scoring";
import { personName, personStats, raceTable, rivalsOn } from "../lib/rivals";
import RivalAvatar from "../components/RivalAvatar";
import TodayPlan from "../components/TodayPlan";

export default function Home({ go }: { go: (page: any) => void }) {
  const { data } = useStore();
  const t = today();
  const studied = hoursOn(data, t);
  const free = data.settings.availability[weekdayIndex(t)];
  const card = useMemo(() => scoreMonth(data, monthKey(t)), [data, t]);
  // Your place among the rivals: total hours over the last 7 days (today so far).
  const ranked = useMemo(() => personStats(data, raceTable(data, 7)), [data]);
  const place = ranked.findIndex((r) => r.id === "you");
  const ahead = place > 0 ? ranked[place - 1] : null;

  const upcoming = data.deadlines.filter((d) => !d.doneAt).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 5);
  const behindGoals = data.goals.filter((g) => goalPace(data, g) === "behind");

  const greeting = new Date().getHours() < 12 ? "Good morning" : new Date().getHours() < 18 ? "Good afternoon" : "Good evening";

  return (
    <>
      <PageHead title={`${greeting}${data.settings.playerName !== "Me" ? `, ${data.settings.playerName}` : ""}`} subtitle={new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}>
        <button className="btn primary" onClick={() => go("log")}>+ Log study</button>
      </PageHead>

      {/* New account: a short guide until the first subject exists. */}
      {data.subjects.length === 0 ? <div style={{ marginBottom: 16 }}><GettingStarted go={go} /></div> : <TodayPlan go={go} />}

      <div className="grid three" style={{ marginBottom: 16 }}>
        <Panel>
          <div className="stat">
            <div className="value">{formatHours(studied)} <span className="muted small">/ {free} h free</span></div>
            <div className="label">Studied today</div>
          </div>
          <div style={{ marginTop: 10 }}><ProgressBar value={free ? studied / free : studied > 0 ? 1 : 0} /></div>
        </Panel>
        <Panel>
          <div className="stat" onClick={() => go("card")} style={{ cursor: "pointer" }}>
            <div className="value">{card.overall ?? "–"}</div>
            <div className="label">Overall rating this month →</div>
          </div>
        </Panel>
        {rivalsOn(data) && <Panel>
          <div className="stat" onClick={() => go("rivals")} style={{ cursor: "pointer" }}>
            <div className="value">#{place + 1} <span className="muted small">of {ranked.length}</span></div>
            <div className="label">
              {ahead ? (
                <span className="row" style={{ gap: 6, flexWrap: "nowrap" }}>
                  <RivalAvatar id={ahead.id} size={22} />
                  {`${personName(data, ahead.id)} is ${(ahead.total - ranked[place].total).toFixed(1)} h ahead this week →`}
                </span>
              ) : "You lead every rival this week →"}
            </div>
          </div>
        </Panel>}
        <Panel>
          <div className="stat"><div className="value">{streak(data)} 🔥</div><div className="label">Day streak</div></div>
        </Panel>
      </div>

      <div className="grid two">
        <Panel title="Next deadlines" action={<button className="btn ghost small" onClick={() => go("plan")}>All →</button>}>
          <div className="list">
            {upcoming.length === 0 && <div className="empty">No deadlines. Add them in Plan.</div>}
            {upcoming.map((d) => {
              const left = daysBetween(t, d.dueDate);
              return (
                <div key={d.id} className="list-item">
                  <span className="dot" style={{ background: subjectColor(data, d.subjectId) }} />
                  <div className="grow">
                    <div className="truncate">{d.title}</div>
                    <div className="small muted">{subjectName(data, d.subjectId)}</div>
                  </div>
                  <span className={`pill ${left < 0 ? "bad" : left <= 2 ? "warn" : ""}`}>
                    {left < 0 ? `${-left}d overdue` : left === 0 ? "today" : niceDate(d.dueDate)}
                  </span>
                </div>
              );
            })}
          </div>
        </Panel>
        <Panel title="Goals" action={<button className="btn ghost small" onClick={() => go("plan")}>All →</button>}>
          {data.goals.length === 0 && <div className="empty">No goals yet. Set one in Plan.</div>}
          {behindGoals.length > 0 && <p className="small" style={{ color: "var(--warn)", marginTop: 0 }}>{behindGoals.length} goal{behindGoals.length > 1 ? "s" : ""} behind pace.</p>}
          {data.goals.slice(0, 5).map((g) => {
            const p = goalProgress(data, g);
            return (
              <div key={g.id} style={{ marginBottom: 12 }}>
                <div className="row between small"><span className="truncate">{g.title}</span><span className="muted">{p.label}</span></div>
                <ProgressBar value={p.progress} color={subjectColor(data, g.subjectId)} />
              </div>
            );
          })}
        </Panel>
      </div>
    </>
  );
}

/** First steps for a brand-new (empty) account. */
function GettingStarted({ go }: { go: (page: any) => void }) {
  const { data } = useStore();
  const steps = [
    { done: data.tracks.length > 0, text: "Add a track: a big area of your life, e.g. University or Coding. Give it a weight (how much it counts).", page: "settings", button: "Settings" },
    { done: data.subjects.length > 0, text: "Add subjects to each track, with weekly target hours, e.g. Calculus, 5 h/week. Topics are optional labels.", page: "settings", button: "Settings" },
    { done: false, text: "Set your free study hours for each weekday, and add deadlines and goals if you have any.", page: "plan", button: "Plan" },
    { done: false, text: "Study with the timer, then log the session (timed minutes count fully).", page: "log", button: "Log" }
  ];
  return (
    <Panel title="Getting started">
      <p className="small muted" style={{ marginTop: 0 }}>
        Welcome to Study HQ! Everything starts at zero and is private to your account. Four quick steps:
      </p>
      <ol style={{ paddingLeft: 20, margin: 0 }}>
        {steps.map((s, i) => (
          <li key={i} style={{ marginBottom: 10 }}>
            <div className="row between" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}>
              <span style={{ opacity: s.done ? 0.6 : 1 }}>{s.done ? "✓ " : ""}{s.text}</span>
              <button className="btn small" onClick={() => go(s.page)}>{s.button} →</button>
            </div>
          </li>
        ))}
      </ol>
      <p className="small muted" style={{ marginBottom: 0 }}>
        Once you have a subject, this box turns into "What to do now" and your daily plan.
      </p>
    </Panel>
  );
}

