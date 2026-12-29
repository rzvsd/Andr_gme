import { existsSync, statSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { StoryEndFilmScene } from "../src/scenes/StoryEndFilmScene.js";
import { END_FILMS } from "../src/theme/storyTokens.js";
import { openScreen, useBakedMeshes } from "./helpers/menuScreens.js";

// The film at the end of each chapter told (scripts/film/codex/), before the memory card.
useBakedMeshes();

const fakeFilm = (more = {}) => ({ state: "wait", needsTap: false, playMs: null, video: { currentTime: 0 }, play: vi.fn(), draw: vi.fn(), gesture: vi.fn(), hide: vi.fn(), close: vi.fn(), tick() { return this.state; }, ...more });
const toCard = { scene: "story_card", payload: { level: 20, next: { scene: "game_over", payload: {} } } };
function open(film, chapter = 2) {
  const asked = [];
  const screen = openScreen(new StoryEndFilmScene({ film: (o) => { asked.push(o); return film; } }), { payload: { chapter, next: toCard } });
  return { ...screen, asked };
}

describe("the film at the end of a chapter", () => {
  it("has a painted film of about 20 seconds for each chapter and one for the true ending, in the game's files, with its pictures for REDUCE FLASHING", () => {
    expect(Object.keys(END_FILMS)).toEqual(["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11"]);
    for (const [chapter, { file, stills }] of Object.entries(END_FILMS)) {
      const last = chapter === "11"; // the true ending: nine pictures and a last card, 47 seconds
      expect(existsSync(`public/${file}`), file).toBe(true);
      expect(statSync(`public/${file}`).size).toBeLessThan(last ? 9e6 : 5e6);
      expect(stills.length).toBeGreaterThanOrEqual(last ? 9 : 4);
      expect(stills.every((s, i) => s - (stills[i - 1] ?? 0) >= 1 && s < (last ? 46 : 22))).toBe(true);
    }
  });

  it("opens its chapter's film, draws it under SKIP, and goes on to the memory card when it has ended", () => {
    const film = fakeFilm();
    const { s, texts, went, asked } = open(film);
    expect(asked[0].url).toContain(END_FILMS[2].file);
    expect(asked[0].stills).toBe(END_FILMS[2].stills);
    expect(texts()).toEqual(["SKIP"]);
    expect(film.play).toHaveBeenCalled();
    film.state = "play";
    s.update(1 / 60);
    expect(went).toEqual([]);
    film.state = "ended";
    s.update(1 / 60);
    s.update(1 / 60);
    expect(went).toEqual([[toCard.scene, toCard.payload]]);
  });

  it("draws no words of its own: the lines are in the video", () => {
    for (const [chapter, { stills }] of Object.entries(END_FILMS)) {
      for (const currentTime of stills) expect(open(fakeFilm({ state: "play", video: { currentTime } }), Number(chapter)).texts()).toEqual(["SKIP"]);
    }
  });

  it("goes straight on to the card where no film can play, or the film fails; SKIP goes on at once", () => {
    expect(open(null).went).toEqual([]);
    const none = open(null);
    none.s.update(1 / 60);
    expect(none.went).toEqual([[toCard.scene, toCard.payload]]);
    const film = fakeFilm();
    const broken = open(film);
    film.state = "failed";
    broken.s.update(1 / 60);
    expect(broken.went).toEqual([[toCard.scene, toCard.payload]]);
    const skipped = open(fakeFilm());
    skipped.s.onBack(skipped.s.game);
    expect(skipped.went).toEqual([[toCard.scene, toCard.payload]]);
  });
});
