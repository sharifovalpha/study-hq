// ---------------------------------------------------------------------------
// Data model. Everything the app knows lives in one AppData object, which is
// saved as a whole (in the browser now, in Supabase later).
// Dates are stored as "YYYY-MM-DD" strings so they are easy to compare.
// ---------------------------------------------------------------------------

import type { Scene } from "./lib/labScene";
import type { SessionSize } from "./lib/mastery";
import type { Appearance } from "./lib/appearance";
import type { TalkLength, TalkTone } from "./lib/talkTones";

export type ID = string;

/** A big area of your life, e.g. "University" or "Lunabotics". */
export interface Track {
  id: ID;
  name: string;
  color: string;
  /** How much this track counts toward your Overall rating (relative). */
  weight: number;
  /** Set when you mark the whole track as completed (YYYY-MM-DD). History is kept. */
  completedAt?: string;
}

/** A subject inside a track, e.g. "Calculus" inside "University". */
export interface Subject {
  id: ID;
  trackId: ID;
  name: string;
  /** Hours per week you intend to spend. Used for the Consistency score. */
  weeklyTargetHours: number;
  /**
   * Set when you mark the subject as completed (YYYY-MM-DD). Its sessions,
   * tests and mastery are kept; from this day it no longer counts against you.
   */
  completedAt?: string;
}

/** One mastery rating of a topic. */
export interface MasteryEntry {
  date: string;
  /** 0–10 */
  value: number;
  /** The study session this rating came from (missing for ratings made before sessions carried them). */
  sessionId?: ID;
  /** "test" = worked out from your test results; "manual" = you picked it. Missing = older rating. */
  source?: "test" | "manual";
  /** How much material the session covered (from 20 Dec 2026). Missing = medium. */
  size?: SessionSize;
}

/** A topic inside a subject, e.g. "Eigenvalues". mastery is 0–10. */
export interface Topic {
  id: ID;
  subjectId: ID;
  name: string;
  /** Current mastery, 0 (not started) to 10 (could teach it). */
  mastery: number;
  /** Every change to mastery, so past months can be scored fairly. */
  masteryLog: MasteryEntry[];
  /** true = you created it (you can rename/delete it). Missing = built-in starter topic. */
  custom?: boolean;
  /**
   * true = "deleted" but still used by old sessions/tests/materials/ratings.
   * Hidden from suggestions and scores, but its name stays in your history.
   */
  archived?: boolean;
}

export type MaterialKind = "link" | "youtube" | "file";

export interface Material {
  id: ID;
  subjectId: ID;
  topicId?: ID;
  kind: MaterialKind;
  title: string;
  url?: string;
  /** For uploaded files: key of the file in file storage. */
  fileKey?: string;
  fileName?: string;
  fileSize?: number;
  fileType?: string;
  note?: string;
  createdAt: string;
}

/** A deadline / task with a due date. */
export interface Deadline {
  id: ID;
  title: string;
  subjectId?: ID;
  dueDate: string;
  estimatedHours: number;
  doneAt?: string;
}

export type GoalMetric = "hours" | "score" | "mastery";

/** A measurable goal, e.g. "20 hours of Calculus by 31 Dec". */
export interface Goal {
  id: ID;
  title: string;
  subjectId?: ID;
  metric: GoalMetric;
  /** hours: total hours. score: average test %. mastery: average topic mastery 0–10. */
  target: number;
  startDate: string;
  deadline: string;
}

/** One block of study you actually did. */
export interface StudySession {
  id: ID;
  subjectId: ID;
  topicId?: ID;
  date: string;
  minutes: number;
  note?: string;
  /** Minutes measured by the in-app timer (the rest was typed in). See lib/integrity.ts. */
  timedMinutes?: number;
  /** The day it was logged. Missing = logged before honesty checks existed (counts fully). */
  loggedOn?: string;
}

/** A practice test, quiz or real exam result. */
export interface TestResult {
  id: ID;
  subjectId: ID;
  topicId?: ID;
  title: string;
  date: string;
  score: number;
  maxScore: number;
  /** The study session this test was logged with. Missing = older, separately entered test. */
  sessionId?: ID;
}

/** Free study hours per weekday. Index 0 = Monday … 6 = Sunday. */
export type WeeklyAvailability = [number, number, number, number, number, number, number];

export interface Settings {
  /** Your look: theme, accent colour, font, text size, background. Missing = default (Midnight). */
  appearance?: Appearance;
  /** Name printed on your player card. */
  playerName: string;
  /** Your name in the race (Rivals page, trash talk, pop-ups). Missing = your player card name. */
  raceName?: string;
  /** Mastery scale in use: 10. Missing = the old 0–5 scale (converted once on load). */
  masteryScale?: number;
  /** Show a rival's trash talk when you open the app. Missing = on. */
  popups?: boolean;
  /**
   * AI personas (Claude) per rival slot: whether AI is on for that rival, and
   * the character description you wrote. Off unless you switch it on.
   */
  personas?: Partial<Record<"r1" | "r2" | "r3" | "r4" | "r5", { ai: boolean; description: string }>>;
  /**
   * Whether rivals are switched on. Missing = on (older accounts);
   * new accounts start with rivals off until they switch them on.
   */
  rivalsOn?: boolean;
  /** How the built-in trash talk sounds. Missing = "playful" (the original lines). */
  talkTone?: TalkTone;
  /** How much rivals say. Missing = "short" (one line). */
  talkLength?: TalkLength;
  /** How long AI rivals' chat replies and comebacks are. Missing = "short". */
  aiLength?: "short" | "medium" | "long";
  /** The day you started using the app; rivals start racing from here. */
  startDate: string;
  availability: WeeklyAvailability;
  /**
   * Secret random text that drives your rivals' unpredictable behaviour.
   * Created automatically once; the same seed always gives the same rivals.
   */
  rivalSeed?: string;
  /** Your uploaded photos: "you" or a rival slot ("r1"–"r5") → the file's storage key. */
  photos?: Partial<Record<"you" | "r1" | "r2" | "r3" | "r4" | "r5", string>>;
  /** The names you gave your rivals (slot → name). Missing = "Rival 1"… */
  rivalNames?: Partial<Record<"r1" | "r2" | "r3" | "r4" | "r5", string>>;
  /**
   * Version of the rival setup. 2 = neutral slots with secret levels.
   * Older data is reshuffled once (new seed) so earlier names can't give levels away.
   */
  rivalsVersion?: number;
}

/** Your own daily trash talk, aimed at one rival. One per day; editable until midnight. */
export interface MyTalk {
  id: ID;
  date: string;
  /** Which rival slot it's aimed at ("r1"–"r5"). */
  rivalId: "r1" | "r2" | "r3" | "r4" | "r5";
  text: string;
  /** The rival's AI-written comeback (when AI is on for that rival). */
  aiReply?: string;
}

/** One message in a chat with a rival. */
export interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  date: string;
  /**
   * Set when you sent a picture with this message. The picture itself is NOT
   * saved (only shown while the chat is open); later the message shows "📷 picture".
   */
  pictureKey?: string;
}

export interface AppData {
  version: 1;
  updatedAt: string;
  settings: Settings;
  tracks: Track[];
  subjects: Subject[];
  topics: Topic[];
  materials: Material[];
  deadlines: Deadline[];
  goals: Goal[];
  sessions: StudySession[];
  tests: TestResult[];
  /** Your daily trash talk to rivals (missing in older data = none yet). */
  myTalk?: MyTalk[];
  /** Today's AI-written trash talk lines (one request per day, kept so it isn't paid for twice). */
  aiTalk?: { date: string; lines: Partial<Record<"r1" | "r2" | "r3" | "r4" | "r5", string>> };
  /** Your chats with each rival (the most recent messages are kept). */
  aiChats?: Partial<Record<"r1" | "r2" | "r3" | "r4" | "r5", ChatMessage[]>>;
  /** Your choices for today's plan on Home (ignored once the date has passed). */
  dayPlan?: DayPlanChoices;
  /** Lab scenes you saved (vectors, planes … in 2D/3D). Missing = none yet. */
  labScenes?: Scene[];
}

/** What you decided for today's plan: these always beat the algorithm. */
export interface DayPlanChoices {
  date: string;
  /** Study time for today in minutes, if you changed it (else: Plan's free hours). */
  minutes?: number;
  /** "I want to study this today": put first, in this order. */
  picks: { subjectId: ID; minutes: number }[];
  /** Subjects left out of today's plan. */
  skips: ID[];
}
