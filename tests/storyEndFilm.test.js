import { existsSync, statSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { StoryEndFilmScene } from "../src/scenes/StoryEndFilmScene.js";
import { END_FILMS } from "../src/theme/storyTokens.js";
import { END_FILM_WORDS } from "../src/ui/storyWords.js";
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
  it("has a painted film of about 20 seconds for each chapter told (1-9), in the game's files, its four pictures for REDUCE FLASHING", () => {
    expect(Object.keys(END_FILMS)).toEqual(["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11"]); // 10 and 11, the endings, are still ours (Blender)
    for (const chapter of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
      const file = `public/${END_FILMS[chapter].file}`;
      expect(existsSync(file), file).toBe(true);
      expect(statSync(file).size).toBeLessThan(5e6);
      expect(END_FILMS[chapter].stills).toHaveLength(4);
      expect(END_FILMS[chapter].stills.every((s) => s > 0 && s < 19)).toBe(true);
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

  it("draws no words of its own over chapters 1 to 9: their lines are in the video", () => {
    for (const chapter of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
      expect(END_FILM_WORDS[chapter]).toBeUndefined();
      for (const currentTime of END_FILMS[chapter].stills) {
        expect(open(fakeFilm({ state: "play", video: { currentTime } }), chapter).texts()).toEqual(["SKIP"]);
      }
    }
  });

  it("draws the lines of the true ending itself, while they are spoken", () => {
    const [line] = END_FILM_WORDS[11];
    const film = fakeFilm({ state: "play", video: { currentTime: (line.at + line.until) / 2 } });
    expect(open(film, 11).texts()).toEqual(expect.arrayContaining([line.who, line.text, "SKIP"]));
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
