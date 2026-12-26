import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SECTIONS, tabsOf } from "../src/core/nav.js";
import { giftKey } from "../src/ui/resultParts.js";
import * as WORDS from "../src/ui/words.js";

// A-406: the screens of the menu take their words from ui/words.js, and the words on a key stay short.
const FILES = ["scenes/MenuScene.js", "scenes/LevelsScene.js", "scenes/EventScene.js", "scenes/HallScene.js", "scenes/WorkshopScene.js", "scenes/GameOverScene.js", "ui/resultParts.js", "core/nav.js", "config/nextThing.js"];
const short = (word) => {
  expect(word.split(" ").length, word).toBeLessThanOrEqual(2);
  expect(word.length, word).toBeLessThanOrEqual(12);
  expect(word, word).toMatch(/^[A-Z0-9 ]+$/);
};

describe("the words of the menu", () => {
  it("have at most 2 words and 12 letters on a key, a tab and the rail", () => {
    const keys = Object.values(WORDS.KEYS).map((k) => (typeof k === "function" ? k(99999) : k));
    expect(keys.length).toBeGreaterThan(15);
    for (const word of [...keys, ...Object.values(WORDS.PLACES), ...Object.values(WORDS.RAIL), ...Object.values(WORDS.TABS)]) short(word);
    for (const kind of ["hero", "night", "map", "thing", "palette", "design"]) short(giftKey({ kind, id: "x" })[0]);
  });

  it("give every section and tab a word", () => {
    for (const s of SECTIONS) for (const { word } of [s, ...tabsOf(s.id)]) short(word);
  });

  it("stand in no other place: the code of the screens holds no words of its own", () => {
    const labels = ["DAILY DUEL", "CHAMPION", "LEVEL ", "EVENT"]; // rewards of recordMatch (config/progress.js) that resultParts.js looks for
    for (const file of FILES) {
      const code = readFileSync(new URL(`../src/${file}`, import.meta.url), "utf8").replace(/^\s*\/\/.*$/gm, "").replace(/\s\/\/ .*$/gm, "");
      // A word is three capitals in a row in a text: "PLAY", `LEVEL ${n}`. Code inside ${} is not text.
      const quoted = [...code.matchAll(/"((?:[^"\\\n]|\\.)*)"/g)].map((m) => m[1]);
      const templates = [...code.matchAll(/`((?:[^`\\]|\\.)*)`/g)].map((m) => m[1].replace(/\$\{[^}]*\}/g, ""));
      expect(quoted.length, file).toBeGreaterThan(10);
      expect([...quoted, ...templates].filter((t) => /[A-Z]{3,}/.test(t) && !(file === "ui/resultParts.js" && labels.includes(t))), file).toEqual([]);
      const keyboard = ["Tab", "Arrow", "Enter", "Space", "Escape"];
      expect(quoted.filter((t) => /^[A-Z][a-z]+( |$)/.test(t) && !keyboard.includes(t)), file).toEqual([]); // "Go up": in small letters too
      // The word of a key is one of KEYS, so the first test holds for it: in primary() and secondary(), in the draw() of
      // Result (W: KEYS) and in a label that is painted as the main key.
      const words = [
        ...code.matchAll(/this\.(?:primary|secondary)\(ctx, (?:c\("\w+"\)|[^,]+), ([\w.]+)/g),
        ...code.matchAll(/\bdraw\("\w+", (?:\w+ \? W\.\w+ : )?([\w.]+)/g),
        ...code.matchAll(/this\.kitLabel\(ctx, ([\w.]+)[^\n]*kind: "primary"/g),
      ].map((m) => m[1]);
      for (const word of words) expect(word, file).toMatch(/^(W|WORDS\.KEYS)\.\w+$|^text$/); // text: a word that draw() was given
      if (file === "scenes/GameOverScene.js") expect(words.length).toBeGreaterThan(8);
      if (file === "scenes/MenuScene.js") expect(words).toContain("WORDS.KEYS.play");
    }
  });

  it("count in words that fit the number", () => {
    expect([WORDS.HERO_PAGE.wins(1), WORDS.HERO_PAGE.wins(4), WORDS.RESULT.cards(1), WORDS.RESULT.goals(2), WORDS.RESULT.medals(3)]).toEqual(["1 WIN", "4 WINS", "1 CARD", "2 GOALS", "3 MEDALS"]);
    expect([WORDS.HOME.won([3, 1]), WORDS.HOME.won(null), WORDS.RESULT.friendScore([3, 2])]).toEqual(["WON 3\u20131", "WON", "FRIEND 3\u20132"]);
  });

  it("tell a player who opens a friend's link what happened, in sentences", () => {
    const W = WORDS.HOME;
    expect(W.friendScore([3, 1], W.friendLevel(12))).toBe("They won 3\u20131 on level 12.");
    expect(W.friendScore([1, 3], "Depot")).toBe("They lost 1\u20133 on Depot.");
    expect(W.friendOnMap("Depot", W.friendRobots(["Zip", "Nap"]))).toBe("Depot, against Zip and Nap.");
    expect(W.friendRobot("Rookie", "Zip", "flare night")).toBe("Robot: Rookie Zip, flare night.");
    expect(W.friendRobot("Rookie", "Zip", "")).toBe("Robot: Rookie Zip.");
  });
});
