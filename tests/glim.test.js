import { describe, expect, it } from "vitest";
import { GLIM_LOOKS, GLIM_SLEEP_MS, favourite, glimChapter, glimLook, glimMoods, glimOnHome, glimOnMap, glimOnResult, glimStage } from "../src/story/glim.js";
import { GLIM_LINES } from "../src/ui/glimWords.js";

// Glim, the golden spark beside the player (LIGHTS OUT!, the ten-chapter story plan): chapters 1-2 version.
const save = (n, wins = {}) => ({ levels: "2".repeat(n), story: { wins } });

describe("Glim", () => {
  it("says hello the first time, then nudges to the next level, and remembers the hero you win with most", () => {
    expect(glimOnHome(save(0))).toEqual({ mood: "happy", line: GLIM_LINES.hello });
    expect(glimOnHome(save(4, { dot: 4 })).line).toBe("Level 5? Together.");
    expect(glimOnHome(save(5, { dot: 1, gulp: 4 })).line).toBe("GULP again? Good choice."); // next is level 6
    expect(favourite(save(3, { dot: 1, nap: 2 }))).toBe("nap");
    expect(favourite(save(0))).toBeNull();
  });

  it("falls asleep on Home after a minute alone, with nothing to say", () => {
    expect(glimOnHome(save(3), { idleMs: GLIM_SLEEP_MS - 1 }).mood).toBe("happy");
    expect(glimOnHome(save(3), { idleMs: GLIM_SLEEP_MS })).toEqual({ mood: "sleep", line: "" });
  });

  it("cheers a win, comforts after a loss and never mocks it, and has his quiet moments at 5, 10, 15 and 20", () => {
    expect(glimOnResult({ n: 3, won: true }).mood).toBe("cheer");
    const loss = glimOnResult({ n: 3, won: false });
    expect(loss.mood).toBe("sad");
    expect(GLIM_LINES.loss).toContain(loss.line);
    expect([5, 10, 15, 20].map((n) => glimOnResult({ n, won: true }).mood)).toEqual(["happy", "dim", "flat", "hum"]);
    expect(glimOnResult({ n: 10, won: false }).mood).toBe("sad"); // a clue only comes with the win
  });

  it("guides on the map the first time, grows with the chapters, and only uses moods he can draw", () => {
    expect(glimOnMap(save(0)).line).toBe(GLIM_LINES.firstMap);
    expect(glimOnMap(save(2)).line).toBe("");
    expect([0, 5, 25].map((n) => glimStage(save(n)))).toEqual([0, 1, 2]);
    expect([0, 19, 95, 120].map((n) => glimChapter(save(n)))).toEqual([0, 1, 9, 10]); // 110 won: he is back
    for (const c of Object.values(GLIM_LINES.clues)) expect(glimMoods).toContain(c.mood);
  });

  it("grows a little in every chapter: a spark, then eyes, a smile, a heart (the story plan)", () => {
    expect(GLIM_LOOKS).toHaveLength(11); // one for each chapter, and one for his return
    const parts = (won) => ["eyes", "smile", "heart"].filter((k) => glimLook(save(won))[k]);
    expect([0, 9, 10, 20, 30, 99].map((n) => parts(n).length)).toEqual([0, 0, 1, 2, 3, 3]);
    expect(parts(10)).toEqual(["eyes"]);
    for (let i = 1; i < 11; i += 1) expect(GLIM_LOOKS[i].size).toBeGreaterThanOrEqual(GLIM_LOOKS[i - 1].size); // he never shrinks
  });

  it("speaks in short plain lines a phone can show", () => {
    const all = [GLIM_LINES.hello, GLIM_LINES.firstMap, GLIM_LINES.next(123), GLIM_LINES.favourite("GULP"), GLIM_LINES.workshop, GLIM_LINES.keeps, ...GLIM_LINES.win, ...GLIM_LINES.loss, ...Object.values(GLIM_LINES.clues).map((c) => c.line)];
    for (const line of all) expect(line.length, line).toBeLessThanOrEqual(34);
  });
});
