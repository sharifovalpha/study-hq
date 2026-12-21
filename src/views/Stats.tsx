// Stats: how your time and results are trending.

import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useStore } from "../store/StoreContext";
import { PageHead, Panel, ProgressBar } from "../components/ui";
import { MasteryOverview, TestResults } from "../components/History";
import { addDays, monthEnd, monthKey, monthStart, niceDate, today } from "../lib/dates";
import { formatHours, hoursBetween, streak, weeklyHoursByTrack } from "../lib/stats";
import { expectedDays, isActiveOn } from "../lib/subjects";

const tooltipStyle = { background: "var(--panel)", border: "1px solid var(--line)", borderRadius: 10 };

export default function Stats() {
  const { data } = useStore();
  const [history, setHistory] = useState<"tests" | "mastery">("tests");
  const weekly = useMemo(() => weeklyHoursByTrack(data, 8), [data]);
  const m = monthKey(today());

  const last7 = hoursBetween(data, addDays(today(), -6), today());
  const thisMonth = hoursBetween(data, monthStart(m), monthEnd(m));
  const due = data.deadlines.filter((d) => d.dueDate < today() || d.doneAt);
  const onTime = due.filter((d) => d.doneAt && d.doneAt <= d.dueDate).length;

  // Test % over time, one line per subject that has tests.
  const testSubjects = data.subjects.filter((s) => data.tests.some((t) => t.subjectId === s.id));
  const testRows = useMemo(() => {
    const sorted = [...data.tests].sort((a, b) => a.date.localeCompare(b.date));
    return sorted.map((t) => ({ date: t.date, [t.subjectId]: Math.round((t.score / t.maxScore) * 100) }));
  }, [data.tests]);
  const colorOf = (subjectId: string) =>
    data.tracks.find((t) => t.id === data.subjects.find((s) => s.id === subjectId)?.trackId)?.color ?? "#64748b";
  // Each subject gets its own line colour, so subjects in the same track can be told apart.
  const LINE_COLORS = ["#38bdf8", "#f472b6", "#facc15", "#34d399", "#a78bfa", "#fb923c", "#f87171", "#2dd4bf"];
  const lineColor = (subjectId: string) => LINE_COLORS[Math.max(0, testSubjects.findIndex((s) => s.id === subjectId)) % LINE_COLORS.length];

  // Hours per subject this month vs target. The target only counts the days
  // the subject was in progress (completed subjects stop counting).
  const bySubject = data.subjects
    .map((s) => ({
      s,
      hours: hoursBetween(data, monthStart(m), today(), s.id),
      target: (s.weeklyTargetHours * expectedDays(data, s, monthStart(m), today())) / 7,
      completed: !isActiveOn(data, s)
    }))
    .filter((x) => x.target > 0 || x.hours > 0);

  return (
    <>
      <PageHead title="Stats" subtitle="Your development, in numbers" />
      <div className="grid three" style={{ marginBottom: 16 }}>
        <Panel><div className="stat"><div className="value">{formatHours(last7)}</div><div className="label">Last 7 days</div></div></Panel>
        <Panel><div className="stat"><div className="value">{formatHours(thisMonth)}</div><div className="label">This month</div></div></Panel>
        <Panel><div className="stat"><div className="value">{streak(data)} 🔥</div><div className="label">Day streak</div></div></Panel>
        <Panel><div className="stat"><div className="value">{due.length ? `${Math.round((onTime / due.length) * 100)}%` : "–"}</div><div className="label">Deadlines on time ({onTime}/{due.length})</div></div></Panel>
      </div>

      <div className="stack" style={{ gap: 16 }}>
        <Panel title="Hours per week, by track">
          <div style={{ width: "100%", height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={weekly} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="week" tickFormatter={(w) => niceDate(String(w))} stroke="var(--muted)" fontSize={12} />
                <YAxis stroke="var(--muted)" fontSize={12} />
                <Tooltip contentStyle={tooltipStyle} labelFormatter={(w) => `Week of ${niceDate(String(w))}`} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {data.tracks.map((t) => <Bar key={t.id} dataKey={t.name} stackId="a" fill={t.color} />)}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <div className="grid two">
          <Panel title="This month vs target">
            {bySubject.map(({ s, hours, target, completed }) => (
              <div key={s.id} style={{ marginBottom: 10 }}>
                <div className="row between small"><span>{s.name}{completed && <span className="pill good" style={{ marginLeft: 6 }}>✓ completed</span>}</span><span className="muted">{formatHours(hours)} / {formatHours(target)}</span></div>
                <ProgressBar value={target ? hours / target : 1} color={colorOf(s.id)} />
              </div>
            ))}
          </Panel>
          <Panel title="Test results over time">
            {testRows.length === 0 ? (
              <div className="empty">Log test results to see your trend.</div>
            ) : (
              <div style={{ width: "100%", height: 240 }}>
                <ResponsiveContainer>
                  <LineChart data={testRows} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" />
                    <XAxis dataKey="date" tickFormatter={niceDate} stroke="var(--muted)" fontSize={12} />
                    <YAxis domain={[0, 100]} stroke="var(--muted)" fontSize={12} />
                    <Tooltip contentStyle={tooltipStyle} labelFormatter={(d) => niceDate(String(d))}
                      formatter={(v: number, name: string) => [`${v}%`, name]} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    {testSubjects.map((s) => (
                      <Line key={s.id} dataKey={s.id} name={s.name} stroke={lineColor(s.id)} fill={lineColor(s.id)} connectNulls dot isAnimationActive={false} />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </Panel>
        </div>
      </div>

      {/* History: every test result, and each topic's current level. */}
      <div className="tabs" style={{ marginTop: 16 }}>
        <button className={history === "tests" ? "active" : ""} onClick={() => setHistory("tests")}>Test results</button>
        <button className={history === "mastery" ? "active" : ""} onClick={() => setHistory("mastery")}>Topic mastery</button>
      </div>
      {history === "tests" ? <TestResults /> : <MasteryOverview />}
    </>
  );
}