// A small live timer badge shown on every page except Log (where the big
// timer is). Tap it to go back to the timer.

import { useTimer } from "../store/TimerContext";
import { displayTime, isOvertime } from "../lib/timer";

export default function TimerBadge({ hidden, onOpen }: { hidden: boolean; onOpen: () => void }) {
  const { timer, now } = useTimer();
  if (!timer || hidden) return null;
  const running = timer.runningSince !== null;
  const overtime = isOvertime(timer, now);
  return (
    <button
      className={`timer-badge ${overtime ? "overtime" : ""} ${running ? "" : "paused"}`}
      onClick={onOpen}
      aria-label="Open the timer"
    >
      <span aria-hidden>{timer.finished ? "■" : running ? "●" : "⏸"}</span>
      {timer.finished ? "Finished: log it" : displayTime(timer, now)}
    </button>
  );
}
