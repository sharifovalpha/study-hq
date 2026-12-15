// ---------------------------------------------------------------------------
// Your daily trash talk: once a day, pick one rival and write something.
// They answer straight away with a comeback based on how the race is going.
// You can edit or delete today's message until midnight; after that it's
// locked into your history. Saved and synced like everything else.
// ---------------------------------------------------------------------------

import { useMemo, useState } from "react";
import { useStore } from "../store/StoreContext";
import RivalAvatar from "./RivalAvatar";
import { RIVAL_IDS, personColor, personName, type RivalId } from "../lib/rivals";
import { comebacks } from "../lib/trashTalk";
import { aiComeback, aiEnabled, failureText } from "../lib/ai";
import { niceDate, today } from "../lib/dates";
import { uid } from "../lib/id";
import type { MyTalk } from "../types";

const MAX_LENGTH = 200;

/** Your message and the rival's reply, as two speech bubbles. */
function Exchange({ talk, reply }: { talk: MyTalk; reply?: string }) {
  const { data } = useStore();
  return (
    <div className="exchange">
      <div className="talk mine">
        <div className="bubble">
          <b style={{ color: personColor("you") }}>{personName(data, "you")} → {personName(data, talk.rivalId)}</b>
          {talk.text}
        </div>
        <RivalAvatar id="you" size={34} />
      </div>
      {reply && (
        <div className="talk">
          <RivalAvatar id={talk.rivalId} size={34} />
          <div className="bubble">
            <b style={{ color: personColor(talk.rivalId) }}>{personName(data, talk.rivalId)}</b>
            {reply}
          </div>
        </div>
      )}
    </div>
  );
}

export default function MyTrashTalk() {
  const { data, update } = useStore();
  const todays = (data.myTalk ?? []).find((t) => t.date === today());
  // Worked out only when your data changes (not on every redraw).
  const replies = useMemo(() => comebacks(data, todays ? [todays] : []), [data, todays]);

  const [target, setTarget] = useState<RivalId>("r1");
  const [text, setText] = useState("");
  const [editing, setEditing] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [aiNotice, setAiNotice] = useState("");

  const post = async () => {
    const message = text.trim();
    if (!message) return;
    // A brand-new message, or one now aimed at a different rival, gets a fresh reply.
    const needsReply = !todays || todays.rivalId !== target;
    update((d) => {
      d.myTalk ??= [];
      const existing = d.myTalk.find((t) => t.date === today());
      if (existing) {
        if (existing.rivalId !== target) delete existing.aiReply;
        existing.text = message; // editing today's message (the reply stays the same)
        existing.rivalId = target;
      } else {
        d.myTalk.push({ id: uid(), date: today(), rivalId: target, text: message });
      }
    });
    setText("");
    setEditing(false);
    setAiNotice("");

    // With AI on for this rival, they answer what you actually wrote.
    if (needsReply && aiEnabled(data, target)) {
      setWaiting(true);
      const result = await aiComeback(data, target, message);
      setWaiting(false);
      if (result.ok) {
        update((d) => {
          const t = (d.myTalk ?? []).find((x) => x.date === today());
          if (t && t.rivalId === target) t.aiReply = result.text;
        });
      } else {
        setAiNotice(`${failureText(result.reason)} (Showing a built-in comeback instead.)`);
      }
    }
  };

  const remove = () => {
    if (!confirm("Delete today's trash talk? You can write a new one today.")) return;
    update((d) => { d.myTalk = (d.myTalk ?? []).filter((t) => t.date !== today()); });
  };

  const startEdit = () => {
    if (!todays) return;
    setTarget(todays.rivalId);
    setText(todays.text);
    setEditing(true);
  };

  const showComposer = !todays || editing;

  return (
    <div className="my-talk">
      {showComposer ? (
        <div className="composer">
          <div className="small muted">{editing ? "Edit today's trash talk" : "Your trash talk for today (one per day)"}</div>
          <div className="row" style={{ gap: 6 }} role="radiogroup" aria-label="Rival to call out">
            {RIVAL_IDS.map((id) => (
              <button key={id} type="button" role="radio" aria-checked={target === id}
                className={`btn small ${target === id ? "primary" : ""}`} onClick={() => setTarget(id)}>
                <RivalAvatar id={id} size={18} />{personName(data, id)}
              </button>
            ))}
          </div>
          <textarea
            rows={2}
            maxLength={MAX_LENGTH}
            value={text}
            placeholder={`Say something to ${personName(data, target)}…`}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); post(); } }}
          />
          <div className="row between">
            <span className="small muted">{text.length}/{MAX_LENGTH}</span>
            <div className="row" style={{ gap: 6 }}>
              {editing && <button className="btn small" onClick={() => setEditing(false)}>Cancel</button>}
              <button className="btn small primary" disabled={!text.trim()} onClick={post}>{editing ? "Save" : "Send"}</button>
            </div>
          </div>
        </div>
      ) : (
        <>
          <Exchange talk={todays!} reply={waiting ? `${personName(data, todays!.rivalId)} is typing…` : todays!.aiReply ?? replies.get(todays!.id)?.text} />
          {aiNotice && <div className="small" style={{ color: "var(--warn)" }}>{aiNotice}</div>}
          <div className="row small muted" style={{ justifyContent: "flex-end", gap: 6 }}>
            You can change this until midnight.
            <button className="btn ghost small" onClick={startEdit}>Edit</button>
            <button className="btn ghost small danger" onClick={remove}>Delete</button>
          </div>
        </>
      )}
    </div>
  );
}

/** Your earlier trash talk and the replies, newest first. */
export function MyTalkHistory() {
  const { data } = useStore();
  // Worked out only when your data changes (not on every redraw).
  const { past, replies } = useMemo(() => {
    const list = (data.myTalk ?? []).filter((t) => t.date < today()).sort((a, b) => b.date.localeCompare(a.date));
    return { past: list, replies: comebacks(data, list) };
  }, [data]);
  if (past.length === 0) return <div className="empty">Your earlier trash talk will appear here.</div>;
  return (
    <div className="stack" style={{ gap: 4 }}>
      {past.map((t) => (
        <div key={t.id}>
          <div className="small muted">{niceDate(t.date)}</div>
          <Exchange talk={t} reply={t.aiReply ?? replies.get(t.id)?.text} />
        </div>
      ))}
    </div>
  );
}
