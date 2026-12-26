import { lazy, Suspense, useEffect, useState } from "react";
import { Icon } from "./components/ui";
import TalkPopup from "./components/TalkPopup";
import TimerBadge from "./components/TimerBadge";
import ThemeLayer from "./components/ThemeLayer";
import { ensureDailyAiTalk } from "./lib/ai";
import { today } from "./lib/dates";
import { useStore } from "./store/StoreContext";
import { rivalsOn } from "./lib/rivals";
import Home from "./views/Home";
import Library from "./views/Library";
import Plan from "./views/Plan";
import Log from "./views/Log";
import Stats from "./views/Stats";
import PlayerCard from "./views/PlayerCard";
import Rivals from "./views/Rivals";
import Settings from "./views/Settings";

// The Lab (and its 3D library) is only downloaded when you open it.
const Lab = lazy(() => import("./views/Lab"));

const PAGES = [
  { id: "home", label: "Home", view: Home },
  { id: "library", label: "Library", view: Library },
  { id: "plan", label: "Plan", view: Plan },
  { id: "log", label: "Log", view: Log },
  { id: "stats", label: "Stats", view: Stats },
  { id: "card", label: "Card", view: PlayerCard },
  { id: "rivals", label: "Rivals", view: Rivals },
  { id: "lab", label: "Lab", view: Lab },
  { id: "settings", label: "Settings", view: Settings }
] as const;

export type PageId = (typeof PAGES)[number]["id"];

/** The current page is kept in the URL (#plan, #rivals…) so refresh keeps your place. */
function readHash(): PageId {
  const h = window.location.hash.slice(1);
  return (PAGES.find((p) => p.id === h)?.id ?? "home") as PageId;
}

export default function App() {
  const [page, setPage] = useState<PageId>(readHash);
  const { status, backend, data, update } = useStore();

  // Once a day, AI rivals write their own trash-talk lines (one request for all
  // that are missing one). It waits until you've stopped changing things for a
  // few seconds, so switching AI on and typing a persona doesn't fire early.
  useEffect(() => {
    if (!rivalsOn(data)) return; // no rivals, no AI trash talk
    const timer = window.setTimeout(() => {
      ensureDailyAiTalk(data, (lines) => update((d) => { d.aiTalk = { date: today(), lines: { ...(d.aiTalk?.date === today() ? d.aiTalk.lines : {}), ...lines } }; }));
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [data, update]);

  useEffect(() => {
    const onHash = () => setPage(readHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const go = (id: PageId) => {
    window.location.hash = id;
    window.scrollTo(0, 0);
  };

  // With rivals switched off, the Rivals page is hidden (Home is shown instead).
  const pages = PAGES.filter((p) => p.id !== "rivals" || rivalsOn(data));
  const View = (pages.find((p) => p.id === page) ?? pages[0]).view;

  return (
    <>
    {/* Your look from Settings → Appearance, and the background behind everything. */}
    <ThemeLayer />
    <div className="shell">
      <nav className="nav">
        <div className="brand">
          <img src="icon.svg" alt="" /> Study HQ
        </div>
        {pages.map((p) => (
          <button key={p.id} className={page === p.id ? "active" : ""} onClick={() => go(p.id)}>
            <Icon name={p.id} />
            {p.label}
          </button>
        ))}
        <div className="spacer" />
        <div className="save-state" style={{ color: status === "offline" ? "var(--warn)" : undefined }}>
          {status === "saving" ? "Saving…" : status === "offline" ? "Offline · will sync when back online" : `Saved · ${backend.name}`}
        </div>
      </nav>
      <main>
        <Suspense fallback={<p className="muted">Loading…</p>}>
          <View go={go} />
        </Suspense>
      </main>
      {/* A rival's trash talk when you open the app (switch off in Settings). */}
      {rivalsOn(data) && <TalkPopup onOpenRivals={() => go("rivals")} />}
      {/* Small live timer on every page except Log (which shows the big one). */}
      <TimerBadge hidden={page === "log"} onOpen={() => go("log")} />
    </div>
    </>
  );
}
