import type { AppData, Subject, Topic, Track } from "../types";
import { today } from "./dates";
import { newSeed, uid } from "./id";

// Starter content so the app is useful on day one. Everything can be edited.

/**
 * The starter topics for each starter subject. Kept in one list so the app can
 * tell built-in topics (fixed) apart from topics you created (editable).
 */
export const STARTER_TOPICS: Record<string, string[]> = {
  Calculus: ["Limits", "Differentiation", "Integration", "Series", "Differential equations"],
  "Linear Algebra": ["Vectors", "Matrices", "Determinants", "Linear systems", "Eigenvalues"],
  "Foundations of Physics": ["Mechanics", "Waves", "Electricity", "Thermodynamics"],
  "Academic Communication Skills": ["Essay structure", "Referencing", "Presentations"],
  Python: ["Basics", "Functions", "Lists & dicts", "Classes", "NumPy"],
  "Git & Linux": ["Git basics", "GitHub", "Linux shell", "WSL2"],
  "ROS 2": ["Nodes & topics", "Launch files", "Sensors", "Navigation"],
  "Rover software": ["Sensors", "Odometry", "Autonomy"],
  Electronics: ["Arduino", "Raspberry Pi", "Wiring & power"],
  "Business idea": ["Business model", "Poster"]
};

export function createDefaultData(): AppData {
  const tracks: Track[] = [
    { id: uid(), name: "University", color: "#38bdf8", weight: 5 },
    { id: uid(), name: "Learning Path", color: "#a78bfa", weight: 2 },
    { id: uid(), name: "Lunabotics", color: "#f97316", weight: 2 },
    { id: uid(), name: "Airbus", color: "#34d399", weight: 1 }
  ];
  const [uni, path, luna, airbus] = tracks;

  const subjects: Subject[] = [];
  const topics: Topic[] = [];
  const add = (trackId: string, name: string, hours: number) => {
    const s: Subject = { id: uid(), trackId, name, weeklyTargetHours: hours };
    subjects.push(s);
    for (const t of STARTER_TOPICS[name] ?? []) topics.push({ id: uid(), subjectId: s.id, name: t, mastery: 0, masteryLog: [] });
  };

  add(uni.id, "Calculus", 5);
  add(uni.id, "Linear Algebra", 5);
  add(uni.id, "Foundations of Physics", 5);
  add(uni.id, "Academic Communication Skills", 2);
  add(path.id, "Python", 4);
  add(path.id, "Git & Linux", 1);
  add(path.id, "ROS 2", 1);
  add(luna.id, "Rover software", 3);
  add(luna.id, "Electronics", 2);
  add(airbus.id, "Business idea", 2);

  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    settings: { rivalSeed: newSeed(), rivalsVersion: 2, masteryScale: 10, playerName: "Me", startDate: today(), availability: [3, 3, 3, 3, 2, 5, 4] },
    tracks,
    subjects,
    topics,
    materials: [],
    deadlines: [],
    goals: [],
    sessions: [],
    tests: []
  };
}

/**
 * A brand-new account: completely empty (no tracks, subjects or topics), so
 * every person starts from zero with their own setup. Home shows a short
 * "Getting started" guide until the first subject exists.
 * (createDefaultData above, with example subjects, is kept for the automatic tests.)
 */
export function createEmptyData(): AppData {
  const data = createDefaultData();
  // Rivals start switched off (turn them on in Settings → Your rivals), with a
  // kind tone and one-line messages ready for when they do.
  data.settings = { ...data.settings, rivalsOn: false, talkTone: "warm", talkLength: "short" };
  return { ...data, tracks: [], subjects: [], topics: [] };
}

