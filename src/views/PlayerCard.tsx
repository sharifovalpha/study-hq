// Player card: a monthly rating, Overall → Track → Subject → Topic.
// The current month updates live; past months are frozen by their dates.

import { useMemo, useState } from "react";
import { useStore } from "../store/StoreContext";
import { Delta, PageHead, Panel } from "../components/ui";
import { monthKey, monthLabel, prevMonth, today } from "../lib/dates";
import { PART_LABELS, PARTS, scoreMonth, weightsFor, type Part } from "../lib/scoring";
import { formatHours } from "../lib/stats";

function tier(r: number | null) {
  if (r === null) return "bronze";
  if (r >= 85) return "elite";
  if (r >= 70) return "";
  if (r >= 50) return "silver";
  return "bronze";
}

const PART_NAMES: Record<Part, string> = {
  results: "Results – test %, longer sessions count more",
  mastery: "Mastery – average topic level (set by tests when you have them)",
  consistency: "Consistency – hours vs weekly target",
  deadlines: "Deadlines – finished on time",
  goals: "Goals – progress vs where you should be by now"
};

export default function PlayerCard() {
  const { data } = useStore();
  const current = monthKey(today());

  // Every month from when you started until now.
  const months = useMemo(() => {
    const list: string[] = [];
    let m = current;
    const first = monthKey(data.settings.startDate);
    while (m >= first && list.length < 36) {
      list.push(m);
      m = prevMonth(m);
    }
    return list;
  }, [current, data.settings.startDate]);

  const [month, setMonth] = useState(current);
  const [open, setOpen] = useState<string | null>(null);
  const card = useMemo(() => scoreMonth(data, month), [data, month]);
  const before = useMemo(() => scoreMonth(data, prevMonth(month)), [data, month]);
  const hasBefore = prevMonth(month) >= monthKey(data.settings.startDate);

  const trackName = (id: string) => data.tracks.find((t) => t.id === id)?.name ?? "";
  const beforeTrack = (id: string) => (hasBefore ? before.tracks.find((t) => t.trackId === id)?.rating ?? null : null);
  const beforeSubject = (id: string) =>
    hasBefore ? before.tracks.flatMap((t) => t.subjects).find((s) => s.subject.id === id)?.rating ?? null : null;

  return (
    <>
      <PageHead title="Player card" subtitle={month === current ? "Live: updates as you log this month" : "Final card for this month"}>
        <select value={month} onChange={(e) => setMonth(e.target.value)}>
          {months.map((m) => (
            <option key={m} value={m}>{monthLabel(m)}{m === current ? " (live)" : ""}</option>
          ))}
        </select>
      </PageHead>

      <div className="card-wrap">
        <div>
          <div className={`player-card ${tier(card.overall)}`}>
            <div className="pc-top">
              <div>
                <div className="pc-overall">{card.overall ?? "–"}</div>
                <div className="pc-pos">STU</div>
                {hasBefore && <Delta now={card.overall} before={before.overall} />}
              </div>
              <div className="pc-month">{monthLabel(month).toUpperCase()}<br />{formatHours(card.totalHours)}</div>
            </div>
            <div className="pc-name">{data.settings.playerName}</div>
            <div className="pc-attrs">
              {PARTS.map((p) => (
                <div key={p}><span>{card.parts[p] ?? "–"}</span><span>{PART_LABELS[p]}</span></div>
              ))}
            </div>
            <div className="pc-tracks">
              {card.tracks.map((t) => (
                <div key={t.trackId}><span>{trackName(t.trackId)}</span><span>{t.rating ?? "–"}</span></div>
              ))}
            </div>
          </div>
          <p className="small muted">
            Card colour: bronze &lt;50 · silver 50–69 · gold 70–84 · elite 85+.
          </p>
        </div>

        <div className="stack" style={{ gap: 16 }}>
          <Panel title="Breakdown">
            {card.tracks.map((t) => {
              const track = data.tracks.find((x) => x.id === t.trackId)!;
              return (
                <div key={t.trackId} style={{ marginBottom: 14 }}>
                  <div className="row between" style={{ borderBottom: "1px solid var(--line)", paddingBottom: 6 }}>
                    <div className="row" style={{ gap: 8 }}><span className="dot" style={{ background: track.color }} /><h3>{track.name}</h3></div>
                    <div className="row" style={{ gap: 8 }}><Delta now={t.rating} before={beforeTrack(t.trackId)} /><span className="rating">{t.rating ?? "–"}</span></div>
                  </div>
                  {t.subjects.map((s) => (
                    <div key={s.subject.id}>
                      <div className="subject-row" onClick={() => setOpen(open === s.subject.id ? null : s.subject.id)}>
                        <span className="muted small">{open === s.subject.id ? "▾" : "▸"}</span>
                        <div className="grow">{s.subject.name}</div>
                        <span className="small muted">{formatHours(s.hours)}</span>
                        <Delta now={s.rating} before={beforeSubject(s.subject.id)} />
                        <span className="rating">{s.rating ?? "–"}</span>
                      </div>
                      {open === s.subject.id && (
                        <div style={{ paddingBottom: 8 }}>
                          <div className="topic-row" style={{ flexWrap: "wrap", gap: 14 }}>
                            {PARTS.map((p) => (
                              <span key={p}>{PART_LABELS[p]} <b style={{ color: "var(--text)" }}>{s.parts[p] === null ? "–" : Math.round(s.parts[p]!)}</b></span>
                            ))}
                          </div>
                          {s.topics.map((tp) => (
                            <div key={tp.topic.id} className="topic-row">
                              <span className="grow">{tp.topic.name}</span>
                              <span className="rating">{tp.rating ?? "–"}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              );
            })}
          </Panel>
          <Panel title="How the rating works">
            <div className="small muted stack" style={{ gap: 4 }}>
              {PARTS.filter((p) => weightsFor(month)[p] > 0).map((p) => (
                <div key={p}><b style={{ color: "var(--text)" }}>{PART_LABELS[p]}</b> {PART_NAMES[p]} ({Math.round(weightsFor(month)[p] * 100)}%)</div>
              ))}
              {card.rules === "v1" && (
                <div style={{ marginTop: 6 }}>This month is scored with the original rules (before December 2026), so it never changes.</div>
              )}
              <div style={{ marginTop: 6 }}>
                Parts with no data that month are skipped, not counted as zero. Subjects combine into tracks by weekly target hours;
                tracks combine into Overall by track weight (University counts most). Change weights in Settings.
              </div>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
