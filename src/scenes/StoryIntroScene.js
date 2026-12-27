import { ScreenBase, rect } from "../ui/uiKit.js";
import { introAt } from "../ui/storyFlow.js";
import { TOWER, drawDarkShot, drawGrin, drawHand, drawHushEyes, drawKeeperGame, drawLighthouse, drawMemoryPicture, drawNight, drawOddEyes } from "../ui/storyParts.js";
import { INTRO_CAPTIONS, INTRO_TITLE, SKIP } from "../ui/storyWords.js";
import { COLORS, GRID, HIT, TYPE } from "../theme/tokens.js";
import { INTRO, STORY_COLORS } from "../theme/storyTokens.js";

// LIGHTS OUT! intro (T-486, docs/lights-out/03-STORY.md): forty seconds, ten beats of four, captions always on. The
// owner asked for a long one that tells the story and ends in suspense (2026-12-27).
//   light     the lighthouse lights the whole sky
//   families  six family windows come on, one after another
//   game      the keeper's game: two players on the rocks duel for fun, in the light
//   crack     a hairline crack runs down the lamp
//   bite      a violet hand reaches out of the dark, CRUNCH, black
//   gulp      two odd eyes: "GULP!" / GULP: "It was already broken!"
//   dark      one shot in the dark lights its shooter; two eyes open where it flies: how every match looks now
//   quest     the dark tower, two windows won back, the two memories of the pilot
//   shadow    the chipped grin draws itself... and far from it, other eyes open
//   title     LIGHTS OUT! Who ate the light? The grin flies to where SHOOT stands in the match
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
  hush: Object.freeze({ x: 150, y: 96 }), // the other eyes, far from the grin
  memories: Object.freeze([rect(96, 110, 190, 120), rect(605, 110, 190, 120)]),
});

export class StoryIntroScene extends ScreenBase {
  sceneName = "story_intro";

  constructor() {
    super();
    this.onKeyDown = (event) => {
      if (event.repeat) return;
      if (event.code === "Enter" || event.code === "Space") {
        this.finish(this.game);
        event.preventDefault?.();
      }
    };
  }

  onEnter(game, transition) {
    this.enterBase(game, transition);
    this.setUp(transition?.payload);
    globalThis.window?.addEventListener("keydown", this.onKeyDown);
  }

  setUp(payload) {
    this.next = payload?.next?.scene ? payload.next : { scene: "menu", payload: undefined };
    this.startMs = null; // the clock starts at the first drawn frame (lobby.md 4)
    this.left = false;
    this.cues = new Set(); // sounds already played
    this.controls = [{ id: "skip", touch: INTRO_LAYOUT.skip, sound: "click", haptic: "none", onPress: (g) => this.finish(g) }];
  }

  onExit() {
    globalThis.window?.removeEventListener("keydown", this.onKeyDown);
    this.exitBase();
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
    if (this.startMs != null && this.elapsed() >= INTRO.totalMs && !this.left) this.finish(this.game);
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

  render(ctx, _alpha, game) {
    this.startFrame(ctx);
    if (this.startMs == null) this.startMs = nowMs();
    const s = introAt(this.elapsed(), { reduce: this.reduceFlashing });
    this.cue("crunch", "thud", INTRO.crunchAtMs, s.t);
    this.cue("shot", "shoot", INTRO.shotAtMs, s.t);
    this.cue("grin", "power_gulp", INTRO.beat.shadow * INTRO.beatMs + 300, s.t);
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
    const L = INTRO_LAYOUT;
    const still = this.reduceFlashing;
    drawNight(ctx, v, s.lights);
    if (s.lights > 0) {
      drawLighthouse(ctx, { lights: s.lights, crack: s.crack, bitten: s.bitten, windows: s.windows, ms: still ? 0 : s.t });
      drawKeeperGame(ctx, s.game, s.gameT, still);
      drawHand(ctx, v, s.hand);
    }
    if (s.memories > 0) { // the quest: the two memories of the first twenty levels, left and right of the dark tower
      ctx.save();
      ctx.globalAlpha *= s.memories;
      drawMemoryPicture(ctx, L.memories[0], "clock", 1);
      drawMemoryPicture(ctx, L.memories[1], "lens", 1);
      ctx.restore();
    }
    drawOddEyes(ctx, L.eyes.x, L.eyes.y, L.eyes.r, s.eyes);
    if (s.shot) drawDarkShot(ctx, s.shot.t);
    drawHushEyes(ctx, L.hush.x, L.hush.y, s.hush);
    if (s.grin > 0) {
      const G = L.grin;
      const k = s.fly; // on its way to SHOOT it shrinks to the size of that key
      const e = k * k * (3 - 2 * k);
      const x = G.x + (L.shoot.x - G.x) * e;
      const y = G.y + (L.shoot.y - G.y) * e;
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
    }
    if (s.title > 0) {
      ctx.save();
      ctx.globalAlpha *= s.title;
      this.kitLabel(ctx, INTRO_TITLE, TOWER.x, L.titleY, { size: TYPE.d1, role: "display", color: STORY_COLORS.grin, align: "center", kind: "title" });
      ctx.restore();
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
