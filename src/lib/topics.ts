// ---------------------------------------------------------------------------
// Topic helpers: one shared list of topics per subject, used by Study session,
// Test result, Topic mastery, Library and Settings.
//
// Key ideas:
//  - Names are compared "loosely": extra spaces and capital letters are ignored,
//    so "integration " and "Integration" are the SAME topic (no duplicates).
//  - A new topic is only created when you SAVE something (a session, a rating…),
//    never while you are still typing.
//  - Deleting a topic that is used anywhere "archives" it instead: hidden from
//    suggestions and scores, but old sessions keep showing its name.
//
// Functions whose first argument is called `draft` CHANGE the data. Only call
// them inside update((draft) => …) so the change is saved and synced.
// ---------------------------------------------------------------------------

import type { TopicSize } from "./mastery";
import type { AppData, Topic } from "../types";
import { STARTER_TOPICS } from "./defaults";
import { newSeed, uid } from "./id";

/** Tidy a name for display: trim the ends and squash repeated spaces. "  Fourier   series " → "Fourier series". */
export function cleanTopicName(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}

/** The version of a name used for comparing: tidied and lower-case. */
export function topicKey(name: string): string {
  return cleanTopicName(name).toLowerCase();
}

/** The topics of one subject that are in use (not archived), A→Z. Used for suggestions and lists. */
export function activeTopics(data: AppData, subjectId: string): Topic[] {
  return data.topics
    .filter((t) => t.subjectId === subjectId && !t.archived)
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** The archived topics of one subject. */
export function archivedTopics(data: AppData, subjectId: string): Topic[] {
  return data.topics.filter((t) => t.subjectId === subjectId && t.archived);
}

/** Find a topic in a subject by name, ignoring spaces/capitals. Includes archived ones. */
export function findTopic(data: AppData, subjectId: string, name: string): Topic | undefined {
  const key = topicKey(name);
  if (!key) return undefined;
  return data.topics.find((t) => t.subjectId === subjectId && topicKey(t.name) === key);
}

/** The name to show for a topic id (also works for archived topics, so history keeps its names). */
export function topicName(data: AppData, topicId?: string): string {
  return data.topics.find((t) => t.id === topicId)?.name ?? "";
}

/**
 * Turns what you typed into a topic id, creating the topic if needed.
 *   ""                        → undefined (means "whole subject")
 *   matches an existing topic → that topic's id
 *   matches an archived topic → restores it and returns its id
 *   anything new              → creates a custom topic and returns its id
 */
export function resolveTopic(draft: AppData, subjectId: string, typed: string, size?: TopicSize): string | undefined {
  const name = cleanTopicName(typed);
  if (!name) return undefined;
  const existing = findTopic(draft, subjectId, name);
  if (existing) {
    existing.archived = false;
    return existing.id;
  }
  const topic: Topic = { id: uid(), subjectId, name, mastery: 0, masteryLog: [], custom: true };
  if (size && size !== "medium") topic.size = size; // only for brand-new topics; missing = medium
  draft.topics.push(topic);
  return topic.id;
}

/** Where a topic is used. If any number is above 0, deleting it would lose history. */
export function topicUsage(data: AppData, topicId: string) {
  const topic = data.topics.find((t) => t.id === topicId);
  return {
    sessions: data.sessions.filter((s) => s.topicId === topicId).length,
    tests: data.tests.filter((t) => t.topicId === topicId).length,
    materials: data.materials.filter((m) => m.topicId === topicId).length,
    ratings: topic?.masteryLog.length ?? 0
  };
}

/** Plain-English description of where a topic is used, e.g. "3 sessions and 1 test". */
export function describeUsage(usage: ReturnType<typeof topicUsage>): string {
  const parts: string[] = [];
  const add = (n: number, word: string) => n > 0 && parts.push(`${n} ${word}${n === 1 ? "" : "s"}`);
  add(usage.sessions, "session");
  add(usage.tests, "test result");
  add(usage.materials, "library item");
  add(usage.ratings, "mastery rating");
  if (parts.length <= 1) return parts.join("");
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

/**
 * Removes a custom topic. If it is used anywhere it is archived instead, so no
 * history is lost. Returns what happened. Built-in topics are never removed.
 */
export function removeTopic(draft: AppData, topicId: string): "deleted" | "archived" | "not-allowed" {
  const topic = draft.topics.find((t) => t.id === topicId);
  if (!topic || !topic.custom) return "not-allowed";
  const u = topicUsage(draft, topicId);
  if (u.sessions + u.tests + u.materials + u.ratings > 0) {
    topic.archived = true;
    return "archived";
  }
  draft.topics = draft.topics.filter((t) => t.id !== topicId);
  return "deleted";
}

/**
 * Renames a custom topic. Returns an error message for you to see, or null if it worked.
 * Refuses names that already exist in the subject (including archived ones).
 */
export function renameTopic(draft: AppData, topicId: string, newName: string): string | null {
  const topic = draft.topics.find((t) => t.id === topicId);
  if (!topic) return "Topic not found.";
  if (!topic.custom) return "Built-in topics can't be renamed.";
  const name = cleanTopicName(newName);
  if (!name) return "A topic needs a name.";
  const clash = findTopic(draft, topic.subjectId, name);
  if (clash && clash.id !== topicId) {
    return clash.archived
      ? `An archived topic called "${clash.name}" already exists. Restore it instead.`
      : `"${clash.name}" already exists in this subject.`;
  }
  topic.name = name;
  return null;
}

/**
 * Safe tidy-up that runs every time your data is loaded. It only FILLS IN
 * missing information; it never deletes or merges anything.
 *  - Older topics without a mastery history get an empty one.
 *  - Topics that are not one of the original starter topics are marked as
 *    yours ("custom"), so you can rename/delete them.
 *  - Missing settings get sensible defaults (including your secret rival seed).
 */
export function tidyData(input: AppData): AppData {
  const data = structuredClone(input);
  data.settings.playerName ??= "Me";
  // Rivals, version 2: neutral slots with secret levels. Data from before that
  // gets a brand-new seed once (so the earlier, level-revealing names and
  // colours can't be matched to the new rivals) and its rival photos are
  // unassigned – your own photo is kept. Saved right away (see StoreContext).
  if (data.settings.rivalsVersion !== 2) {
    data.settings.rivalSeed = newSeed();
    data.settings.photos = data.settings.photos?.you ? { you: data.settings.photos.you } : {};
    delete data.settings.rivalNames;
    data.settings.rivalsVersion = 2;
  }
  // Mastery scale 0–5 → 0–10 (once). Every rating and mastery goal ×2, so all
  // scores stay exactly the same (3/5 = 6/10 = 60%).
  if (data.settings.masteryScale !== 10) {
    for (const topic of data.topics) {
      topic.mastery = (topic.mastery ?? 0) * 2;
      topic.masteryLog = (Array.isArray(topic.masteryLog) ? topic.masteryLog : []).map((e) => ({ ...e, value: e.value * 2 }));
    }
    for (const goal of data.goals) if (goal.metric === "mastery") goal.target *= 2;
    data.settings.masteryScale = 10;
  }
  for (const topic of data.topics) {
    if (!Array.isArray(topic.masteryLog)) topic.masteryLog = [];
    if (typeof topic.mastery !== "number") topic.mastery = 0;
    if (topic.custom === undefined) {
      const subject = data.subjects.find((s) => s.id === topic.subjectId);
      const starters = (subject && STARTER_TOPICS[subject.name]) || [];
      const isStarter = starters.some((n) => topicKey(n) === topicKey(topic.name));
      if (!isStarter) topic.custom = true;
    }
  }
  return data;
}
