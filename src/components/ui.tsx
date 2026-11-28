// Small reusable pieces used across screens.

import type { ReactNode } from "react";
import { useStore } from "../store/StoreContext";

export function PageHead({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children && <div className="row">{children}</div>}
    </div>
  );
}

export function Panel({ title, action, children }: { title?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="panel">
      {(title || action) && (
        <div className="panel-head">
          {title && <h2>{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function ProgressBar({ value, color }: { value: number; color?: string }) {
  return (
    <div className="bar">
      <div style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, background: color }} />
    </div>
  );
}

/** A dropdown of all subjects, grouped by track. */
export function SubjectSelect({
  value,
  onChange,
  allowNone,
  noneLabel = "General"
}: {
  value: string;
  onChange: (id: string) => void;
  allowNone?: boolean;
  noneLabel?: string;
}) {
  const { data } = useStore();
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      {allowNone && <option value="">{noneLabel}</option>}
      {data.tracks.map((track) => (
        <optgroup key={track.id} label={track.name}>
          {data.subjects
            .filter((s) => s.trackId === track.id)
            .map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
        </optgroup>
      ))}
    </select>
  );
}

/** A dropdown of topics within one subject. */
export function TopicSelect({ subjectId, value, onChange }: { subjectId: string; value: string; onChange: (id: string) => void }) {
  const { data } = useStore();
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Whole subject</option>
      {data.topics
        .filter((t) => t.subjectId === subjectId)
        .map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
          </option>
        ))}
    </select>
  );
}

export function Delta({ now, before }: { now: number | null; before: number | null }) {
  if (now === null || before === null) return null;
  const d = now - before;
  if (d === 0) return <span className="delta">±0</span>;
  return <span className={`delta ${d > 0 ? "up" : "down"}`}>{d > 0 ? `▲${d}` : `▼${-d}`}</span>;
}

// Simple line icons (drawn with SVG paths) for the navigation.
const ICONS: Record<string, string> = {
  home: "M3 11l9-8 9 8M5 10v10h14V10",
  library: "M4 4h4v16H4zM10 4h4v16h-4zM16 5l4 1-3 14-4-1z",
  plan: "M4 5h16v15H4zM4 9h16M9 3v4M15 3v4",
  log: "M12 5v14M5 12h14",
  stats: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  card: "M6 3h12v14l-6 4-6-4z",
  rivals: "M4 20l4-8 4 4 4-10 4 6",
  settings: "M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"
};

export function Icon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d={ICONS[name]} />
    </svg>
  );
}
