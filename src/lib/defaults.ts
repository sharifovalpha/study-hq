import type { AppData, Subject, Topic, Track } from "../types";
import { today } from "./dates";
import { uid } from "./id";

// Starter content so the app is useful on day one. Everything can be edited.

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
  const add = (trackId: string, name: string, hours: number, topicNames: string[]) => {
    const s: Subject = { id: uid(), trackId, name, weeklyTargetHours: hours };
    subjects.push(s);
    for (const t of topicNames) topics.push({ id: uid(), subjectId: s.id, name: t, mastery: 0, masteryLog: [] });
  };

  add(uni.id, "Calculus", 5, ["Limits", "Differentiation", "Integration", "Series", "Differential equations"]);
  add(uni.id, "Linear Algebra", 5, ["Vectors", "Matrices", "Determinants", "Linear systems", "Eigenvalues"]);
  add(uni.id, "Foundations of Physics", 5, ["Mechanics", "Waves", "Electricity", "Thermodynamics"]);
  add(uni.id, "Academic Communication Skills", 2, ["Essay structure", "Referencing", "Presentations"]);
  add(path.id, "Python", 4, ["Basics", "Functions", "Lists & dicts", "Classes", "NumPy"]);
  add(path.id, "Git & Linux", 1, ["Git basics", "GitHub", "Linux shell", "WSL2"]);
  add(path.id, "ROS 2", 1, ["Nodes & topics", "Launch files", "Sensors", "Navigation"]);
  add(luna.id, "Rover software", 3, ["Sensors", "Odometry", "Autonomy"]);
  add(luna.id, "Electronics", 2, ["Arduino", "Raspberry Pi", "Wiring & power"]);
  add(airbus.id, "Business idea", 2, ["Business model", "Poster"]);

  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    settings: { playerName: "Me", startDate: today(), availability: [3, 3, 3, 3, 2, 5, 4] },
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
