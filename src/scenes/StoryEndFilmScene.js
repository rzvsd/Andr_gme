import { ScreenBase } from "../ui/uiKit.js";
import { filmUrl, openFilm } from "../ui/storyFilm.js";
import { END_FILM_WORDS, SKIP, TAP_FOR_SOUND } from "../ui/storyWords.js";
import { COLORS, GRID, HIT, TYPE } from "../theme/tokens.js";
import { END_FILMS, FILM, STORY_COLORS } from "../theme/storyTokens.js";
import { INTRO_LAYOUT } from "./StoryIntroScene.js";

// LIGHTS OUT! The film at the end of a chapter (Razvan, 2026-12-28: one per chapter end, 5 to 7 seconds), before its
// memory card: chapter 1 after Dark Gulp, chapter 2 after Boo (theme/storyTokens.js END_FILMS). Its pictures are drawn
// into the canvas with SKIP over them, as the intro's; a spoken line is drawn by the game (ui/storyWords.js
// END_FILM_WORDS). REDUCE FLASHING: still pictures that fade into each other. A film that cannot play, or shows no picture
// in time, is passed over: the memory card tells the same moment.
//
// payload: { chapter: 1 | 2, next: { scene, payload } }. Registered as "story_end_film".

const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

export class StoryEndFilmScene extends ScreenBase {
  sceneName = "story_end_film";

  constructor({ film = openFilm } = {}) {
    super();
    this.openFilm = film;
    this.film = null;
    this.onKeyDown = (event) => {
      if (event.repeat) return;
      this.film?.gesture();
      if (event.code === "Enter" || event.code === "Space") {
        this.finish(this.game);
        event.preventDefault?.();
      }
    };
    this.onTouch = () => this.film?.gesture();
    this.onPage = () => this.film?.hide(Boolean(globalThis.document?.hidden));
  }

  onEnter(game, transition) {
    this.enterBase(game, transition);
    const payload = transition?.payload;
    this.next = payload?.next?.scene ? payload.next : { scene: "menu", payload: undefined };
    this.chapter = payload?.chapter;
    this.left = false;
    this.controls = [{ id: "skip", touch: INTRO_LAYOUT.skip, sound: "click", haptic: "none", onPress: (g) => this.finish(g) }];
    const cut = END_FILMS[this.chapter];
    this.film = cut ? this.openFilm({ calm: this.reduceFlashing, url: filmUrl(cut.file), stills: cut.stills }) ?? null : null;
    this.filmOn = false;
    globalThis.window?.addEventListener("keydown", this.onKeyDown);
    globalThis.window?.addEventListener("pointerdown", this.onTouch, true);
    globalThis.document?.addEventListener?.("visibilitychange", this.onPage);
  }

  onExit() {
    globalThis.window?.removeEventListener("keydown", this.onKeyDown);
    globalThis.window?.removeEventListener("pointerdown", this.onTouch, true);
    globalThis.document?.removeEventListener?.("visibilitychange", this.onPage);
    this.film?.close();
    this.film = null;
    this.exitBase();
  }

  onBack(game) {
    this.finish(game);
    return true;
  }

  finish(game) {
    if (this.left) return;
    this.left = true;
    const went = this.go(game ?? this.game, this.next.scene, this.next.payload, { kind: "fade" });
    if (!went) this.left = false;
  }

  update(dt) {
    this.tickPress(dt);
    if (!this.film) return this.finish(this.game); // no film here: straight on to the card
    const state = this.film.tick();
    if (state === "failed" || state === "ended") this.finish(this.game);
    else if (state === "play" && !this.filmOn) {
      this.filmOn = true;
      this.game?.musicManager?.stop?.(); // the film has its own sound; the next place starts the game's music again
    }
  }

  render(ctx, _alpha, game) {
    this.startFrame(ctx);
    const film = this.film;
    ctx.save();
    ctx.fillStyle = STORY_COLORS.filmBlack;
    ctx.fillRect(0, 0, this.width, this.height);
    if (film) {
      film.play();
      film.draw(ctx, this.width, this.height);
    }
    const { scale, offsetX, offsetY } = this.transform;
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);
    if (film?.needsTap && film.playMs != null && nowMs() - film.playMs < FILM.hintMs) {
      this.kitLabel(ctx, TAP_FOR_SOUND, GRID.left, GRID.bandTop + HIT.touch / 2, { color: COLORS.mutedOn, kind: "caption" });
    }
    const t = film?.video?.currentTime ?? 0;
    for (const w of END_FILM_WORDS[this.chapter] ?? []) {
      if (t < w.at || t > w.until) continue;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (t - w.at) / 0.3, (w.until - t) / 0.3);
      const { x = GRID.left + (GRID.right - GRID.left) / 2, y = INTRO_LAYOUT.captionY } = w;
      this.kitLabel(ctx, w.who, x, y - INTRO_LAYOUT.captionY + INTRO_LAYOUT.whoY, { color: STORY_COLORS.hush, align: "center" });
      this.kitLabel(ctx, w.text, x, y, { size: TYPE.t1, role: "body", align: "center", kind: "caption" });
      ctx.restore();
    }
    this.secondary(ctx, this.controls[0], SKIP);
    ctx.restore();
    this.renderHeroes(game, 100, []);
  }
}
