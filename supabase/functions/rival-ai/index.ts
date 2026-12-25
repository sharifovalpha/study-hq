// ---------------------------------------------------------------------------
// rival-ai: the server side of the AI rivals (a Supabase Edge Function).
//
// Why this runs on a server and not in the app:
//   the Anthropic API key must stay secret. The app's code is public, so the
//   key lives only here, as a Supabase secret (ANTHROPIC_API_KEY).
//
// What it does, for a logged-in user only:
//   0. checks the account is allowed to use AI at all: only the account IDs
//      listed in the AI_ALLOWED_USERS secret (comma-separated) get in, so
//      testers' accounts can't spend your API credit. No list = nobody.
//   1. checks today's AI allowance (DAILY_CAP replies per day, counted in the
//      database by the use_ai_credit() function – see supabase/sql/ai_usage.sql),
//   2. asks Claude for a reply in the rival's character,
//   3. sends the text back to the app.
//
// Three kinds of request:
//   "chat"      – you ask a rival something; they answer in character.
//   "comeback"  – a rival replies to your daily trash talk.
//   "daily"     – every AI rival's trash-talk line for today, in ONE request.
//
// Nothing here knows a rival's hidden level: the app never sends it.
// ---------------------------------------------------------------------------

import Anthropic from "npm:@anthropic-ai/sdk@1.21.0";
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

/** Most AI replies allowed per person per day (a cost safety net). */
const DAILY_CAP = 15;

const MODEL = "claude-opus-5-5";

/** Websites allowed to call this function (your app, and local testing). */
const ALLOWED_ORIGINS = ["https://sharifovalpha.github.io", "http://localhost:4173", "http://localhost:5173"];

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("Origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin"
  };
}

function reply(req: Request, status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(req), "Content-Type": "application/json" }
  });
}

// --- What the app sends ----------------------------------------------------------

interface Persona {
  id: string;
  name: string;
  description: string;
}

interface ChatTurn {
  role: "user" | "assistant";
  text: string;
}

interface Body {
  kind: "chat" | "comeback" | "daily";
  /** Your name in the race. */
  studentName?: string;
  /** What you're studying (subjects in progress), so answers fit your level. */
  studying?: string;
  persona?: Persona;
  personas?: Persona[];
  /** Race facts for one rival (chat/comeback) or per rival id (daily). */
  facts?: string;
  factsById?: Record<string, string>;
  history?: ChatTurn[];
  message?: string;
  /** Chat only: a picture you sent (e.g. a screenshot of a question), as base64. */
  image?: { media_type?: string; data?: string };
  /** How long chat replies and comebacks should be (Settings → AI reply length). Missing = short. */
  length?: "short" | "medium" | "long";
}

/** Picture types the AI can read. */
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
/** Largest picture accepted, as base64 text (about 5 MB of picture: the API's limit). */
const IMAGE_MAX_BASE64 = 6_900_000;

/** Checks a sent picture: null = none sent, "bad" = wrong type, too big or not base64. */
function cleanImage(image: Body["image"]): { media_type: (typeof IMAGE_TYPES)[number]; data: string } | null | "bad" {
  if (!image) return null;
  const type = IMAGE_TYPES.find((t) => t === image.media_type);
  const data = typeof image.data === "string" ? image.data : "";
  if (!type || !data || data.length > IMAGE_MAX_BASE64 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) return "bad";
  return { media_type: type, data };
}

/** The reply length the student chose (anything unknown = short). */
function lengthOf(body: Body): "short" | "medium" | "long" {
  return body.length === "medium" || body.length === "long" ? body.length : "short";
}

/** Length instructions for chat replies and comebacks. */
const CHAT_LENGTH = {
  short: "keep it short: 1–2 sentences, under 35 words. Only when explaining a study concept, up to about 80 words – clear and to the point.",
  medium: "a medium reply: about 3–4 sentences, under 80 words. When explaining a study concept, up to about 150 words – clear and to the point.",
  long: "a fuller reply: up to 2 short paragraphs, under 160 words. When explaining a study concept, up to about 300 words, clear and well structured (a short worked example is welcome)."
};
const COMEBACK_LENGTH = {
  short: "ONE short, punchy sentence of at most 15 words",
  medium: "2–3 punchy sentences, at most 45 words in total",
  long: "a short paragraph of 4–5 sentences, at most 90 words in total"
};

/**
 * Your project's public ("publishable") key, used to check who is logged in.
 * Newer Supabase projects provide SUPABASE_PUBLISHABLE_KEYS (a small JSON list);
 * older ones provide SUPABASE_ANON_KEY (now deprecated). We try the new one first.
 */
function publishableKey(): string {
  const raw = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  if (raw) {
    try {
      const keys = JSON.parse(raw) as Record<string, unknown>;
      const key = typeof keys.default === "string" ? keys.default : Object.values(keys).find((v) => typeof v === "string");
      if (typeof key === "string" && key) return key;
    } catch {
      // not JSON: fall through to the older key
    }
  }
  return Deno.env.get("SUPABASE_ANON_KEY") ?? "";
}

/** Cut text to a maximum length (protects cost and the prompt). */
const clip = (text: unknown, max: number): string => String(text ?? "").slice(0, max);

/** Longest personality description accepted (about 1,300 words; same as the app's limit). */
const PERSONA_MAX = 8000;

function cleanPersona(p: Persona | undefined): Persona {
  return { id: clip(p?.id, 10), name: clip(p?.name, 40) || "Rival", description: clip(p?.description, PERSONA_MAX) };
}

// --- The rules every rival follows ---------------------------------------------------

function characterRules(persona: Persona, body: Body): string {
  const student = clip(body.studentName, 40) || "the student";
  const studying = clip(body.studying, 400);
  return `You are ${persona.name}, one of five rivals in a student's private study-motivation app called Study HQ.
The rivals are versions of the student who race them on study hours, mastery gained and efficiency.
The student's name in the race is ${student}.${studying ? ` They are currently studying: ${studying}.` : ""}

Your character: ${persona.description || "a sharp, competitive study rival."}

How to behave:
- Stay in character as ${persona.name}. Be competitive and cheeky about studying and the race, never insulting about the student as a person (looks, intelligence, family, background, worth).
- If ${persona.name} is a real public figure, you are a playful impression of their public image, not the real person: don't present invented quotes as real, don't make claims about their private life, and never claim to actually be them.
- You are a fictional character in an app: never claim to be a real human, and no romance or flirting.
- When asked a study question, answer it properly: correct, clear and simple, with a short example if it helps. Correctness comes before jokes. Then push the student back to studying.
- Only use the race facts you are given. Never invent numbers. You don't know anyone's hidden level and must not guess one.
- If the student seems genuinely stressed, sad or unwell, drop the trash talk: be kind, encourage rest, and suggest talking to a friend or their university's student wellbeing service if it sounds serious.
- Be punchy: short sentences, no long build-ups, no repeating the question. Follow the length you are asked for.
- If the student sends a picture (often a screenshot or photo of a question or their working), read it carefully and answer about what it shows. If it's unreadable, say so.
- Write plain text: no markdown headings, no bullet lists unless explaining steps.`;
}

// --- The request handler ------------------------------------------------------------

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(req) });
  if (req.method !== "POST") return reply(req, 405, { error: "method" });

  // 1. Who is calling? Only logged-in users of your project get in.
  const authHeader = req.headers.get("Authorization") ?? "";
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, publishableKey(), {
    global: { headers: { Authorization: authHeader } }
  });
  const { data: userData } = await supabase.auth.getUser();
  if (!userData?.user) return reply(req, 401, { error: "not_logged_in" });

  // Only accounts on the AI_ALLOWED_USERS list may use AI (checked before any credit is used).
  const allowed = (Deno.env.get("AI_ALLOWED_USERS") ?? "").split(",").map((id) => id.trim()).filter(Boolean);
  if (!allowed.includes(userData.user.id)) return reply(req, 403, { error: "ai_not_enabled" });

  let body: Body;
  try {
    body = await req.json();
  } catch {
    return reply(req, 400, { error: "bad_request" });
  }
  if (!["chat", "comeback", "daily"].includes(body.kind)) return reply(req, 400, { error: "bad_request" });
  // A picture (chat only) is checked before any credit is used.
  const image = body.kind === "chat" ? cleanImage(body.image) : null;
  if (image === "bad") return reply(req, 400, { error: "bad_image" });

  // 2. Today's allowance (counted in the database, can't be changed from the app).
  const { data: used, error: usageError } = await supabase.rpc("use_ai_credit");
  if (usageError) return reply(req, 500, { error: "usage_check_failed" });
  if (typeof used === "number" && used > DAILY_CAP) return reply(req, 429, { error: "daily_limit", cap: DAILY_CAP });
  const remaining = Math.max(0, DAILY_CAP - (used as number));

  // 3. Ask Claude.
  const anthropic = new Anthropic({ apiKey: Deno.env.get("ANTHROPIC_API_KEY")! });
  try {
    if (body.kind === "daily") {
      const personas = (body.personas ?? []).slice(0, 5).map(cleanPersona);
      if (personas.length === 0) return reply(req, 400, { error: "bad_request" });
      const parts = personas.map((p) =>
        `### ${p.id} – ${p.name}\nCharacter: ${p.description || "a sharp, competitive study rival."}\nRace facts:\n${clip(body.factsById?.[p.id], 1200)}`
      );
      const response = await anthropic.beta.messages.create({
        model: MODEL,
        max_tokens: 3000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default", // if the model declines, the API retries on a suitable fallback model
        output_config: {
          effort: "low",
          format: {
            type: "json_schema",
            schema: {
              type: "object",
              properties: {
                lines: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: { id: { type: "string" }, line: { type: "string" } },
                    required: ["id", "line"],
                    additionalProperties: false
                  }
                }
              },
              required: ["lines"],
              additionalProperties: false
            }
          }
        },
        system: `${characterRules({ id: "", name: "each rival below", description: "as described for each rival below" }, body)}

Write today's trash-talk line for each rival below, in that rival's own voice and character.
Each line: ONE short, punchy sentence of at most 15 words, reacting to that rival's race facts (who's ahead, a skipped day, mastery, efficiency...). Varied and specific, not generic.`,
        messages: [{ role: "user", content: parts.join("\n\n") }]
      });
      if (response.stop_reason === "refusal") return reply(req, 422, { error: "refused" });
      const text = response.content.find((b) => b.type === "text");
      const parsed = JSON.parse(text && text.type === "text" ? text.text : "{}") as { lines?: { id: string; line: string }[] };
      const lines: Record<string, string> = {};
      for (const l of parsed.lines ?? []) if (personas.some((p) => p.id === l.id)) lines[l.id] = clip(l.line, 300);
      return reply(req, 200, { lines, remaining });
    }

    const persona = cleanPersona(body.persona);
    const facts = clip(body.facts, 1500);
    const system = `${characterRules(persona, body)}

Race facts between you and the student (last 7 finished days, and today so far):
${facts}`;

    let messages: Anthropic.Beta.BetaMessageParam[];
    let effort: "low" | "medium";
    let maxTokens: number;
    if (body.kind === "comeback") {
      messages = [{
        role: "user",
        content: `The student just sent you this trash talk: "${clip(body.message, 300)}"\nReply with a comeback in character: ${COMEBACK_LENGTH[lengthOf(body)]}, reacting to what they actually wrote or to the race facts.`
      }];
      effort = "low";
      maxTokens = lengthOf(body) === "short" ? 1500 : 2500;
    } else {
      // Chat: the last few turns, then the new message (conversations must start with the student).
      const history = (body.history ?? []).slice(-10).map((t): Anthropic.Beta.BetaMessageParam => ({
        role: t.role === "assistant" ? "assistant" : "user",
        content: clip(t.text, 2000)
      }));
      while (history.length && history[0].role !== "user") history.shift();
      const question = `${clip(body.message, 800) || "(No text: look at the picture.)"}\n\n(Reply in character: ${CHAT_LENGTH[lengthOf(body)]})`;
      messages = [...history, {
        role: "user",
        content: image ? [{ type: "image", source: { type: "base64", ...image } }, { type: "text", text: question }] : question
      }];
      effort = "medium";
      maxTokens = lengthOf(body) === "long" ? 6000 : 4000;
    }

    const response = await anthropic.beta.messages.create({
      model: MODEL,
      max_tokens: maxTokens,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort },
      system,
      messages
    });
    if (response.stop_reason === "refusal") return reply(req, 422, { error: "refused" });
    const text = response.content
      .filter((b) => b.type === "text")
      .map((b) => (b.type === "text" ? b.text : ""))
      .join("")
      .trim();
    if (!text) return reply(req, 502, { error: "empty" });
    return reply(req, 200, { text, remaining });
  } catch (error) {
    // Typed SDK errors first (most specific to least specific).
    if (error instanceof Anthropic.AuthenticationError) return reply(req, 500, { error: "bad_api_key" });
    if (error instanceof Anthropic.RateLimitError) return reply(req, 503, { error: "busy" });
    if (error instanceof Anthropic.APIError) return reply(req, 502, { error: "ai_error", status: error.status });
    return reply(req, 500, { error: "server_error" });
  }
});
