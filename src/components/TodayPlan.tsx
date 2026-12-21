// TodayPlan: "What to do now" + today's plan, at the top of Home.
// The suggestions come from a formula (lib/nextUp.ts), instantly and for free.
// You stay in charge: add your own picks (they go first), skip a subject for
// today, or change how much time you have today.

import { useState, type FormEvent } from "react";
import { useStore } from "../store/StoreContext";
import { useTimer } from "../store/TimerContext";
import { Panel, SubjectSelect } from "./ui";
import { activeSubjects } from "../lib/subjects";
import { formatHours, subjectColor, subjectName } from "../lib/stats";
import { topicName } from "../lib/topics";
import { BLOCK_MINUTES, BREAK_MINUTES, choicesFor, planDay, updateChoices } from "../lib/nextUp";

export default function TodayPlan({ go }: { go: (page: any) => void }) {
  const { data, update } = useStore();
  const { timer, start } = useTimer();
  const plan = planDay(data);
  const choices = choicesFor(data);
  const [pickSubject, setPickSubject] = useState(activeSubjects(data)[0]?.id ?? "");
  const [pickMinutes, setPickMinutes] = useState(BLOCK_MINUTES);
  const [editingTime, setEditingTime] = useState(false);
  const [hoursText, setHoursText] = useState("");

  const now = plan.blocks[0];
  // Time is used up? Still show the most needed subject as an optional extra.
  const extra = !now ? plan.needs[0] : undefined;

  const label = (subjectId: string, topicId?: string) =>
    `${subjectName(data, subjectId)}${topicId ? ` · ${topicName(data, topicId)}` : ""}`;

  const startTimer = (minutes: number) => {
    start("countdown", minutes);
    go("log"); // the timer lives on the Log page; log the session there when you finish
  };

  const skip = (subjectId: string) =>
    update((d) => updateChoices(d, (c) => {
      if (!c.skips.includes(subjectId)) c.skips.push(subjectId);
      c.picks = c.picks.filter((p) => p.subjectId !== subjectId);
    }));

  const addPick = (e: FormEvent) => {
    e.preventDefault();
    if (!pickSubject || !(pickMinutes > 0)) return;
    update((d) => updateChoices(d, (c) => {
      c.picks = [...c.picks.filter((p) => p.subjectId !== pickSubject), { subjectId: pickSubject, minutes: pickMinutes }];
      c.skips = c.skips.filter((id) => id !== pickSubject);
    }));
  };

  const saveTime = (e: FormEvent) => {
    e.preventDefault();
    const h = Number(hoursText);
    if (hoursText.trim() === "" || !(h >= 0) || h > 24) return alert("Enter your study time for today in hours (0–24).");
    update((d) => updateChoices(d, (c) => { c.minutes = Math.round(h * 60); }));
    setEditingTime(false);
  };

  return (
    <div className="grid two" style={{ marginBottom: 16 }}>
      <Panel title="What to do now">
        {now ? (
          <>
            <div className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
              <span className="dot" style={{ background: subjectColor(data, now.subjectId) }} />
              <b style={{ fontSize: "1.1rem" }}>{label(now.subjectId, now.topicId)}</b>
            </div>
            <div className="muted" style={{ margin: "4px 0 8px" }}>{now.minutes} min</div>
            <ul className="small" style={{ margin: "0 0 12px", paddingLeft: 18 }}>
              {now.reasons.map((r) => <li key={r}>{r}</li>)}
            </ul>
            <div className="row" style={{ gap: 8 }}>
              <button className="btn primary" disabled={!!timer} title={timer ? "A timer is already running" : undefined}
                onClick={() => startTimer(now.minutes)}>▶ Start {now.minutes} min timer</button>
              <button className="btn small ghost" onClick={() => skip(now.subjectId)}>Skip today</button>
            </div>
          </>
        ) : (
          <>
            <p style={{ marginTop: 0 }}>
              {plan.freeMinutes === 0 ? "No study time planned for today. Rest day! 😌" : "You've used today's study time. Nice work! 🎉"}
            </p>
            {extra && (
              <p className="small muted" style={{ marginBottom: 0 }}>
                Want more? Most needed: <b>{label(extra.subjectId, extra.topicId)}</b> ({extra.reasons[0]}).
              </p>
            )}
          </>
        )}
      </Panel>

      <Panel title="Today's plan">
        <div className="small muted" style={{ marginBottom: 8 }}>
          {editingTime ? (
            <form className="row" style={{ gap: 6 }} onSubmit={saveTime}>
              Study time today
              <input type="number" min={0} max={24} step="any" value={hoursText} autoFocus style={{ width: 80 }}
                onChange={(e) => setHoursText(e.target.value)} aria-label="Study time today in hours" /> h
              <button className="btn small">Save</button>
              <button type="button" className="btn small ghost" onClick={() => setEditingTime(false)}>Cancel</button>
            </form>
          ) : (
            <>
              {formatHours(plan.studiedMinutes / 60)} studied of {formatHours(plan.freeMinutes / 60)}
              {plan.overridden ? " (changed for today)" : " (from Plan)"} ·{" "}
              <button className="btn small ghost" onClick={() => { setHoursText(String(plan.freeMinutes / 60)); setEditingTime(true); }}>
                Change for today
              </button>
              {plan.overridden && (
                <button className="btn small ghost" onClick={() => update((d) => updateChoices(d, (c) => { delete c.minutes; }))}>
                  Reset
                </button>
              )}
            </>
          )}
        </div>

        <div className="list">
          {plan.blocks.length === 0 && <div className="empty">Nothing left to plan for today.</div>}
          {plan.blocks.map((b, i) => (
            <div key={i} className="list-item">
              <span className="dot" style={{ background: subjectColor(data, b.subjectId) }} />
              <div className="grow">
                <div className="truncate">
                  {label(b.subjectId, b.topicId)} {b.kind === "pick" && <span className="pill">your pick</span>}
                </div>
                <div className="small muted truncate" title={b.reasons.join(" · ")}>{b.reasons.join(" · ")}</div>
              </div>
              <span>{b.minutes} min</span>
            </div>
          ))}
        </div>
        {plan.blocks.length > 1 && <p className="small muted">Take a {BREAK_MINUTES} min break between blocks.</p>}

        {/* Your own choices always beat the formula. */}
        <form className="row" style={{ gap: 6, marginTop: 10 }} onSubmit={addPick}>
          <span className="small">I want to study</span>
          <SubjectSelect value={pickSubject} onChange={setPickSubject} />
          <input type="number" min={1} step={1} value={pickMinutes} style={{ width: 80 }} aria-label="Minutes"
            onChange={(e) => setPickMinutes(Number(e.target.value))} />
          <span className="small">min</span>
          <button className="btn small">Add</button>
        </form>
        {(choices.picks.length > 0 || choices.skips.length > 0) && (
          <div className="row small" style={{ gap: 6, marginTop: 8 }}>
            {choices.picks.map((p) => (
              <span key={p.subjectId} className="pill">
                ★ {subjectName(data, p.subjectId)} {p.minutes} min{" "}
                <button className="btn ghost small" aria-label="Remove pick"
                  onClick={() => update((d) => updateChoices(d, (c) => { c.picks = c.picks.filter((x) => x.subjectId !== p.subjectId); }))}>✕</button>
              </span>
            ))}
            {choices.skips.map((id) => (
              <span key={id} className="pill">
                skipped: {subjectName(data, id)}{" "}
                <button className="btn ghost small" aria-label="Undo skip"
                  onClick={() => update((d) => updateChoices(d, (c) => { c.skips = c.skips.filter((x) => x !== id); }))}>↺</button>
              </span>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
