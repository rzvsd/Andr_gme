import { ScreenBase, rect } from "../ui/uiKit.js";
import { drawStoryLine } from "../ui/storyParts.js";
import { afterWinLine } from "../ui/storyWords.js";
import { COLORS, GRID, HIT, TYPE } from "../theme/tokens.js";
import { STORY_LEVELS_MAX, heroLook, loadStory, nextStoryLevel } from "../story/index.js";

// LIGHTS OUT! The result of a story match (T-489). TowerScene saved it in the story save (src/story/) and hands
// { story: { n, won, first, joined, card, formOpened }, stats, map } here. A win shows the level's line (the clue);
// the first win of 10 or 20 goes through its memory card (story_card) before going on. Classic's Result is not used.

export const RESULT_WORDS = Object.freeze({
  won: "YOU WIN",
  lost: "NOT THIS TIME",
  level: (n) => `STORY ${n}`,
  next: "NEXT",
  again: "TRY AGAIN",
  story: "STORY",
  forms: "FORMS",
  formOpen: (hero) => `FORM 4 IS OPEN FOR ${hero.toUpperCase()}`,
  done: "THE FIRST CLUE IS YOURS",
  hint: "MOVE, JUMP, AND SHOOT WHEN THE EYES SHOW",
});

export function buildResultLayout() {
  return {
    head: { x: GRID.left, y: 140 },
    line: rect(GRID.left, 228, 420, 34),
    extra: { x: GRID.left, y: 296 },
    hero: { x: 470, feetY: 330 },
    side: rect(384, 312, 168, HIT.primary),
    main: rect(576, 284, 264, 100),
  };
}

const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

export class StoryResultScene extends ScreenBase {
  sceneName = "story_result";

  constructor() {
    super();
    this.box = buildResultLayout();
    this.onKeyDown = (event) => {
      if (event.repeat) return;
      if (event.code === "Enter" || event.code === "Space") {
        this.pressFocused(this.game) || this.pressKey(this.byId.get("main"), this.game);
        event.preventDefault?.();
      }
    };
  }

  onEnter(game, transition) {
    this.enterBase(game, transition);
    this.setUp(transition?.payload);
    globalThis.window?.addEventListener("keydown", this.onKeyDown);
  }

  onExit() {
    globalThis.window?.removeEventListener("keydown", this.onKeyDown);
    this.exitBase();
  }

  setUp(payload) {
    this.result = payload ?? {};
    const r = this.result.story ?? { n: 1, won: false };
    this.r = r;
    this.storyState = loadStory();
    this.score = [Number(this.result.stats?.p1Kills) || 0, Number(this.result.stats?.p2Kills) || 0];
    this.startMs = null;
    const next = this.mainTarget();
    this.controls = [
      { id: "main", kind: "primary", touch: this.box.main, onPress: (g) => this.go(g, next.scene, next.payload) },
      r.formOpened
        ? { id: "side", touch: this.box.side, onPress: (g) => this.go(g, "story_form", { hero: r.formOpened, back: { scene: "story", payload: undefined, word: RESULT_WORDS.story }, play: next }) }
        : { id: "side", touch: this.box.side, onPress: (g) => this.go(g, "story", { level: r.n }) },
    ];
    this.byId = new Map(this.controls.map((c) => [c.id, c]));
  }

  // Where the main key goes: a lost level again; after a win the next level (or the story page after 20), through the
  // memory card when this win opened one.
  mainTarget() {
    const { r } = this;
    if (!r.won) return { scene: "versus", payload: { story: r.n } };
    const after = r.n >= STORY_LEVELS_MAX ? { scene: "story", payload: { level: r.n } } : { scene: "versus", payload: { story: nextStoryLevel(this.storyState) } };
    return r.card ? { scene: "story_card", payload: { level: r.card, next: after } } : after;
  }

  onBack(game) {
    this.go(game ?? this.game, "story", { level: this.r.n });
    return true;
  }

  update(dt) {
    this.tickPress(dt);
  }

  render(ctx, _alpha, game) {
    if (this.startMs == null) this.startMs = nowMs();
    const ms = nowMs() - this.startMs;
    const { box, r } = this;
    this.beginScreen(ctx, { map: this.result.map, veil: r.won ? 0.3 : 0.5 });
    this.kitLabel(ctx, RESULT_WORDS.level(r.n), box.head.x, box.head.y - 36, { color: COLORS.accent });
    this.kitLabel(ctx, r.won ? RESULT_WORDS.won : RESULT_WORDS.lost, box.head.x, box.head.y, { size: TYPE.d1, role: "display", kind: "title" });
    this.kitLabel(ctx, `${this.score[0]} - ${this.score[1]}`, box.head.x, box.head.y + 44, { size: TYPE.d2, role: "display", color: COLORS.muted });
    if (r.won) drawStoryLine(this, ctx, box.line, afterWinLine(r.n), { ms, reduce: this.reduceFlashing });
    else this.kitLabel(ctx, RESULT_WORDS.hint, box.line.x, box.line.y + box.line.height / 2, { color: COLORS.muted, fit: box.line.width });
    const extra = r.formOpened ? RESULT_WORDS.formOpen(r.formOpened) : r.won && r.n >= STORY_LEVELS_MAX ? RESULT_WORDS.done : "";
    if (extra) this.kitLabel(ctx, extra, box.extra.x, box.extra.y, { color: COLORS.accent, fit: 320 });
    const main = this.mainTarget();
    this.secondary(ctx, this.byId.get("side"), r.formOpened ? RESULT_WORDS.forms : RESULT_WORDS.story);
    this.primary(ctx, this.byId.get("main"), r.won ? RESULT_WORDS.next : RESULT_WORDS.again, { sub: main.scene === "versus" ? RESULT_WORDS.level(main.payload.story) : "" });
    this.endBox(ctx);
    const hero = this.storyState.hero;
    this.renderHeroes(game, 96, [{ slot: "story-result", heroId: heroLook(this.storyState, hero), x: box.hero.x, feetY: box.hero.feetY, facing: 1, rim: COLORS.accent, win: r.won && !this.reduceFlashing }]);
  }
}
