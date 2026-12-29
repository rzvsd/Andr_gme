import { ScreenBase, rect } from "../ui/uiKit.js";
import { FINALE } from "../ui/storyWords.js";
import { COLORS, GRID, TYPE } from "../theme/tokens.js";
import { FINALE_TIME, STORY_COLORS } from "../theme/storyTokens.js";

// LIGHTS OUT! After the first ending (level 100, its film and its memory card): the game says it is over. A moment later
// the number breaks from 100% to 90.9%, somebody knocks three times from behind the screen, and ten new levels are there.
// No words explain it. CONTINUE goes on to the Result.
//
// payload: { next: { scene, payload } }. Registered as "story_finale".

const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
const unit = (t) => Math.min(1, Math.max(0, t));

export const FINALE_LAYOUT = Object.freeze({
  number: Object.freeze({ x: 422, y: 158, size: TYPE.d0 * 1.5 }),
  word: Object.freeze({ x: 422, y: 218 }),
  found: Object.freeze({ x: 422, y: 262 }),
  play: rect(GRID.right - 176, 304, 176, 80),
});

// What the screen shows `ms` after its first frame. reduce (REDUCE FLASHING): no shake and no torn number, the same facts.
//   number: the text; broken: it has fallen to 90.9; tear 0..1: how far its slices stand apart; knock: how many knocks have
//   come, hit 0..1: how fresh the last one is; found 0..1: the line of the new levels; done: CONTINUE is there
export function finaleAt(ms, { reduce = false } = {}) {
  const T = FINALE_TIME, t = Math.max(0, Number(ms) || 0);
  const broken = t >= T.breakMs;
  const knock = T.knockMs.filter((at) => t >= at).length;
  const since = t - T.breakMs;
  return {
    number: broken ? "90.9%" : `${Math.round(100 * unit(t / T.countMs))}%`,
    broken,
    tear: reduce || !broken || since > T.tearMs ? 0 : 1 - since / T.tearMs,
    knock,
    hit: reduce || knock === 0 ? 0 : 1 - unit((t - T.knockMs[knock - 1]) / T.hitMs),
    word: unit((t - T.countMs) / T.inMs),
    found: unit((t - T.foundMs) / T.inMs),
    done: t >= T.foundMs + T.inMs,
  };
}

export class StoryFinaleScene extends ScreenBase {
  sceneName = "story_finale";

  constructor() {
    super();
    this.onKeyDown = (event) => {
      if (event.repeat || (event.code !== "Enter" && event.code !== "Space")) return;
      this.goOn(this.game);
      event.preventDefault?.();
    };
  }

  onEnter(game, transition) {
    this.enterBase(game, transition);
    const next = transition?.payload?.next;
    this.next = next?.scene ? next : { scene: "menu", payload: undefined };
    this.startMs = null;
    this.knocked = 0;
    this.broke = false;
    this.controls = [{ id: "continue", kind: "primary", touch: FINALE_LAYOUT.play, sound: "confirm", haptic: "none", onPress: (g) => this.goOn(g) }];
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

  // Only once the new levels are named: a tap out of habit never skips the turn of the story.
  goOn(game) {
    if (this.startMs !== null && finaleAt(nowMs() - this.startMs).done) this.go(game, this.next.scene, this.next.payload);
  }

  update(dt) {
    this.tickPress(dt);
  }

  render(ctx, _alpha, game) {
    const now = nowMs();
    this.startMs ??= now;
    const s = finaleAt(now - this.startMs, { reduce: this.reduceFlashing });
    const sound = (name) => game?.eventBus?.emit("tower:sfx", { name });
    if (s.broken && !this.broke) sound("glitch");
    this.broke = s.broken;
    if (s.knock > this.knocked) sound("knock");
    this.knocked = s.knock;

    const L = FINALE_LAYOUT;
    this.beginScreen(ctx, { veil: 0.94 });
    ctx.save();
    ctx.translate(0, s.hit * 5); // a knock is felt through the glass
    const color = s.broken ? STORY_COLORS.hush : COLORS.accent;
    const slices = s.tear > 0 ? 6 : 1;
    for (let i = 0; i < slices; i += 1) {
      ctx.save();
      const top = L.number.y - L.number.size * 0.6, h = (L.number.size * 1.2) / slices;
      ctx.beginPath();
      ctx.rect(0, top + i * h, 844, h);
      ctx.clip();
      this.kitLabel(ctx, s.number, L.number.x + (i % 2 ? 1 : -1) * s.tear * (10 + ((i * 7) % 5) * 5), L.number.y, { size: L.number.size, role: "display", color, align: "center", kind: "title" });
      ctx.restore();
    }
    ctx.save();
    ctx.globalAlpha = s.word;
    this.kitLabel(ctx, FINALE.done, L.word.x, L.word.y, { size: TYPE.d2, role: "display", color: s.broken ? COLORS.muted : COLORS.text, align: "center" });
    ctx.restore();
    for (let i = 0; i < s.knock; i += 1) this.kitLabel(ctx, FINALE.knock, L.number.x + (i - 1) * 200, 66 + (i % 2) * 14, { size: TYPE.t1, role: "display", color: STORY_COLORS.hush, align: "center" });
    ctx.save();
    ctx.globalAlpha = s.found;
    this.kitLabel(ctx, FINALE.found, L.found.x, L.found.y, { size: TYPE.t1, role: "display", color: STORY_COLORS.lampGlow, align: "center", kind: "title" });
    ctx.restore();
    ctx.restore();
    if (s.done) this.primary(ctx, this.controls[0], FINALE.go);
    this.endBox(ctx);
  }
}
