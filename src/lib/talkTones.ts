// ---------------------------------------------------------------------------
// Tones and lengths for the built-in (non-AI) trash talk.
//
// Tone = how rivals sound (chosen in Settings → Your rivals):
//   playful – the original cheeky lines (lib/trashTalk.ts)
//   warm    – a kind study buddy
//   coach   – direct and focused on what to do next
//   plain   – just the facts
// Every tone is about STUDYING, never about you as a person.
//
// Length = how much a rival says:
//   short  – one line
//   medium – the line + the key numbers
//   long   – the line + the numbers + a tip for today from your daily plan
//
// Placeholders are the same as in trashTalk.ts:
// {gap} hours between you this week · {rh}/{yh} rival's/your hours yesterday
// {diff} difference yesterday · {rw}/{wh} rival's/your hours this week
// {mgap} mastery points between you · {rm}/{ym} rival's/your mastery points
// {reff}/{yeff} rival's/your points per hour · {streak} your streak
// {free} your free hours today · {you} your name
// ---------------------------------------------------------------------------

import type { Situation, ComebackKind } from "./trashTalk";

export type TalkTone = "playful" | "warm" | "coach" | "plain";
export type TalkLength = "short" | "medium" | "long";

export const TONES: { id: TalkTone; label: string; example: string }[] = [
  { id: "playful", label: "Playful rival", example: "You took yesterday off. I took the lead." },
  { id: "warm", label: "Warm", example: "No study yesterday, and that's okay. Today is a fresh start." },
  { id: "coach", label: "Coach", example: "Yesterday was empty. One 50-minute block today gets you back on track." },
  { id: "plain", label: "Plain", example: "Yesterday: you 0 h, me 2.5 h." }
];

export const LENGTHS: { id: TalkLength; label: string; example: string }[] = [
  { id: "short", label: "Short", example: "One line" },
  { id: "medium", label: "Medium", example: "One line + the key numbers" },
  { id: "long", label: "Long", example: "Line + numbers + a tip for today" }
];

/** Your tone (older accounts without a choice keep the original playful lines). */
export function toneOf(tone: TalkTone | undefined): TalkTone {
  return tone ?? "playful";
}

/** Your length (missing = short, as before). */
export function lengthOf(length: TalkLength | undefined): TalkLength {
  return length ?? "short";
}

/** Daily lines for the new tones (the playful ones live in trashTalk.ts). */
export const TONE_BANKS: Record<Exclude<TalkTone, "playful">, Record<Situation, string[]>> = {
  // -------------------------------------------------------------------------
  warm: {
    intro: [
      "Hi! I'll be studying alongside you. Let's make this fun.",
      "Day one together. No pressure, just a good start.",
      "Welcome! Small steps every day add up. I'll keep you company.",
      "New race, fresh start. I'm glad you're here.",
      "Let's both do our best this week. Ready when you are.",
      "Hello, {you}! Let's build a good study habit together."
    ],
    youSkipped: [
      "No study yesterday, and that's okay. Today is a fresh start.",
      "Yesterday was quiet. Even 20 minutes today would feel good.",
      "Rest days happen. Let's get back into it gently today.",
      "Missed yesterday? No worries. One small session today and you're back.",
      "Yesterday slipped away. Today is still wide open for you.",
      "Everyone has off days. What matters is the next session.",
      "I studied {rh} h yesterday, but there's plenty of time for you to catch up.",
      "A break can help you come back stronger. Shall we start today?",
      "No session yesterday. Pick your easiest topic today to warm up.",
      "Yesterday's gone. Today's free hours are all yours.",
      "Don't worry about yesterday. Let's focus on one good block today.",
      "Missing a day doesn't undo your progress. Keep going.",
      "A quiet day yesterday. I believe you'll make today count.",
      "Starting again is the hardest part. You've got this."
    ],
    rivalOff: [
      "I took yesterday off and you studied {yh} h. Well done!",
      "You studied while I rested. That's real commitment.",
      "{yh} h yesterday! Lovely work.",
      "I had a lazy day, but you didn't. I'm proud of you.",
      "You used yesterday well. Keep that energy.",
      "Great job yesterday. I'll try to keep up today.",
      "While I rested, you made progress. That's how it's done.",
      "Your {yh} h yesterday really counts. Nice one."
    ],
    youBeatMe: [
      "You studied {yh} h yesterday, more than my {rh} h. Great work!",
      "You beat me by {diff} h yesterday. Well deserved.",
      "Yesterday was all yours. I'm happy for you.",
      "Lovely session yesterday, {you}. Keep it going.",
      "You out-studied me yesterday. That's brilliant.",
      "{yh} h yesterday! You should feel good about that.",
      "Yesterday you showed up properly. Let's see what today brings.",
      "Well done on yesterday. Small wins like that add up.",
      "You won yesterday. Enjoy the feeling, you earned it."
    ],
    farAhead: [
      "I'm {gap} h ahead this week, but every session helps you close the gap.",
      "This week has been busy for me. You can still have a great rest of the week.",
      "{gap} h between us. Let's take it one block at a time.",
      "I've had more time this week. Don't be hard on yourself, just start small.",
      "The gap is {gap} h. A few steady sessions will shrink it.",
      "I'm ahead for now. You don't need to catch up all at once.",
      "Even one hour today moves you closer. I'll be cheering.",
      "This week's not over yet. There's still time to make it yours.",
      "Ahead by {gap} h, but weeks have a way of turning around.",
      "No rush. Consistent small sessions beat one big push."
    ],
    slightlyAhead: [
      "We're really close: just {gap} h between us.",
      "Only {gap} h apart. One nice session and we're even.",
      "So close this week! You could pass me today.",
      "I'm a tiny bit ahead. It's a friendly race, and you're right there.",
      "{gap} h is very catchable. You're doing well.",
      "Neck and neck this week. I love a close race.",
      "Just {gap} h. One focused block would do it.",
      "We're nearly tied. Let's both have a good day."
    ],
    youAhead: [
      "You're {gap} h ahead of me this week. Great job!",
      "You're leading this week. I'm impressed.",
      "{gap} h ahead. All your hard work is showing.",
      "You're doing really well this week. Keep it up.",
      "Leading by {gap} h. You should be proud.",
      "This week is going great for you. I'll try to keep up.",
      "You're ahead, and it's well earned.",
      "Nice work this week, {you}. You're setting the pace."
    ],
    streak: [
      "{streak} days in a row! That's a lovely habit.",
      "A {streak}-day streak. You're building something great.",
      "{streak} days straight. Well done, keep it gentle and steady.",
      "Your streak is at {streak}. I'm really impressed.",
      "{streak} days of showing up. That's what success looks like."
    ],
    masteryAhead: [
      "I gained {mgap} more mastery points this week. A quick self-test could help you catch up.",
      "My mastery is up {rm} points this week, yours {ym}. Testing yourself helps a lot.",
      "I'm ahead on mastery for now. Try a few practice questions today.",
      "Mastery grows when you test what you've learned. You can do it.",
      "I'm {mgap} points ahead on mastery. Let's both keep learning.",
      "Hours are great. A short quiz at the end turns them into mastery.",
      "Rate your topics after a session to see your progress grow."
    ],
    youMasteryAhead: [
      "You gained {mgap} more mastery points than me this week. Wonderful!",
      "Your mastery is up {ym} points. You're really learning.",
      "You're learning faster than me this week. Great work.",
      "Lovely progress on mastery this week, {you}.",
      "You're ahead on what really matters: what you know.",
      "{ym} mastery points this week. That's something to be proud of."
    ],
    efficiencyAhead: [
      "I'm getting {reff} points per hour, you're on {yeff}. Short breaks and self-tests can help.",
      "My hours went a bit further this week. Try testing yourself as you go.",
      "Points per hour: me {reff}, you {yeff}. Small changes can make a big difference.",
      "Focused, phone-free blocks really help points per hour.",
      "You're putting in good hours. A few practice questions will make them count more.",
      "Learning sticks best when you recall it. Try closing your notes and explaining a topic."
    ],
    youMoreEfficient: [
      "You learn more per hour than me. Great focus!",
      "{yeff} points per hour. Your study time is really effective.",
      "Your hours are working hard this week. Nice!",
      "You're studying smart. Lovely to see.",
      "Great efficiency this week. Whatever you're doing, keep doing it.",
      "You get a lot out of every hour. Well done."
    ],
    lessHoursMoreMastery: [
      "You studied fewer hours but learned more. That's brilliant.",
      "Less time, more learning. You've found a good method.",
      "I put in more hours, but you learned more. Well done!",
      "Quality over quantity this week. Great job.",
      "You're making every hour count. Lovely work."
    ],
    moreHoursLessMastery: [
      "You put in more hours than me this week. Great effort!",
      "Lots of hours this week. A self-test now and then will turn them into mastery.",
      "Your effort is there. Try a few practice questions to lock it in.",
      "You're working hard. Rating your topics after a session shows what you've learned.",
      "Great hours! Mixing in some testing could make them go even further."
    ],
    hoursNoMastery: [
      "{wh} h this week. Rate your topics to see how much you've learned.",
      "You've studied a lot this week. A short quiz would show your progress.",
      "Good hours! Your mastery will grow once you test yourself.",
      "Try rating a topic after your next session. You might be surprised.",
      "Lots of study time this week. Let's see it on your mastery graph too.",
      "A practice test today would turn your hours into points."
    ],
    neutral: [
      "Good morning! Ready for a nice study session?",
      "A new day to learn something. Let's enjoy it.",
      "Whatever you study today, I'm cheering for you.",
      "Small steps count. Even 20 minutes is worth it.",
      "Let's both have a good study day.",
      "You've got {free} h free today. Use what feels right.",
      "Take a breath, pick a topic, and start. You've got this.",
      "Today's a fresh page. Let's fill it together.",
      "Remember to take breaks. Steady study wins.",
      "One focused block today would be a great start.",
      "I'm starting my study now. Join me?",
      "Every hour you log is a step forward.",
      "Steady progress is what counts. Let's go.",
      "Study, rest, repeat. You're doing fine.",
      "I hope today's session feels good.",
      "Pick one thing to learn today. That's enough.",
      "Your future self will thank you for today.",
      "Let's make today a good one, {you}."
    ]
  },

  // -------------------------------------------------------------------------
  coach: {
    intro: [
      "Day one. Set your free hours and log your first session.",
      "We start today. Aim for one 50-minute block.",
      "Welcome. Consistency beats intensity. Start small, start today.",
      "New race. The goal this week: show up every planned day.",
      "First day. Use the timer: timed minutes count fully.",
      "Let's begin. Pick your most urgent subject and start."
    ],
    youSkipped: [
      "Yesterday was empty. One 50-minute block today gets you back on track.",
      "No session yesterday. Start today with your top priority.",
      "Missed day. Don't try to make it all up, just do today's plan.",
      "Yesterday: 0 h. Today: start with one block, then decide.",
      "Skipped yesterday. The fix is simple: study today.",
      "No log yesterday. Set a timer for 25 minutes and begin.",
      "Missed a planned day. Protect today's time.",
      "Yesterday I did {rh} h, you did 0. Today is where that changes.",
      "Empty day yesterday. Check Home for what to do now.",
      "Back on track today: one block, no distractions.",
      "Yesterday's gone. Focus on the next session only.",
      "No study yesterday. Two days in a row becomes a habit. Break it today.",
      "Restart today. Your easiest topic first to build momentum.",
      "A missed day is normal. A missed week isn't. Study today."
    ],
    rivalOff: [
      "I rested, you studied {yh} h. Good. Do it again today.",
      "You used my day off well. Keep the pressure on.",
      "{yh} h yesterday. That's the standard now.",
      "Good work yesterday. Build on it today.",
      "You took the opportunity. Keep taking it.",
      "Solid day yesterday. Same again.",
      "You gained ground yesterday. Don't give it back.",
      "{yh} h while I was off. Now make it a streak."
    ],
    youBeatMe: [
      "You did {yh} h yesterday, I did {rh} h. Good session.",
      "You won yesterday by {diff} h. Repeat it today.",
      "Strong day yesterday. Now make it consistent.",
      "Yesterday was yours. Today's plan is waiting.",
      "Good work, {you}. One good day is a start, not a finish.",
      "{diff} h ahead yesterday. Keep that rhythm.",
      "You out-studied me. Same focus today.",
      "Yesterday showed what you can do. Do it again.",
      "Win the day again today."
    ],
    farAhead: [
      "I'm {gap} h ahead this week. Two extra blocks would close most of it.",
      "{gap} h behind. Plan your next sessions now.",
      "The gap is {gap} h. Add one block a day this week.",
      "Behind by {gap} h. Start with the subject that needs it most.",
      "{gap} h is fixable. Steady blocks, starting today.",
      "I'm ahead this week. Check your plan and protect your free hours.",
      "Don't chase it all today. Close the {gap} h gap over the week.",
      "You're behind this week. Shorten breaks, not sleep.",
      "{gap} h gap. Turn off notifications and do one block now.",
      "Behind for now. The fix: start earlier today."
    ],
    slightlyAhead: [
      "Only {gap} h between us. One block today closes it.",
      "{gap} h behind. That's one focused session.",
      "Close race. Use today's free time and you'll lead.",
      "You're {gap} h away. Start now.",
      "Small gap. Don't let it grow.",
      "{gap} h. One 50-minute block and a bit.",
      "Nearly even. A good session today decides it.",
      "Close the {gap} h today."
    ],
    youAhead: [
      "You're {gap} h ahead this week. Hold that pace.",
      "Leading by {gap} h. Don't ease off.",
      "Good week so far. Stay on plan.",
      "You're ahead. Keep the same routine.",
      "{gap} h lead. Protect it with today's session.",
      "Strong week. Finish it the same way.",
      "Leading. Now make the hours count with some testing.",
      "You're in front. Consistency keeps you there."
    ],
    streak: [
      "{streak} days in a row. Keep the chain going.",
      "Streak: {streak}. Don't break it today.",
      "{streak} days straight. The habit is working.",
      "A {streak}-day streak. Even a short session today keeps it alive.",
      "{streak} days. Stay consistent."
    ],
    masteryAhead: [
      "I'm {mgap} mastery points ahead. Test yourself more often.",
      "My mastery: {rm}, yours: {ym}. Add practice questions to your sessions.",
      "Mastery is behind. End each session with a 10-minute self-test.",
      "{mgap} points behind on mastery. Hours need testing to count.",
      "Rate your topics after each session so progress shows.",
      "Behind on mastery. Do one past-paper question today.",
      "Close the mastery gap: active recall, not re-reading."
    ],
    youMasteryAhead: [
      "You're {mgap} mastery points ahead. Good learning.",
      "Mastery up {ym} points this week. Keep testing.",
      "You're learning faster than me. Keep the same method.",
      "Good mastery gains. Now keep the hours steady too.",
      "Ahead on mastery. That's what counts at exam time.",
      "{ym} points this week. Solid."
    ],
    efficiencyAhead: [
      "Points per hour: me {reff}, you {yeff}. Fewer distractions, more recall.",
      "My hours count for more right now. Use active recall.",
      "Improve your points per hour: test, don't just read.",
      "Your hours are there. Make them sharper with practice questions.",
      "Efficiency is behind. Try 50 minutes with your phone in another room.",
      "Less re-reading, more problem solving."
    ],
    youMoreEfficient: [
      "You get {yeff} points per hour. Good focus.",
      "Efficient hours this week. Keep the method.",
      "You learn more per hour than me. Now add a bit more time.",
      "Strong efficiency. Don't change what's working.",
      "Good points per hour. Keep sessions focused.",
      "Efficient. Now make it consistent."
    ],
    lessHoursMoreMastery: [
      "Fewer hours, more mastery. Your method works.",
      "You learned more on less time. Keep that approach.",
      "Efficient week. Add a little more time and you'll pull away.",
      "Less time, more learning. Good.",
      "Quality hours this week. Keep it up."
    ],
    moreHoursLessMastery: [
      "More hours than me, less mastery. Add self-testing.",
      "Your hours are high. Turn them into mastery with practice questions.",
      "Good effort. Now check what stuck: rate your topics.",
      "Long sessions aren't enough. Test yourself at the end.",
      "Hours up, mastery behind. Switch to active recall."
    ],
    hoursNoMastery: [
      "{wh} h this week, no mastery gained. Rate your topics or take a test.",
      "Hours logged, mastery flat. Add a self-test today.",
      "Your study time isn't showing as mastery yet. Test yourself.",
      "No mastery gain this week. End today's session with practice questions.",
      "Lots of hours. Now prove the learning: one practice test.",
      "Rate a topic after your next session."
    ],
    neutral: [
      "New day. Check what to do now on Home and start.",
      "Start with your highest-priority subject.",
      "You have {free} h free today. Plan your blocks.",
      "Use the timer today: timed minutes count fully.",
      "One block before anything else.",
      "Phone away, timer on, start.",
      "Today's target: follow the plan.",
      "Start early, finish early.",
      "Pick one topic, master it, move on.",
      "Short breaks, focused blocks.",
      "End your session with a quick self-test.",
      "Log your session the same day.",
      "Do the hard subject first.",
      "Consistency wins. Study today.",
      "50 minutes on, 10 minutes off.",
      "Know your goal for each session before you start.",
      "Review yesterday's topic for 10 minutes, then move on.",
      "Make today count, {you}."
    ]
  },

  // -------------------------------------------------------------------------
  plain: {
    intro: [
      "Race started. Hours and mastery are counted from today.",
      "Day one. Both of us start at 0 h.",
      "The race begins today.",
      "Starting today: hours, mastery and points per hour are tracked.",
      "First day of the race.",
      "Race on. Your free time today: {free} h."
    ],
    youSkipped: [
      "Yesterday: me {rh} h, you 0 h.",
      "No session logged yesterday.",
      "Yesterday was a planned day with no study logged.",
      "Yesterday's hours: me {rh}, you 0.",
      "You didn't log any study yesterday.",
      "Planned yesterday, studied 0 h.",
      "Last day: 0 h logged.",
      "Yesterday's log is empty.",
      "No study yesterday. Free time today: {free} h.",
      "Yesterday: 0 h for you.",
      "Result yesterday: me {rh} h, you 0 h.",
      "0 h logged on a planned day.",
      "Yesterday counted as a missed day.",
      "Missed day yesterday."
    ],
    rivalOff: [
      "Yesterday: you {yh} h. I took the day off.",
      "I didn't study yesterday. You did {yh} h.",
      "Yesterday's hours: you {yh}, me 0.",
      "You studied on my day off: {yh} h.",
      "Yesterday went to you: {yh} h to 0.",
      "My day off. Your {yh} h.",
      "You gained {yh} h on me yesterday.",
      "Rest day for me, {yh} h for you."
    ],
    youBeatMe: [
      "Yesterday: you {yh} h, me {rh} h.",
      "You studied {diff} h more than me yesterday.",
      "Yesterday's result: you won by {diff} h.",
      "Yesterday you did {yh} h. I did {rh} h.",
      "You were ahead yesterday by {diff} h.",
      "Yesterday's hours: you {yh}, me {rh}.",
      "Win for you yesterday: {yh} h vs {rh} h.",
      "You led yesterday.",
      "Yesterday's gap: {diff} h in your favour."
    ],
    farAhead: [
      "This week: me {rw} h, you {wh} h.",
      "I'm {gap} h ahead this week.",
      "Gap this week: {gap} h.",
      "Weekly hours: me {rw}, you {wh}.",
      "I lead by {gap} h over the last 7 days.",
      "Last 7 days: {gap} h difference.",
      "You're {gap} h behind this week.",
      "This week's lead: me, by {gap} h.",
      "Hours this week: {rw} (me) and {wh} (you).",
      "Current gap: {gap} h."
    ],
    slightlyAhead: [
      "I'm {gap} h ahead this week.",
      "This week: me {rw} h, you {wh} h.",
      "Gap: {gap} h.",
      "Small lead for me: {gap} h.",
      "Last 7 days: {gap} h between us.",
      "Weekly hours: me {rw}, you {wh}.",
      "Close race: {gap} h.",
      "{gap} h difference this week."
    ],
    youAhead: [
      "You're {gap} h ahead this week.",
      "This week: you {wh} h, me {rw} h.",
      "Your lead: {gap} h.",
      "Weekly hours: you {wh}, me {rw}.",
      "Last 7 days: you lead by {gap} h.",
      "You're ahead this week.",
      "Gap in your favour: {gap} h.",
      "This week's lead: you, by {gap} h."
    ],
    streak: [
      "Streak: {streak} days.",
      "{streak} days in a row.",
      "Current streak: {streak} days.",
      "You've studied {streak} days straight.",
      "Streak length: {streak}."
    ],
    masteryAhead: [
      "Mastery this week: me {rm}, you {ym}.",
      "I'm {mgap} mastery points ahead.",
      "Mastery gap: {mgap} points.",
      "This week's mastery points: {rm} (me), {ym} (you).",
      "I gained {mgap} more mastery points.",
      "Mastery lead: me.",
      "Last 7 days of mastery: me {rm}, you {ym}."
    ],
    youMasteryAhead: [
      "Mastery this week: you {ym}, me {rm}.",
      "You're {mgap} mastery points ahead.",
      "Mastery gap in your favour: {mgap}.",
      "You gained {mgap} more mastery points.",
      "Mastery lead: you.",
      "Last 7 days of mastery: you {ym}, me {rm}."
    ],
    efficiencyAhead: [
      "Points per hour: me {reff}, you {yeff}.",
      "My points per hour are higher this week.",
      "Efficiency this week: {reff} (me), {yeff} (you).",
      "I get more mastery per hour this week.",
      "Points per hour: I lead.",
      "Last 7 days, points per hour: me {reff}, you {yeff}."
    ],
    youMoreEfficient: [
      "Points per hour: you {yeff}, me {reff}.",
      "Your points per hour are higher this week.",
      "Efficiency this week: {yeff} (you), {reff} (me).",
      "You get more mastery per hour this week.",
      "Points per hour: you lead.",
      "Last 7 days, points per hour: you {yeff}, me {reff}."
    ],
    lessHoursMoreMastery: [
      "Fewer hours than me, more mastery than me.",
      "Hours: me ahead. Mastery: you ahead.",
      "You learned more on fewer hours this week.",
      "This week: less time, more mastery for you.",
      "More mastery from you with fewer hours."
    ],
    moreHoursLessMastery: [
      "More hours than me, less mastery than me.",
      "Hours: you ahead. Mastery: me ahead.",
      "You studied longer but gained fewer mastery points.",
      "This week: more time, less mastery for you.",
      "Your hours are higher, your mastery gain is lower."
    ],
    hoursNoMastery: [
      "{wh} h this week, 0 mastery points.",
      "Hours this week: {wh}. Mastery gained: 0.",
      "No mastery points this week yet.",
      "Mastery unchanged this week.",
      "This week: hours logged, no topics rated.",
      "Mastery points this week: 0."
    ],
    neutral: [
      "Free time today: {free} h.",
      "New day. The race continues.",
      "Today's log is empty so far.",
      "Race update: nothing logged today yet.",
      "Another day of the race.",
      "Hours this week so far: you {wh}.",
      "Today counts from now.",
      "Daily update: the race goes on.",
      "No changes since yesterday.",
      "Today: {free} h available.",
      "The race is open today.",
      "Next session: not logged yet.",
      "Today's hours: 0 so far.",
      "Status: race in progress.",
      "New day, new totals.",
      "The week keeps rolling.",
      "Free hours today: {free}.",
      "Update for {you}: race continues."
    ]
  }
};

/** Replies to YOUR trash talk, for the new tones. */
export const TONE_COMEBACKS: Record<Exclude<TalkTone, "playful">, Record<ComebackKind, string[]>> = {
  warm: {
    hoursAhead: [
      "Ha, thanks for the message! I'm {gap} h ahead, but you can catch up.",
      "Love the energy! Let's both study hard today.",
      "Nice one. I'm a little ahead, so show me what you've got.",
      "Haha, fair. {gap} h between us, and plenty of week left."
    ],
    youHoursAhead: [
      "You're {gap} h ahead, so you've earned that. Well done!",
      "Fair enough, you're leading. I'll try my best.",
      "Ha! You've got the hours to back it up. Great work.",
      "You're right, you're ahead this week. Keep going!"
    ],
    masteryAhead: [
      "Thanks! I'm a bit ahead on mastery, but you're doing well.",
      "Ha, good one. Try a quick self-test and you'll catch up.",
      "Love it. Let's both learn something new today.",
      "Nice message! {mgap} mastery points between us, very catchable."
    ],
    youMasteryAhead: [
      "You're learning faster than me. I'm impressed!",
      "Fair, your mastery is ahead. Well earned.",
      "Ha, you're right. You've learned more this week.",
      "Great work on mastery. You deserve to celebrate."
    ],
    moreEfficient: [
      "Thanks! My hours are going a bit further this week. You'll get there.",
      "Ha, nice. Try testing yourself as you go, it really helps.",
      "Good one! Let's both have a focused day.",
      "Love the confidence. Let's see how today goes."
    ],
    youMoreEfficient: [
      "You're studying smart. I can't argue with that!",
      "Fair, you get more from each hour. Nice!",
      "Ha, you're right. Your focus is great this week.",
      "Well said. Your efficiency is impressive."
    ],
    even: [
      "Ha, it's a close race! Let's both do well.",
      "Love it. Good luck today, I mean it.",
      "Nice message! We're nearly even, this will be fun.",
      "Thanks! Let's make it a good study day."
    ]
  },
  coach: {
    hoursAhead: [
      "Noted. I'm {gap} h ahead. Answer with a study block.",
      "Good energy. Now put it into a session.",
      "{gap} h gap. Close it, then talk.",
      "Message received. Your move: start the timer."
    ],
    youHoursAhead: [
      "You're {gap} h ahead. Fair. Keep it that way.",
      "You've earned it this week. Stay consistent.",
      "Good lead. Don't relax now.",
      "Fair point. Keep the hours coming."
    ],
    masteryAhead: [
      "I'm {mgap} mastery points ahead. Test yourself today.",
      "Noted. Close the mastery gap with practice questions.",
      "Confident words. Back them up with a self-test.",
      "Good message. Now rate your topics after today's session."
    ],
    youMasteryAhead: [
      "You're ahead on mastery. Good. Keep testing.",
      "Fair. Your learning is ahead. Keep the method.",
      "Earned. Now keep the hours steady too.",
      "Good work. Don't stop testing yourself."
    ],
    moreEfficient: [
      "My points per hour are {reff}. Focus harder in your blocks.",
      "Noted. Use active recall to raise your points per hour.",
      "Good energy. Put it into a phone-free session.",
      "Fair. Now study smarter: test, don't re-read."
    ],
    youMoreEfficient: [
      "Your hours are efficient. Now add more of them.",
      "Fair. Keep the same focus.",
      "Good method. Stay consistent with it.",
      "Earned. Keep the sessions sharp."
    ],
    even: [
      "We're even. Today's session decides it.",
      "Close race. Start your next block.",
      "Noted. Let's see who studies more today.",
      "Even for now. Follow your plan."
    ]
  },
  plain: {
    hoursAhead: [
      "Message received. I'm {gap} h ahead this week.",
      "Noted. Weekly gap: {gap} h in my favour.",
      "Thanks. Current lead: me, by {gap} h.",
      "Received. Hours this week: I lead."
    ],
    youHoursAhead: [
      "Message received. You're {gap} h ahead this week.",
      "Noted. Weekly gap: {gap} h in your favour.",
      "Thanks. Current lead: you, by {gap} h.",
      "Received. Hours this week: you lead."
    ],
    masteryAhead: [
      "Message received. I'm {mgap} mastery points ahead.",
      "Noted. Mastery this week: I lead.",
      "Thanks. Mastery gap: {mgap} points.",
      "Received. My mastery gain is higher this week."
    ],
    youMasteryAhead: [
      "Message received. You're {mgap} mastery points ahead.",
      "Noted. Mastery this week: you lead.",
      "Thanks. Mastery gap in your favour: {mgap}.",
      "Received. Your mastery gain is higher this week."
    ],
    moreEfficient: [
      "Message received. My points per hour: {reff}.",
      "Noted. Points per hour this week: I lead.",
      "Thanks. I get more mastery per hour this week.",
      "Received. Efficiency: me ahead."
    ],
    youMoreEfficient: [
      "Message received. Your points per hour are higher.",
      "Noted. Points per hour this week: you lead.",
      "Thanks. You get more mastery per hour this week.",
      "Received. Efficiency: you ahead."
    ],
    even: [
      "Message received. We're about even this week.",
      "Noted. The race is close.",
      "Thanks. No clear leader this week.",
      "Received. Even race so far."
    ]
  }
};

/** Medium/long: the key numbers for what the rival is talking about. */
export function numbersLine(situation: Situation): string {
  switch (situation) {
    case "youSkipped":
    case "rivalOff":
    case "youBeatMe":
      return "Yesterday: you {yh} h, me {rh} h. This week: you {wh} h, me {rw} h.";
    case "masteryAhead":
    case "youMasteryAhead":
    case "lessHoursMoreMastery":
    case "moreHoursLessMastery":
    case "hoursNoMastery":
      return "This week: you {wh} h and {ym} mastery points, me {rw} h and {rm} points.";
    case "efficiencyAhead":
    case "youMoreEfficient":
      return "Points per hour this week: you {yeff}, me {reff}.";
    case "streak":
      return "Streak: {streak} days. This week: you {wh} h, me {rw} h.";
    default:
      return "This week: you {wh} h, me {rw} h.";
  }
}

/** Long: a tip for today in the chosen tone. `next` is the first block of your daily plan. */
export function tipLine(tone: TalkTone, next: { subject: string; minutes: number } | null, freeHours: number, hasSubjects = true): string {
  if (!hasSubjects) {
    switch (tone) {
      case "warm": return "Add your subjects in Settings and I'll suggest what to study.";
      case "coach": return "Add your subjects in Settings to get a daily plan.";
      case "plain": return "No subjects yet: add them in Settings for a daily plan.";
      default: return "Add some subjects in Settings. Then we'll really race.";
    }
  }
  if (next) {
    const { subject, minutes } = next;
    switch (tone) {
      case "warm": return `Maybe start with ${subject} for ${minutes} min today?`;
      case "coach": return `Today: ${subject}, ${minutes} min. Start now.`;
      case "plain": return `Next in your plan: ${subject}, ${minutes} min.`;
      default: return `Today's move: ${subject}, ${minutes} min. Your turn.`;
    }
  }
  if (freeHours <= 0) {
    switch (tone) {
      case "warm": return "No study planned today. Enjoy the rest!";
      case "coach": return "Rest day in your plan. Recover well.";
      case "plain": return "No free time planned today.";
      default: return "Day off in your plan? Fine. I'm not taking one.";
    }
  }
  switch (tone) {
    case "warm": return "You've done today's plan. Anything extra is a bonus!";
    case "coach": return "Today's plan is done. Review or rest.";
    case "plain": return "Today's planned time is used up.";
    default: return "Plan done for today. Bonus hours still count.";
  }
}
