// Player card: a monthly rating, Overall → Track → Subject → Topic.
// The current month updates live; past months are frozen by their dates.
// You can also view your rivals' cards (see lib/rivalCards.ts for how they're scored).

import { useMemo, useState } from "react";
import { useStore } from "../store/StoreContext";
import { Delta, PageHead, Panel } from "../components/ui";
import { monthEnd, monthKey, monthLabel, monthStart, niceDate, prevMonth, today } from "../lib/dates";
import { UNVERIFIED_CREDIT, integrityReport } from "../lib/integrity";
import { PART_LABELS, PARTS, scoreMonth, weightsFor, type Part } from "../lib/scoring";
import { formatHours } from "../lib/stats";
import RivalAvatar from "../components/RivalAvatar";
import { PEOPLE, personName, rivalsOn, type PersonId } from "../lib/rivals";
import { scoreRivalMonth } from "../lib/rivalCards";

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
  consistency: "Consistency – all your hours vs all your weekly targets (extra hours anywhere count)",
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
  // Whose card is shown: "you" or one of the rivals.
  const [chosen, setPerson] = useState<PersonId>("you");
  // With rivals switched off, only your own card exists.
  const withRivals = rivalsOn(data);
  const person: PersonId = withRivals ? chosen : "you";
  const card = useMemo(() => scoreMonth(data, month), [data, month]);
  const before = useMemo(() => scoreMonth(data, prevMonth(month)), [data, month]);
  const hasBefore = prevMonth(month) >= monthKey(data.settings.startDate);

  // A rival's card (and last month's, for the ▲/▼ arrow).
  const rivalCard = useMemo(() => (person === "you" ? null : scoreRivalMonth(data, person, month)), [data, person, month]);
  const rivalBefore = useMemo(
    () => (person === "you" ? null : scoreRivalMonth(data, person, prevMonth(month))),
    [data, person, month]
  );

  // Everyone's overall rating this month, best first.
  const ratings = useMemo(
    () =>
      PEOPLE.map((p) => ({ p, overall: p === "you" ? card.overall : scoreRivalMonth(data, p, month).overall }))
        .sort((a, b) => (b.overall ?? -1) - (a.overall ?? -1)),
    [data, month, card.overall]
  );

  // What the card front shows, for whoever is selected.
  const shown =
    person === "you"
      ? { overall: card.overall, parts: card.parts, hours: card.totalHours, prev: before.overall, name: data.settings.playerName }
      : { overall: rivalCard!.overall, parts: rivalCard!.parts, hours: rivalCard!.totalHours, prev: rivalBefore!.overall, name: personName(data, person) };
  // On your own card, show your player card name (not your race name).
  const selectorName = (p: PersonId) => (p === "you" ? "You" : personName(data, p));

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

      {/* Whose card to show (only when rivals are on) */}
      {withRivals && <div className="tabs">
        {PEOPLE.map((p) => (
          <button key={p} className={person === p ? "active" : ""} onClick={() => setPerson(p)}>
            <span className="row" style={{ gap: 6, flexWrap: "nowrap" }}><RivalAvatar id={p} size={20} />{selectorName(p)}</span>
          </button>
        ))}
      </div>}

      <div className="card-wrap">
        <div>
          <div className={`player-card ${tier(shown.overall)}`}>
            <div className="pc-top">
              <div>
                <div className="pc-overall">{shown.overall ?? "–"}</div>
                <div className="pc-pos">{person === "you" ? "STU" : "RIV"}</div>
                {hasBefore && <Delta now={shown.overall} before={shown.prev} />}
              </div>
              {/* The photo you uploaded in Settings → Your rivals (initials until then). */}
              <div className="pc-photo"><RivalAvatar id={person} size={92} /></div>
              <div className="pc-month">{monthLabel(month).toUpperCase()}<br />{formatHours(shown.hours)}</div>
            </div>
            <div className="pc-name">{shown.name}</div>
            <div className="pc-attrs">
              {PARTS.map((p) => (
                <div key={p}><span>{shown.parts[p] ?? "–"}</span><span>{PART_LABELS[p]}</span></div>
              ))}
            </div>
            {person === "you" && (
              <div className="pc-tracks">
                {card.tracks.map((t) => (
                  <div key={t.trackId}><span>{trackName(t.trackId)}</span><span>{t.rating ?? "–"}</span></div>
                ))}
              </div>
            )}
          </div>
          <p className="small muted">
            Card colour: bronze &lt;50 · silver 50–69 · gold 70–84 · elite 85+.
          </p>
          {person === "you" && <HonestyCheck month={month} />}
        </div>

        <div className="stack" style={{ gap: 16 }}>
          {withRivals && <Panel title={`Ratings: ${monthLabel(month)}`}>
            {ratings.map((r, i) => (
              <div key={r.p} className={`leader ${r.p === person ? "me" : ""}`} style={{ cursor: "pointer" }} onClick={() => setPerson(r.p)}>
                <span className="place">{i + 1}</span>
                <RivalAvatar id={r.p} size={28} />
                <div className="grow">{selectorName(r.p)}</div>
                <span className="rating">{r.overall ?? "–"}</span>
              </div>
            ))}
          </Panel>}
          {person !== "you" ? (
            <Panel title={`About ${personName(data, person)}'s card`}>
              <div className="small muted stack" style={{ gap: 6 }}>
                <div><b style={{ color: "var(--text)" }}>CON</b> is real: their study hours against your weekly subject targets, measured exactly like yours.</div>
                <div>
                  <b style={{ color: "var(--text)" }}>RES, MAS, DDL{shown.parts.goals !== null || month >= "2026-12" ? ", GOL" : ""}</b> are simulated from how
                  hard they worked this month, with their own strong and weak spots and some month-to-month luck.
                </div>
                <div>Rivals don't study real subjects, so their card has no subject breakdown. Only past months and this month exist: no predictions.</div>
              </div>
            </Panel>
          ) : (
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
          )}
          {person === "you" && (
          <Panel title="How the rating works">
            <div className="small muted stack" style={{ gap: 4 }}>
              {PARTS.filter((p) => weightsFor(month)[p] > 0).map((p) => (
                <div key={p}><b style={{ color: "var(--text)" }}>{PART_LABELS[p]}</b> {PART_NAMES[p]} ({Math.round(weightsFor(month)[p] * 100)}%)</div>
              ))}
              {card.rules === "v1" && (
                <div style={{ marginTop: 6 }}>This month is scored with the original rules (before December 2026), so it never changes.</div>
              )}
              {card.rules === "v1" ? (
                <div style={{ marginTop: 6 }}>
                  Parts with no data that month are skipped, not counted as zero. Subjects combine into tracks by weekly target hours;
                  tracks combine into Overall by track weight (University counts most).
                </div>
              ) : (
                <div style={{ marginTop: 6 }}>
                  Overall comes straight from these five marks about all your study. Consistency is 70% your total hours vs your
                  total weekly targets (so a big week in one subject covers another, up to 100%) and 30% each subject on its own,
                  so a neglected subject still shows. Hours measured by the timer count fully; typed-in hours count 75%. Track weights decide how much each track's tests, topics and hours count.
                  Marks with no data are skipped, not counted as zero. Subject and track scores in the breakdown are for insight
                  and aren't averaged into Overall. Change track weights and weekly targets (0 = not started yet) in Settings.
                </div>
              )}
            </div>
          </Panel>
          )}
        </div>
      </div>
    </>
  );
}

/**
 * Honesty check under your card: how much of this month's study was measured
 * by the timer, plus warnings. It doesn't change the rating by itself (typed-in
 * time already counts 75%); it makes cheating visible. See lib/integrity.ts.
 */
function HonestyCheck({ month }: { month: string }) {
  const { data } = useStore();
  const r = useMemo(() => integrityReport(data, monthStart(month), monthEnd(month)), [data, month]);
  if (r.sessions === 0) return null; // nothing logged with honesty checks this month (e.g. older months)
  const pct = r.timedPercent ?? 0;
  const colour = pct >= 80 ? "var(--good)" : pct >= 50 ? "var(--warn)" : "var(--bad)";
  const warnings: string[] = [];
  if (r.late) warnings.push(`${r.late} late log${r.late > 1 ? "s" : ""} (more than 2 days after)`);
  if (r.bigClaims) warnings.push(`${r.bigClaims} size 4–5 session${r.bigClaims > 1 ? "s" : ""} without a test`);
  if (r.unusualDays.length) warnings.push(`Unusually long day${r.unusualDays.length > 1 ? "s" : ""}: ${r.unusualDays.map(niceDate).join(", ")}`);
  return (
    <div className="panel" style={{ marginTop: 12 }}>
      <div className="row between">
        <b>Honesty check</b>
        <span style={{ color: colour, fontWeight: 700 }}>{pct}% timed</span>
      </div>
      <div className="small muted" style={{ marginTop: 4 }}>
        {Math.round((r.timedMinutes / 60) * 10) / 10} of {Math.round((r.minutes / 60) * 10) / 10} h measured by the timer.
        Typed-in time counts {UNVERIFIED_CREDIT * 100}%.
      </div>
      {warnings.length > 0 ? (
        <ul className="small" style={{ margin: "8px 0 0", paddingLeft: 18, color: "var(--warn)" }}>
          {warnings.map((w) => <li key={w}>{w}</li>)}
        </ul>
      ) : (
        <div className="small" style={{ marginTop: 8, color: "var(--good)" }}>No warnings this month.</div>
      )}
    </div>
  );
}

