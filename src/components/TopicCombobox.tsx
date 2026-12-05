// ---------------------------------------------------------------------------
// TopicCombobox: a text field with suggestions underneath.
//
// - Type anything. Suggestions = this subject's topics, filtered as you type.
// - Pick one with a click, or with ↑ ↓ and Enter. Esc closes the list.
// - If what you typed is new, the last row says "+ New topic: …". The topic is
//   NOT created here – the screen using this box creates it when you press
//   Save (see resolveTopic in lib/topics.ts). That way half-typed words never
//   become topics.
//
// The parent screen keeps the typed text in its own state (value/onChange).
// ---------------------------------------------------------------------------

import { useId, useMemo, useState } from "react";
import { useStore } from "../store/StoreContext";
import { activeTopics, cleanTopicName, findTopic, topicKey } from "../lib/topics";

interface Props {
  subjectId: string;
  value: string;
  onChange: (text: string) => void;
  placeholder?: string;
}

export default function TopicCombobox({ subjectId, value, onChange, placeholder = "Whole subject (or type a topic)" }: Props) {
  const { data } = useStore();
  const [open, setOpen] = useState(false);
  // Which suggestion is highlighted with the arrow keys (-1 = none).
  const [active, setActive] = useState(-1);
  const listId = useId();

  // Suggestions: topics whose name contains what you typed (ignoring capitals/spaces).
  const suggestions = useMemo(() => {
    const key = topicKey(value);
    return activeTopics(data, subjectId).filter((t) => topicKey(t.name).includes(key));
  }, [data, subjectId, value]);

  const exact = findTopic(data, subjectId, value);
  const typed = cleanTopicName(value);
  // Offer "+ New topic" only if the text is new (an archived match is restored instead).
  const showNew = typed !== "" && !exact;
  const showRestore = !!exact?.archived;
  const rowCount = suggestions.length + (showNew || showRestore ? 1 : 0);

  const choose = (name: string) => {
    onChange(name);
    setOpen(false);
    setActive(-1);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(rowCount - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(-1, a - 1));
    } else if (e.key === "Escape") {
      setOpen(false);
      setActive(-1);
    } else if (e.key === "Enter" && open && active >= 0) {
      // Enter picks the highlighted row instead of submitting the form.
      e.preventDefault();
      if (active < suggestions.length) choose(suggestions[active].name);
      else choose(exact?.name ?? typed);
    }
  };

  return (
    <div className="combo">
      <input
        role="combobox"
        aria-expanded={open && rowCount > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        value={value}
        placeholder={placeholder}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        // Close a moment after leaving the field (so a click on a suggestion still counts).
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
        onKeyDown={onKeyDown}
      />
      {value && (
        <button type="button" className="combo-clear" aria-label="Clear topic" onClick={() => choose("")}>✕</button>
      )}
      {open && rowCount > 0 && (
        <ul className="combo-list" id={listId} role="listbox">
          {suggestions.map((t, i) => (
            <li
              key={t.id}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={active === i}
              className={active === i ? "active" : ""}
              // onMouseDown (not onClick) fires before the input loses focus.
              onMouseDown={(e) => {
                e.preventDefault();
                choose(t.name);
              }}
            >
              {t.name}
              {t.custom && <span className="muted small"> · yours</span>}
            </li>
          ))}
          {(showNew || showRestore) && (
            <li
              id={`${listId}-${suggestions.length}`}
              role="option"
              aria-selected={active === suggestions.length}
              className={`combo-new ${active === suggestions.length ? "active" : ""}`}
              onMouseDown={(e) => {
                e.preventDefault();
                choose(exact?.name ?? typed);
              }}
            >
              {showRestore ? `↺ Restore archived topic: "${exact!.name}"` : `+ New topic: "${typed}"`}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
