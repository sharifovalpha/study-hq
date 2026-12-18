// Plan: weekly free time, deadlines and goals – and a reality check of
// whether your free time is enough for what is due.

import { useState, type FormEvent } from "react";
import { useStore } from "../store/StoreContext";
import { PageHead, Panel, ProgressBar, SubjectSelect } from "../components/ui";
import { addDays, daysBetween, niceDate, today } from "../lib/dates";
import { availableHours, goalPace, goalProgress, subjectColor, subjectName } from "../lib/stats";
import { uid } from "../lib/id";
import { weeklyTargetOn } from "../lib/subjects";
import type { GoalMetric } from "../types";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function Plan() {
  return (
    <>
      <PageHead title="Plan" subtitle="Your free time, deadlines and goals" />
      <div className="stack" style={{ gap: 16 }}>
        <Availability />
        <Deadlines />
        <Goals />
      </div>
    </>
  );
}

function Availability() {
  const { data, update } = useStore();
  const week = data.settings.availability.reduce((a, b) => a + b, 0);
  // Only subjects still in progress have a weekly target.
  const targets = weeklyTargetOn(data, today());
  return (
    <Panel title="Weekly free study hours">
      <div className="grid" style={{ gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 8 }}>
        {DAYS.map((day, i) => (
          <label key={day} className="field" style={{ minWidth: 0 }}>
            {day}
            <input
              type="number" min={0} max={16} step={0.5}
              value={data.settings.availability[i]}
              onChange={(e) => update((d) => { d.settings.availability[i] = Math.max(0, Number(e.target.value) || 0); })}
            />
          </label>
        ))}
      </div>
      <p className="small muted" style={{ marginBottom: 0 }}>
        {week} h free per week · your subject targets add up to {targets} h.{" "}
        {targets > week ? <span style={{ color: "var(--warn)" }}>Targets exceed your free time: lower some targets in Settings.</span> : "Targets fit."}
      </p>
    </Panel>
  );
}

function Deadlines() {
  const { data, update } = useStore();
  const [title, setTitle] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [dueDate, setDueDate] = useState(addDays(today(), 7));
  const [hours, setHours] = useState(2);
  const [showDone, setShowDone] = useState(false);

  const add = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    update((d) => {
      d.deadlines.push({ id: uid(), title: title.trim(), subjectId: subjectId || undefined, dueDate, estimatedHours: hours });
    });
    setTitle("");
  };

  const open = data.deadlines.filter((d) => !d.doneAt).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const done = data.deadlines.filter((d) => d.doneAt).sort((a, b) => b.doneAt!.localeCompare(a.doneAt!));

  // Reality check: for each deadline, is free time until then ≥ work due by then?
  let cumulative = 0;
  const checks = new Map<string, boolean>();
  for (const d of open) {
    cumulative += d.estimatedHours;
    const free = d.dueDate < today() ? 0 : availableHours(data, today(), d.dueDate);
    checks.set(d.id, free >= cumulative);
  }

  return (
    <Panel title="Deadlines" action={<button className="btn ghost small" onClick={() => setShowDone((s) => !s)}>{showDone ? "Hide done" : `Done (${done.length})`}</button>}>
      <form className="form" onSubmit={add} style={{ marginBottom: 12 }}>
        <label className="field" style={{ flex: 2 }}>What's due
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Calculus problem sheet 6" />
        </label>
        <label className="field">Subject <SubjectSelect value={subjectId} onChange={setSubjectId} allowNone /></label>
        <label className="field">Due <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></label>
        <label className="field" style={{ maxWidth: 110 }}>Est. hours
          <input type="number" min={0.25} step="any" value={hours} onChange={(e) => setHours(Number(e.target.value))} />
        </label>
        <button className="btn primary">Add</button>
      </form>

      <div className="list">
        {open.length === 0 && <div className="empty">No open deadlines.</div>}
        {open.map((d) => {
          const left = daysBetween(today(), d.dueDate);
          const fits = checks.get(d.id);
          return (
            <div key={d.id} className="list-item">
              <input type="checkbox" onChange={() => update((x) => { x.deadlines.find((y) => y.id === d.id)!.doneAt = today(); })} />
              <span className="dot" style={{ background: subjectColor(data, d.subjectId) }} />
              <div className="grow">
                <div className="truncate">{d.title}</div>
                <div className="small muted">{subjectName(data, d.subjectId)} · {d.estimatedHours} h</div>
              </div>
              {!fits && left >= 0 && <span className="pill warn" title="Your free time until this date is less than the work due by then">tight</span>}
              <span className={`pill ${left < 0 ? "bad" : left <= 2 ? "warn" : ""}`}>
                {left < 0 ? `${-left}d overdue` : left === 0 ? "today" : `${niceDate(d.dueDate)} · ${left}d`}
              </span>
              <button className="btn ghost small danger" onClick={() => update((x) => { x.deadlines = x.deadlines.filter((y) => y.id !== d.id); })}>✕</button>
            </div>
          );
        })}
        {showDone && done.map((d) => (
          <div key={d.id} className="list-item muted">
            <input type="checkbox" checked onChange={() => update((x) => { delete x.deadlines.find((y) => y.id === d.id)!.doneAt; })} />
            <div className="grow" style={{ textDecoration: "line-through" }}>{d.title}</div>
            <span className={`pill ${d.doneAt! <= d.dueDate ? "good" : "bad"}`}>{d.doneAt! <= d.dueDate ? "on time" : "late"}</span>
          </div>
        ))}
      </div>
    </Panel>
  );
}

function Goals() {
  const { data, update } = useStore();
  const [title, setTitle] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [metric, setMetric] = useState<GoalMetric>("hours");
  const [target, setTarget] = useState(20);
  const [deadline, setDeadline] = useState(addDays(today(), 30));

  const add = (e: FormEvent) => {
    e.preventDefault();
    const fallback = metric === "hours" ? `${target} h of ${subjectName(data, subjectId)}` : metric === "score" ? `${target}% average in ${subjectName(data, subjectId)}` : `Mastery ${target}/10 in ${subjectName(data, subjectId)}`;
    update((d) => {
      d.goals.push({ id: uid(), title: title.trim() || fallback, subjectId: subjectId || undefined, metric, target, startDate: today(), deadline });
    });
    setTitle("");
  };

  const paceLabel = { done: ["Done", "good"], ahead: ["On track", "good"], behind: ["Behind", "warn"], missed: ["Missed", "bad"] } as const;

  return (
    <Panel title="Goals">
      <form className="form" onSubmit={add} style={{ marginBottom: 12 }}>
        <label className="field" style={{ flex: 2 }}>Goal (optional name)
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Get ahead in Linear Algebra" />
        </label>
        <label className="field">Subject <SubjectSelect value={subjectId} onChange={setSubjectId} allowNone noneLabel="All subjects" /></label>
        <label className="field">Measure
          <select value={metric} onChange={(e) => { const m = e.target.value as GoalMetric; setMetric(m); setTarget(m === "hours" ? 20 : m === "score" ? 90 : 8); }}>
            <option value="hours">Hours studied</option>
            <option value="score">Average test %</option>
            <option value="mastery">Avg topic mastery (0–10)</option>
          </select>
        </label>
        <label className="field" style={{ maxWidth: 100 }}>Target
          <input type="number" min={0} step="any" value={target} onChange={(e) => setTarget(Number(e.target.value))} />
        </label>
        <label className="field">By <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} /></label>
        <button className="btn primary">Add</button>
      </form>
      <div className="list">
        {data.goals.length === 0 && <div className="empty">No goals yet. Try "90% average in Calculus" by your next exam.</div>}
        {data.goals.map((g) => {
          const p = goalProgress(data, g);
          const pace = goalPace(data, g);
          return (
            <div key={g.id} className="list-item">
              <div className="grow stack" style={{ gap: 6 }}>
                <div className="row between">
                  <span className="truncate">{g.title}</span>
                  <span className={`pill ${paceLabel[pace][1]}`}>{paceLabel[pace][0]}</span>
                </div>
                <ProgressBar value={p.progress} color={subjectColor(data, g.subjectId)} />
                <div className="small muted">{p.label} · by {niceDate(g.deadline)}</div>
              </div>
              <button className="btn ghost small danger" onClick={() => update((x) => { x.goals = x.goals.filter((y) => y.id !== g.id); })}>✕</button>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
