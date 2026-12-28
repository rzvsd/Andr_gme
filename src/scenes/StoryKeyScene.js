import { ScreenBase, glass, rect } from "../ui/uiKit.js";
import { KEY_WORDS } from "../ui/storyWords.js";
import { drawMemoryPicture } from "../ui/storyParts.js";
import { COLORS, GRID, TYPE } from "../theme/tokens.js";
import { KEY_TIME, STORY_COLORS } from "../theme/storyTokens.js";

// LIGHTS OUT! After level 110: the key of the six relics stands in the lamp's door again. It has locked it twice. Now it
// turns the other way: three presses, two chains fall with each, and the true ending begins.
//
// payload: { next: { scene, payload } }. Registered as "story_key".

const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
const unit = (t) => Math.min(1, Math.max(0, t));
const ease = (t) => t * t * (3 - 2 * t);

export const KEY_LAYOUT = Object.freeze({
  lock: Object.freeze({ x: 330, y: 176, r: 96 }),
  line: Object.freeze({ x: 330, y: 341 }),
  plate: rect(130, 318, 400, 46), // the chains run behind the words
  play: rect(GRID.right - 176, 304, 176, 80),
});
export const TURNS = 3;

export class StoryKeyScene extends ScreenBase {
  sceneName = "story_key";

  constructor() {
    super();
    this.onKeyDown = (event) => {
      if (event.repeat || (event.code !== "Enter" && event.code !== "Space")) return;
      this.turn(this.game);
      event.preventDefault?.();
    };
  }

  onEnter(game, transition) {
    this.enterBase(game, transition);
    const next = transition?.payload?.next;
    this.next = next?.scene ? next : { scene: "menu", payload: undefined };
    this.turns = 0;
    this.turnMs = -Infinity;
    this.controls = [{ id: "turn", kind: "primary", touch: KEY_LAYOUT.play, sound: "confirm", haptic: "none", onPress: (g) => this.turn(g) }];
    globalThis.window?.addEventListener("keydown", this.onKeyDown);
  }

  onExit() {
    globalThis.window?.removeEventListener("keydown", this.onKeyDown);
    this.exitBase();
  }

  onBack(game) {
    this.go(game ?? this.game, this.next.scene, this.next.payload);
    return true;
  }

  turn(game) {
    if (this.turns >= TURNS || nowMs() - this.turnMs < KEY_TIME.turnMs) return;
    this.turns += 1;
    this.turnMs = nowMs();
    game?.eventBus?.emit("tower:sfx", { name: "clink" });
  }

  update(dt) {
    this.tickPress(dt);
    if (this.turns >= TURNS && nowMs() - this.turnMs > KEY_TIME.endMs) this.go(this.game, this.next.scene, this.next.payload);
  }

  render(ctx) {
    const since = nowMs() - this.turnMs, { x, y, r } = KEY_LAYOUT.lock;
    const k = this.reduceFlashing ? 1 : ease(unit(since / KEY_TIME.turnMs));
    const turned = this.turns === 0 ? 0 : this.turns - 1 + k;
    this.beginScreen(ctx, { veil: 0.95 });
    for (let i = 0; i < TURNS * 2; i += 1) this.drawChain(ctx, i, i < this.turns * 2 ? (i >= (this.turns - 1) * 2 ? unit(since / KEY_TIME.fallMs) : 1) : 0);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.surface;
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = STORY_COLORS.brassDeep;
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = STORY_COLORS.brass;
    ctx.stroke();
    ctx.clip();
    ctx.translate(x, y);
    ctx.rotate((-turned * Math.PI * 2) / TURNS); // against the clock: the way it was never turned
    drawMemoryPicture(ctx, rect(-r, -r * 0.8, r * 2, r * 1.6), "key", 1);
    ctx.restore();
    glass(ctx, KEY_LAYOUT.plate);
    this.kitLabel(ctx, KEY_WORDS.lines[this.turns], KEY_LAYOUT.line.x, KEY_LAYOUT.line.y, { size: TYPE.t1, role: "body", color: this.turns < TURNS ? COLORS.text : STORY_COLORS.hush, align: "center" });
    if (this.turns < TURNS) this.primary(ctx, this.controls[0], KEY_WORDS.button);
    this.endBox(ctx);
  }

  // One chain from the lock to the edge of the picture; fall 0..1: it drops out of the light.
  drawChain(ctx, i, fall) {
    if (fall >= 1) return;
    const { x, y, r } = KEY_LAYOUT.lock, a = ((i + 0.5) * Math.PI) / 3;
    ctx.save();
    ctx.globalAlpha = 1 - fall;
    ctx.translate(x, y + fall * fall * 220);
    ctx.rotate(a);
    ctx.lineWidth = 5;
    for (let d = r + 14, k = 0; d < 520; d += 22, k += 1) {
      ctx.strokeStyle = k % 2 ? STORY_COLORS.stoneEdge : STORY_COLORS.stoneLit;
      ctx.beginPath();
      ctx.ellipse(d, 0, 13, k % 2 ? 3 : 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}
