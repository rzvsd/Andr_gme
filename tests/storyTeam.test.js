import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/config/edition.js", () => ({ LIGHTS_OUT: true }));

import { challengeFromHash, challengeLink } from "../src/config/challenge.js";
import { rivalCreatures, levelFor } from "../src/config/levels.js";
import { withAllLevels } from "../src/config/owner.js";
import { kitOf, powerOf } from "../src/config/powers.js";
import { createProgress, dailyFor } from "../src/config/progress.js";
import { baseOf } from "../src/hero/dots/lightsout/index.js";
import { RULES, UI_COLORS, contrastOnBg, deltaE2000, relLumHex } from "../src/hero/lantern/rules.js";
import { ROSTER, kindled } from "../src/hero/roster.js";
import { TOLD_LEVELS, facing, facingNames, foeName, isHeroLook, onTeam } from "../src/story/index.js";
import { familyOf } from "../src/story/families.js";
import { TINTS } from "../src/theme/tokens.js";
import { MOVES } from "../src/tower/powerMoves.js";
import { POD_COLORS } from "../src/ui/hallWorld.js";
import { finaleAt } from "../src/scenes/StoryFinaleScene.js";
import { glimGone, glimOnHome, glimOnMap } from "../src/story/glim.js";
import { HUSH_PARTS, HUSH_PLAYS } from "../src/tower/bossTricks.js";
import { TRICKS } from "../src/tower/towerWorld.js";
import { BOSS_WORDS, HUSH_LINES, HUSH_WORDS, MEMORY_CARDS, RIVAL_WORDS, TALKS, bossOf, rivalWords } from "../src/ui/storyWords.js";

// The first rule of the whole-game story (the plan, 2026-12-28): a hero of your team is never the enemy, anywhere.
const save = (levels, hero = "dot") => ({ ...createProgress(), levels: "2".repeat(levels), equipped: { ...createProgress().equipped, hero } });
const real = (foes) => foes.filter((f) => !f.shadow && !f.faded).map((f) => f.look);

describe("a hero of the team is never the enemy", () => {
  it("on any level of the ladder, played on the way up or again later, with any hero", () => {
    for (const levels of [0, 9, 10, 15, 20, 25, 30, 35, 40, 60, 99, 140]) {
      const team = kindled(save(levels));
      for (const hero of team) {
        const p = save(levels, hero);
        for (let n = 1; n <= Math.min(levels + 1, 150); n += 1) {
          const level = levelFor(n);
          const met = facing(p, level.foes ?? rivalCreatures(level, hero), n);
          expect(met).toHaveLength(level.rivals.length);
          for (const look of real(met)) if (isHeroLook(look)) expect(team, `level ${n} after ${levels}, as ${hero}: ${look}`).not.toContain(baseOf(look));
        }
      }
    }
  });

  it("the first time each rival is himself; played again, a copy stands there", () => {
    for (const [n, name] of [[11, "NAP"], [21, "BITE"], [31, "CLUNK"], [41, "ZIP"], [51, "MOCHI"]]) {
      expect(facingNames(facing(save(n - 1), levelFor(n).foes, n))).toBe(name);
      expect(facingNames(facing(save(60), levelFor(n).foes, n))).toBe(`DARK ${name}`);
    }
  });

  it("two of one hero are the hero and a copy", () => {
    expect(facing(save(12), levelFor(13).foes, 13).map(foeName)).toEqual(["NAP", "DARK NAP"]);
  });

  it("leaves the stranger and the bosses as they are", () => {
    for (const n of [1, 6, 10, 20, 30, 40, 50, 60]) expect(facing(save(120), levelFor(n).foes, n)).toEqual(levelFor(n).foes);
  });

  it("in the Daily and in a duel too, where only an id is known", () => {
    const { botHero } = dailyFor("2026-12-28");
    expect(facing(save(0), [botHero])[0].shadow).toBeUndefined();
    expect(foeName(facing(save(40), [botHero])[0])).toBe(`DARK ${botHero.toUpperCase()}`);
    expect(onTeam(save(0, "nap"), "nap")).toBe(true); // the hero in use, however it got there
  });

  it("in the owner's build every level is met as for the first time", () => {
    const p = withAllLevels(save(3));
    for (let n = 1; n <= TOLD_LEVELS; n += 1) expect(real(facing(p, levelFor(n).foes, n)).length, `level ${n}`).toBe(real(levelFor(n).foes).length - (n === 13 || n === 17 || (n > 20 && n < 81 && n !== 73 && n !== 78 && levelFor(n).foes.length > 1) ? 1 : 0));
    expect(real(facing(p, rivalCreatures(levelFor(85), "dot"), 85))).toEqual([]);
  });
});

describe("the words of the rivals", () => {
  it("are said by who stands there, never by a copy, and a boss level has its own", () => {
    for (const key of Object.keys(RIVAL_WORDS)) {
      const n = Number(key), { look, says } = RIVAL_WORDS[n];
      expect(levelFor(n).foes.map((f) => f.look), `level ${n}`).toContain(look);
      expect(says.length, says).toBeLessThanOrEqual(46);
      expect(rivalWords(n, facing(save(n - 1), levelFor(n).foes, n))).toBe(RIVAL_WORDS[n]);
      if (n > 10 && n < 71) expect(rivalWords(n, facing(save(80), levelFor(n).foes, n))).toBeNull();
    }
    for (const n of [10, 20, 30, 40, 50, 60, 70, 80, 90, 100]) { expect(RIVAL_WORDS[n]).toBeUndefined(); expect(BOSS_WORDS[levelFor(n).foes[0].look]).toBeTruthy(); }
  });
});

describe("Hush speaks through his copies", () => {
  it("on every level of chapters 9 and 10 but their bosses, where all the rivals are copies", () => {
    expect(Object.keys(HUSH_LINES).map(Number)).toEqual([81, 82, 83, 84, 85, 86, 87, 88, 89, 91, 92, 93, 94, 95, 96, 97, 98, 99]);
    for (const [n, line] of Object.entries(HUSH_LINES)) {
      const { foes } = levelFor(Number(n));
      expect(real(foes), `level ${n}`).toEqual([]);
      expect(bossOf(foes), `level ${n}`).toBeNull();
      expect(rivalWords(Number(n), foes)).toBe(line);
      expect(line.says.length, line.says).toBeLessThanOrEqual(46);
    }
  });

  it("and Glim is with the player until the lamp door, then nowhere", () => {
    const at = (n) => ({ levels: "2".repeat(n) });
    expect([glimGone(at(0)), glimGone(at(89)), glimGone(at(90)), glimGone(at(130))]).toEqual([false, false, true, false]); // and back after 110
    expect(glimOnHome(at(95)).line).toBe("");
    expect(glimOnMap(at(95)).line).toBe("");
  });

  it("the last fight has a line for each hit in the dark, and the 90.9% comes after it", () => {
    expect(HUSH_WORDS.aim).toHaveLength(TRICKS.darkHits);
    expect(HUSH_PARTS).toHaveLength(HUSH_WORDS.part.length);
    expect(Object.keys(HUSH_WORDS.play).sort()).toEqual([...HUSH_PLAYS].sort());
    expect(TALKS[99].lines.at(-1)).toMatchObject({ who: "HUSH", text: "And you.", to: "GULP" });
    expect(finaleAt(3000)).toMatchObject({ number: "100%", broken: false, knock: 0, done: false });
    expect(finaleAt(8000)).toMatchObject({ number: "90.9%", broken: true, knock: 3, tear: 0, done: true });
    expect(finaleAt(3700, { reduce: true })).toMatchObject({ number: "90.9%", tear: 0, hit: 0 });
  });
});

describe("Bite", () => {
  it("joins when Maw is beaten, with a family, a power, a colour and his memory card", () => {
    expect(kindled(save(29))).not.toContain("bite");
    expect(kindled(save(30))).toContain("bite");
    expect(familyOf("bite").id).toBe("voids");
    expect(MEMORY_CARDS[30]).toMatchObject({ hero: "bite", joins: "BITE JOINS YOU" });
    expect(powerOf("bite").name).toBe("BIG BITE");
    expect(kitOf(save(30), "bite").value).toBe(7);
  });

  it("every hero of the cast has a move, a light and a pod, told apart by eye", () => {
    for (const { id } of ROSTER) {
      expect(MOVES[id], id).toBeTruthy();
      expect(POD_COLORS[id], id).toBeTruthy();
      for (const [other, hex] of Object.entries(TINTS)) if (other !== id) expect(deltaE2000(TINTS[id], hex), `${id}-${other}`).toBeGreaterThanOrEqual(10);
      for (const [ui, hex] of Object.entries(UI_COLORS)) expect(deltaE2000(TINTS[id], hex), `${id}-${ui}`).toBeGreaterThanOrEqual(RULES.uiDeltaE);
      expect(contrastOnBg(relLumHex(TINTS[id])), id).toBeGreaterThanOrEqual(RULES.contrastMin);
    }
  });

  it("is still found by a level link sent when he was named by Gulp's rig", () => {
    const { rivals } = levelFor(25);
    const c = (botHeroes) => ({ map: levelFor(25).map, botRank: 1, twist: null, score: [3, 1], rounds: [true, false, true, true], level: 25, ease: 0, botHeroes });
    const open = (names) => { const url = challengeLink(c(rivals.map(() => names)), "https://game.test/"); return challengeFromHash(url.slice(url.indexOf("#"))); };
    expect(open("gulp").botHeroes).toEqual(rivals.map(() => "bite"));
    expect(open("bite").botHeroes).toEqual(rivals.map(() => "bite"));
    expect(open("nap")).toBeNull();
  });
});
