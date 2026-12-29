import { existsSync, statSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { StoryEndFilmScene } from "../src/scenes/StoryEndFilmScene.js";
import { END_FILMS } from "../src/theme/storyTokens.js";
import { END_FILM_WORDS } from "../src/ui/storyWords.js";
import { openScreen, useBakedMeshes } from "./helpers/menuScreens.js";

// The film at the end of each chapter told (scripts/film/blender/endings.py), before the memory card.
useBakedMeshes();

const fakeFilm = (more = {}) => ({ state: "wait", needsTap: false, playMs: null, video: { currentTime: 0 }, play: vi.fn(), draw: vi.fn(), gesture: vi.fn(), hide: vi.fn(), close: vi.fn(), tick() { return this.state; }, ...more });
const toCard = { scene: "story_card", payload: { level: 20, next: { scene: "game_over", payload: {} } } };
function open(film, chapter = 2) {
  const asked = [];
  const screen = openScreen(new StoryEndFilmScene({ film: (o) => { asked.push(o); return film; } }), { payload: { chapter, next: toCard } });
  return { ...screen, asked };
}

describe("the film at the end of a chapter", () => {
  it("has a short film, for each chapter told (1-10), 5 to 7 seconds and the last three up to 20, and the true ending (11), 40 seconds, in the game's files", () => {
    expect(Object.keys(END_FILMS)).toEqual(["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11"]);
    expect(Object.keys(END_FILM_WORDS)).toEqual(["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11"]);
    expect([END_FILM_WORDS[3][0].who, END_FILM_WORDS[4][0].who]).toEqual(["MAW", "RUBY"]); // one spoken line each
    for (const chapter of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) {
      const file = `public/${END_FILMS[chapter].file}`;
      expect(existsSync(file), file).toBe(true);
      expect(statSync(file).size).toBeLessThan(chapter === 11 ? 4e6 : 1.5e6);
      expect(END_FILMS[chapter].stills.every((s) => s > 0 && s < (chapter < 8 ? 7 : chapter < 11 ? 17 : 36.5))).toBe(true);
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

  it("says the tiny voice's line while it is spoken, and nothing in chapter 1", () => {
    const [line] = END_FILM_WORDS[2];
    const film = fakeFilm({ state: "play", video: { currentTime: (line.at + line.until) / 2 } });
    expect(open(film).texts()).toEqual(expect.arrayContaining([line.who, line.text, "SKIP"]));
    film.video.currentTime = line.until + 0.5;
    expect(open(film).texts()).toEqual(["SKIP"]);
    expect(END_FILM_WORDS[1]).toEqual([]);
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
