// ---------------------------------------------------------------------------
// Chat with one rival (AI). Your messages and their replies are saved with
// your data (the most recent 40 per rival), so the chat is there on both
// devices. Each reply uses one of today's AI replies (see the counter).
// ---------------------------------------------------------------------------

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useStore } from "../store/StoreContext";
import RivalAvatar from "./RivalAvatar";
import { personColor, personName, type RivalId } from "../lib/rivals";
import { askRival, failureText } from "../lib/ai";
import { today } from "../lib/dates";

const KEEP = 40;

export default function RivalChat({ id, onClose }: { id: RivalId; onClose: () => void }) {
  const { data, update } = useStore();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [remaining, setRemaining] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const messages = data.aiChats?.[id] ?? [];
  const name = personName(data, id);

  // Keep the newest message in view.
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages.length, busy]);

  // Close with Escape.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const add = (role: "user" | "assistant", body: string) =>
    update((d) => {
      d.aiChats ??= {};
      d.aiChats[id] = [...(d.aiChats[id] ?? []), { role, text: body, date: today() }].slice(-KEEP);
    });

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const message = text.trim();
    if (!message || busy) return;
    // The conversation so far (before this message) gives the rival context.
    const history = messages.slice(-10).map((m) => ({ role: m.role, text: m.text }));
    add("user", message);
    setText("");
    setNotice("");
    setBusy(true);
    const result = await askRival(data, id, message, history);
    setBusy(false);
    if (result.ok) {
      add("assistant", result.text);
      if (typeof result.remaining === "number") setRemaining(result.remaining);
    } else {
      setNotice(failureText(result.reason));
    }
  };

  return (
    <div className="viewer chat" role="dialog" aria-label={`Chat with ${name}`}>
      <div className="viewer-bar">
        <RivalAvatar id={id} size={34} />
        <strong className="grow truncate" style={{ color: personColor(id) }}>{name}</strong>
        {remaining !== null && <span className="small muted">{remaining} AI replies left today</span>}
        <button className="btn" onClick={onClose}>✕ Close</button>
      </div>
      <div className="chat-list" ref={listRef}>
        {messages.length === 0 && (
          <div className="empty">
            Ask {name} anything: a concept you're stuck on, how to plan revision, or just talk trash about the race.
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`talk ${m.role === "user" ? "mine" : ""}`}>
            {m.role === "assistant" && <RivalAvatar id={id} size={30} />}
            <div className="bubble chat-bubble">{m.text}</div>
            {m.role === "user" && <RivalAvatar id="you" size={30} />}
          </div>
        ))}
        {busy && (
          <div className="talk">
            <RivalAvatar id={id} size={30} />
            <div className="bubble chat-bubble muted">{name} is typing…</div>
          </div>
        )}
        {notice && <div className="small" style={{ color: "var(--warn)", padding: "6px 0" }}>{notice}</div>}
      </div>
      <form className="chat-input" onSubmit={send}>
        <textarea
          rows={2}
          maxLength={800}
          value={text}
          placeholder={`Message ${name}…`}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(e); } }}
        />
        <button className="btn primary" disabled={busy || !text.trim()}>Send</button>
      </form>
    </div>
  );
}
