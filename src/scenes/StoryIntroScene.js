import { ScreenBase, rect } from "../ui/uiKit.js";
import { introAt } from "../ui/storyFlow.js";
import { openFilm } from "../ui/storyFilm.js";
import { TOWER, drawGrin, drawHand, drawLighthouse, drawNight, drawOddEyes } from "../ui/storyParts.js";
import { INTRO_CAPTIONS, INTRO_TITLE, SKIP, TAP_FOR_SOUND } from "../ui/storyWords.js";
import { COLORS, GRID, HIT, TYPE } from "../theme/tokens.js";
import { FILM, STORY_COLORS } from "../theme/storyTokens.js";

// LIGHTS OUT! intro. It is a film, "The smile in the glass" (ui/storyFilm.js; harness/design/lights-out-film.md): its
// pictures are drawn into this canvas, with SKIP over them. With REDUCE FLASHING the film shows as still pictures that
// fade into each other. Where a browser starts it without sound, TAP FOR SOUND shows and the first touch or key turns
// it on.
// The film cannot play, or shows no picture in time: the drawn intro below plays instead, as it did before the film.
//
// The drawn intro (T-486, docs/lights-out/03-STORY.md "First minute"): twelve seconds, four beats, captions always on.
//   0-3 s  the lighthouse lights the sky, six family windows glow, a hairline crack runs down the lamp
//   3-6 s  a violet hand reaches out of the dark, CRUNCH, black
//   6-9 s  two odd eyes in the dark: "GULP!" / GULP: "I only wanted to help!"
//   9-12 s the chipped grin draws itself, then flies to where SHOOT stands in the match: the grin is the fire prompt
// SKIP (top right), Enter, Space, Escape and Android Back end it at once. REDUCE FLASHING: four still cards that
// cross-fade, no white frame, no shake, no flight. It can be replayed: it keeps nothing in the save.
//
// payload: { next: { scene, payload } }: where it goes when it ends or is skipped (the joining step sends the first story
// match). Without one it goes to the lobby. Registered as "story_intro" in the joining step (T-489).

const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

// Design px. SKIP sits where the tool of a page sits, wider for its word; the captions sit low, over the sea.
export const INTRO_LAYOUT = Object.freeze({
  skip: rect(GRID.right - 2 * HIT.touch - HIT.touchGap, GRID.bandTop, 2 * HIT.touch + HIT.touchGap, HIT.touch),
  captionY: 350,
  whoY: 326,
  eyes: Object.freeze({ x: 445, y: 168, r: 20 }),
  grin: Object.freeze({ x: 445, y: 200, w: 130, h: 26 }),
  shoot: Object.freeze({ x: 780, y: 318 }), // where SHOOT stands in the match (right thumb), for the flight of the grin
  titleY: 110,
});

export class StoryIntroScene extends ScreenBase {
  sceneName = "story_intro";

  // film: what opens the film for one visit (ui/storyFilm.js openFilm); it gives null where no film can play.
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
    // In the touch itself, before the game hears of it: only there may a browser turn the sound of a film on.
    this.onTouch = () => this.film?.gesture();
    this.onPage = () => this.film?.hide(Boolean(globalThis.document?.hidden));
  }

  onEnter(game, transition) {
    this.enterBase(game, transition);
    this.setUp(transition?.payload);
    this.film = this.openFilm({ calm: this.reduceFlashing }) ?? null; // it loads now and starts with the first frame
    globalThis.window?.addEventListener("keydown", this.onKeyDown);
    globalThis.window?.addEventListener("pointerdown", this.onTouch, true);
    globalThis.document?.addEventListener?.("visibilitychange", this.onPage);
  }

  setUp(payload) {
    this.next = payload?.next?.scene ? payload.next : { scene: "menu", payload: undefined };
    this.startMs = null; // the clock starts at the first drawn frame (lobby.md 4)
    this.left = false;
    this.cues = new Set(); // sounds already played
    this.dropFilm();
    this.controls = [{ id: "skip", touch: INTRO_LAYOUT.skip, sound: "click", haptic: "none", onPress: (g) => this.finish(g) }];
  }

  onExit() {
    globalThis.window?.removeEventListener("keydown", this.onKeyDown);
    globalThis.window?.removeEventListener("pointerdown", this.onTouch, true);
    globalThis.document?.removeEventListener?.("visibilitychange", this.onPage);
    this.dropFilm();
    this.exitBase();
  }

  // The film is over for this visit: it stops, and what is drawn from here on is the drawn intro, from its start.
  dropFilm() {
    this.film?.close();
    this.film = null;
    this.filmOn = false;
    this.startMs = null;
  }

  // Android Back and Escape skip it, as SKIP does.
  onBack(game) {
    this.finish(game);
    return true;
  }

  finish(game) {
    if (this.left) return;
    this.left = true;
    const g = game ?? this.game;
    const went = this.go(g, this.next.scene, this.next.payload, { kind: "fade" });
    if (!went) this.left = false;
  }

  elapsed() {
    return this.startMs == null ? 0 : nowMs() - this.startMs;
  }

  update(dt) {
    this.tickPress(dt);
    if (this.film) {
      const state = this.film.tick();
      if (state === "failed") this.dropFilm();
      else if (state === "ended") this.finish(this.game);
      else if (state === "play" && !this.filmOn) {
        this.filmOn = true;
        this.game?.musicManager?.stop?.(); // the film has its own music; the next place starts the game's again
      }
      return;
    }
    if (this.startMs != null && this.elapsed() >= 12000 && !this.left) this.finish(this.game);
  }

  // A sound once, at its moment.
  cue(name, sound, at, t) {
    if (t >= at && !this.cues.has(name)) {
      this.cues.add(name);
      if (t - at < 400) this.sound(sound); // a late frame (a tab in the background) plays no old sound
    }
  }

  view() {
    const { scale, offsetX, offsetY } = this.transform;
    return { left: -offsetX / scale, right: (this.width - offsetX) / scale, top: -offsetY / scale, bottom: (this.height - offsetY) / scale };
  }

  // The film: black, its picture, then the design box with SKIP. Until it shows its first picture the view is black,
  // as the film's own first frames are.
  renderFilm(ctx, game) {
    this.startFrame(ctx);
    const film = this.film;
    film.play();
    const { scale, offsetX, offsetY } = this.transform;
    ctx.save();
    ctx.fillStyle = STORY_COLORS.filmBlack;
    ctx.fillRect(0, 0, this.width, this.height);
    film.draw(ctx, this.width, this.height);
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);
    if (film.needsTap && film.playMs != null && nowMs() - film.playMs < FILM.hintMs) {
      this.kitLabel(ctx, TAP_FOR_SOUND, GRID.left, GRID.bandTop + HIT.touch / 2, { color: COLORS.mutedOn, kind: "caption" });
    }
    this.secondary(ctx, this.controls[0], SKIP);
    ctx.restore();
    this.renderHeroes(game, 100, []);
  }

  render(ctx, _alpha, game) {
    if (this.film) return this.renderFilm(ctx, game);
    this.startFrame(ctx);
    if (this.startMs == null) this.startMs = nowMs();
    const s = introAt(this.elapsed(), { reduce: this.reduceFlashing });
    this.cue("crunch", "thud", 4600, s.t);
    this.cue("grin", "power_gulp", 9000, s.t);
    const { scale, offsetX, offsetY } = this.transform;
    ctx.save();
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);
    if (s.shake) ctx.translate(s.shake, 0);
    const v = this.view();
    if (s.prev && s.fade < 1) this.drawStage(ctx, v, s.prev); // REDUCE FLASHING: the beat before, under the new one
    ctx.save();
    ctx.globalAlpha = s.fade;
    this.drawStage(ctx, v, s);
    ctx.restore();
    if (s.flash > 0) {
      ctx.save();
      ctx.globalAlpha = s.flash;
      ctx.fillStyle = COLORS.impact;
      ctx.fillRect(v.left, v.top, v.right - v.left, v.bottom - v.top);
      ctx.restore();
    }
    if (s.shake) ctx.translate(-s.shake, 0);
    this.drawCaption(ctx, s);
    this.secondary(ctx, this.controls[0], SKIP);
    ctx.restore();
    this.renderHeroes(game, 100, []); // no hero here: the overlay is cleared
  }

  drawStage(ctx, v, s) {
    drawNight(ctx, v, s.lights);
    drawLighthouse(ctx, { lights: s.lights, crack: s.crack, bitten: s.bitten, ms: this.reduceFlashing ? 0 : s.t });
    if (s.lights > 0) drawHand(ctx, v, s.hand);
    const E = INTRO_LAYOUT.eyes;
    drawOddEyes(ctx, E.x, E.y, E.r, s.eyes);
    if (s.grin > 0) {
      const G = INTRO_LAYOUT.grin;
      const k = s.fly; // on its way to SHOOT it shrinks to the size of that key
      const e = k * k * (3 - 2 * k);
      const x = G.x + (INTRO_LAYOUT.shoot.x - G.x) * e;
      const y = G.y + (INTRO_LAYOUT.shoot.y - G.y) * e;
      const size = 1 - 0.72 * e;
      drawGrin(ctx, x, y, G.w * size, G.h * size, s.grin);
      if (k > 0.85) { // it lands as the ring of the fire key
        ctx.save();
        ctx.globalAlpha = (k - 0.85) / 0.15;
        ctx.strokeStyle = STORY_COLORS.grin;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, y, 40, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (s.fly < 0.4) this.kitLabel(ctx, INTRO_TITLE, TOWER.x, INTRO_LAYOUT.titleY, { size: TYPE.d1, role: "display", color: STORY_COLORS.grin, align: "center", kind: "title" });
    }
  }

  // The caption of the beat, always on; a speaker's name above the words in caps.
  drawCaption(ctx, s) {
    const c = INTRO_CAPTIONS[s.caption];
    if (!c) return;
    ctx.save();
    ctx.globalAlpha = s.captionIn;
    const L = INTRO_LAYOUT;
    if (c.text2) { // two voices side by side: everyone, then Gulp
      const half = 150;
      this.kitLabel(ctx, c.who, TOWER.x - half, L.whoY, { color: COLORS.mutedOn, align: "center" });
      this.kitLabel(ctx, c.text, TOWER.x - half, L.captionY, { size: TYPE.d2, role: "display", align: "center", kind: "caption" });
      if (s.beatT > 0.35 || this.reduceFlashing) {
        this.kitLabel(ctx, c.who2, TOWER.x + half, L.whoY, { color: STORY_COLORS.gulp, align: "center" });
        this.kitLabel(ctx, c.text2, TOWER.x + half, L.captionY, { size: TYPE.t1, role: "body", align: "center", kind: "caption" });
      }
    } else {
      this.kitLabel(ctx, c.text, TOWER.x, L.captionY, { size: TYPE.t1, role: "body", align: "center", kind: "caption" });
    }
    ctx.restore();
  }
}
