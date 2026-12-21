// Automatic checks for the trash-talk tones and lengths. Run with: npm test
import { describe, expect, it } from "vitest";
import { createDefaultData, createEmptyData } from "../defaults";
import { addDays } from "../dates";
import { RIVAL_IDS, rivalsOn } from "../rivals";
import { TONES, type TalkTone } from "../talkTones";
import { allComebackLines, allLines, comebacks, dailyTalk } from "../trashTalk";

function dataWith(tone: TalkTone, seed = "tones") {
  const data = createDefaultData();
  data.settings.rivalSeed = seed;
  data.settings.startDate = "2026-09-01";
  data.settings.talkTone = tone;
  // Some real study so the situations change.
  for (let i = 0; i < 60; i += 3) {
    data.sessions.push({ id: `s${i}`, subjectId: data.subjects[0].id, date: addDays("2026-09-01", i), minutes: 120 });
  }
  return data;
}

describe("trash talk tones", () => {
  for (const { id: tone } of TONES) {
    it(`${tone}: never repeats (same rival 14 days, any rival 3 days) and fills every placeholder`, () => {
      const data = dataWith(tone);
      const seen: { date: string; text: string; id: string }[] = [];
      for (let i = 0; i < 40; i++) {
        const date = addDays("2026-10-01", i);
        const talk = dailyTalk(data, date);
        expect(new Set(talk.map((t) => t.text)).size).toBe(talk.length);
        for (const t of talk) {
          expect(t.text).not.toMatch(/\{\w+\}/);
          seen.push({ date, text: t.text, id: t.id });
        }
      }
      const strip = (s: string) => s.replace(/[\d.]+/g, "#");
      for (let i = 0; i < seen.length; i++) {
        for (let j = i + 1; j < seen.length; j++) {
          const gap = (Date.parse(seen[j].date) - Date.parse(seen[i].date)) / 86_400_000;
          if (gap <= 0 || strip(seen[i].text) !== strip(seen[j].text)) continue;
          if ((seen[i].id === seen[j].id && gap < 14) || gap < 3) throw new Error(`${tone} repeated within ${gap} days: "${seen[i].text}"`);
        }
      }
    });
  }

  it("each tone sounds different", () => {
    const texts = TONES.map(({ id }) => dailyTalk(dataWith(id), "2026-10-20").map((t) => t.text).join("|"));
    expect(new Set(texts).size).toBe(TONES.length);
  });

  it("never uses insulting words in any tone", () => {
    const rude = /\b(stupid|idiot|loser|pathetic|useless|dumb|shut up|failure|lazy you)\b/i;
    for (const line of [...allLines(), ...allComebackLines()]) expect(line).not.toMatch(rude);
  });

  it("replies to your trash talk in the chosen tone", () => {
    const talk = [{ id: "x", date: "2026-10-20", rivalId: "r1" as const, text: "Catch me" }];
    const warm = comebacks(dataWith("warm"), talk).get("x")!.text;
    const plain = comebacks(dataWith("plain"), talk).get("x")!.text;
    expect(warm).not.toBe(plain);
    expect(plain).toMatch(/^(Message received|Noted|Thanks|Received)/);
  });
});

describe("message length", () => {
  it("short is one line, medium adds the numbers, long adds a tip for today", () => {
    const data = dataWith("coach");
    data.settings.talkLength = "short";
    const short = dailyTalk(data, "2026-10-20");
    data.settings.talkLength = "medium";
    const medium = dailyTalk(data, "2026-10-20");
    data.settings.talkLength = "long";
    const long = dailyTalk(data, "2026-10-20");
    for (let i = 0; i < RIVAL_IDS.length; i++) {
      expect(medium[i].text.startsWith(short[i].text)).toBe(true);
      expect(medium[i].text.length).toBeGreaterThan(short[i].text.length);
      expect(medium[i].text).toMatch(/you [\d.]+/);
      expect(long[i].text.startsWith(medium[i].text)).toBe(true);
      expect(long[i].text.length).toBeGreaterThan(medium[i].text.length);
      expect(long[i].text).not.toMatch(/\{\w+\}/);
    }
  });
});

describe("rivals on/off", () => {
  it("new accounts start with rivals off, a warm tone and short messages", () => {
    const data = createEmptyData();
    expect(rivalsOn(data)).toBe(false);
    expect(data.settings.talkTone).toBe("warm");
    expect(data.settings.talkLength).toBe("short");
  });

  it("older accounts without the setting keep rivals on with the original playful lines", () => {
    const data = createDefaultData();
    delete data.settings.rivalsOn;
    delete data.settings.talkTone;
    expect(rivalsOn(data)).toBe(true);
    data.settings.rivalSeed = "same";
    data.settings.startDate = "2026-09-01";
    const before = dailyTalk(data, "2026-10-20");
    data.settings.talkTone = "playful";
    expect(dailyTalk(data, "2026-10-20")).toEqual(before);
  });
});
