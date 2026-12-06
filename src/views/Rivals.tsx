// Rivals: race five unpredictable versions of yourself. Past and today only –
// no predictions of the future.

import { useEffect, useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useStore } from "../store/StoreContext";
import { PageHead, Panel } from "../components/ui";
import RivalAvatar, { initials, usePhotoUrls } from "../components/RivalAvatar";
import {
  PEOPLE, headToHead, personColor, personName, personStats, raceTable, type PersonId
} from "../lib/rivals";
import { dailyTalk } from "../lib/trashTalk";
import { niceDate, today, weekdayIndex } from "../lib/dates";
import { formatHours } from "../lib/stats";

const WINDOWS = [
  { days: 7, label: "7 days" },
  { days: 14, label: "14 days" },
  { days: 30, label: "30 days" }
];

export default function Rivals() {
  const { data } = useStore();
  const [days, setDays] = useState(7);
  const [hidden, setHidden] = useState<Set<PersonId>>(new Set());
  const photos = usePhotoUrls(); // for the photo markers at the end of each line

  // Re-draw every minute so rivals' "so far today" hours keep building up.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const table = useMemo(() => raceTable(data, days, now), [data, days, now]);
  const grid = useMemo(() => raceTable(data, 14, now), [data, now]);
  const stats = useMemo(() => personStats(data, table), [data, table]);
  const talk = useMemo(() => dailyTalk(data), [data]);

  const last = table.dates.length - 1;
  const todayFree = data.settings.availability[weekdayIndex(today())];

  // Line chart rows: a shared start line at 0 h, then one row per date with
  // each person's running total – so everyone starts the race together.
  const startRow: Record<string, string | number> = { date: "start" };
  for (const p of PEOPLE) startRow[p] = 0;
  const chartRows = [startRow, ...table.dates.map((date, i) => {
    const row: Record<string, string | number> = { date };
    for (const p of PEOPLE) row[p] = table.cumulative[p][i];
    return row;
  })];
  const lastRow = chartRows.length - 1;

  // End markers: if two people finish close together, shift the later ones
  // sideways so the markers don't sit on top of each other.
  const visible = PEOPLE.filter((p) => !hidden.has(p));
  const finals = visible.map((p) => ({ p, v: table.cumulative[p][last] ?? 0 })).sort((a, b) => b.v - a.v);
  const top = Math.max(1, ...finals.map((f) => f.v));
  const markerShift: Partial<Record<PersonId, number>> = {};
  let group = 0;
  finals.forEach((f, i) => {
    const closeToPrevious = i > 0 && finals[i - 1].v - f.v < top * 0.08;
    group = closeToPrevious ? group + 1 : 0;
    markerShift[f.p] = -group * 26; // step left: 0, −26, −52 px…
  });

  const toggle = (id: PersonId) =>
    setHidden((h) => {
      const n = new Set(h);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });

  const youTotal = stats.find((s) => s.id === "you")!.total;
  const maxTotal = Math.max(1, ...stats.map((s) => s.total));
  const todayMax = Math.max(todayFree, 0.5, ...PEOPLE.map((p) => table.daily[p][last] ?? 0));

  return (
    <>
      <PageHead title="Rivals" subtitle="Five versions of you. Nobody knows what they'll do next, not even you.">
        <div className="tabs" style={{ margin: 0 }}>
          {WINDOWS.map((w) => (
            <button key={w.days} className={days === w.days ? "active" : ""} onClick={() => setDays(w.days)}>{w.label}</button>
          ))}
        </div>
      </PageHead>

      <div className="grid two" style={{ marginBottom: 16 }}>
        {/* 1. Today, live */}
        <Panel title="Today so far">
          {PEOPLE.map((p) => {
            const h = table.daily[p][last] ?? 0;
            return (
              <div key={p} className="hbar">
                <RivalAvatar id={p} size={34} />
                <div className="grow">
                  <div className="small">{personName(data, p)}</div>
                  <div className="track"><div style={{ width: `${(h / todayMax) * 100}%`, background: personColor(p) }} /></div>
                </div>
                <span className="num">{formatHours(h)}</span>
              </div>
            );
          })}
          <p className="small muted" style={{ marginBottom: 0 }}>
            Your free time today: {todayFree} h. Rivals' hours build up through the day, each on their own schedule.
          </p>
        </Panel>

        {/* 2. Trash talk */}
        <Panel title="Today's trash talk">
          {talk.map((t) => (
            <div key={t.id} className="talk">
              <RivalAvatar id={t.id} size={34} />
              <div className="bubble">
                <b style={{ color: personColor(t.id) }}>{personName(data, t.id)}</b>
                {t.text}
              </div>
            </div>
          ))}
        </Panel>
      </div>

      {/* 3. The race: running totals */}
      <Panel title={`The race: total hours, last ${days} days`}>
        <div className="row" style={{ marginBottom: 10, gap: 6 }}>
          {PEOPLE.map((p) => (
            <button key={p} className="btn small" onClick={() => toggle(p)} style={{ opacity: hidden.has(p) ? 0.35 : 1 }}
              aria-pressed={!hidden.has(p)}>
              <RivalAvatar id={p} size={20} />{personName(data, p)}
            </button>
          ))}
        </div>
        <div style={{ width: "100%", height: 300 }}>
          <ResponsiveContainer>
            <LineChart data={chartRows} margin={{ top: 14, right: 38, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="#26324d" strokeDasharray="3 3" />
              <XAxis dataKey="date" tickFormatter={(d) => (d === "start" ? "Start" : niceDate(String(d)))} stroke="#8b96ad" fontSize={12} minTickGap={24} />
              <YAxis stroke="#8b96ad" fontSize={12} unit="h" />
              <Tooltip
                labelFormatter={(d) => (d === "start" ? "Start of window" : niceDate(String(d)) + (d === today() ? " (so far)" : ""))}
                formatter={(v: number, id: string) => [`${v} h`, personName(data, id as PersonId)]}
                itemSorter={(item) => -(item.value as number)}
                contentStyle={{ background: "#131c31", border: "1px solid #26324d", borderRadius: 10 }}
              />
              {PEOPLE.filter((p) => !hidden.has(p)).map((p) => (
                <Line key={p} dataKey={p} stroke={personColor(p)} isAnimationActive={false}
                  strokeWidth={p === "you" ? 4 : 2}
                  dot={false}
                  // A small labelled marker at the end of each line, so you can tell who is who.
                  label={(props: { index?: number; x?: number; y?: number }) =>
                    props.index === lastRow && props.x !== undefined && props.y !== undefined ? (
                      // A small round photo (or initials) in the person's colour at the end of the line.
                      <g key={p} transform={`translate(${markerShift[p] ?? 0}, 0)`} className="line-marker">
                        <clipPath id={`marker-clip-${p}`}>
                          <circle cx={props.x} cy={props.y} r={10} />
                        </clipPath>
                        <circle cx={props.x} cy={props.y} r={12} fill={personColor(p)} />
                        {photos[p] ? (
                          <image href={photos[p]!} x={props.x - 10} y={props.y - 10} width={20} height={20}
                            clipPath={`url(#marker-clip-${p})`} preserveAspectRatio="xMidYMid slice" />
                        ) : (
                          <>
                            <circle cx={props.x} cy={props.y} r={10} fill="#131c31" />
                            <text x={props.x} y={props.y} dy={3} textAnchor="middle" fontSize={8} fontWeight={700} fill={personColor(p)}>
                              {initials(personName(data, p))}
                            </text>
                          </>
                        )}
                      </g>
                    ) : <g key={`${p}-${props.index}`} />
                  }
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
        <p className="small muted" style={{ marginBottom: 0 }}>
          Each line is a running total: the steeper it climbs, the more that person studied. Tap a name to hide or show it.
        </p>
      </Panel>

      <div className="grid two" style={{ marginTop: 16 }}>
        {/* 4. Standings */}
        <Panel title={`Standings: last ${days} days`}>
          {stats.map((s, i) => (
            <div key={s.id} className="hbar">
              <span className="muted" style={{ width: 16 }}>{i + 1}</span>
              <RivalAvatar id={s.id} size={30} />
              <div className="grow">
                <div className="small">{personName(data, s.id)}</div>
                <div className="track"><div style={{ width: `${(s.total / maxTotal) * 100}%`, background: personColor(s.id) }} /></div>
              </div>
              <span className="num">
                {formatHours(s.total)}
                {s.id !== "you" && (
                  <div className="small muted" style={{ fontWeight: 400 }}>
                    {s.total > youTotal ? `+${(s.total - youTotal).toFixed(1)} h` : s.total < youTotal ? `−${(youTotal - s.total).toFixed(1)} h` : "tied"}
                  </div>
                )}
              </span>
            </div>
          ))}
        </Panel>

        {/* 5. Stats */}
        <Panel title="Stats">
          <div className="grid-scroll">
            <table className="stats-table">
              <thead>
                <tr><th>Who</th><th>Avg/day</th><th>Best day</th><th>Days off</th><th>You beat them</th></tr>
              </thead>
              <tbody>
                {stats.map((s) => {
                  const h2h = s.id === "you" ? null : headToHead(table, s.id);
                  return (
                    <tr key={s.id}>
                      <td><span className="row" style={{ gap: 6, flexWrap: "nowrap" }}><RivalAvatar id={s.id} size={22} />{personName(data, s.id)}</span></td>
                      <td>{s.average.toFixed(1)} h</td>
                      <td>{s.best.toFixed(1)} h</td>
                      <td>{s.daysOff}</td>
                      <td>{h2h ? `${h2h.wins} of ${h2h.days} days` : "–"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="small muted" style={{ marginBottom: 0 }}>
            "Days off" counts finished days with free time planned but nothing studied. Today isn't counted until it's over.
          </p>
        </Panel>
      </div>

      {/* 6. Last 14 days grid */}
      <div style={{ marginTop: 16 }}>
        <Panel title="Last 14 days, hour by hour">
          <div className="grid-scroll">
            <table className="heat">
              <thead>
                <tr>
                  <th />
                  {grid.dates.map((d) => (
                    <th key={d}>{d === today() ? "Today" : niceDate(d)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {PEOPLE.map((p) => {
                  const max = Math.max(1, ...PEOPLE.flatMap((q) => grid.daily[q]));
                  return (
                    <tr key={p}>
                      <th style={{ textAlign: "left" }}>
                        <span className="row" style={{ gap: 6, flexWrap: "nowrap" }}><RivalAvatar id={p} size={22} />{personName(data, p)}</span>
                      </th>
                      {grid.daily[p].map((h, i) => (
                        <td key={i} className="cell"
                          title={`${personName(data, p)} · ${niceDate(grid.dates[i])}: ${h} h`}
                          // Darker = more hours. The person's own colour, mixed with the background.
                          style={{ background: h === 0 ? "var(--bg)" : `color-mix(in srgb, ${personColor(p)} ${15 + Math.round((h / max) * 70)}%, var(--bg))` }}>
                          {h === 0 ? "–" : h.toFixed(1)}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </>
  );
}
