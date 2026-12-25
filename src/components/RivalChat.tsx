// ---------------------------------------------------------------------------
// Chat with one rival (AI). Your messages and their replies are saved with
// your data (the most recent 40 per rival), so the chat is there on both
// devices. Each reply uses one of today's AI replies (see the counter).
//
// Pictures: add one with 📎 (or paste a screenshot with Ctrl+V). It's shrunk
// and sent with your message, and shown while the chat is open. It is NOT
// saved: after closing, the message shows "📷 picture" instead.
// ---------------------------------------------------------------------------

import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent } from "react";
import { useStore } from "../store/StoreContext";
import RivalAvatar from "./RivalAvatar";
import { personColor, personName, type RivalId } from "../lib/rivals";
import { askRival, failureText, prepareAiPicture, type AiPicture } from "../lib/ai";
import { uid } from "../lib/id";
import { today } from "../lib/dates";

const KEEP = 40;

export default function RivalChat({ id, onClose }: { id: RivalId; onClose: () => void }) {
  const { data, update } = useStore();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [remaining, setRemaining] = useState<number | null>(null);
  // The picture waiting to be sent, and pictures sent while this chat is open (key → preview).
  const [pending, setPending] = useState<{ picture: AiPicture; preview: string } | null>(null);
  const [shown, setShown] = useState<Record<string, string>>({});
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

  const add = (role: "user" | "assistant", body: string, pictureKey?: string) =>
    update((d) => {
      d.aiChats ??= {};
      d.aiChats[id] = [...(d.aiChats[id] ?? []), { role, text: body, date: today(), ...(pictureKey ? { pictureKey } : {}) }].slice(-KEEP);
    });

  // Turn a chosen or pasted image into a picture waiting to be sent.
  const attach = async (file: Blob | null | undefined) => {
    if (!file || !file.type.startsWith("image/")) return setNotice("Please choose an image (a photo or screenshot).");
    try {
      setPending(await prepareAiPicture(file));
      setNotice("");
    } catch {
      setNotice("Could not read that image. Try another one.");
    }
  };

  // Ctrl+V with a screenshot in the clipboard attaches it (text pastes as normal).
  const onPaste = (e: ClipboardEvent) => {
    const item = [...e.clipboardData.items].find((i) => i.type.startsWith("image/"));
    if (!item) return;
    e.preventDefault();
    attach(item.getAsFile());
  };

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const message = text.trim();
    if ((!message && !pending) || busy) return;
    // The conversation so far (before this message) gives the rival context.
    // Earlier pictures aren't resent: the rival only sees that one was there.
    const history = messages.slice(-10).map((m) => ({ role: m.role, text: m.pictureKey ? `[sent a picture] ${m.text}` : m.text }));
    const picture = pending;
    const pictureKey = picture ? uid() : undefined;
    if (picture && pictureKey) setShown((s) => ({ ...s, [pictureKey]: picture.preview }));
    add("user", message, pictureKey);
    setText("");
    setPending(null);
    setNotice("");
    setBusy(true);
    const result = await askRival(data, id, message, history, picture?.picture);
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
            Stuck on a question? Send a screenshot or photo with 📎 (or paste it with Ctrl+V).
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`talk ${m.role === "user" ? "mine" : ""}`}>
            {m.role === "assistant" && <RivalAvatar id={id} size={30} />}
            <div className="bubble chat-bubble">
              {m.pictureKey && (shown[m.pictureKey]
                ? <img className="chat-picture" src={shown[m.pictureKey]} alt="Picture you sent" />
                : <div className="small muted">📷 picture</div>)}
              {m.text}
            </div>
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
      {pending && (
        <div className="chat-pending">
          <img src={pending.preview} alt="Picture to send" />
          <span className="small muted grow">Picture ready: add a question or just press Send.</span>
          <button type="button" className="btn ghost small" aria-label="Remove picture" onClick={() => setPending(null)}>✕</button>
        </div>
      )}
      <form className="chat-input" onSubmit={send}>
        <label className="btn" title="Add a picture (or paste a screenshot with Ctrl+V)" aria-label="Add a picture" style={{ cursor: "pointer" }}>
          📎
          <input type="file" accept="image/*" hidden disabled={busy}
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; attach(f); }} />
        </label>
        <textarea
          rows={2}
          maxLength={800}
          value={text}
          placeholder={`Message ${name}…`}
          onChange={(e) => setText(e.target.value)}
          onPaste={onPaste}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(e); } }}
        />
        <button className="btn primary" disabled={busy || (!text.trim() && !pending)}>Send</button>
      </form>
    </div>
  );
}
