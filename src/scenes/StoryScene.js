import { ScreenBase, glass, lockGlyph, rect } from "../ui/uiKit.js";
import { GOALS } from "../config/levels.js";
import { getMap } from "../tower/towerMaps.js";
import { afterWinLine } from "../ui/storyWords.js";
import { COLORS, GRID, HIT, RADII, TINTS, TYPE } from "../theme/tokens.js";
import {
  STORY_HEROES, STORY_LEVELS_MAX, heroLook, introSeen, joinsAt, loadStory, nextStoryLevel, pickHero, saveStory, storyLevel, storyOpen,
} from "../story/index.js";

// LIGHTS OUT! The Story page (T-489): the 20 levels of the pilot in two rows (island 1, then Ice Peak), what the picked
// level is and what its win told, the team (Dot, then Gulp from level 10, Nap from level 20) with the FORMS key, and
// PLAY. The first PLAY ever opens the intro (story_intro), which goes on into the match. Data: src/story/ only; Classic
// and its save are not read here.

export const STORY_WORDS = Object.freeze({
  title: "STORY",
  rows: Object.freeze(["ISLAND 1", "ICE PEAK"]),
  level: (n) => `STORY ${n}`,
  duel: "DUEL",
  champion: "CHAMPION",
  vs: (who) => `VS ${who}`,
  locked: "WIN THE LEVEL BEFORE",
  clue: "WIN IT TO FIND A CLUE",
  joins: (n) => `LEVEL ${n}`,
  forms: "FORMS",
  play: "PLAY",
  replay: "PLAY AGAIN",
});
const NAMES = Object.freeze({ gulp1: "GULP", gulp4: "GULP", nap1: "NAP", nap4: "NAP" });

const STONE_R = 19;
export function buildStoryLayout() {
  const x0 = GRID.left + 28;
  const pitch = 54;
  const stones = Array.from({ length: STORY_LEVELS_MAX }, (_, i) => {
    const row = Math.floor(i / 10);
    const cx = x0 + (i % 10) * pitch;
    const cy = 136 + row * 84;
    return { n: i + 1, cx, cy, touch: rect(cx - HIT.touch / 2 + 2, cy - HIT.touch / 2, HIT.touch - 4, HIT.touch) };
  });
  const card = rect(600, 96, GRID.right - 600, 176);
  return {
    stones,
    rowLabels: [{ x: GRID.left, y: 106 }, { x: GRID.left, y: 190 }],
    card,
    heroes: STORY_HEROES.map((id, i) => ({ id, x: GRID.left + 52 + i * 112, feetY: 362, touch: rect(GRID.left + 8 + i * 112, 268, 96, 116) })),
    forms: rect(384, 300, 168, HIT.primary),
    play: rect(600, 296, GRID.right - 600, 88),
  };
}

export class StoryScene extends ScreenBase {
  sceneName = "story";

  constructor() {
    super();
    this.box = buildStoryLayout();
    this.onKeyDown = (event) => {
      if (event.repeat) return;
      if (event.code === "Tab" || event.code.startsWith("Arrow")) this.moveFocus((event.code === "Tab" && event.shiftKey) || event.code === "ArrowLeft" || event.code === "ArrowUp" ? -1 : 1);
      else if (event.code === "Enter" || event.code === "Space") {
        if (!this.pressFocused(this.game)) this.play(this.game);
      } else return;
      event.preventDefault?.();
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
    this.story = loadStory();
    const asked = Number(payload?.level);
    this.picked = storyOpen(this.story, asked) ? asked : nextStoryLevel(this.story);
    this.layout();
  }

  layout() {
    const { box, story } = this;
    this.controls = [
      ...this.frameControls({ title: STORY_WORDS.title }),
      ...box.stones.map((s) => ({ id: `level:${s.n}`, touch: s.touch, radius: HIT.touch / 2, locked: !storyOpen(story, s.n), disabled: !storyOpen(story, s.n), onPress: () => this.pick(s.n) })),
      ...box.heroes.map((h) => ({ id: `hero:${h.id}`, touch: h.touch, radius: RADII.panel, disabled: !story.team.includes(h.id), onPress: () => this.chooseHero(h.id) })),
      { id: "forms", touch: box.forms, radius: RADII.control, onPress: (g) => this.go(g, "story_form", { hero: story.hero, back: { scene: "story", payload: { level: this.picked }, word: STORY_WORDS.title }, play: { scene: "versus", payload: { story: this.picked } } }) },
      { id: "play", kind: "primary", touch: box.play, onPress: (g) => this.play(g) },
    ];
    this.byId = new Map(this.controls.map((c) => [c.id, c]));
  }

  pick(n) {
    if (!storyOpen(this.story, n)) return;
    this.picked = n;
  }

  chooseHero(id) {
    const next = pickHero(this.story, id);
    if (next !== this.story) this.story = saveStory(next);
  }

  // The first PLAY of all opens the intro, which goes on into the match.
  play(game) {
    const match = { scene: "versus", payload: { story: this.picked } };
    if (!this.story.introSeen) {
      this.story = saveStory(introSeen(this.story));
      return this.go(game, "story_intro", { next: match });
    }
    return this.go(game, match.scene, match.payload);
  }

  update(dt) {
    this.tickPress(dt);
  }

  render(ctx, _alpha, game) {
    const { box, story } = this;
    this.beginScreen(ctx, { map: "tower", veil: 0.62 });
    this.drawFrame(ctx, { progress: { stars: 0, coins: 0 } }); // no counts in the story edition (ui/frame.js)
    box.rowLabels.forEach((l, i) => this.kitLabel(ctx, STORY_WORDS.rows[i], l.x, l.y, { color: COLORS.muted }));
    const next = nextStoryLevel(story);
    for (const s of box.stones) this.drawStone(ctx, s, story.won.includes(s.n), s.n === next && !story.won.includes(s.n), storyOpen(story, s.n));
    this.drawCard(ctx);
    for (const h of box.heroes) this.drawHeroSpot(ctx, h);
    this.secondary(ctx, this.byId.get("forms"), STORY_WORDS.forms);
    this.primary(ctx, this.byId.get("play"), story.won.includes(this.picked) ? STORY_WORDS.replay : STORY_WORDS.play, { sub: STORY_WORDS.level(this.picked) });
    this.endBox(ctx);
    const actors = box.heroes.filter((h) => story.team.includes(h.id)).map((h) => ({
      slot: `story-${h.id}`, heroId: heroLook(story, h.id), x: h.x, feetY: h.feetY, facing: 1, rim: h.id === story.hero ? COLORS.accent : COLORS.text, dim: h.id === story.hero ? 1 : 0.7,
    }));
    this.renderHeroes(game, 64, actors);
  }

  drawStone(ctx, s, won, next, open) {
    const c = this.byId.get(`level:${s.n}`);
    this.kitPress(ctx, c, (r, st) => {
      const picked = s.n === this.picked;
      ctx.beginPath();
      ctx.arc(s.cx, s.cy, STONE_R + (picked ? 3 : 0), 0, Math.PI * 2);
      ctx.fillStyle = won ? COLORS.accent : next ? COLORS.surface2 : COLORS.surface;
      ctx.fill();
      ctx.lineWidth = picked ? 3 : 1;
      ctx.strokeStyle = picked ? COLORS.text : next ? COLORS.accent : COLORS.line;
      ctx.stroke();
      if (st.pressed > 0) this.highlight(ctx, r, st.pressed, HIT.touch / 2);
      if (!open) lockGlyph(ctx, s.cx, s.cy + 2, COLORS.dim);
      else this.kitLabel(ctx, String(s.n), s.cx, s.cy, { size: TYPE.t1, role: "display", align: "center", color: won ? COLORS.accentInk : COLORS.text, owner: r });
      if (storyLevel(s.n).champion) { // a champion's stone wears a ring of the accent
        ctx.beginPath();
        ctx.arc(s.cx, s.cy, STONE_R + 6, 0, Math.PI * 2);
        ctx.strokeStyle = COLORS.accent;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    });
  }

  drawCard(ctx) {
    const { card } = this.box;
    const lvl = storyLevel(this.picked);
    glass(ctx, card);
    const x = card.x + 16;
    const fit = card.width - 32;
    this.kitLabel(ctx, STORY_WORDS.level(this.picked), x, card.y + 28, { color: COLORS.accent, owner: card });
    this.kitLabel(ctx, getMap(lvl.map).name, x, card.y + 60, { size: TYPE.t1, role: "display", owner: card, fit, kind: "title" });
    const kind = lvl.goal ? GOALS[lvl.goal].name : lvl.champion ? STORY_WORDS.champion : STORY_WORDS.duel;
    const who = [...new Set(lvl.foes.filter((f) => !f.shadow).map((f) => NAMES[f.look] ?? f.look.toUpperCase()))].join(" + ") + (lvl.foes.some((f) => f.shadow) ? " + ?" : "");
    this.kitLabel(ctx, `${kind} · ${STORY_WORDS.vs(who)}`, x, card.y + 92, { owner: card, fit });
    const won = this.story.won.includes(this.picked);
    this.kitLabel(ctx, won ? afterWinLine(this.picked) : STORY_WORDS.clue, x, card.y + 128, { role: "body", color: won ? COLORS.text : COLORS.muted, owner: card, fit });
  }

  drawHeroSpot(ctx, h) {
    const has = this.story.team.includes(h.id);
    const c = this.byId.get(`hero:${h.id}`);
    this.kitPress(ctx, c, (r, st) => {
      if (h.id === this.story.hero) {
        ctx.beginPath();
        ctx.ellipse(h.x, h.feetY, 40, 9, 0, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.accentSoft ?? COLORS.surface2;
        ctx.fill();
      }
      if (st.pressed > 0) this.highlight(ctx, r, st.pressed, RADII.panel);
      if (!has) {
        ctx.beginPath();
        ctx.arc(h.x, h.feetY - 34, 26, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.surface;
        ctx.fill();
        ctx.strokeStyle = COLORS.line;
        ctx.lineWidth = 1;
        ctx.stroke();
        lockGlyph(ctx, h.x, h.feetY - 34, COLORS.dim);
        this.kitLabel(ctx, STORY_WORDS.joins(joinsAt(h.id)), h.x, h.feetY + 12, { align: "center", color: COLORS.muted, owner: r });
      } else this.kitLabel(ctx, h.id.toUpperCase(), h.x, h.feetY + 12, { align: "center", color: TINTS[h.id] ?? COLORS.text, owner: r });
    });
  }
}
