import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LENGTH, T, WORDS } from "../src/film/smile.js";
import { FILM } from "../src/theme/storyTokens.js";

// The intro film has three makers on one clock: the built pictures (scripts/film/blender/*.py), the words on top
// (src/film/smile.js) and the sound (src/film/score.js, which reads T). When one moves a moment, the others must follow.
const py = (name) => readFileSync(new URL(`../scripts/film/blender/${name}.py`, import.meta.url), "utf8");
const story = py("story"), film = py("film");
const numbers = (text, name) => {
  const line = text.split("\n").find((l) => l.startsWith(`${name} =`));
  expect(line, name).toBeTruthy();
  return line.slice(line.indexOf("=") + 1).split("#")[0].match(/\d+\.?\d*/g).map(Number);
};

describe("the intro film's clock", () => {
  it("knocks, cracks, goes dark and wakes at the same second in the pictures and in the sound", () => {
    expect(numbers(film, "KNOCKS")).toEqual(T.knocks);
    expect(numbers(film, "PALM")).toEqual([T.palm]);
    expect(numbers(film, "DIES")).toEqual([T.dies]);
    expect(numbers(story, "CRUNCH")).toEqual([T.crunch]);
    expect(numbers(story, "SEEN2")).toEqual(T.yours);
    expect(numbers(story, "SHOTS, FLASH")).toEqual([T.shots, T.flash]);
    expect(numbers(story, "IN")).toEqual([T.inside]);
    expect(numbers(story, "END")[0]).toBeGreaterThanOrEqual(T.breaks);
    expect(numbers(story, "OPEN")).toEqual(T.eyes);
    expect(numbers(story, "SLEEP").slice(6)).toEqual(T.sleep);
    const [first, step] = numbers(story, "WAKE");
    T.wake.forEach((at, i) => expect(at).toBeCloseTo(first + step * i, 5));
  });

  it("never changes the light more than three times in a second", () => {
    for (const times of [T.wake, T.sleep, T.cracks, T.knocks, T.yours]) times.slice(1).forEach((at, i) => expect(at - times[i]).toBeGreaterThan(1 / 3));
  });

  it("shows its words one after the other, long enough to read, inside the film", () => {
    WORDS.forEach(([text, from, to], i) => {
      expect(to - from, text).toBeGreaterThan(Math.max(1.5, text.length / 15)); // a child reads about fifteen letters a second
      if (i) expect(from, text).toBeGreaterThan(WORDS[i - 1][2]);
      expect(to).toBeLessThan(LENGTH);
    });
  });

  it("has every calm still inside the film", () => {
    FILM.stills.forEach((s) => expect(s).toBeLessThan(T.end));
  });
});
