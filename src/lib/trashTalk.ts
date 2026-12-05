// ---------------------------------------------------------------------------
// Daily trash talk: one message per rival per day, based on what is actually
// happening in the race.
//
// How a message is chosen for a rival on a day:
//  1. Work out the SITUATION from finished days only (up to yesterday):
//     did you skip yesterday? did the rival have a day off? who is ahead this
//     week, and by how much? are you on a streak?
//     Several things can be true at once (you skipped yesterday AND the rival
//     is ahead this week), so each rival randomly picks which one to talk
//     about – they don't all say the same kind of thing.
//  2. Pick a line for that situation (plus the rival's own personality lines
//     on ordinary days), using the secret seed so it's unpredictable.
//  3. No repeats: the same rival never repeats a line within 14 days, no two
//     rivals use the same line within 3 days, and never on the same day.
//
// Tone rule: competitive and cheeky, always about STUDYING – never about you
// as a person.
// ---------------------------------------------------------------------------

import type { AppData } from "../types";
import { addDays, daysBetween, today, weekdayIndex } from "./dates";
import { streak } from "./stats";
import { RIVALS, rand, rivalHistory, type RivalId } from "./rivals";

export type Situation =
  | "intro" | "youSkipped" | "rivalOff" | "youBeatMe" | "farAhead" | "slightlyAhead" | "youAhead" | "streak" | "neutral";

// Placeholders: {gap} hours between you this week · {rh} rival's hours yesterday
// {yh} your hours yesterday · {diff} difference yesterday · {streak} your streak · {you} your name
const BANK: Record<Situation, string[]> = {
  intro: [
    "New rival in town. I've already opened my notes. Have you?",
    "Day one. Let's see which version of you shows up: the one who studies or the one who plans.",
    "I'm you, minus the excuses. Let's race.",
    "Fresh start for both of us. Only one of us will waste it.",
    "Welcome to the race. I've been warming up since breakfast.",
    "Same brain, same free hours. Different results. Watch."
  ],
  youSkipped: [
    "Yesterday: me {rh} h, you 0 h. Interesting strategy.",
    "You took yesterday off. I took the lead.",
    "Zero hours yesterday? Bold of you to assume the exams will wait.",
    "I noticed the empty log yesterday. So did your future self.",
    "Rest day? I didn't see that in your plan.",
    "Every day you skip, I get a little more real.",
    "Yesterday you planned. I studied.",
    "0 h logged yesterday. Did the problem sheets do themselves?",
    "You missed yesterday. Today is still empty too. Fill it.",
    "I'd say 'take it easy', but you already did.",
    "Yesterday's score: me {rh} h, you nothing. Rematch today?",
    "An empty day in the log is still a day. It just counts for me.",
    "You know what's easier than catching up? Not falling behind.",
    "Skipping is free. Retaking a module isn't."
  ],
  rivalOff: [
    "Fine, I had a day off. Enjoy it, it won't happen again soon.",
    "You caught me napping yesterday. Don't get used to it.",
    "{yh} h while I rested. Respect. Now do it again.",
    "I blinked and you studied. Annoying.",
    "One lazy day from me and you're celebrating? Cute.",
    "Yesterday was a fluke. Mine, not yours.",
    "I took a break and you used it. Smart. Rare, but smart.",
    "Even rivals need sleep. You got lucky."
  ],
  youBeatMe: [
    "{yh} h yesterday against my {rh} h. Lucky day?",
    "You out-studied me yesterday. I'm taking notes. Literally.",
    "Okay, yesterday was yours. Today is a new race.",
    "Beat me by {diff} h yesterday. Don't let it go to your head.",
    "Nice session yesterday. Shame it only counts for one day.",
    "I see you, {you}. Do it twice and I'll start worrying.",
    "Yesterday you won. One day doesn't make a habit.",
    "{yh} h? Who are you and what did you do with the real you?",
    "Yesterday's winner: you. Today's winner: undecided."
  ],
  farAhead: [
    "{gap} h ahead this week. Wave if you can see me.",
    "This week I'm {gap} h ahead. That's a whole lecture series.",
    "At this pace I'll finish the syllabus before you open it.",
    "{gap} h is a lot of integration by parts you didn't do.",
    "I'm not saying you're behind. The numbers are.",
    "Catching me needs more than motivation. It needs hours. {gap} of them.",
    "Your exam doesn't care about your plans. I'm {gap} h ahead of them.",
    "So far ahead I've started revising for second year.",
    "{gap} h behind. That's not a gap, that's a gap year.",
    "I'd slow down for you, but that's not how this works.",
    "Hours don't lie. This week they say I'm {gap} h better."
  ],
  slightlyAhead: [
    "Only {gap} h between us. One good session and it's yours. Will you, though?",
    "I'm {gap} h ahead. Close enough to see you sweat.",
    "So close. Yet still behind. Classic.",
    "{gap} h. That's one evening without your phone.",
    "You could pass me today. Prove it.",
    "I can hear you right behind me. Speed up.",
    "We're nearly level. One of us is about to pull away. Guess who.",
    "{gap} h. A long lunch break's worth. Spend it on Calculus."
  ],
  youAhead: [
    "You're {gap} h ahead this week. Enjoy the view while it lasts.",
    "Fine, you lead. I'm just letting you feel good before Monday.",
    "Ahead of me by {gap} h. Keep that up and I'll actually have to try.",
    "This week you're the better version. Don't make it a one-off.",
    "Leading by {gap} h. Now protect it.",
    "You're winning. I hate this. Keep going.",
    "{gap} h ahead of me? I'm checking the log for typos.",
    "You're ahead. Funny how that happens when you actually study."
  ],
  streak: [
    "{streak} days in a row. Are you trying to replace me?",
    "A {streak}-day streak. Don't you dare break it now.",
    "{streak} days straight. Fine. I'm mildly impressed.",
    "Streak at {streak}. This is exactly where most people quit.",
    "{streak} days. The habit is forming. Don't feed it excuses."
  ],
  neutral: [
    "New day, same race. Your move.",
    "I've already started. What's your plan?",
    "Every hour you log is one I have to match.",
    "Today is empty for both of us. Let's see who fills it first.",
    "Calculus won't learn itself.",
    "I'll be studying. You'll be thinking about studying. Prove me wrong.",
    "The race restarts every morning. I'm already out of the blocks.",
    "Your free hours today are on the table. Take them before I do.",
    "Today's question: which version of you shows up?"
  ]
};

/** Each rival's own personality lines, mixed into its options every day. */
const PERSONALITY: Record<RivalId, string[]> = {
  below: [
    "I'm the 70% version of you. Losing to me would be embarrassing.",
    "I'm not even trying that hard. That's the scary part.",
    "Even I studied today. No pressure.",
    "I'm the lazy one, and I'm still in the race.",
    "If I'm beating you, something's gone very wrong.",
    "I do the minimum. Make sure you do more."
  ],
  near: [
    "Almost perfect is still better than 'I'll start tomorrow'.",
    "I miss a bit here and there. I still don't miss much.",
    "90% effort, 100% consistency. Mostly.",
    "I'm not perfect. I'm just reliable. That's enough.",
    "Close to the top, every week. Join me.",
    "I don't need big days. I just don't need many off days."
  ],
  perfect: [
    "I use every free hour. Every. Single. One.",
    "Your plan says {free} h today. I read it as a promise.",
    "No drama, no excuses. Just the hours.",
    "I'm what your timetable looks like when you follow it.",
    "Planned it, did it. That's all I am.",
    "I'm your plan with no excuses attached."
  ],
  above: [
    "Free time? I make extra.",
    "Your plan is my warm-up.",
    "I found 30 more minutes today. Where did yours go?",
    "The plan said stop. I did one more problem.",
    "Extra 10% every day. It adds up. Ask your exam.",
    "Your best week is my normal week."
  ],
  far: [
    "I study like it's an obsession. Because it is.",
    "You plan hours. I collect them.",
    "Catch me if you can. You can't. Yet.",
    "I don't have free time. I have study time I haven't used yet.",
    "Somewhere a version of you studies 30% more. Hi.",
    "I'm the reason your future self says thank you. Or doesn't."
  ]
};

/** Every line a rival could say, as a list of { situation, text } (used for tests and picking). */
function candidates(id: RivalId, situation: Situation): string[] {
  const ordinary = situation === "neutral" || situation === "intro";
  return [...BANK[situation], ...(ordinary ? PERSONALITY[id] : PERSONALITY[id].slice(0, 2))];
}

export interface Talk {
  id: RivalId;
  situation: Situation;
  text: string;
}

/** The situation for a rival on `date`, judged from finished days only. */
export function situationFor(
  data: AppData,
  id: RivalId,
  date: string,
  history: ReturnType<typeof rivalHistory>,
  yourHours: Map<string, number>
): { situation: Situation; fill: Record<string, string> } {
  const yesterday = addDays(date, -1);
  const rh = history[id].get(yesterday) ?? 0;
  const yh = yourHours.get(yesterday) ?? 0;
  let rivalWeek = 0;
  let youWeek = 0;
  for (let i = 1; i <= 7; i++) {
    const d = addDays(date, -i);
    if (d < data.settings.startDate) break;
    rivalWeek += history[id].get(d) ?? 0;
    youWeek += yourHours.get(d) ?? 0;
  }
  const gap = rivalWeek - youWeek;
  const plannedYesterday = data.settings.availability[weekdayIndex(yesterday)] > 0;
  const currentStreak = date === today() ? streak(data) : 0;
  const fill = {
    gap: Math.abs(gap).toFixed(1),
    rh: rh.toFixed(1),
    yh: yh.toFixed(1),
    diff: Math.abs(yh - rh).toFixed(1),
    streak: String(currentStreak),
    // Your name from Settings; "friend" until you set one (so lines never read "I see you, you").
    you: data.settings.playerName && data.settings.playerName !== "Me" ? data.settings.playerName : "friend",
    free: String(data.settings.availability[weekdayIndex(date)])
  };

  if (daysBetween(data.settings.startDate, date) < 2) return { situation: "intro", fill };

  // Everything that is true today, with how likely the rival is to talk about it.
  const options: { situation: Situation; weight: number }[] = [];
  if (plannedYesterday && yh === 0) options.push({ situation: "youSkipped", weight: 3 });
  if (rh === 0 && yh > 0) options.push({ situation: "rivalOff", weight: 3 });
  else if (yh > rh + 0.5) options.push({ situation: "youBeatMe", weight: 3 });
  if (currentStreak >= 4) options.push({ situation: "streak", weight: 1.5 });
  const weekly: Situation = gap > 3 ? "farAhead" : gap > 0.3 ? "slightlyAhead" : gap < -0.3 ? "youAhead" : "neutral";
  options.push({ situation: weekly, weight: 2 });
  if (weekly !== "neutral") options.push({ situation: "neutral", weight: 1 });

  // Weighted random pick, driven by the secret seed.
  const total = options.reduce((s, o) => s + o.weight, 0);
  let roll = rand(data.settings.rivalSeed ?? "", id, "situation", date) * total;
  for (const o of options) {
    roll -= o.weight;
    if (roll < 0) return { situation: o.situation, fill };
  }
  return { situation: options[options.length - 1].situation, fill };
}

/** The same rival never repeats a line within this many days. */
const SAME_RIVAL_DAYS = 14;
/** Different rivals don't share a line within this many days. */
const ANY_RIVAL_DAYS = 3;

/**
 * Today's trash talk from every rival.
 * Every day since your start date is replayed in order, so each day's lines
 * are fixed forever and identical on every device (and the no-repeat rules
 * always see the same history).
 */
export function dailyTalk(data: AppData, date: string = today()): Talk[] {
  const seed = data.settings.rivalSeed ?? "";
  const history = rivalHistory(data, date);
  // Your hours per day, worked out once (much faster than re-adding sessions every time).
  const yourHours = new Map<string, number>();
  for (const s of data.sessions) yourHours.set(s.date, (yourHours.get(s.date) ?? 0) + s.minutes / 60);
  const firstDay = data.settings.startDate;
  // Lines already used. `day` is a simple day number (0 = start date), which is
  // much faster to compare than calendar dates.
  const recent: { day: number; text: string; id: RivalId }[] = [];
  let dayNumber = -1;
  let todays: Talk[] = [];

  for (let d = firstDay; d <= date; d = addDays(d, 1)) {
    dayNumber++;
    const usedToday = new Set<string>();
    const talks: Talk[] = [];
    for (const rival of RIVALS) {
      const { situation, fill } = situationFor(data, rival.id, d, history, yourHours);
      const options = candidates(rival.id, situation);
      const blocked = new Set(
        recent
          .filter((r) => {
            const age = dayNumber - r.day;
            return (r.id === rival.id && age < SAME_RIVAL_DAYS) || age < ANY_RIVAL_DAYS;
          })
          .map((r) => r.text)
      );
      let pool = options.filter((t) => !blocked.has(t) && !usedToday.has(t));
      if (pool.length === 0) pool = options.filter((t) => !usedToday.has(t)); // bank exhausted: allow older repeats
      if (pool.length === 0) pool = options;
      const template = pool[Math.floor(rand(seed, rival.id, "talk", d) * pool.length)];
      usedToday.add(template);
      talks.push({ id: rival.id, situation, text: template.replace(/\{(\w+)\}/g, (_, k: string) => fill[k] ?? "") });
      recent.push({ day: dayNumber, text: template, id: rival.id });
      if (recent.length > 5 * SAME_RIVAL_DAYS) recent.shift(); // only the last 14 days matter
    }
    if (d === date) todays = talks;
  }
  return todays;
}

// Exported for tests: how many lines exist per situation.
export const BANK_SIZES = Object.fromEntries(Object.entries(BANK).map(([k, v]) => [k, v.length]));
