import { ScreenBase, glass, rect } from "../ui/uiKit.js";
import { drawGlim, glimFloat } from "../ui/glim.js";
import { GLIM_LOOKS } from "../story/glim.js";
import { NEXT_LINE, TALKS } from "../ui/storyWords.js";
import { loadProgress } from "../config/progress.js";
import { getMember } from "../hero/dots/family/index.js";
import { COLORS, GRID, TINTS, TYPE } from "../theme/tokens.js";
import { STORY_COLORS, TALK, glowOf } from "../theme/storyTokens.js";
import { lookOf } from "./versus/versusHeroLayer.js";

// LIGHTS OUT! A short talk between two friends in the dark, one line at a time (the plan of the whole game: Mochi and Dot
// after level 59), or Hush and Gulp in the lantern room, before the last level (after 99). NEXT brings the next line; after
// the last one the Result comes. In a talk with `glim` he floats beside the left one; where a line says so he hides behind
// them, and for one second his gold turns blue: the first time in the game.
//
// payload: { talk: the level it follows, next: { scene, payload } }. Registered as "story_talk".

const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

export const TALK_LAYOUT = Object.freeze({
  left: Object.freeze({ x: 250, feetY: 300 }),
  right: Object.freeze({ x: 594, feetY: 300 }),
  rig: 118,
  bubble: rect(232, 28, 380, 80),
  play: rect(GRID.right - 176, 304, 176, 80),
});

// How blue Glim is `ms` after a line began: up, one second there, back.
export function blueAt(ms, line, { reduce = false } = {}) {
  if (!line?.blue) return 0;
  const t = ms - TALK.blueAfterMs;
  if (t < 0 || t > TALK.blueMs) return 0;
  return reduce ? 1 : Math.min(1, t / TALK.blueFadeMs, (TALK.blueMs - t) / TALK.blueFadeMs);
}

const WHO_COLORS = Object.freeze({ GLIM: STORY_COLORS.lampGlow, DOT: TINTS.dot, MOCHI: TINTS.mochi ?? STORY_COLORS.leaf, HUSH: STORY_COLORS.hush, GULP: TINTS.gulp ?? STORY_COLORS.spark });

export class StoryTalkScene extends ScreenBase {
  sceneName = "story_talk";

  constructor() {
    super();
    this.onKeyDown = (event) => {
      if (event.repeat || (event.code !== "Enter" && event.code !== "Space")) return;
      this.step(this.game);
      event.preventDefault?.();
    };
  }

  onEnter(game, transition) {
    this.enterBase(game, transition);
    this.setUp(transition?.payload);
    globalThis.window?.addEventListener("keydown", this.onKeyDown);
  }

  setUp(payload) {
    this.talk = TALKS[payload?.talk] ?? TALKS[59];
    this.next = payload?.next?.scene ? payload.next : { scene: "menu", payload: undefined };
    this.at = 0;
    this.startMs = this.lineMs = null;
    const saved = loadProgress();
    this.cast = ["left", "right"].map((side) => {
      const { look, who } = this.talk[side];
      return { side, who, look: getMember(look) ? look : lookOf(saved, "dot"), color: WHO_COLORS[who] ?? COLORS.text, spot: TALK_LAYOUT[side] };
    });
    this.controls = [
      { id: "next", kind: "primary", touch: TALK_LAYOUT.play, sound: "confirm", haptic: "none", onPress: (g) => this.step(g) },
    ];
  }

  onExit() {
    globalThis.window?.removeEventListener("keydown", this.onKeyDown);
    this.exitBase();
  }

  onBack(game) {
    this.go(game ?? this.game, this.next.scene, this.next.payload);
    return true;
  }

  // The next line, or on to the Result. A line stays a moment, so a child's double tap never skips one.
  step(game) {
    if (this.lineMs != null && nowMs() - this.lineMs < TALK.leastMs) return;
    if (this.at < this.talk.lines.length - 1) {
      this.at += 1;
      this.lineMs = nowMs();
    } else this.go(game, this.next.scene, this.next.payload);
  }

  update(dt) {
    this.tickPress(dt);
  }

  render(ctx, _alpha, game) {
    const now = nowMs();
    if (this.startMs == null) this.startMs = this.lineMs = now;
    const L = TALK_LAYOUT, t = now - this.startMs, since = now - this.lineMs;
    const reduce = this.reduceFlashing;
    const line = this.talk.lines[this.at];
    this.beginScreen(ctx, { veil: 0.86 });
    // a pool of light under each friend
    const speaks = (c) => line.who === c.who || line.to === c.who;
    for (const { spot, color, ...c } of this.cast) {
      if (!this.talk.glim && !speaks(c)) continue; // in the lantern room nobody is seen before his moment
      const g = ctx.createRadialGradient(spot.x, spot.feetY, 0, spot.x, spot.feetY, 110);
      g.addColorStop(0, glowOf(color).soft);
      g.addColorStop(1, glowOf(color).edge);
      ctx.save();
      ctx.translate(0, spot.feetY * 0.72);
      ctx.scale(1, 0.28);
      ctx.fillStyle = g;
      ctx.fillRect(spot.x - 110, spot.feetY - 110, 220, 220);
      ctx.restore();
    }
    const alpha = reduce ? 1 : Math.min(1, since / TALK.inMs);
    ctx.save();
    ctx.globalAlpha = alpha;
    const b = L.bubble;
    glass(ctx, b);
    const color = WHO_COLORS[line.who] ?? COLORS.text;
    this.kitLabel(ctx, line.who, b.x + 18, b.y + 24, { color, owner: b });
    this.kitLabel(ctx, line.text, b.x + 18, b.y + 54, { size: TYPE.t1, role: "body", owner: b, fit: b.width - 36 });
    ctx.restore();
    this.primary(ctx, this.controls[0], NEXT_LINE);
    this.endBox(ctx);
    this.renderHeroes(game, L.rig, this.cast.map((c) => ({
      slot: `talk-${c.side}`, heroId: c.look, x: c.spot.x, feetY: c.spot.feetY, facing: c.side === "left" ? 1 : -1, arm: null,
      rim: speaks(c) ? COLORS.accent : COLORS.text, dim: this.talk.glim || speaks(c) ? 1 : 0.16,
    })));
    if (!this.talk.glim) return;
    // Over the heroes, so after endBox: back to the coordinates of the design box.
    const { scale, offsetX, offsetY } = this.transform;
    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);
    this.drawGlim(ctx, t, since, line, reduce);
    ctx.restore();
  }

  // Beside Dot, or behind Dot where a line says he hides.
  drawGlim(ctx, t, since, line, reduce) {
    const L = TALK_LAYOUT;
    const hidden = this.talk.lines.slice(0, this.at + 1).some((l) => l.hides);
    const k = !hidden ? 0 : reduce || !line.hides ? 1 : Math.min(1, since / TALK.hideMs);
    const from = { x: L.left.x + 96, y: 190 }, to = { x: L.left.x - 74, y: 214 };
    const at = glimFloat(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k, reduce ? 0 : t, hidden ? "dim" : "happy");
    drawGlim(ctx, at.x, at.y, { mood: line.who === "GLIM" ? "flat" : hidden ? "flat" : "happy", t, r: 12, stage: 2, look: GLIM_LOOKS[5], reduce, blue: blueAt(since, line, { reduce }) });
  }
}
