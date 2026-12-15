// ---------------------------------------------------------------------------
// TalkPopup: when you open the app, a random rival pops up with today's trash
// talk in a small bubble. It disappears after about 8 seconds; tap it to go
// to the Rivals page, or ✕ to close it.
//
// "Opening the app" also includes coming back to it after 10+ minutes away
// (e.g. unlocking your phone), because an installed app often stays loaded
// in the background. Switch it off in Settings → Your rivals.
// ---------------------------------------------------------------------------

import { useCallback, useEffect, useRef, useState } from "react";
import { useStore } from "../store/StoreContext";
import RivalAvatar from "./RivalAvatar";
import { personColor, personName } from "../lib/rivals";
import { dailyTalk, type Talk } from "../lib/trashTalk";
import { aiLineFor } from "../lib/ai";

const SHOW_FOR_MS = 8000;
const AWAY_COUNTS_AS_NEW_OPEN_MS = 10 * 60 * 1000;
const LAST_KEY = "study-hq-last-popup-rival";

export default function TalkPopup({ onOpenRivals }: { onOpenRivals: () => void }) {
  const { data } = useStore();
  const [talk, setTalk] = useState<Talk | null>(null);
  const hideTimer = useRef<number | undefined>(undefined);
  const hiddenAt = useRef<number | null>(null);
  const dataRef = useRef(data);
  dataRef.current = data;

  const show = useCallback(() => {
    const d = dataRef.current;
    if (d.settings.popups === false) return;
    const talks = dailyTalk(d);
    if (talks.length === 0) return;
    // A random rival – but not the same one as last time, if possible.
    let last: string | null = null;
    try {
      last = sessionStorage.getItem(LAST_KEY);
    } catch {
      // storage blocked: fine, just pick at random
    }
    const options = talks.length > 1 ? talks.filter((t) => t.id !== last) : talks;
    const chosen = options[Math.floor(Math.random() * options.length)];
    // Use the rival's AI-written line for today when there is one.
    const pick = { ...chosen, text: aiLineFor(d, chosen.id) ?? chosen.text };
    try {
      sessionStorage.setItem(LAST_KEY, pick.id);
    } catch {
      // ignore
    }
    setTalk(pick);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setTalk(null), SHOW_FOR_MS);
  }, []);

  useEffect(() => {
    // 1. Shortly after the app opens.
    const first = window.setTimeout(show, 1500);
    // 2. When you come back after being away for a while.
    const onVisibility = () => {
      if (document.visibilityState === "hidden") hiddenAt.current = Date.now();
      else if (hiddenAt.current && Date.now() - hiddenAt.current > AWAY_COUNTS_AS_NEW_OPEN_MS) window.setTimeout(show, 800);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearTimeout(first);
      window.clearTimeout(hideTimer.current);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [show]);

  if (!talk) return null;
  return (
    <div className="talk-popup" role="status" aria-live="polite">
      <button className="talk-popup-body" onClick={() => { setTalk(null); onOpenRivals(); }}>
        <RivalAvatar id={talk.id} size={44} />
        <span className="bubble">
          <b style={{ color: personColor(talk.id) }}>{personName(data, talk.id)}</b>
          {talk.text}
        </span>
      </button>
      <button className="btn ghost small talk-popup-close" aria-label="Close" onClick={() => setTalk(null)}>✕</button>
    </div>
  );
}
