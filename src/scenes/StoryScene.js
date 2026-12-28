import { CHAPTER, levelFor, levelTitle, nextMatch, playStarts } from "../config/levels.js";
import { isUnlocked, loadProgress, nextLevel } from "../config/progress.js";
import { heroOrder, ROSTER } from "../hero/roster.js";
import { CARD_LEVELS, STORY_ENDS, TOLD_LEVELS, facing, facingNames } from "../story/index.js";
import { paintBook } from "../ui/bookWorld.js";
import { itemName } from "../ui/itemNames.js";
import { drawShade } from "../ui/lanternCard.js";
import { drawMemoryPicture, drawPaper } from "../ui/storyParts.js";
import { STORY_COLORS } from "../theme/storyTokens.js";
import { afterWinLine, memoryCard } from "../ui/storyWords.js";
import { ScreenBase, glass, lockGlyph, rect } from "../ui/uiKit.js";
import * as WORDS from "../ui/words.js";
import { COLORS, GRID, HIT, RADII, TINTS, TYPE } from "../theme/tokens.js";
import { getMap } from "../tower/towerMaps.js";
import { getHeroDef, lookOf } from "./versus/versusHeroLayer.js";

// LIGHTS OUT! The first page of the star book, STORY: who ate the light? Every won level of the story told so far (1 to
// TOLD_LEVELS) gave a clue; here they lie in rows, one per chapter, two chapters a page (CH 1-2, CH 3-4, CH 5-6, CH 7-8), and each row ends
// in its memory card (10: the bite and the copy, 20: Boo's dream, 30: the latch, 40: the Ember Heart, 50: the old screen, 60: the roots, 70: the painting, 80: the key), which opens again. Under them the Memory Album. A tap on a clue reads it. Under them the film to watch again, the three heroes of
// the story (a tap leads to the hall) and PLAY: the level that is picked, else the next one of the ladder.
// It reads the one save of the player (config/progress.js) and writes nothing.

const W = WORDS.STORY;
const STONE_R = 18;
const ROW = CHAPTER; // clues in a row, the last one a memory card
const FEET_Y = 366;
const RIG = 60;
const PAGE = 2 * CHAPTER; // levels on one page
// How many levels the page tells of: Hush's memories (101-110) are a surprise until the first ending is seen.
const toldTo = (found) => (found >= STORY_ENDS ? TOLD_LEVELS : STORY_ENDS);
const pagesOf = (told) => Math.ceil(told / PAGE);
// The heroes stand between the key of the film and PLAY: closer together as the team grows, and past seven the newest.
const HERO_ROW = Object.freeze({ left: 225, right: 640, pitch: 78, most: 7, y: 302, height: 82 });

// A line of the panel, cut at the space nearest its middle when it is too long for one row.
function inTwo(text) {
  if (text.length <= 22) return [text];
  const spaces = [...text].flatMap((c, i) => (c === " " ? [i] : []));
  const at = spaces.reduce((a, b) => (Math.abs(b - text.length / 2) < Math.abs(a - text.length / 2) ? b : a));
  return [text.slice(0, at), text.slice(at + 1)];
}

// The memories of the album and which of them the player has seen: the film, chapters 1-10, the true ending.
const ALBUM_SIZE = 12;
const ALBUM_PITCH = 22;
export function albumSeen(p) {
  const cards = p?.story?.cards ?? [];
  return Array.from({ length: ALBUM_SIZE }, (_, i) => (i === 0 ? p?.story?.intro === true : cards.includes(i * CHAPTER)));
}

// One shard of glass: gold and lit when its memory is seen, dark with a faint edge when not.
function drawShard(ctx, x, y, lit) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - 6, y - 8);
  ctx.lineTo(x + 5, y - 9);
  ctx.lineTo(x + 8, y + 2);
  ctx.lineTo(x + 1, y + 9);
  ctx.lineTo(x - 7, y + 4);
  ctx.closePath();
  ctx.fillStyle = lit ? STORY_COLORS.lampGlow : COLORS.surface;
  ctx.fill();
  ctx.strokeStyle = lit ? STORY_COLORS.lamp : COLORS.lineStrong;
  ctx.lineWidth = 1;
  ctx.stroke();
  if (!lit) { // a crack across it
    ctx.beginPath();
    ctx.moveTo(x - 3, y - 7);
    ctx.lineTo(x + 1, y);
    ctx.lineTo(x - 2, y + 6);
    ctx.stroke();
  }
  ctx.restore();
}

function heroRow(ids) {
  const pitch = Math.min(HERO_ROW.pitch, (HERO_ROW.right - HERO_ROW.left) / ids.length);
  return ids.map((id, i) => {
    const x = HERO_ROW.left + (i + 0.5) * pitch;
    return { id, x, touch: rect(x - (pitch - HIT.gap) / 2, HERO_ROW.y, pitch - HIT.gap, HERO_ROW.height) };
  });
}

// page: 0 for chapters 1-2, 1 for 3-4, 2 for 5-6.
// told: the levels the page tells of.
export function buildStoryLayout(page = 0, told = STORY_ENDS, state = null) {
  const PAGES = pagesOf(told), tab = PAGES > 5 ? HIT.min - 4 : HIT.min; // six tabs still end before the title
  const pitch = HIT.min + HIT.gap;
  const x0 = GRID.left + HIT.min / 2;
  const stones = Array.from({ length: Math.min(PAGE, told - page * PAGE) }, (_, j) => {
    const i = j;
    const n = page * PAGE + j + 1;
    const cy = 166 + Math.floor(i / ROW) * 88;
    if (CARD_LEVELS.includes(n)) return { n, card: true, touch: rect(GRID.left + 9 * pitch, cy - 40, 88, 80) };
    const cx = x0 + (i % ROW) * pitch;
    return { n, cx, cy, touch: rect(cx - HIT.min / 2, cy - HIT.min / 2, HIT.min, HIT.min) };
  });
  const right = rect(648, 0, GRID.right - 648, 0);
  return {
    title: { x: GRID.left, y: 94, line: 20 },
    page,
    pages: Array.from({ length: PAGES }, (_, k) => ({ page: k, touch: rect(GRID.left + 9 * pitch - 16 - PAGES * tab - (PAGES - 1) * HIT.gap + k * (tab + HIT.gap), 84, tab, HIT.min) })),
    rows: [{ x: GRID.left, y: 139, chapter: 2 * page }, { x: GRID.left, y: 227, chapter: 2 * page + 1 }].filter((r) => r.chapter * CHAPTER < told),
    count: { x: GRID.left + 9 * pitch - 16, y: 286 }, // the clues found, at the end of the album's line
    album: { x: GRID.left, y: 286 },
    stones,
    panel: rect(right.x, 92, right.width, 192),
    intro: rect(GRID.left, 318, 168, HIT.primary),
    heroes: heroRow(heroOrder(ROSTER, state).slice(-HERO_ROW.most)),
    play: rect(right.x, 304, right.width, 80),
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

  // payload: { level: the clue that is picked, back: { scene, payload } } (the caller of the book, core/nav.js).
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
    this.progress = loadProgress();
    this.told = toldTo(this.progress.levels.length);
    this.found = Math.min(this.told, this.progress.levels.length);
    const asked = Number(payload?.level);
    const next = nextLevel(this.progress);
    this.picked = this.isOpen(asked) ? asked : next <= this.told ? next : null; // null: the story is read, PLAY goes on up the ladder
    this.box = buildStoryLayout(Math.min(pagesOf(this.told) - 1, Math.floor(((this.picked ?? this.found) - 1) / PAGE)), this.told, this.progress);
    this.layout();
  }

  // Found, or the one that waits.
  isOpen(n) {
    return Number.isInteger(n) && n >= 1 && n <= Math.min(this.told, this.found + 1);
  }

  layout() {
    const { box } = this;
    this.controls = [
      ...this.frameControls({ active: "story" }),
      ...box.stones.map((s) => ({
        id: `clue:${s.n}`, touch: s.touch, radius: s.card ? RADII.control : HIT.min / 2, locked: !this.isOpen(s.n),
        onPress: (g) => (s.card && s.n <= this.found ? this.openCard(g, s.n) : this.pick(s.n)),
      })),
      ...box.pages.map((t) => ({ id: `page:${t.page}`, touch: t.touch, radius: RADII.control, onPress: () => this.turn(t.page) })),
      { id: "intro", touch: box.intro, onPress: (g) => this.go(g, "story_intro", { next: this.here() }) },
      ...box.heroes.map((h) => ({ id: `hero:${h.id}`, touch: h.touch, radius: RADII.panel, onPress: (g) => this.go(g, "hall", { hero: h.id }) })),
      { id: "play", kind: "primary", touch: box.play, onPress: (g) => this.play(g) },
    ];
    this.byId = new Map(this.controls.map((c) => [c.id, c]));
  }

  // This page as it stands, for a scene that comes back to it.
  here() {
    return { scene: "story", payload: { ...(this.picked ? { level: this.picked } : {}), ...(this.payload?.back ? { back: this.payload.back } : {}) } };
  }

  // Another page of chapters; what is picked stays picked.
  turn(page) {
    if (page === this.box.page) return;
    this.box = buildStoryLayout(page, this.told, this.progress);
    this.layout();
  }

  pick(n) {
    if (this.isOpen(n)) this.picked = n;
  }

  openCard(game, n) {
    this.picked = n;
    return this.go(game, "story_end_film", { chapter: n / 10, next: { scene: "story_card", payload: { level: n, next: this.here() } } }); // its film first, as when it was won
  }

  play(game) {
    const next = nextMatch();
    // A picked clue plays its level; the one that waits is what PLAY starts on every page (also the tutorial again).
    return this.go(game, "versus", this.picked && this.picked <= this.found ? { level: this.picked } : next);
  }

  update(dt) {
    this.tickPress(dt);
  }

  render(ctx, _alpha, game) {
    const { box, progress: p } = this;
    this.beginPlace(ctx, "book", paintBook);
    this.drawFrame(ctx);
    W.title.forEach((line, i) => this.kitLabel(ctx, line, box.title.x, box.title.y + i * box.title.line, { size: TYPE.t1, role: "display" }));
    this.kitLabel(ctx, W.found(this.found, this.told), box.count.x, box.count.y, { align: "right", color: COLORS.muted });
    box.rows.forEach((r) => this.kitLabel(ctx, W.rows[r.chapter], r.x, r.y, { color: COLORS.muted }));
    for (const t of box.pages) this.drawPageTab(ctx, t);
    for (const s of box.stones) (s.card ? this.drawMemory : this.drawStone).call(this, ctx, s);
    this.drawPanel(ctx);
    this.drawAlbum(ctx);
    this.secondary(ctx, this.byId.get("intro"), W.intro);
    for (const h of box.heroes) this.drawHero(ctx, h);
    const again = this.picked && this.picked <= this.found;
    this.primary(ctx, this.byId.get("play"), again ? W.again : WORDS.KEYS.play, { sub: again ? WORDS.LEVEL(this.picked) : playStarts(p).word });
    this.endBox(ctx);
    const here = box.heroes.filter((h) => isUnlocked(p, "hero", h.id));
    this.renderHeroes(game, RIG, here.map((h) => ({
      slot: `story-${h.id}`, heroId: lookOf(p, h.id), x: h.x, feetY: FEET_Y, facing: 1, arm: null, rim: h.id === p.equipped.hero ? COLORS.accent : COLORS.text,
    })));
  }

  // A tab of a page of chapters: the page shown is lit.
  drawPageTab(ctx, t) {
    const on = t.page === this.box.page;
    this.kitPress(ctx, this.byId.get(`page:${t.page}`), (r, st) => {
      glass(ctx, r, { stroke: on ? COLORS.accent : COLORS.lineStrong, width: on ? 2 : 1 });
      this.kitLabel(ctx, W.pages[t.page], r.x + r.width / 2, r.y + r.height / 2 + 1, { align: "center", color: on ? COLORS.text : COLORS.muted, owner: r });
      this.highlight(ctx, r, st.pressed, RADII.control);
    });
  }

  drawStone(ctx, s) {
    const c = this.byId.get(`clue:${s.n}`);
    const found = s.n <= this.found;
    const picked = s.n === this.picked;
    this.kitPress(ctx, c, (r, st) => {
      ctx.beginPath();
      ctx.arc(s.cx, s.cy, STONE_R + (picked ? 2 : 0), 0, Math.PI * 2);
      ctx.fillStyle = found ? COLORS.accent : this.isOpen(s.n) ? COLORS.surface3 : COLORS.surface;
      ctx.fill();
      ctx.lineWidth = picked ? 3 : 1;
      ctx.strokeStyle = picked ? COLORS.text : this.isOpen(s.n) && !found ? COLORS.accent : COLORS.line;
      ctx.stroke();
      if (st.pressed > 0) this.highlight(ctx, r, st.pressed, HIT.min / 2);
      this.kitLabel(ctx, String(s.n), s.cx, s.cy + 1, { size: TYPE.t1, role: "display", align: "center", color: found ? COLORS.accentInk : this.isOpen(s.n) ? COLORS.text : COLORS.dim, owner: r });
    });
  }

  // A memory card at the end of its row: its picture on paper once it is found, a dark card with its level before.
  drawMemory(ctx, s) {
    const c = this.byId.get(`clue:${s.n}`);
    const found = s.n <= this.found;
    const picked = s.n === this.picked;
    this.kitPress(ctx, c, (r, st) => {
      if (found) {
        drawPaper(ctx, r);
        drawMemoryPicture(ctx, rect(r.x + 7, r.y + 7, r.width - 14, r.height - 28), memoryCard(s.n).picture, 1);
        this.kitLabel(ctx, W.memory(s.n / CHAPTER), r.x + r.width / 2, r.y + r.height - 11, { align: "center", color: STORY_COLORS.ink, owner: r });
      } else {
        glass(ctx, r, { stroke: picked ? COLORS.text : this.isOpen(s.n) ? COLORS.accent : COLORS.lineStrong, width: picked ? 3 : 1 });
        lockGlyph(ctx, r.x + r.width / 2, r.y + 28, this.isOpen(s.n) ? COLORS.text : COLORS.mutedOn);
        this.kitLabel(ctx, WORDS.LEVEL(s.n), r.x + r.width / 2, r.y + 58, { align: "center", color: this.isOpen(s.n) ? COLORS.text : COLORS.mutedOn, owner: r });
      }
      this.highlight(ctx, r, st.pressed, RADII.control);
    });
  }

  // What the picked clue says: where it was, who waited there, and what the win told.
  drawPanel(ctx) {
    const { panel } = this.box;
    const o = { owner: panel, fit: panel.width - 32 };
    const x = panel.x + 16;
    glass(ctx, panel);
    if (!this.picked) {
      this.kitLabel(ctx, W.all[0], x, panel.y + 30, { ...o, size: TYPE.t1, role: "display", color: COLORS.accent });
      inTwo(W.all[1]).forEach((line, i) => this.kitLabel(ctx, line, x, panel.y + 62 + i * 20, { ...o, role: "body" }));
      inTwo(W.all[2]).forEach((line, i) => this.kitLabel(ctx, line, x, panel.y + 114 + i * 20, { ...o, role: "body", color: COLORS.muted }));
      return;
    }
    const level = levelFor(this.picked);
    const found = this.picked <= this.found;
    this.kitLabel(ctx, WORDS.LEVEL(this.picked), x, panel.y + 26, { ...o, color: COLORS.accent });
    this.kitLabel(ctx, getMap(level.map).name, x, panel.y + 56, { ...o, size: getMap(level.map).name.length > 11 ? TYPE.t1 : TYPE.d2, role: "display", kind: "title" });
    this.kitLabel(ctx, levelTitle(level), x, panel.y + 88, o);
    this.kitLabel(ctx, WORDS.RESULT.vs(facingNames(facing(this.progress, level.foes, this.picked))), x, panel.y + 110, { ...o, color: COLORS.mutedOn });
    ctx.fillStyle = COLORS.line;
    ctx.fillRect(x, panel.y + 128, panel.width - 32, 1);
    inTwo(found ? afterWinLine(this.picked) : W.clue).forEach((line, i, all) => this.kitLabel(ctx, line, x, panel.y + (all.length > 1 ? 150 : 160) + i * 20, { ...o, role: "body", color: found ? COLORS.text : COLORS.muted }));
  }

  // The Memory Album (Razvan, 2026-12-28): one shard per memory of the story, in order: the opening film, the end of each
  // of the ten chapters, the true ending. A memory seen shines gold; one still ahead is dark glass with nothing to give
  // away. The film and the cards open from their own keys above.
  drawAlbum(ctx) {
    const { album } = this.box;
    const seen = albumSeen(this.progress);
    const x0 = album.x + this.kitLabel(ctx, W.album, album.x, album.y, { color: COLORS.muted }) + 14;
    seen.forEach((lit, i) => drawShard(ctx, x0 + i * ALBUM_PITCH, album.y, lit));
  }

  drawHero(ctx, h) {
    const c = this.byId.get(`hero:${h.id}`);
    const open = isUnlocked(this.progress, "hero", h.id);
    this.kitPress(ctx, c, (r, st) => {
      this.highlight(ctx, r, st.pressed, RADII.panel);
      if (!open) drawShade(ctx, getHeroDef(lookOf(this.progress, h.id)), h.x, FEET_Y, RIG * 1.35, { dark: true });
      const { value } = ROSTER.find((x) => x.id === h.id).earn;
      this.kitLabel(ctx, open ? itemName("hero", h.id) : WORDS.LEVEL(value), h.x, FEET_Y + 14, { align: "center", color: open ? TINTS[h.id] : COLORS.muted, owner: r });
    });
  }
}
