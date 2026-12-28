import { ScreenBase, glass, rect } from "../ui/uiKit.js";
import { cardAt } from "../ui/storyFlow.js";
import { drawMemoryPicture, drawPaper } from "../ui/storyParts.js";
import { CONTINUE, memoryCard } from "../ui/storyWords.js";
import { getMember } from "../hero/dots/family/index.js";
import { COLORS, GRID, TINTS, TYPE } from "../theme/tokens.js";
import { STORY_COLORS } from "../theme/storyTokens.js";

// LIGHTS OUT! memory card (T-487): after the champion of level 10 (Gulp) and of level 20 (Nap and the shadow). A paper
// card rises and turns face up, the light runs once over its picture (the memory plays), the hero who joins says one
// line, and a ribbon says so. CONTINUE is the one main key; any tap after the card is up does nothing else, so a child's
// extra taps never skip the line. REDUCE FLASHING: all at once, nothing moves.
//
// payload: { level: 10 | 20, look?, next: { scene, payload } }. look: the hero look that speaks (default form 1 of the
// card's hero from the LIGHTS OUT looks, else the family hero). Registered as "story_card" in the joining step (T-489).

const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

export const CARD_LAYOUT = Object.freeze({
  card: rect(GRID.left + 24, 36, 440, 340),
  pad: 20,
  picture: Object.freeze({ y: 70, height: 168 }), // from the card's top
  bubble: rect(560, 92, 280, 76),
  hero: Object.freeze({ x: 700, feetY: 262, rig: 92 }),
  joinY: 282,
  play: rect(576, 304, 264, 80),
});

// The look that speaks on the card: form 1 of the LIGHTS OUT looks when it exists, else the family hero.
export function speakerLook(card, look) {
  if (look && getMember(look)) return look;
  const lo = `${card.hero}1`;
  return getMember(lo) ? lo : card.hero;
}

export class StoryCardScene extends ScreenBase {
  sceneName = "story_card";

  constructor() {
    super();
    this.onKeyDown = (event) => {
      if (event.repeat) return;
      if (event.code === "Enter" || event.code === "Space") {
        this.pressFocused(this.game) || this.pressKey(this.controls[0], this.game);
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
    this.card = memoryCard(payload?.level) ?? memoryCard(10);
    this.look = speakerLook(this.card, payload?.look ?? this.card.look);
    this.next = payload?.next?.scene ? payload.next : { scene: "menu", payload: undefined };
    this.startMs = null;
    this.heroFade = 0; // the hero canvas fades in with the quote (Game reads it); never the rig dim (DESIGN.md)
    this.controls = [{ id: "continue", kind: "primary", touch: CARD_LAYOUT.play, sound: "confirm", haptic: "none", onPress: (g) => this.go(g, this.next.scene, this.next.payload) }];
  }

  onExit() {
    globalThis.window?.removeEventListener("keydown", this.onKeyDown);
    this.heroFade = 1;
    this.exitBase();
  }

  // Android Back and Escape: the same as CONTINUE. The story never stops on a card.
  onBack(game) {
    this.go(game ?? this.game, this.next.scene, this.next.payload);
    return true;
  }

  update(dt) {
    this.tickPress(dt);
  }

  render(ctx, _alpha, game) {
    if (this.startMs == null) this.startMs = nowMs();
    const s = cardAt(nowMs() - this.startMs, { reduce: this.reduceFlashing });
    this.heroFade = s.quote;
    this.beginScreen(ctx, { veil: 0.7 });
    const L = CARD_LAYOUT;
    const c = this.card;
    // The card rises 24 px and turns face up (a squash along x that opens).
    const r = L.card;
    const rise = 1 - (1 - s.rise) ** 3;
    ctx.save();
    ctx.globalAlpha = Math.min(1, s.rise * 2);
    const cx = r.x + r.width / 2;
    ctx.translate(cx, (1 - rise) * 24);
    ctx.scale(Math.max(0.02, rise), 1);
    ctx.translate(-cx, 0);
    drawPaper(ctx, r);
    const inner = r.width - 2 * L.pad;
    this.kitLabel(ctx, c.kicker, r.x + L.pad, r.y + 30, { color: STORY_COLORS.inkSoft, owner: r });
    this.kitLabel(ctx, `LEVEL ${c.level}`, r.x + r.width - L.pad, r.y + 30, { color: STORY_COLORS.inkSoft, align: "right", owner: r });
    const pic = rect(r.x + L.pad, r.y + L.picture.y - 18, inner, L.picture.height);
    drawMemoryPicture(ctx, pic, c.picture, s.replay);
    this.kitLabel(ctx, c.title, r.x + L.pad, pic.y + pic.height + 30, { size: TYPE.t1, role: "display", color: STORY_COLORS.ink, owner: r, fit: inner, kind: "title" });
    this.kitLabel(ctx, c.story, r.x + L.pad, pic.y + pic.height + 60, { role: "body", color: STORY_COLORS.ink, owner: r, fit: inner });
    if (c.next) this.kitLabel(ctx, c.next, r.x + L.pad, pic.y + pic.height + 86, { role: "body", color: STORY_COLORS.inkSoft, owner: r, fit: inner });
    ctx.restore();
    // The hero's line in a glass bubble, the hero under it, the ribbon under its feet.
    ctx.save();
    ctx.globalAlpha = s.quote;
    const b = L.bubble;
    glass(ctx, b);
    this.kitLabel(ctx, c.who, b.x + 16, b.y + 24, { color: TINTS[c.hero] ?? COLORS.text, owner: b });
    this.kitLabel(ctx, `"${c.quote}"`, b.x + 16, b.y + 50, { size: TYPE.t1, role: "body", owner: b, fit: b.width - 32 });
    ctx.globalAlpha = s.join;
    this.kitLabel(ctx, c.joins, L.hero.x, L.joinY, { size: TYPE.t1, role: "display", color: COLORS.accent, align: "center", kind: "title" });
    ctx.restore();
    this.primary(ctx, this.controls[0], CONTINUE);
    this.endBox(ctx);
    const H = L.hero;
    this.renderHeroes(game, H.rig, s.quote > 0 ? [{ slot: "story-card", heroId: this.look, x: H.x, feetY: H.feetY, facing: -1, rim: COLORS.text, dim: 1, win: s.join >= 1 && !this.reduceFlashing }] : []);
  }
}
