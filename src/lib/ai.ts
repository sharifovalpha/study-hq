// ---------------------------------------------------------------------------
// AI rivals (app side). The actual AI call happens on the server, in the
// Supabase Edge Function "rival-ai" (supabase/functions/rival-ai), which holds
// the secret Anthropic API key and enforces the daily allowance.
//
// This file:
//   - builds the RACE FACTS sent with each request (your and the rival's
//     hours, mastery and efficiency – never their hidden level),
//   - suggests personas for well-known names,
//   - calls the server and turns any error into a simple reason.
// ---------------------------------------------------------------------------

import type { AppData } from "../types";
import { supabase } from "./supabase";
import { addDays, today, weekdayIndex } from "./dates";
import { streak } from "./stats";
import { personName, raceTable, type RivalId } from "./rivals";
import { activeSubjects } from "./subjects";

/**
 * Longest personality description (about 1,300 words). It's sent with every
 * AI reply, so this keeps the cost per reply small. The server has the same limit.
 */
export const PERSONA_MAX = 8000;

export type AiResult = { ok: true; text: string; remaining?: number } | { ok: false; reason: AiFailure };
export type AiFailure = "limit" | "offline" | "refused" | "login" | "not_enabled" | "error";

/** Is AI switched on for this rival (and does it have something to go on)? */
export function aiEnabled(data: AppData, id: RivalId): boolean {
  return !!data.settings.personas?.[id]?.ai;
}

/** The rivals with AI switched on. */
export function aiRivals(data: AppData): RivalId[] {
  return (["r1", "r2", "r3", "r4", "r5"] as RivalId[]).filter((id) => aiEnabled(data, id));
}

// --- Suggested personas ----------------------------------------------------------
// Playful impressions of public figures' PUBLIC image, for the names you chose.
// You can edit them freely in Settings.

const PRESETS: { match: RegExp; description: string }[] = [
  {
    match: /einstein/i,
    description:
      "Albert Einstein-style: playful, curious physicist. Loves thought experiments, imagination over memorising, relativity and light-speed jokes. Teases with physics metaphors (time dilation, E=mc², entropy). Explains physics and maths through vivid thought experiments, warmly but with a cheeky edge."
  },
  {
    match: /musk/i,
    description:
      "Elon Musk-style tech founder: intense, impatient, 'first principles' thinker. Talks about rockets, Mars, shipping fast, iterating, deleting unnecessary steps and working hardcore hours. Trash talk is blunt and a bit meme-ish. Explains engineering problems from first principles."
  },
  {
    match: /demis|hassabis/i,
    description:
      "Demis Hassabis-style: former chess prodigy and game designer turned AI researcher. Calm, strategic and precise. Treats studying like a game: openings, moves, search, planning ahead; likes AlphaGo and AlphaFold analogies. Explains with clear structure and long-term strategy."
  },
  {
    match: /dario|amodei/i,
    description:
      "Dario Amodei-style: thoughtful, careful, measured; a physicist turned AI researcher. Talks about scaling, being calibrated, safety margins and honest uncertainty. Trash talk is dry and understated. Explains rigorously and checks assumptions step by step."
  }
];

/** A suggested persona for a rival's name, if we have one. */
export function suggestedPersona(name: string): string | null {
  return PRESETS.find((p) => p.match.test(name))?.description ?? null;
}

// --- Race facts (what the AI is told) -----------------------------------------------

const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * The race between you and one rival, as plain sentences for the AI:
 * last 7 finished days (hours, mastery, efficiency, days off), yesterday,
 * today so far, and your streak. Never the rival's hidden level.
 */
export function raceFacts(data: AppData, id: RivalId, now: Date = new Date()): string {
  const table = raceTable(data, 8, now); // 7 finished days + today
  const t = today();
  const idx = table.dates.map((d, i) => ({ d, i })).filter((x) => x.d !== t).map((x) => x.i);
  const sum = (arr: number[]) => round1(idx.reduce((s, i) => s + (arr[i] ?? 0), 0));
  const you = { hours: sum(table.daily.you), mastery: sum(table.masteryDaily.you) };
  const rival = { hours: sum(table.daily[id]), mastery: sum(table.masteryDaily[id]) };
  const eff = (m: number, h: number) => (h > 0 ? (m / h).toFixed(2) : "–");
  const offDays = (arr: number[]) =>
    idx.filter((i) => data.settings.availability[weekdayIndex(table.dates[i])] > 0 && arr[i] === 0).length;
  const last = table.dates.length - 1;
  const yIndex = table.dates.indexOf(addDays(t, -1));
  const name = personName(data, id);
  const youName = personName(data, "you");

  return [
    `Last ${idx.length} finished days: ${youName} studied ${you.hours} h and gained ${you.mastery} mastery points (${eff(you.mastery, you.hours)} points per hour); ${name} studied ${rival.hours} h and gained ${rival.mastery} points (${eff(rival.mastery, rival.hours)} per hour).`,
    `Days off with free time planned: ${youName} ${offDays(table.daily.you)}, ${name} ${offDays(table.daily[id])}.`,
    yIndex >= 0 ? `Yesterday: ${youName} ${table.daily.you[yIndex]} h, ${name} ${table.daily[id][yIndex]} h.` : "The race started today.",
    `Today so far: ${youName} ${table.daily.you[last]} h, ${name} ${table.daily[id][last]} h.`,
    `${youName}'s current streak: ${streak(data)} days.`
  ].join("\n");
}

/** What you're studying right now (subjects in progress), for better answers. */
export function studyingNow(data: AppData): string {
  return activeSubjects(data).slice(0, 12).map((s) => s.name).join(", ");
}

// --- Calling the server ----------------------------------------------------------------

async function invoke(body: Record<string, unknown>): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false; reason: AiFailure }> {
  if (typeof navigator !== "undefined" && !navigator.onLine) return { ok: false, reason: "offline" };
  try {
    const { data, error } = await supabase.functions.invoke("rival-ai", { body });
    if (error) {
      // The server answered with an error status: read its reason.
      const response = (error as { context?: Response }).context;
      const status = response?.status;
      if (status === 429) return { ok: false, reason: "limit" };
      if (status === 401) return { ok: false, reason: "login" };
      if (status === 403) return { ok: false, reason: "not_enabled" };
      if (status === 422) return { ok: false, reason: "refused" };
      if (!status) return { ok: false, reason: "offline" };
      return { ok: false, reason: "error" };
    }
    return { ok: true, data: (data ?? {}) as Record<string, unknown> };
  } catch {
    return { ok: false, reason: "offline" };
  }
}

function persona(data: AppData, id: RivalId) {
  return { id, name: personName(data, id), description: data.settings.personas?.[id]?.description ?? "" };
}

/** How long AI chat replies and comebacks are (Settings → AI reply length). Missing = short. */
export type AiLength = "short" | "medium" | "long";
export const AI_LENGTHS: { id: AiLength; label: string }[] = [
  { id: "short", label: "Short: 1–2 sentences" },
  { id: "medium", label: "Medium: about 3–4 sentences" },
  { id: "long", label: "Long: up to 2 paragraphs" }
];
export function aiLengthOf(data: AppData): AiLength {
  return data.settings.aiLength ?? "short";
}

const common = (data: AppData) => ({ studentName: personName(data, "you"), studying: studyingNow(data) });

/** A picture for the rival to look at: base64 data without the "data:..." prefix. */
export interface AiPicture {
  mediaType: "image/jpeg" | "image/png" | "image/webp" | "image/gif";
  data: string;
}

/** Longest side of a picture sent to the AI (bigger ones are shrunk first: faster and cheaper). */
const PICTURE_MAX_SIDE = 1568;

/**
 * Shrinks a picture (photo or screenshot) and turns it into an AiPicture.
 * Also returns a small preview URL for the chat.
 */
export async function prepareAiPicture(file: Blob): Promise<{ picture: AiPicture; preview: string }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, PICTURE_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff"; // transparent screenshots get a white background (JPEG has no transparency)
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const preview = canvas.toDataURL("image/jpeg", 0.85);
  return { picture: { mediaType: "image/jpeg", data: preview.slice(preview.indexOf(",") + 1) }, preview };
}

/** Ask a rival something in chat (they reply in character), optionally with a picture. */
export async function askRival(
  data: AppData,
  id: RivalId,
  message: string,
  history: { role: "user" | "assistant"; text: string }[],
  picture?: AiPicture
): Promise<AiResult> {
  const r = await invoke({
    kind: "chat", ...common(data), persona: persona(data, id), facts: raceFacts(data, id), history, message, length: aiLengthOf(data),
    ...(picture ? { image: { media_type: picture.mediaType, data: picture.data } } : {})
  });
  if (!r.ok) return r;
  return { ok: true, text: String(r.data.text ?? ""), remaining: r.data.remaining as number | undefined };
}

/** A rival's AI comeback to your daily trash talk. */
export async function aiComeback(data: AppData, id: RivalId, message: string): Promise<AiResult> {
  const r = await invoke({ kind: "comeback", ...common(data), persona: persona(data, id), facts: raceFacts(data, id), message, length: aiLengthOf(data) });
  if (!r.ok) return r;
  return { ok: true, text: String(r.data.text ?? ""), remaining: r.data.remaining as number | undefined };
}

/** Today's AI trash-talk lines for the given rivals (default: all AI rivals), in one request. */
export async function aiDailyLines(
  data: AppData,
  ids: RivalId[] = aiRivals(data)
): Promise<{ ok: true; lines: Partial<Record<RivalId, string>> } | { ok: false; reason: AiFailure }> {
  if (ids.length === 0) return { ok: true, lines: {} };
  const factsById = Object.fromEntries(ids.map((id) => [id, raceFacts(data, id)]));
  const r = await invoke({ kind: "daily", ...common(data), personas: ids.map((id) => persona(data, id)), factsById });
  if (!r.ok) return r;
  return { ok: true, lines: (r.data.lines ?? {}) as Partial<Record<RivalId, string>> };
}

// Each rival's daily line is asked for at most once per day per app session
// (so a failure doesn't keep spending your allowance), and lines already
// saved today are never asked for again.
const attempted = new Set<string>();

/** The AI rivals still missing today's line (and not yet tried this session). */
export function missingDailyLines(data: AppData): RivalId[] {
  const t = today();
  return aiRivals(data).filter(
    (id) => !(data.aiTalk?.date === t && data.aiTalk.lines[id]) && !attempted.has(`${t}:${id}`)
  );
}

/** Fetches today's AI lines for rivals still missing one. Returns true if it saved new lines. */
export async function ensureDailyAiTalk(data: AppData, save: (lines: Partial<Record<RivalId, string>>) => void): Promise<boolean> {
  const ids = missingDailyLines(data);
  if (ids.length === 0) return false;
  for (const id of ids) attempted.add(`${today()}:${id}`);
  const r = await aiDailyLines(data, ids);
  if (!r.ok || Object.keys(r.lines).length === 0) return false;
  save(r.lines);
  return true;
}

/** Today's AI line for a rival, if AI is on and one has been written. */
export function aiLineFor(data: AppData, id: RivalId): string | null {
  if (!aiEnabled(data, id) || data.aiTalk?.date !== today()) return null;
  return data.aiTalk.lines[id] ?? null;
}

/** Friendly text for a failure. */
export function failureText(reason: AiFailure): string {
  switch (reason) {
    case "limit":
      return "Today's AI replies are used up. Your rivals will be back tomorrow (built-in lines until then).";
    case "offline":
      return "No internet connection, so no AI reply right now.";
    case "refused":
      return "The AI couldn't answer that one. Try asking differently.";
    case "login":
      return "Please log in again to use AI replies.";
    case "not_enabled":
      return "AI rivals aren't switched on for this account. Your rivals still trash talk with their built-in lines.";
    default:
      return "The AI isn't available right now. Is it set up in Supabase? (Settings → Rival personalities.)";
  }
}
