import { dayKey, flameCoins, levelResult, loadProgress, mostCoins, nextLevel } from "../config/progress.js";
import { giftsOfLevel } from "../config/gifts.js";
import { CHAPTER, LEVEL_MAX, levelForPlayer, levelNews, levelSetup, championsAt, levelTitle, nextMatch, playStarts, rivalCreatures } from "../config/levels.js";
import { wearsGlowUp } from "../hero/lantern/glowups.js";
import { WEAPONS } from "../tower/towerData.js";
import { getMap, placeArms } from "../tower/towerMaps.js";
import { lookOf } from "./versus/versusHeroLayer.js";
import { ScreenBase, glass, inRect, panel, rect, registerPlace, registerRehearsal, registerWarm } from "../ui/uiKit.js";
import { CASTLE, ISLAND, STOPS, STOP_INK, WINDOW_R, biomeOf, drawBoat, drawCloud, drawFlag, drawStop, drawTip, drawWindow, islandPicture, paintSea } from "../ui/islandWorld.js";
import { KIND_NAMES, itemName } from "../ui/itemNames.js";
import * as WORDS from "../ui/words.js";
import { menuStills } from "../ui/lanternCard.js";
import { placeCache } from "../ui/placeCache.js";
import { BAR, VisitClock, beforeMatch, planReward } from "../ui/lobbyParts.js";
import { DRAG_PX } from "../ui/softScroll.js";
import { barParts, coinsPlace, starsPlace } from "../ui/topBar.js";
import * as haptics from "../platform/haptics.js";
import { flames, kindGlyph } from "../ui/levelGlyphs.js";
import { CARD_COLORS, COLORS, DESIGN_BOX, EASE, GRID, HIT, MOTION, RADII, TYPE, withAlpha } from "../theme/tokens.js";
import { chevron } from "./WorkshopScene.js";
import { LIGHTS_OUT } from "../config/edition.js";
import { chapterLine, chapterName } from "../ui/storyWords.js";
import { dressOfFoe, facing } from "../story/team.js";
import { glimOnMap, glimLook, glimStage } from "../story/glim.js";
import { drawGlim, drawGlimSays, glimFloat } from "../ui/glim.js";

// The level map (harness/design/hero-hall.md, rules of the levels: harness/design/level-ladder.md). One island in the sea
// per chapter of ten levels, with a way from the beach to the castle of the champion. A swipe or the arrows sail to the
// next island. The hero in use stands on the next level. A tap on a stop picks a level; the ticket on the right shows its
// map, its rivals, what is new and what it gives, and PLAY starts it. The first tab of MAP, beside the free duel. Levels after the next one can be looked at, not
// played: their ticket says how many levels its gift or its champion is away, or which level opens it, and its PLAY starts the next one. Only the islands in view are painted, so level 10000 costs no more than level 1.

const STEP = 640; // design px between two islands
const NODE_R = 21;
const AHEAD = 100; // levels after the next one that can be looked at
const FLICK = 0.12; // chapters: a swipe this long goes to the next island
const GLIDE = 7; // per second

const RIG = 47; // of the hero on the map and of the rivals on the ticket
const SHADOW_DIM = 0.04; // a shadow of the story (the stranger of levels 1-9, the one at 20): a shape, no more
const KEPT = 3; // painted islands
const PX_MAX = 2;
const CLOUDS = [[352, 106, 0.5], [566, 100, 0.62], [500, 398, 0.5], [36, 386, 0.6]]; // clear of the name of the island
const WINDOW = Object.freeze({ r: WINDOW_R, up: 43, champion: Object.freeze({ x: 66, up: 78 }) }); // the round window of a gift, from its stop
const GIFT = Object.freeze({ r: 17, pair: 15, gap: 6, next: 94 }); // the gifts on the ticket: their pictures (of two), and from the first to the second
const LINE = Object.freeze({ y: 227, pitch: 16 }); // the lines under the plan
const LOCK = Object.freeze({ up: 16, line: 25, y: 13 }); // on the ticket of a locked level: how much less high its plan is, the room of its own line over the key, and how far over it the line stands

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
const chapterOf = (n) => Math.floor((n - 1) / CHAPTER);

export function buildLevelsLayout() {
  const ticket = rect(614, 88, GRID.right - 614, GRID.bottom - 88);
  const x = ticket.x + 12;
  const width = ticket.width - 24;
  return {
    name: { x: GRID.left, y: 98, line: 118 }, // of the island, over the sea
    pager: { prev: rect(GRID.left, 130, HIT.touch, HIT.touch), next: rect(540, 130, HIT.touch, HIT.touch) }, // at both sides of the island, over the head of a hero on the first stop
    now: rect(476, GRID.bottom - HIT.touch, 128, HIT.touch), // back to the next level, while another island is in view
    sea: rect(0, 82, 604, DESIGN_BOX.height - 82), // where a drag sails
    ticket,
    plan: rect(x, 146, 112, 68),
    rivals: { x: x + 168, pair: x + 170, feetY: 212, gap: 34 },
    text: { x, width },
    play: rect(x, GRID.bottom - 12 - HIT.primary, width, HIT.primary),
  };
}

// The stop of level n while the map is at chapter position `at` (1.5: between the second and the third island).
export function nodeAt(n, at) {
  const stop = STOPS[(n - 1) % CHAPTER];
  return { x: stop.x + (chapterOf(n) - at) * STEP, y: stop.y, r: NODE_R };
}

// The middle of the round window of gift i of level n. A champion can give two: they stand on both sides of its castle.
function windowAt(n, at, i = 0) {
  const { x, y } = nodeAt(n, at);
  return n % CHAPTER ? { x, y: y - WINDOW.up } : { x: x + (i ? -1 : 1) * WINDOW.champion.x, y: y - WINDOW.champion.up };
}
const CASTLE_BOX = Object.freeze(rect(CASTLE.x - 62, CASTLE.top + 22, 124, CASTLE.y - CASTLE.top - 34));
const PAGE = Object.freeze(rect(0, GRID.bandBottom, DESIGN_BOX.width, DESIGN_BOX.height - GRID.bandBottom)); // under the bar

// The picture of an island lives in the place cache, so the lobby can paint the next one ahead.
const islandPx = (dpr, scale) => Math.min(PX_MAX, dpr) * scale;
const islandKey = (chapter, px) => `island:${chapter}@${px}`;
registerPlace("sea", paintSea, 3);
registerRehearsal("levels", 4.5);
registerWarm((view) => {
  const chapter = chapterOf(nextLevel(loadProgress()));
  const px = islandPx(view.dpr, view.scale);
  return [{ key: islandKey(chapter, px), rank: 4, build: () => islandPicture(chapter, px) }];
});

export class LevelsScene extends ScreenBase {
  sceneName = "levels";

  constructor() {
    super();
    this.box = buildLevelsLayout();
    this.stills = menuStills; // kept across visits
    this.visit = new VisitClock();
    this.reward = null; // after a match: the stars and the coins that were won fly to the bar (ui/lobbyParts.js)
    this.islands = new Set(); // the keys of its islands in the place cache, the last used at the end
    this.onKeyDown = (event) => {
      if (event.repeat && !event.code.startsWith("Arrow")) return;
      this.reward = null;
      if (event.code === "ArrowLeft" || event.code === "ArrowRight") this.pick(this.picked + (event.code === "ArrowLeft" ? -1 : 1));
      else if (event.code === "Tab") this.moveFocus(event.shiftKey ? -1 : 1);
      else if (event.code === "Enter" || event.code === "Space") {
        if (!this.pressFocused(this.game) && !this.focusId) this.pressKey(this.byId.get("play"), this.game); // a focused button can be turned off
      } else return;
      event.preventDefault?.();
    };
  }

  // payload: { level: n } opens the map at that level, else it opens at the next one.
  onEnter(game, transition) {
    this.enterBase(game, transition);
    this.setUp(transition?.payload);
    this.visit.restart();
    this.reward = null;
    if (transition?.from === "game_over") { // the page that comes after a match pays it, so Home does not pay it again
      const before = beforeMatch.take();
      if (!this.reduceFlashing) this.reward = planReward(before, this.progress, dayKey());
    }
    globalThis.window?.addEventListener("keydown", this.onKeyDown);
  }

  setUp(payload) {
    this.progress = loadProgress();
    const before = this.next;
    this.next = nextLevel(this.progress);
    this.last = Math.min(LEVEL_MAX, (chapterOf(this.next + AHEAD) + 1) * CHAPTER); // whole islands
    // After a level was beaten the hero walks on to the next stop.
    this.walks = Boolean(before && this.next === before + 1 && chapterOf(before) === chapterOf(this.next) && !this.reduceFlashing);
    this.at = null;
    this.pick(Number(payload?.level) || this.next);
    this.at = this.goal;
    this.enteredMs = nowMs();
    this.layout();
  }

  onExit() {
    globalThis.window?.removeEventListener("keydown", this.onKeyDown);
    this.stills.again();
    this.reward = null;
    this.exitBase();
  }

  // Shows level n on the ticket and sails to its island. With REDUCE FLASHING the other island fades in.
  pick(n) {
    const level = clamp(Math.round(n), 1, this.last);
    const show = () => {
      this.picked = level;
      this.level = levelForPlayer(this.progress, level);
      this.goal = chapterOf(level);
      if (this.reduceFlashing && this.at !== null) this.at = this.goal;
      this.layout();
    };
    if (this.reduceFlashing && this.at !== null && chapterOf(level) !== this.goal) this.goPage(this.game, this.payload, show, { region: PAGE });
    else show();
  }

  // Sails to an island: its next level, or its first one.
  sail(chapter) {
    const to = clamp(chapter, 0, chapterOf(this.last));
    this.pick(to === chapterOf(this.next) ? this.next : to * CHAPTER + 1);
  }

  get open() {
    return this.picked <= this.next;
  }

  get lockUp() {
    return this.open ? 0 : LOCK.up;
  }

  get settled() {
    return Math.abs((this.at ?? this.goal) - this.goal) < 0.002 && !this.drag?.moved;
  }

  // The picked level. From one that is still locked the way leads over the next one: its PLAY starts what PLAY on Home
  // starts, also the tutorial after REPLAY TUTORIAL.
  play(game) {
    const next = nextMatch();
    this.go(game, "versus", this.open ? { level: this.picked } : next);
  }

  layout() {
    const { box, goal } = this;
    this.controls = [
      ...this.frameControls(),
      { id: "prev", touch: box.pager.prev, radius: HIT.touch / 2, disabled: goal === 0, onPress: () => this.sail(goal - 1) },
      { id: "next", touch: box.pager.next, radius: HIT.touch / 2, disabled: goal >= chapterOf(this.last), onPress: () => this.sail(goal + 1) },
      { id: "now", touch: box.now, disabled: goal === chapterOf(this.next), onPress: () => { this.guardTap(); this.pick(this.next); } }, // it goes away under the finger
      { id: "play", kind: "primary", touch: box.play, onPress: (g) => this.play(g) },
      ...STOPS.map((_, i) => goal * CHAPTER + i + 1).filter((n) => n <= this.last).map((n) => {
        const { x, y } = nodeAt(n, goal);
        return { id: `level:${n}`, touch: rect(x - HIT.touch / 2, y - HIT.touch / 2, HIT.touch, HIT.touch), radius: HIT.touch / 2, onPress: () => this.pick(n) };
      }),
    ];
    this.byId = new Map(this.controls.map((c) => [c.id, c]));
  }

  // The round window over a stop and the castle belong to their stop: a tap on them picks it. While the island sails its
  // stops are hit where they are drawn, and a finger that is down holds them where it met them.
  controlAt(p) {
    const c = super.controlAt(p);
    if (this.activeDialog() || (c && !c.id.startsWith("level:")) || !this.onSea(p)) return c;
    const at = this.met ? this.met.at : this.at;
    const q = { x: p.x + (at - this.goal) * STEP, y: p.y };
    const stop = this.controls.find((k) => k.id.startsWith("level:") && inRect(q, k.touch));
    const n = stop ? null : this.sights().find((s) => inRect(q, s.rect))?.n;
    return stop ?? (n ? this.byId.get(`level:${n}`) : undefined);
  }

  onSea(p) {
    const { sea } = this.box;
    return p.x >= sea.x && p.x <= sea.x + sea.width && p.y >= sea.y;
  }

  sights() {
    const first = this.goal * CHAPTER + 1;
    const windows = STOPS.map((_, i) => first + i).flatMap((n) => giftsOfLevel(this.progress, n).map((_g, i) => {
      const { x, y } = windowAt(n, this.goal, i);
      return { n, rect: rect(x - HIT.min / 2, y - HIT.min / 2, HIT.min, HIT.min) };
    }));
    return [...windows, { n: first + CHAPTER - 1, rect: CASTLE_BOX }].filter((s) => s.n <= this.last);
  }

  // ---------- sailing ----------
  handlePointerDown(pointer) {
    if (!pointer.echo) this.reward = null; // any touch ends the show at the true counts, and still counts
    const p = this.toDesign(pointer);
    if (this.onSea(p)) this.fingerDown(pointer, { x: p.x, at: this.at });
    return super.handlePointerDown(pointer);
  }

  handlePointerMove(pointer) {
    const d = this.fingerMoves(pointer);
    if (!d) return super.handlePointerMove(pointer);
    const dx = this.toDesign(pointer).x - d.x;
    if (!d.moved && Math.abs(dx) >= DRAG_PX) {
      d.moved = true;
      d.at = this.at; // where the map is by now
      this.reward = null;
      this.cancelPresses();
    }
    if (d.moved) this.at = clamp(d.at - dx / STEP, -0.12, chapterOf(this.last) + 0.12);
    return true;
  }

  handlePointerUp(pointer, game) {
    const d = this.fingers.get(pointer.id);
    if (!d?.moved) {
      this.met = d ?? null; // a tap: on the stop the finger met
      super.handlePointerUp(pointer, game);
      this.met = null;
      this.fingerUp(pointer);
      return true;
    }
    this.fingerUp(pointer);
    const way = this.at - this.goal;
    const to = this.goal + (Math.abs(way) < FLICK ? 0 : Math.sign(way) * Math.max(1, Math.round(Math.abs(way))));
    if (clamp(to, 0, chapterOf(this.last)) !== this.goal) this.sail(to);
    return true;
  }

  handlePointerCancel(pointer) {
    this.fingerUp(pointer);
    return super.handlePointerCancel(pointer);
  }

  update(dt) {
    const s = Math.max(0, Number(dt) || 0);
    this.tickPress(s);
    if (this.drag?.moved) return;
    const off = this.goal - this.at;
    this.at = Math.abs(off) < 0.001 ? this.goal : this.at + off * Math.min(1, s * GLIDE);
  }

  // ---------- drawing ----------
  render(ctx, _alpha, game) {
    const { box, level, progress: p } = this;
    const c = (id) => this.byId.get(id);
    const now = nowMs();
    const ms = this.reduceFlashing ? 0 : now;
    this.px = this.transform.scale * (Number(game?.dpr) || 1);
    this.beginPlace(ctx, "sea", paintSea);

    const near = [Math.floor(this.at), Math.ceil(this.at)].filter((ch, i, all) => ch >= 0 && ch <= chapterOf(this.last) && all.indexOf(ch) === i);
    if (c("now").disabled) drawBoat(ctx, 566 - ((ms / 90) % 40), 368, ms);
    for (const ch of near) this.drawIsland(ctx, ch, ms);
    for (const [i, [x, y, s]] of CLOUDS.entries()) drawCloud(ctx, x + Math.sin(ms / 6000 + i * 2) * 14, y, s, 0.9);
    this.paintAhead(now);

    const visitMs = this.visit.tick(now);
    const show = this.reward?.show(visitMs) ?? null;
    this.drawFrame(ctx, { show });
    const start = this.goal * CHAPTER + 1;
    // LIGHTS OUT! The islands of the story carry the names of its ten chapters.
    const chapter = LIGHTS_OUT ? chapterName(this.goal) : null;
    this.kitLabel(ctx, chapter ?? biomeOf(this.goal).name, box.name.x, box.name.y, { size: TYPE.d2, role: "display" });
    this.kitLabel(ctx, chapter ? chapterLine(this.goal, start, start + CHAPTER - 1) : WORDS.LEVELS.range(start, start + CHAPTER - 1), box.name.x, box.name.line);
    for (const [id, dir] of [["prev", -1], ["next", 1]]) if (!c(id).disabled) this.drawArrow(ctx, c(id), dir);
    if (!c("now").disabled) this.secondary(ctx, c("now"), WORDS.KEYS.myLevel);
    if (show) this.drawReward(ctx, visitMs, show); // behind the ticket: no word is crossed
    this.drawTicket(ctx, level);
    if (LIGHTS_OUT) this.drawGlim(ctx, visitMs);
    this.endBox(ctx);

    // The hero stands on the next level; the rivals on the ticket. Behind a lock they stay in the dark.
    // A champion level and a level of the story show who waits there in its own look, as the match draws them.
    const champions = championsAt(level);
    const heroes = (champions ?? level.foes)?.map((c) => c.look) ?? rivalCreatures(level, p.equipped.hero);
    const foes = LIGHTS_OUT ? facing(p, level.foes ?? heroes, level.n) : null; // a hero of the team waits there as a dark copy
    const { gap } = box.rivals;
    const feetY = box.rivals.feetY - this.lockUp;
    const x = heroes.length > 1 ? box.rivals.pair : box.rivals.x;
    const actors = heroes.map((heroId, i) => ({
      slot: `levels-${i}`, heroId, x: x + (i - (heroes.length - 1) / 2) * gap, feetY, facing: -1, rim: COLORS.p2, haunt: dressOfFoe(foes?.[i]), dim: foes?.[i].shadow && !foes[i].copy ? SHADOW_DIM : this.open ? 1 : 0.3,
    }));
    const me = this.walkSpot(visitMs);
    if (me.x > 34 && me.x < 580) actors.push({ slot: "levels-me", heroId: lookOf(p), x: me.x, feetY: me.y, facing: 1, rim: COLORS.text, dim: 1, glowUp: wearsGlowUp(p, p.equipped.hero), arm: null });
    this.renderHeroes(game, RIG, actors);
  }

  // LIGHTS OUT! Glim floats over the hero's shoulder on the map, the guide to the next level; the first time he says so.
  drawGlim(ctx, ms) {
    const me = this.walkSpot(ms);
    if (!(me.x > 34 && me.x < 560)) return;
    const say = glimOnMap(this.progress);
    const at = glimFloat(me.x + 20, me.y - RIG - 4, this.reduceFlashing ? 0 : ms, say.mood);
    drawGlim(ctx, at.x, at.y, { mood: say.mood, t: ms, stage: glimStage(this.progress), look: glimLook(this.progress), reduce: this.reduceFlashing, r: 7 });
    drawGlimSays(this, ctx, me.x + 34, me.y - RIG - 4, say.line, { width: 140, alpha: this.reduceFlashing ? 1 : clamp((ms - 800) / 300, 0, 1) });
  }

  // What was won flies from the hero on its stop to the counts of the bar.
  drawReward(ctx, ms, show) {
    const { stars, coins } = this.bar.frame;
    const p = this.progress;
    const place = starsPlace(this, ctx, stars.rect, { progress: p, show });
    const me = this.walkSpot(ms);
    this.reward.draw(ctx, ms, {
      parts: barParts(this.px), px: this.px, from: { x: me.x, y: me.y - RIG / 2 }, starAt: { x: place.x + BAR.star, y: place.y },
      coinAt: coinsPlace(this, ctx, coins.rect, p.coins),
      cue: (name) => {
        this.sound(name);
        if (name === "power_ready") haptics.win();
      },
    });
    if (show.over) this.reward = null;
  }

  // The way to the island before or after this one: a round key of glass on the sea.
  drawArrow(ctx, c, dir) {
    this.kitPress(ctx, c, (r, st) => {
      glass(ctx, r, { radius: c.radius });
      this.highlight(ctx, r, st.pressed, c.radius);
      chevron(ctx, r.x + r.width / 2, r.y + r.height / 2, dir);
    });
  }

  // Where the hero stands, or walks: a hop from the stop before to the next level. Design px. ms: of this visit, the
  // clock of the reward show, so what flies from the hero starts where it is, also after a stop of the picture.
  walkSpot(ms) {
    const to = nodeAt(this.next, this.at);
    const t = this.walks ? clamp((ms - MOTION.baseMs) / MOTION.walkMs, 0, 1) : 1;
    if (t >= 1) return { x: to.x, y: to.y - 9 };
    const from = nodeAt(this.next - 1, this.at);
    const k = EASE.inOutCubic(t);
    return { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k - 9 - Math.abs(Math.sin(t * Math.PI * 2)) * 20 };
  }

  islandOf(chapter) {
    const px = islandPx(this.dpr, this.transform.scale);
    const key = islandKey(chapter, px);
    const picture = placeCache.take(key, () => islandPicture(chapter, px));
    this.islands.delete(key);
    this.islands.add(key);
    if (this.islands.size > KEPT) {
      const old = this.islands.values().next().value;
      this.islands.delete(old);
      placeCache.drop(old);
    }
    return picture;
  }

  hasIsland(chapter) {
    return placeCache.has(islandKey(chapter, islandPx(this.dpr, this.transform.scale)));
  }

  // While the map rests, the islands on both sides are painted, so a swipe does not wait.
  paintAhead(now) {
    if (!this.settled || this.reward || now - this.enteredMs < 700) return; // nothing is painted while the reward flies
    const ch = [this.goal + 1, this.goal - 1].find((k) => k >= 0 && k <= chapterOf(this.last) && !this.hasIsland(k));
    if (ch === undefined) return;
    this.islandOf(ch);
    this.enteredMs = now; // one at a time
  }

  drawIsland(ctx, chapter, ms) {
    const { next } = this;
    const dx = (chapter - this.at) * STEP;
    const picture = this.islandOf(chapter);
    if (picture) ctx.drawImage(picture, ISLAND.x + dx, ISLAND.y, ISLAND.width, ISLAND.height);
    const first = chapter * CHAPTER + 1;
    drawFlag(ctx, CASTLE.x + dx, next > first + CHAPTER - 1, ms);
    // The way is lit as far as the player came
    const levels = STOPS.map((_, i) => first + i).filter((n) => n <= this.last);
    for (const n of levels) this.drawNode(ctx, n, ms);
    for (const n of levels) giftsOfLevel(this.progress, n).forEach((gift, i) => this.drawGift(ctx, n, gift, i, ms));
    if (first > next) { // nobody has been here yet: clouds hang over it
      for (const [x, y, s] of [[120, 210, 1.1], [500, 190, 1.2], [330, 280, 0.9]]) drawCloud(ctx, x + dx + Math.sin(ms / 5000 + x) * 10, y, s, 0.55);
    }
  }

  // A stop: a stone with the number of its level. Gold: beaten, with its flames; bright: the next one; grey: not yet.
  drawNode(ctx, n, ms) {
    const { x, y, r } = nodeAt(n, this.at);
    const now = n === this.next;
    const won = n < this.next;
    const champion = n % CHAPTER === 0;
    this.kitPress(ctx, { id: `level:${n}`, touch: rect(x - r, y - r, r * 2, r * 2), radius: r }, () => {
      drawStop(ctx, x, y, r, { state: won ? "won" : now ? "now" : "shut", picked: n === this.picked, ms });
      if (champion) kindGlyph(ctx, "champion", x, y - 9, 6, STOP_INK);
      this.kitLabel(ctx, String(n), x, y + (champion ? 5 : now ? 5 : 0), { size: n < 1000 && !champion ? TYPE.t1 : TYPE.t2, role: "display", color: STOP_INK, align: "center", kind: "node" });
    });
    if (!won) return;
    panel(ctx, rect(x - 19, y + r - 1, 38, 14), { fill: COLORS.glass, stroke: null, radius: RADII.tag });
    flames(ctx, x, y + r + 7, levelResult(this.progress, n), CARD_COLORS.edge, COLORS.dim, 4);
  }

  // A gift of a level, in a round window over its stop.
  drawGift(ctx, n, gift, i, ms) {
    const { r } = WINDOW;
    const { x, y: rest } = windowAt(n, this.at, i);
    const y = rest + Math.sin(ms / 500 + n) * 2;
    drawTip(ctx, x, y, r);
    drawWindow(ctx, this, gift, x, y, r);
  }

  // The ticket of the picked level.
  drawTicket(ctx, level) {
    const { box, progress: p } = this;
    const { x, width } = box.text;
    const right = x + width;
    const o = { owner: box.ticket };
    glass(ctx, box.ticket, { stroke: COLORS.lineStrong, radius: RADII.panel });
    const won = levelResult(p, level.n);
    if (won) flames(ctx, right - 20, 128, won, CARD_COLORS.edge, COLORS.dim, 6); // under the number, which may have five digits
    // With a gift the coins stand in the corner: the gifts take their place over the key.
    const gifts = giftsOfLevel(p, level.n);
    const best = mostCoins(level.n);
    const room = [width, width]; // of the two lines beside them
    if (gifts.length) {
      room[0] -= this.kitLabel(ctx, WORDS.LEVELS.upTo, right, 111, { ...o, align: "right", color: COLORS.mutedOn }) + HIT.gap;
      room[1] -= this.kitLine(ctx, [{ glyph: "coin", r: 7 }, { text: `+${best}` }], right, 131, { ...o, align: "right" }) + HIT.gap;
    }
    this.kitLabel(ctx, WORDS.LEVEL(level.n), x, 109, { ...o, size: TYPE.d2, role: "display", fit: room[0] });
    kindGlyph(ctx, level.goal ?? level.kind, x + 8, 130, 6.5, CARD_COLORS.edge);
    this.kitLabel(ctx, levelTitle(level), x + 22, 131, { ...o, color: CARD_COLORS.edge, fit: room[1] - 22 });
    const top = LINE.y - this.lockUp;
    this.drawPlan(ctx, { ...box.plan, height: box.plan.height - this.lockUp }, level);

    // What is new, in one or two lines, and then the rest of the setup: on a line of its own, or
    // behind the last one where the ticket is full.
    const news = this.wrap(ctx, levelNews(level), width);
    const setup = this.wrap(ctx, levelSetup(level), width);
    const lines = news.map((text) => [{ text, color: COLORS.text, fit: width }]);
    const rest = setup.map((text) => ({ text, color: CARD_COLORS.frame, fit: width }));
    const full = news.length > 1 || gifts.length > 1;
    const joined = full && setup.length === 1 && this.measureLabel(ctx, `${news.at(-1)} \u00b7 ${setup[0]}`) <= width - 8; // the line spaces its parts a little wider
    if (joined) lines.at(-1).push({ text: "\u00b7", color: CARD_COLORS.frame }, ...rest);
    else lines.push(...rest.map((segment) => [segment]));
    lines.length = Math.min(lines.length, gifts.length && !this.open ? 2 : 3); // the line of the lock takes one
    lines.forEach((line, i) => this.kitLine(ctx, line, x, top + i * LINE.pitch, o));

    // What a win gives: the coins, and the gifts with their pictures; on a beaten level how its flames are lit.
    const under = top + (lines.length - 0.5) * LINE.pitch;
    const foot = box.play.y - (this.open ? 0 : LOCK.line);
    const y = (under + foot) / 2;
    if (gifts.length) this.drawGifts(ctx, gifts, x, y, o);
    else if (won === 3) this.kitLabel(ctx, WORDS.LEVELS.allFlames, x, y, { ...o, color: CARD_COLORS.frame });
    else if (won) {
      this.kitLabel(ctx, WORDS.LEVELS.howFlames, x, y - 8, { ...o, color: CARD_COLORS.edge });
      this.kitLine(ctx, [{ glyph: "coin", r: 7 }, { text: WORDS.LEVELS.perFlame(flameCoins(level.n)) }], x, y + 9, o);
    } else this.kitLine(ctx, [{ glyph: "coin", r: 10 }, { text: WORDS.LEVELS.coins(best), size: TYPE.t1, role: "display" }], x, y, o);

    const key = this.byId.get("play");
    if (this.open) return this.primary(ctx, key, WORDS.KEYS.play);
    // The way to a gift or a champion counts as the bubble and Result do. Any other level says what its lock waits for.
    const waits = gifts.length || level.kind === "champion" ? WORDS.NEXT.levelsToGo(level.n - this.next + 1) : WORDS.LEVELS.beatLevel(level.n - 1);
    this.kitLine(ctx, [{ glyph: "lock" }, { text: waits, fit: width - 16 }], x + width / 2, box.play.y - LOCK.y, { ...o, align: "center" });
    return this.primary(ctx, key, WORDS.KEYS.play, { sub: playStarts(this.progress).word });
  }

  // The gifts of a level: the picture, its kind and its name. Two stand side by side under their own line, for which a
  // locked ticket has no room.
  drawGifts(ctx, gifts, x, middle, o) {
    const two = gifts.length > 1;
    const r = two ? GIFT.pair : GIFT.r;
    const head = two && this.open;
    const y = head ? middle + 9 : middle;
    const quiet = { ...o, color: COLORS.mutedOn };
    if (head) this.kitLabel(ctx, WORDS.LEVELS.gifts, x, y - 27, quiet);
    gifts.forEach((gift, i) => {
      const cx = x + r + i * GIFT.next;
      drawWindow(ctx, this, gift, cx, y, r);
      const at = cx + r + GIFT.gap;
      this.kitLabel(ctx, two ? KIND_NAMES[gift.kind] : WORDS.LEVELS.gift(KIND_NAMES[gift.kind]), at, y - 8, quiet);
      this.kitLabel(ctx, itemName(gift.kind, gift.id), at, y + 8, { ...o, color: COLORS.accent });
    });
  }

  // Words that are too long for the ticket break at a dot between two of them.
  wrap(ctx, text, width) {
    if (!text) return [];
    if (this.measureLabel(ctx, text) <= width || !text.includes(" · ")) return [text];
    return text.split(" · ");
  }

  // The plan of the map: floors, ladders, crates, and each weapon place in the colour of its weapon.
  drawPlan(ctx, r, level) {
    const map = getMap(level.map);
    panel(ctx, r, { fill: COLORS.scrim, stroke: COLORS.line, radius: RADII.control });
    const px = (x) => r.x + 8 + ((x + map.half) / (map.half * 2)) * (r.width - 16);
    const py = (y) => r.y + r.height - 9 - (y / map.top) * (r.height - 16);
    const lines = (color, width, draw) => {
      ctx.beginPath();
      draw();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    };
    if (map.solids) { // the ground of a painted world
      ctx.save();
      ctx.beginPath();
      ctx.rect(r.x + 2, r.y + 2, r.width - 4, r.height - 4);
      ctx.clip();
      ctx.fillStyle = COLORS.structureSoft;
      for (const b of map.solids) ctx.fillRect(px(b.x0), py(b.y1), px(b.x1) - px(b.x0), py(b.y0) - py(b.y1));
      ctx.restore();
    }
    lines(COLORS.lineStrong, 1, () => {
      for (const l of map.ladders) {
        ctx.moveTo(px(l.x), py(l.y0));
        ctx.lineTo(px(l.x), py(l.y1));
      }
    });
    lines(COLORS.structure, 1.6, () => {
      for (const f of map.floors) {
        ctx.moveTo(px(f.x0), py(f.y));
        ctx.lineTo(px(f.x1), py(f.y));
      }
    });
    ctx.fillStyle = COLORS.dim;
    for (const b of map.crates) ctx.fillRect(px(b.x) - 1.5, py(b.y) - 3 * b.stack, 3, 3 * b.stack);
    for (const p of placeArms(map, level.arms, level.spots)) {
      ctx.beginPath();
      ctx.arc(px(p.x), py(p.y) - 3, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = WEAPONS[p.weapon].color;
      ctx.fill();
    }
  }

}
