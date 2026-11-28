// Rivals: race against simulated versions of yourself.

import { useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useStore } from "../store/StoreContext";
import { PageHead, Panel } from "../components/ui";
import { RIVALS, rivalActivity, simulateRace, type RivalId } from "../lib/rivals";
import { addDays, niceDate, today } from "../lib/dates";
import { hoursOn } from "../lib/stats";

const HORIZONS = [
  { days: 30, label: "1 month" },
  { days: 90, label: "3 months" },
  { days: 365, label: "1 year" }
];

export default function Rivals() {
  const { data } = useStore();
  const [horizon, setHorizon] = useState(90);
  const race = useMemo(() => simulateRace(data, horizon), [data, horizon]);
  const [hidden, setHidden] = useState<Set<RivalId>>(new Set());

  const now = race.rows[race.todayIndex];
  const end = race.rows[race.rows.length - 1];

  // Today's leaderboard.
  const standings = RIVALS.filter((r) => r.id !== "trend")
    .map((r) => ({ ...r, skill: (now as unknown as Record<string, number>)[r.id] ?? 0 }))
    .sort((a, b) => b.skill - a.skill);
  const myPlace = standings.findIndex((s) => s.id === "you") + 1;

  // Where everyone ends up at the horizon.
  const future = RIVALS.filter((r) => r.id !== "you")
    .map((r) => ({ ...r, skill: (end as unknown as Record<string, number>)[r.id] ?? 0 }))
    .sort((a, b) => b.skill - a.skill);

  const yesterday = addDays(today(), -1);
  const feed = rivalActivity(data, yesterday);
  const myYesterday = hoursOn(data, yesterday);

  const chartData = race.rows.filter((_, i) => i % Math.max(1, Math.floor(race.rows.length / 120)) === 0 || i === race.todayIndex);
  const trendInfo = RIVALS.find((r) => r.id === "trend")!;
  const trendEnd = end.trend ?? 0;
  const perfectEnd = end.perfect;

  const toggle = (id: RivalId) =>
    setHidden((h) => {
      const n = new Set(h);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });

  return (
    <>
      <PageHead title="Rivals" subtitle="Versions of you, racing in real time. They never take a day off unless their personality says so.">
        <div className="tabs" style={{ margin: 0 }}>
          {HORIZONS.map((h) => (
            <button key={h.days} className={horizon === h.days ? "active" : ""} onClick={() => setHorizon(h.days)}>{h.label}</button>
          ))}
        </div>
      </PageHead>

      <div className="grid three" style={{ marginBottom: 16 }}>
        <Panel><div className="stat"><div className="value">#{myPlace} <span className="muted small">of {standings.length}</span></div><div className="label">Your place today</div></div></Panel>
        <Panel><div className="stat"><div className="value">{Math.round(race.recentEffort * 100)}%</div><div className="label">Your effort, last 30 days (of free hours used)</div></div></Panel>
        <Panel><div className="stat"><div className="value" style={{ color: trendInfo.color }}>{race.recentDays < 3 ? "…" : Math.round(trendEnd)}</div><div className="label">{race.recentDays < 3 ? `Trend You needs 3 days of data (has ${race.recentDays})` : `Trend You in ${HORIZONS.find((h) => h.days === horizon)?.label} (Perfect You: ${Math.round(perfectEnd)})`}</div></div></Panel>
      </div>

      <Panel title="The race">
        <div className="row" style={{ marginBottom: 10, gap: 6 }}>
          {RIVALS.map((r) => (
            <button key={r.id} className="btn small" onClick={() => toggle(r.id)} style={{ opacity: hidden.has(r.id) ? 0.4 : 1 }}>
              <span className="dot" style={{ background: r.color }} />{r.name}
            </button>
          ))}
        </div>
        <div style={{ width: "100%", height: 320 }}>
          <ResponsiveContainer>
            <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid stroke="#26324d" strokeDasharray="3 3" />
              <XAxis dataKey="date" tickFormatter={niceDate} stroke="#8b96ad" fontSize={12} minTickGap={40} />
              <YAxis domain={[0, 100]} stroke="#8b96ad" fontSize={12} />
              <Tooltip
                labelFormatter={(d) => niceDate(String(d))}
                formatter={(v: number, name: string) => [Math.round(v * 10) / 10, RIVALS.find((r) => r.id === name)?.name ?? name]}
                contentStyle={{ background: "#131c31", border: "1px solid #26324d" }}
              />
              <ReferenceLine x={race.rows[race.todayIndex].date} stroke="#8b96ad" strokeDasharray="4 4" label={{ value: "today", fill: "#8b96ad", fontSize: 12, position: "insideTopLeft" }} />
              {RIVALS.filter((r) => !hidden.has(r.id)).map((r) => (
                <Line key={r.id} dataKey={r.id} stroke={r.color} dot={false} isAnimationActive={false}
                  strokeWidth={r.id === "you" ? 3 : r.id === "trend" ? 2.5 : 1.5}
                  strokeDasharray={r.id === "trend" ? "6 4" : undefined} connectNulls />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
        <p className="small muted" style={{ marginBottom: 0 }}>
          Skill (0–100) grows with study and slows as you get better; everyone forgets a little every day.
          Rest days (0 free hours in your Plan) count for everyone. Rivals do their day's work first thing in the morning, so you start each day catching up. The dashed blue line continues your last 30 days.
        </p>
      </Panel>

      <div className="grid two" style={{ marginTop: 16 }}>
        <Panel title="Leaderboard today">
          {standings.map((s, i) => (
            <div key={s.id} className={`leader ${s.id === "you" ? "me" : ""}`}>
              <span className="place">{i + 1}</span>
              <span className="dot" style={{ background: s.color }} />
              <div className="grow">
                <div>{s.name}</div>
                <div className="small muted">{s.description}</div>
              </div>
              <span className="rating">{s.skill.toFixed(1)}</span>
            </div>
          ))}
        </Panel>
        <div className="stack" style={{ gap: 16 }}>
          <Panel title={`Yesterday (${niceDate(yesterday)})`}>
            {yesterday < data.settings.startDate ? <div className="empty">The race started today. Come back tomorrow to see who did what.</div> : <>
            <div className="leader me">
              <span className="dot" style={{ background: "#f8fafc" }} />
              <div className="grow">You</div>
              <span>{myYesterday.toFixed(1)} h</span>
            </div>
            {feed.map((f) => {
              const r = RIVALS.find((x) => x.id === f.id)!;
              return (
                <div key={f.id} className="leader">
                  <span className="dot" style={{ background: r.color }} />
                  <div className="grow">{r.name}</div>
                  <span className={f.hours > myYesterday ? "" : "muted"}>{f.hours === 0 ? "skipped" : `${f.hours} h`}</span>
                </div>
              );
            })}</>}
          </Panel>
          <Panel title={`In ${HORIZONS.find((h) => h.days === horizon)?.label}`}>
            {future.map((f, i) => (
              <div key={f.id} className={`leader ${f.id === "trend" ? "me" : ""}`}>
                <span className="place">{i + 1}</span>
                <span className="dot" style={{ background: f.color }} />
                <div className="grow">{f.name}</div>
                <span className="rating">{f.skill.toFixed(1)}</span>
              </div>
            ))}
          </Panel>
        </div>
      </div>
    </>
  );
}
