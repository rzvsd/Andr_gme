import { describe, expect, it, vi } from "vitest";

vi.mock("../src/config/edition.js", () => ({ LIGHTS_OUT: true }));

import { decodeChallenge, encodeChallenge, withRelics } from "../src/config/challenge.js";
import { bonusHearts, matchSteps } from "../src/config/heroStrength.js";
import { createProgress, recordMatch } from "../src/config/progress.js";
import { RELICS, relicSlots, relicsWorn, tapRelic } from "../src/story/relics.js";
import { cleanStory } from "../src/story/storyRules.js";
import { CARTRIDGE, JAR, LENS, LENS, SEED, createRelics } from "../src/tower/relicPowers.js";
import { RELIC_WORDS } from "../src/ui/storyWords.js";

const at = (won, story = {}) => ({ ...createProgress(), levels: "2".repeat(won), story: { ...createProgress().story, ...story } });

describe("relics: which ones are worn (the story plan, six powers, three slots)", () => {
  it("opens a slot at 20, 40 and 60, and an older save wears what it has won", () => {
    expect([19, 20, 39, 40, 60, 100].map((n) => relicSlots(at(n)))).toEqual([0, 1, 1, 2, 3, 3]);
    expect([19, 20, 30, 40, 50, 60].map((n) => relicsWorn(at(n)))).toEqual([[], ["jar"], ["jar"], ["jar", "heart"], ["jar", "heart"], ["jar", "heart", "seed"]]);
  });

  it("a tap puts one on in place of the one worn longest, or takes it off; one that is not won does nothing", () => {
    const p = at(30);
    expect(relicsWorn(tapRelic(p, "latch"))).toEqual(["latch"]);
    expect(relicsWorn(tapRelic(p, "jar"))).toEqual([]);
    expect(tapRelic(p, "heart")).toBe(p);
    expect(tapRelic(at(69), "lens").story?.relics).toBeUndefined(); // Eclipse still has it
    expect(relicsWorn(tapRelic(at(70), "lens"))).toEqual(["heart", "seed", "lens"]);
    expect(relicsWorn(tapRelic(at(40), "latch"))).toEqual(["heart", "latch"]);
  });

  it("a boss gives its relic once, and a free slot takes it also after a choice", () => {
    const won = (p, n) => recordMatch(p, { won: true, playerScore: 3, botScore: 0, rounds: [true, true, true], level: { n, rank: 3 }, map: "tower", botHero: "gulp" });
    const first = won(at(19), 20);
    expect(first.summary.story.relic).toBe("jar");
    expect(relicsWorn(first.state)).toEqual(["jar"]);
    expect(won(first.state, 20).summary.story.relic).toBeNull();
    const chose = won(at(39, { relics: ["latch"] }), 40);
    expect(relicsWorn(chose.state)).toEqual(["latch", "heart"]);
    expect(won(at(29, { relics: ["jar"] }), 30).state.story.relics).toEqual(["jar"]); // no free slot
  });

  it("keeps the choice in the save and drops what it does not know", () => {
    expect(cleanStory({ relics: ["latch", "nonsense", "jar", 4] }).relics).toEqual(["latch", "jar"]);
    expect(cleanStory({}).relics).toBeUndefined();
    const kept = cleanStory(JSON.parse(JSON.stringify(tapRelic(at(30), "latch").story)));
    expect(relicsWorn(at(30, kept))).toEqual(["latch"]);
  });

  it("the Ember Heart is one heart, in the steps a link carries", () => {
    const [on, off] = [at(40), at(40, { relics: ["jar"] })];
    expect(bonusHearts(on, "dot") - bonusHearts(off, "dot")).toBe(1);
    expect(matchSteps(on, "dot").hearts - matchSteps(off, "dot").hearts).toBe(1);
  });

  it("has a name and few words for each", () => {
    for (const { id } of RELICS) expect(RELIC_WORDS[id].does.length).toBeLessThanOrEqual(20);
  });
});

describe("relics in a challenge link", () => {
  const duel = { map: "tower", botHero: "gulp", botRank: 1, twist: null, score: [3, 1], rounds: [true, false, true, true] };
  it("stand at the end, and a link without them is a match without them", () => {
    const code = encodeChallenge({ ...duel, ...withRelics(["heart", "latch", "jar"]) });
    expect(code.endsWith(".rjlh")).toBe(true);
    expect(decodeChallenge(code).relics).toEqual(["jar", "latch", "heart"]);
    expect(encodeChallenge({ ...duel, ...withRelics([]) })).toBe(encodeChallenge(duel));
    expect(decodeChallenge(encodeChallenge(duel)).relics).toBeUndefined();
  });
  it("are read only as this build writes them", () => {
    const code = encodeChallenge(duel);
    for (const bad of ["r", "rlj", "rjj", "rx", "rj.rl"]) expect(decodeChallenge(`${code}.${bad}`), bad).toBeNull();
    expect(decodeChallenge(code + ".rj".repeat(10000))).toBeNull(); // a broken link never stops the game
  });
});

describe("relics in the match", () => {
  const setUp = (worn) => {
    const said = [];
    const p1 = { team: 0, x: 0, y: 0, facing: 1, ko: 0, lastShot: 0 };
    let now = 0;
    const r = createRelics({ p1, fx: { pick() {} }, onEvent: (k) => said.push(k), clock: () => now, stays: (f) => Boolean(f.stays) }, worn, { show() {}, hide() {} });
    r.reset();
    return { r, p1, said, tick: (s, rivals = []) => { now += s; r.tick(s, rivals); } };
  };

  it("the Dream Jar: an empty clip leaves a copy that the rivals go for, until time, a shot or a rival ends it", () => {
    const { r, p1, said, tick } = setUp(["jar"]);
    r.emptied();
    p1.x = 6;
    expect(r.lure().x).toBe(0);
    const shot = { owner: { team: 1 }, x: 0.2, prevX: 0.6, y: 1.1 };
    expect(r.stops({ ...shot, x: 6, prevX: 6.4 })).toBe(false);
    expect(r.stops(shot)).toBe(true);
    expect(r.lure()).toBeNull();
    r.emptied(); // the jar still fills
    expect(r.lure()).toBeNull();
    tick(JAR.fills + 0.1);
    r.emptied();
    tick(JAR.lasts / 2, [{ ko: 0, x: 40, y: 0 }]);
    expect(r.lure()).not.toBeNull();
    tick(JAR.lasts);
    expect(r.lure()).toBeNull();
    expect(said).toEqual(["jar", "jar_pop", "jar", "jar_pop"]);
  });

  it("the copy goes when a rival reaches it or the player shoots again", () => {
    for (const end of [({ tick }) => tick(0.1, [{ ko: 0, x: 0.5, y: 0 }]), ({ p1, tick }) => { p1.lastShot = 1; tick(1); }]) {
      const s = setUp(["jar"]);
      s.r.emptied();
      end(s);
      expect(s.r.lure()).toBeNull();
    }
  });

  it("the Brass Latch swallows one shot a round, and no snare", () => {
    const { r } = setUp(["latch"]);
    expect([r.swallows("trap"), r.swallows("base"), r.swallows("base")]).toEqual([false, true, false]);
    r.reset();
    expect(r.swallows("base")).toBe(true);
    expect(setUp(["jar"]).r.swallows("base")).toBe(false);
  });

  it("the Ember Heart goes cold once, on a hit while the player stands, and is warm again with full hearts", () => {
    const { r, p1, said } = setUp(["heart"]);
    expect(r.chills()).toBe(0);
    p1.stays = true;
    expect([r.chills(), r.ready("heart"), r.chills()]).toEqual([1, 0, 0]);
    r.warm();
    expect([r.ready("heart"), r.chills()]).toEqual([1, 1]);
    expect(said).toEqual(["cold", "cold"]);
    p1.stays = true;
    expect(setUp(["latch"]).r.chills()).toBe(0);
  });

  it("the Crown Lens shows the rivals for a moment, only to who moves, and never a copy of Boo", () => {
    const shown = [];
    const p1 = { team: 0, x: 0, y: 0, ko: 0, hp: 5, maxHp: 5 };
    const r = createRelics({ p1, fx: { pick() {} }, onEvent() {}, clock: () => 0, stays: (f) => Boolean(f.stays), reveal: (g, s) => shown.push([g.id, s]) }, ["lens"], { show() {}, hide() {} });
    r.reset();
    const rivals = [{ id: "ray", ko: 0 }, { id: "copy", ko: 0, trick: "decoy" }];
    p1.stays = true;
    for (let i = 0; i < 40; i += 1) r.tick(1, rivals);
    expect(shown).toEqual([]);
    p1.stays = false;
    for (let i = 0; i < LENS.every; i += 1) r.tick(1, rivals);
    expect(shown).toEqual([["ray", LENS.lasts]]);
  });

  it("the Root Seed grows one lost heart back a round, for who moves and is not hit", () => {
    const { r, p1, said, tick } = setUp(["seed"]);
    Object.assign(p1, { hp: 3, maxHp: 5 });
    tick(SEED.grows - 1);
    r.struck();
    tick(SEED.grows - 1);
    expect(p1.hp).toBe(3);
    tick(1.1);
    tick(3 * SEED.grows);
    expect([p1.hp, said, r.ready("seed")]).toEqual([4, ["grown"], 0]);
    r.reset();
    p1.stays = true;
    tick(3 * SEED.grows);
    expect(p1.hp).toBe(4);
  });

  it("the Power Cartridge fills the power faster while the player moves", () => {
    const { r, p1 } = setUp(["cartridge"]);
    expect(r.hurries()).toBe(1 + CARTRIDGE);
    p1.stays = true;
    expect(r.hurries()).toBe(1);
    expect(setUp(["jar"]).r.hurries()).toBe(1);
  });

  it("neither helps a player who stays on one spot", () => {
    const { r, p1 } = setUp(["jar", "latch"]);
    p1.stays = true;
    r.emptied();
    expect([r.lure(), r.swallows("base")]).toEqual([null, false]);
  });
});
