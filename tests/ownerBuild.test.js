import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/config/edition.js", () => ({ LIGHTS_OUT: true }));
vi.mock("../src/config/owner.js", async (original) => ({ ...(await original()), OWNER_BUILD: true }));

import { introWaits, openGame } from "../src/config/introGate.js";
import { OWNER_COINS, OWNER_SAVE, openAllLevels } from "../src/config/owner.js";
import { PROGRESS_STORAGE_KEY, createProgress, isUnlocked, loadProgress, nextLevel, recordMatch, resetProgress, saveProgress } from "../src/config/progress.js";
import { formOpen } from "../src/story/index.js";
import { StoryScene } from "../src/scenes/StoryScene.js";
import { TOLD_LEVELS } from "../src/story/foes.js";
import { load, save } from "../src/utils/storage.js";

// The owner's build (Razvan, 2026-12-28): every told level open, on a copy of the save. And the film at every start.
beforeEach(() => {
  const kept = new Map();
  vi.stubGlobal("localStorage", { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) });
});

const player = () => ({ ...createProgress(), tutorialDone: true, levels: "312", coins: 45, stars: 7 });

describe("ALL LEVELS of the owner's build", () => {
  it("opens every told level, hero, memory and form, and keeps what the player has", () => {
    save(PROGRESS_STORAGE_KEY, player());
    const p = loadProgress();
    expect(p.levels.slice(0, 3)).toBe("312");
    expect(nextLevel(p)).toBe(TOLD_LEVELS + 1);
    for (const hero of ["dot", "gulp", "nap", "bite", "clunk", "zip", "mochi", "ray", "nova", "hoop", "hush"]) expect([isUnlocked(p, "hero", hero), formOpen(p, hero)], hero).toEqual([true, true]);
    expect(p.story.cards).toEqual([10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110]);
    expect([p.stars, p.coins]).toEqual([7, OWNER_COINS]);
    const book = new StoryScene();
    book.setUp();
    for (let n = 1; n <= TOLD_LEVELS; n += 1) expect(book.isOpen(n), `level ${n}`).toBe(true);
  });

  it("never writes the player's save, and gives it back when switched off", () => {
    save(PROGRESS_STORAGE_KEY, player());
    const before = JSON.stringify(load(PROGRESS_STORAGE_KEY));
    saveProgress(recordMatch(loadProgress(), { won: true, playerScore: 3, botScore: 0, rounds: [true], level: { n: 35, rank: 2 } }).state);
    expect(load(OWNER_SAVE).matches).toBe(1);
    expect(loadProgress().matches).toBe(1);
    expect(JSON.stringify(load(PROGRESS_STORAGE_KEY))).toBe(before);
    openAllLevels(false);
    expect(loadProgress().levels).toBe("312");
    openAllLevels(true);
    expect(loadProgress().matches).toBe(1);
    expect(resetProgress()).toBe(true); // only the copy starts anew
    expect(loadProgress()).toMatchObject({ matches: 0, stars: 7 });
    expect(JSON.stringify(load(PROGRESS_STORAGE_KEY))).toBe(before);
  });

  it("is in no build that others get", () => {
    const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
    const { scripts } = JSON.parse(read("package.json"));
    for (const [name, line] of Object.entries(scripts)) if (!name.startsWith("build:owner")) expect(line, name).not.toContain("owner");
    // The public page holds it only locked, for the owner's phone (docs/PHONE_UPDATES.md).
    expect(scripts["build:owner-update"]).toMatch(/--outDir dist-owner && node scripts\/pack-owner\.mjs dist-owner dist-site\/app$/);
    const runs = read(".github/workflows/pages.yml").match(/run: .*/g).filter((l) => l.includes("owner"));
    expect(runs).toEqual(["run: npm run build:owner-update"]);
  });
});

describe("the film at the start of the game", () => {
  const opened = () => { const went = []; openGame({ switchScene: (...a) => { went.push(a); return true; } }); return went; };
  it("plays every time, then leads to the lobby, and the first PLAY does not play it again", () => {
    openAllLevels(false);
    const film = [["story_intro", { next: { scene: "menu" } }]];
    expect(opened()).toEqual(film);
    expect(opened()).toEqual(film);
    expect(introWaits("versus", { level: 1 })).toBe(false);
  });
});
