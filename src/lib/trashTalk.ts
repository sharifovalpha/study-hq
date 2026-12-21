// ---------------------------------------------------------------------------
// Daily trash talk: one message per rival per day, based on what is actually
// happening in the race.
//
// How a message is chosen for a rival on a day:
//  1. Work out the SITUATION from finished days only (up to yesterday):
//     did you skip yesterday? did the rival have a day off? who is ahead this
//     week on hours, on mastery gained, and on efficiency (mastery per hour)?
//     did you study less but learn more (or the other way round)? streak?
//     Several things can be true at once (you skipped yesterday AND the rival
//     is ahead this week), so each rival randomly picks which one to talk
//     about – they don't all say the same kind of thing.
//  2. Pick a line for that situation, using the secret seed so it's
//     unpredictable. All rivals share the same lines, so nothing they say
//     gives away which one is stronger or weaker.
//  3. No repeats: the same rival never repeats a line within 14 days, no two
//     rivals use the same line within 3 days, and never on the same day.
//
// Tone rule: always about STUDYING – never about you as a person. The lines
// below are the "playful" tone; warm, coach and plain live in talkTones.ts,
// along with the medium/long extras (key numbers, a tip for today).
// ---------------------------------------------------------------------------

import type { AppData, MyTalk } from "../types";
import { addDays, daysBetween, today, weekdayIndex } from "./dates";
import { streak } from "./stats";
import { creditedMinutes } from "./integrity";
import { TONE_BANKS, TONE_COMEBACKS, lengthOf, numbersLine, tipLine, toneOf, type TalkTone } from "./talkTones";
import { planDay } from "./nextUp";
import { subjectName } from "./stats";
import { RIVAL_IDS, rand, rivalHistory, rivalMasteryFor, yourMasteryGains, yourRaceName, type RivalId } from "./rivals";

export type Situation =
  | "intro" | "youSkipped" | "rivalOff" | "youBeatMe" | "farAhead" | "slightlyAhead" | "youAhead" | "streak" | "neutral"
  // Mastery and efficiency (the race isn't only about hours):
  | "masteryAhead" | "youMasteryAhead" | "efficiencyAhead" | "youMoreEfficient"
  | "lessHoursMoreMastery" | "moreHoursLessMastery" | "hoursNoMastery";

// Placeholders: {gap} hours between you this week · {rh} rival's hours yesterday
// {mgap} mastery points between you this week · {rm}/{ym} rival's/your mastery points this week
// {reff}/{yeff} rival's/your points per hour this week · {wh} your hours this week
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
    "Yesterday: me {rh} h, you 0 h. Bold strategy.",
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
    "One lazy day from me and you're celebrating? Fair, enjoy it.",
    "Yesterday was a fluke. Mine, not yours.",
    "I took a break and you used it. Smart.",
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
    "{gap} h is a lot of practice problems you didn't do.",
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
    "So close. One more push and you'd pass me.",
    "{gap} h. That's one evening without your phone.",
    "You could pass me today. Prove it.",
    "I can hear you right behind me. Speed up.",
    "We're nearly tied. One of us is about to pull away. Guess who.",
    "{gap} h. A long lunch break's worth. Spend it on your hardest subject."
  ],
  youAhead: [
    "You're {gap} h ahead this week. Enjoy the view while it lasts.",
    "Fine, you lead. I'm just letting you feel good before Monday.",
    "Ahead of me by {gap} h. Keep that up and I'll actually have to try.",
    "This week you're the better version. Don't make it a one-off.",
    "Leading by {gap} h. Now protect it.",
    "You're winning. I hate this. Keep going.",
    "{gap} h ahead of me? I'm checking the log for typos.",
    "You're ahead. That's what steady studying looks like."
  ],
  streak: [
    "{streak} days in a row. Are you trying to replace me?",
    "A {streak}-day streak. Don't you dare break it now.",
    "{streak} days straight. Fine. I'm mildly impressed.",
    "Streak at {streak}. This is exactly where most people quit.",
    "{streak} days. The habit is forming. Don't feed it excuses."
  ],
  masteryAhead: [
    "{mgap} more mastery points than you this week. Hours aren't everything.",
    "I learned {rm} points this week. You? {ym}. Interesting.",
    "Sitting at a desk isn't the same as remembering things. I'm ahead on the second one.",
    "Mastery doesn't care how long you looked at the page.",
    "This week I'm {mgap} points ahead where it actually counts.",
    "Test yourself. The numbers say you're not learning as fast as me.",
    "More knowledge, less talk. {mgap} points ahead."
  ],
  youMasteryAhead: [
    "You learned more than me this week. Fine. Enjoy it.",
    "{mgap} more mastery points than me? Who taught you that?",
    "Okay, you're learning faster than me right now. Don't get comfortable.",
    "Your mastery is up {ym} points this week. Annoyingly impressive.",
    "You're ahead on what matters this week. I'm taking notes."
  ],
  efficiencyAhead: [
    "I get more out of each hour than you do. {reff} points per hour, by the way.",
    "Your hours: busy. My hours: productive.",
    "{reff} points per hour for me, {yeff} for you. Work smarter.",
    "It's not how long you study. It's what sticks.",
    "Less scrolling between problems might help your points per hour.",
    "Every hour I study counts for more than yours. For now."
  ],
  youMoreEfficient: [
    "You squeeze more out of an hour than me. Annoying.",
    "{yeff} points per hour? Teach me your secret. Actually, don't.",
    "You learn fast. Now imagine if you studied longer.",
    "Your hours hit harder than mine this week. Keep it up, I dare you.",
    "Efficient, I'll give you that. Consistent? We'll see."
  ],
  lessHoursMoreMastery: [
    "You studied less and learned more. I hate how smart that is.",
    "I put in more hours and you still learned more. Rude.",
    "Fewer hours, more mastery. Okay, that one stung.",
    "You're out-learning me on fewer hours. What's the trick?",
    "I studied longer. You studied better. This week."
  ],
  moreHoursLessMastery: [
    "All those hours, and I still learned more. Think about that.",
    "You beat me on hours and lost on mastery. Quality over quantity.",
    "More hours than me, less mastery. Try testing yourself.",
    "You're putting the time in. Now make it count.",
    "Long sessions are nice. Learning in them is nicer."
  ],
  hoursNoMastery: [
    "{wh} h this week and no mastery gained yet. Time for a quick test?",
    "Lots of hours, zero mastery this week. Test yourself and prove me wrong.",
    "Hours logged, nothing mastered. Time to take a practice test.",
    "Your log says busy. Your mastery hasn't caught up yet.",
    "Studying without testing is just reading with extra steps.",
    "Time spent isn't the same as things learned. Ask your mastery graph.",
    "Your hours went up. Your mastery didn't move. Hmm.",
    "Busy week, flat mastery. Change something today."
  ],
  neutral: [
    "New day, same race. Your move.",
    "I've already started. What's your plan?",
    "Every hour you log is one I have to match.",
    "Today is empty for both of us. Let's see who fills it first.",
    "Your notes won't learn themselves.",
    "I'll be studying. You'll be thinking about studying. Prove me wrong.",
    "The race restarts every morning. I'm already out of the blocks.",
    "Your free hours today are on the table. Take them before I do.",
    "Today's question: which version of you shows up?",
    "No drama, no excuses. Just the hours.",
    "You plan hours. I collect them.",
    "Catch me if you can.",
    "I don't have free time. I have study time I haven't used yet.",
    "Your future self is watching this race.",
    "I'm you on a day you don't negotiate with yourself.",
    "Same brain as you. Different decisions.",
    "Guess what I'll do today. You can't."
  ]
};

/** Every line a rival could say, as a list of { situation, text } (used for tests and picking). */
function candidates(tone: TalkTone, situation: Situation): string[] {
  // All rivals share the same lines, so nothing they say hints at their level.
  return tone === "playful" ? BANK[situation] : TONE_BANKS[tone][situation];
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
  yourHours: Map<string, number>,
  yourMastery: Map<string, number>
): { situations: Situation[]; fill: Record<string, string> } {
  const seed = data.settings.rivalSeed ?? "";
  const yesterday = addDays(date, -1);
  const rh = history[id].get(yesterday) ?? 0;
  const yh = yourHours.get(yesterday) ?? 0;
  // The last 7 finished days: hours and mastery points for both of you.
  let rivalWeek = 0;
  let youWeek = 0;
  let rivalMastery = 0;
  let youMastery = 0;
  for (let i = 1; i <= 7; i++) {
    const d = addDays(date, -i);
    if (d < data.settings.startDate) break;
    const rHours = history[id].get(d) ?? 0;
    rivalWeek += rHours;
    youWeek += yourHours.get(d) ?? 0;
    rivalMastery += rivalMasteryFor(seed, id, d, rHours);
    youMastery += yourMastery.get(d) ?? 0;
  }
  const gap = rivalWeek - youWeek;
  const mgap = rivalMastery - youMastery;
  const rivalEff = rivalWeek > 0 ? rivalMastery / rivalWeek : 0;
  const youEff = youWeek > 0 ? youMastery / youWeek : 0;
  const plannedYesterday = data.settings.availability[weekdayIndex(yesterday)] > 0;
  const currentStreak = date === today() ? streak(data) : 0;
  const fill = {
    gap: Math.abs(gap).toFixed(1),
    rh: rh.toFixed(1),
    yh: yh.toFixed(1),
    diff: Math.abs(yh - rh).toFixed(1),
    streak: String(currentStreak),
    // Your race name (or card name); "friend" until you set one (so lines never read "I see you, you").
    you: yourRaceName(data) ?? "friend",
    free: String(data.settings.availability[weekdayIndex(date)]),
    wh: youWeek.toFixed(1),
    rw: rivalWeek.toFixed(1),
    mgap: Math.abs(mgap).toFixed(1),
    rm: rivalMastery.toFixed(1),
    ym: youMastery.toFixed(1),
    reff: rivalEff.toFixed(2),
    yeff: youEff.toFixed(2)
  };

  if (daysBetween(data.settings.startDate, date) < 2) return { situations: ["intro", "neutral"], fill };

  // Everything that is true today, with how likely the rival is to talk about it.
  const options: { situation: Situation; weight: number }[] = [];
  if (plannedYesterday && yh === 0) options.push({ situation: "youSkipped", weight: 3 });
  if (rh === 0 && yh > 0) options.push({ situation: "rivalOff", weight: 3 });
  else if (yh > rh + 0.5) options.push({ situation: "youBeatMe", weight: 3 });
  if (currentStreak >= 4) options.push({ situation: "streak", weight: 1.5 });
  const weekly: Situation = gap > 3 ? "farAhead" : gap > 0.3 ? "slightlyAhead" : gap < -0.3 ? "youAhead" : "neutral";
  options.push({ situation: weekly, weight: 2 });
  if (weekly !== "neutral") options.push({ situation: "neutral", weight: 1 });

  // Mastery and efficiency – only once there's something to compare.
  if (youWeek >= 3 && youMastery <= 0) options.push({ situation: "hoursNoMastery", weight: 1.5 });
  if (gap > 0.3 && mgap < -0.3) options.push({ situation: "lessHoursMoreMastery", weight: 3 });
  else if (gap < -0.3 && mgap > 0.3) options.push({ situation: "moreHoursLessMastery", weight: 3 });
  if (mgap > 0.5) options.push({ situation: "masteryAhead", weight: 2 });
  else if (mgap < -0.5) options.push({ situation: "youMasteryAhead", weight: 2 });
  if (rivalWeek > 1 && youWeek > 1) {
    if (rivalEff > youEff + 0.05) options.push({ situation: "efficiencyAhead", weight: 1.5 });
    else if (youEff > rivalEff + 0.05) options.push({ situation: "youMoreEfficient", weight: 1.5 });
  }

  // Weighted random pick (driven by the secret seed) goes first; the other
  // situations that also apply follow, as backups if the first has no fresh lines.
  const total = options.reduce((sum, o) => sum + o.weight, 0);
  let roll = rand(seed, id, "situation", date) * total;
  let chosen = options[options.length - 1];
  for (const o of options) {
    roll -= o.weight;
    if (roll < 0) {
      chosen = o;
      break;
    }
  }
  const backups = options.filter((o) => o !== chosen).sort((a, b) => b.weight - a.weight).map((o) => o.situation);
  const situations = [chosen.situation, ...backups];
  if (!situations.includes("neutral")) situations.push("neutral");
  return { situations: [...new Set(situations)], fill };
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
  const tone = toneOf(data.settings.talkTone);
  const length = lengthOf(data.settings.talkLength);
  const history = rivalHistory(data, date);
  // Your hours per day, worked out once (much faster than re-adding sessions every time).
  const yourHours = new Map<string, number>();
  for (const s of data.sessions) yourHours.set(s.date, (yourHours.get(s.date) ?? 0) + creditedMinutes(s) / 60);
  const yourMastery = yourMasteryGains(data); // also worked out once
  const firstDay = data.settings.startDate;
  // Lines already used. `day` is a simple day number (0 = start date), which is
  // much faster to compare than calendar dates.
  const recent: { day: number; text: string; id: RivalId }[] = [];
  let dayNumber = -1;
  let todays: Talk[] = [];
  // Long messages: the first block of your daily plan, as a tip.
  let nextBlock: { subject: string; minutes: number } | null | undefined;
  if (length === "long") {
    const first = planDay(data, date).blocks[0];
    nextBlock = first ? { subject: subjectName(data, first.subjectId), minutes: first.minutes } : null;
  }

  for (let d = firstDay; d <= date; d = addDays(d, 1)) {
    dayNumber++;
    const usedToday = new Set<string>();
    const talks: Talk[] = [];
    for (const id of RIVAL_IDS) {
      const { situations, fill } = situationFor(data, id, d, history, yourHours, yourMastery);
      const blocked = new Set(
        recent
          .filter((r) => {
            const age = dayNumber - r.day;
            return (r.id === id && age < SAME_RIVAL_DAYS) || age < ANY_RIVAL_DAYS;
          })
          .map((r) => r.text)
      );
      // The first situation that still has a fresh line wins.
      let situation = situations[0];
      let pool: string[] = [];
      for (const sit of situations) {
        pool = candidates(tone, sit).filter((t) => !blocked.has(t) && !usedToday.has(t));
        if (pool.length > 0) {
          situation = sit;
          break;
        }
      }
      // Everything used recently (very rare): allow an older repeat, never a same-day one.
      if (pool.length === 0) pool = candidates(tone, situation).filter((t) => !usedToday.has(t));
      if (pool.length === 0) pool = candidates(tone, situation);
      const template = pool[Math.floor(rand(seed, id, "talk", d) * pool.length)];
      usedToday.add(template);
      // Medium/long add the key numbers (and a tip) – only for the day being shown.
      let text = template;
      if (d === date && length !== "short") text += " " + numbersLine(situation);
      if (d === date && length === "long") text += " " + tipLine(tone, nextBlock ?? null, Number(fill.free), data.subjects.length > 0);
      talks.push({ id, situation, text: text.replace(/\{(\w+)\}/g, (_, k: string) => fill[k] ?? "") });
      recent.push({ day: dayNumber, text: template, id });
      if (recent.length > 5 * SAME_RIVAL_DAYS) recent.shift(); // only the last 14 days matter
    }
    if (d === date) todays = talks;
  }
  return todays;
}

/** Every line in the bank (for tests that check the wording). */
export function allLines(): string[] {
  return [BANK, ...Object.values(TONE_BANKS)].flatMap((bank) => Object.values(bank).flat());
}

// Exported for tests: how many lines exist per situation.
export const BANK_SIZES = Object.fromEntries(Object.entries(BANK).map(([k, v]) => [k, v.length]));

// ---------------------------------------------------------------------------
// YOUR trash talk: once a day you can call out one rival, and they answer
// straight away with a comeback chosen by how the race is really going
// between you two (last 7 finished days: hours, mastery, efficiency).
// The comeback is worked out from your message's id and the race data, so it
// is the same on every device and doesn't change when you reopen the app.
// ---------------------------------------------------------------------------

export type ComebackKind = "hoursAhead" | "youHoursAhead" | "masteryAhead" | "youMasteryAhead" | "moreEfficient" | "youMoreEfficient" | "even";

const COMEBACKS: Record<ComebackKind, string[]> = {
  hoursAhead: [
    "Big words for someone {gap} h behind me this week.",
    "Talk is cheap. Hours aren't. I'm {gap} h ahead.",
    "Nice message. Still {gap} h behind, though. Remember?",
    "Cute message. Now go log a session.",
    "Say that again when you've closed the {gap} h gap.",
    "I'd answer properly, but I'm busy studying. As usual."
  ],
  youHoursAhead: [
    "Fine, you're {gap} h ahead this week. Say that again next week.",
    "Enjoy the lead while you have it. I'm coming.",
    "Okay, you earned the right to talk. This week.",
    "{gap} h ahead and already showing off? Stay humble, keep studying.",
    "Noted. Screenshotted. Will be used against you when I pass you."
  ],
  masteryAhead: [
    "Bold, coming from someone {mgap} mastery points behind me.",
    "You've got the words. I've got the mastery points.",
    "Funny. Now explain your last topic without your notes.",
    "{mgap} points ahead of you on mastery. Keep typing, I'll keep learning."
  ],
  youMasteryAhead: [
    "You're learning faster than me right now. Doesn't mean you can talk.",
    "Fine, your mastery is up. Mine's coming back next week.",
    "{mgap} more mastery points and the jokes are flowing. Fair enough.",
    "Okay, you're out-learning me. For now."
  ],
  moreEfficient: [
    "My hours count for more than yours. {reff} points per hour, by the way.",
    "You study long. I study well. Think about it.",
    "Less talking, more remembering. My points per hour say hi."
  ],
  youMoreEfficient: [
    "Efficient, sure. Now try being efficient AND consistent.",
    "You learn fast. Now add a few more hours.",
    "Smart studying, I'll give you that. The race isn't over."
  ],
  even: [
    "We're neck and neck. Talk after you pull ahead.",
    "Brave. We'll see who's talking at the end of the week.",
    "Message received. My answer is two more hours of study.",
    "All talk until the log says otherwise.",
    "Respectfully: prove it.",
    "Interesting theory. Let's test it this week."
  ]
};

export interface Comeback {
  text: string;
  kind: ComebackKind;
}

/** Works out the comeback to each of your messages (in one go, so it stays fast). */
export function comebacks(data: AppData, talks: MyTalk[]): Map<string, Comeback> {
  const result = new Map<string, Comeback>();
  if (talks.length === 0) return result;
  const seed = data.settings.rivalSeed ?? "";
  const latest = talks.reduce((m, t) => (t.date > m ? t.date : m), talks[0].date);
  const history = rivalHistory(data, latest);
  const yourHours = new Map<string, number>();
  for (const s of data.sessions) yourHours.set(s.date, (yourHours.get(s.date) ?? 0) + creditedMinutes(s) / 60);
  const yourMastery = yourMasteryGains(data);

  for (const talk of talks) {
    const id = talk.rivalId;
    // The same 7 finished days the daily trash talk looks at.
    let rivalWeek = 0, youWeek = 0, rivalM = 0, youM = 0;
    for (let i = 1; i <= 7; i++) {
      const d = addDays(talk.date, -i);
      if (d < data.settings.startDate) break;
      const rh = history[id].get(d) ?? 0;
      rivalWeek += rh;
      youWeek += yourHours.get(d) ?? 0;
      rivalM += rivalMasteryFor(seed, id, d, rh);
      youM += yourMastery.get(d) ?? 0;
    }
    const gap = rivalWeek - youWeek;
    const mgap = rivalM - youM;
    const rEff = rivalWeek > 0 ? rivalM / rivalWeek : 0;
    const yEff = youWeek > 0 ? youM / youWeek : 0;

    // Everything that's true, then a fixed random pick (based on your message's id).
    const kinds: ComebackKind[] = [];
    if (gap > 1) kinds.push("hoursAhead");
    else if (gap < -1) kinds.push("youHoursAhead");
    if (mgap > 0.5) kinds.push("masteryAhead");
    else if (mgap < -0.5) kinds.push("youMasteryAhead");
    if (rivalWeek > 1 && youWeek > 1) {
      if (rEff > yEff + 0.05) kinds.push("moreEfficient");
      else if (yEff > rEff + 0.05) kinds.push("youMoreEfficient");
    }
    if (kinds.length === 0) kinds.push("even");
    const kind = kinds[Math.floor(rand(seed, talk.id, "comebackKind") * kinds.length)];
    const tone = toneOf(data.settings.talkTone);
    const lines = tone === "playful" ? COMEBACKS[kind] : TONE_COMEBACKS[tone][kind];
    const template = lines[Math.floor(rand(seed, talk.id, "comeback") * lines.length)];
    const fill: Record<string, string> = {
      gap: Math.abs(gap).toFixed(1),
      mgap: Math.abs(mgap).toFixed(1),
      reff: rEff.toFixed(2)
    };
    result.set(talk.id, { kind, text: template.replace(/\{(\w+)\}/g, (_, k: string) => fill[k] ?? "") });
  }
  return result;
}

/** Every comeback line (for tests that check the wording). */
export function allComebackLines(): string[] {
  return [COMEBACKS, ...Object.values(TONE_COMEBACKS)].flatMap((bank) => Object.values(bank).flat());
}
