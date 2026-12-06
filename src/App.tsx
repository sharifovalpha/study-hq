import { useEffect, useState } from "react";
import { Icon } from "./components/ui";
import TalkPopup from "./components/TalkPopup";
import TimerBadge from "./components/TimerBadge";
import { useStore } from "./store/StoreContext";
import Home from "./views/Home";
import Library from "./views/Library";
import Plan from "./views/Plan";
import Log from "./views/Log";
import Stats from "./views/Stats";
import PlayerCard from "./views/PlayerCard";
import Rivals from "./views/Rivals";
import Settings from "./views/Settings";

const PAGES = [
  { id: "home", label: "Home", view: Home },
  { id: "library", label: "Library", view: Library },
  { id: "plan", label: "Plan", view: Plan },
  { id: "log", label: "Log", view: Log },
  { id: "stats", label: "Stats", view: Stats },
  { id: "card", label: "Card", view: PlayerCard },
  { id: "rivals", label: "Rivals", view: Rivals },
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
  const { status, backend } = useStore();

  useEffect(() => {
    const onHash = () => setPage(readHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const go = (id: PageId) => {
    window.location.hash = id;
    window.scrollTo(0, 0);
  };

  const View = PAGES.find((p) => p.id === page)!.view;

  return (
    <div className="shell">
      <nav className="nav">
        <div className="brand">
          <img src="icon.svg" alt="" /> Study HQ
        </div>
        {PAGES.map((p) => (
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
        <View go={go} />
      </main>
      {/* A rival's trash talk when you open the app (switch off in Settings). */}
      <TalkPopup onOpenRivals={() => go("rivals")} />
      {/* Small live timer on every page except Log (which shows the big one). */}
      <TimerBadge hidden={page === "log"} onOpen={() => go("log")} />
    </div>
  );
}
