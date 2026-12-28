import { MONEY } from "../config/moneyWord.js";
import {
  BOT_RANKS, COINS, DAILY_TWISTS, GOALS, ROAD, STARS, dailyFor, dayKey, isUnlocked, itemKey, loadProgress, nextLevel, openDay, progressSaved, roadProgress, saveProgress, shareText, worldOf,
} from "../config/progress.js";
import { challengePage, withDailyLink } from "../config/challenge.js";
import { LIGHTS_OUT } from "../config/edition.js";
import { dressOfFoe, facing, foeName } from "../story/index.js";
import { nextLevelGift, useGift, wayTo } from "../config/gifts.js";
import { levelFor, levelTitle, nextMatch, playPayload, playStarts } from "../config/levels.js";
import { seeLeaves } from "../config/marks.js";
import { wearsGlowUp } from "../hero/lantern/glowups.js";
import { shareText as shareCard } from "../platform/share.js";
import { HERO_RIG_HEIGHT_UNITS, STILL_BOX, getHeroDef, heroLayer, lookOf } from "./versus/versusHeroLayer.js";
import { ScreenBase, inRect, rect, registerPlace, registerRehearsal, registerWarm } from "../ui/uiKit.js";
import { put } from "../ui/sprites.js";
import { mapPicture } from "../ui/menuWorld.js";
import { KIND_NAMES, itemName } from "../ui/itemNames.js";
import * as WORDS from "../ui/words.js";
import { drawItem } from "../ui/itemPicture.js";
import { drawShade, fadeInStill, menuStills } from "../ui/lanternCard.js";
import { tween } from "../ui/motion.js";
import { NEXT_GAP_MS, whenMenusEnd } from "../ui/placeCache.js";
import { CATCH_PX, DRAG_PX, glideAt, pulled, runOn, speedOf, track } from "../ui/softScroll.js";
import {
  BUBBLE, CAMERA_MAX, END, GOAL, RULE_R, STOPS, STREAK, TAG, TICKET, bubbleAt, bubbleBack, bubbleFront, cameraFor, dailyWindow, drawRing, drawRoad, endStar, goalsCard,
  heroShadow, lampLight, lampSpots, nextHalo, numberShade, paintEvening, roadY, roundLight, roundPicture, ruleSign, standX, stopRect, streak, tagGlass, tagStar, ticketPaper, tilesAhead,
} from "../ui/roadWorld.js";
import { COLORS, DESIGN_BOX, EASE, GRID, HIT, MOTION, RADII, ROAD_LOOK, TYPE } from "../theme/tokens.js";
import { Capacitor } from "@capacitor/core";

// ROAD, the fourth section of the menu (harness/design/lobby.md 8): a road of stars in the evening sky over the city.
// STAR ROAD: the gifts of the road stand along it, a finger walks it, and the hero in use stands where the stars of the
// save have brought it. The next gift carries the ring with the stars still to go; a tap on a gift opens its ticket,
// whose one key leads to where the gift is used. TODAY: the Daily Duel and the three goals of the day.
// Every number and word comes from the save. The world and its paint: ui/roadWorld.js.

const SLOW_PX = 10; // the last bit of a glide is so slow that a still may be made in it
const HERO = Object.freeze({ top: 92, body: 62 }); // the hero on the road, design px: with its toys, and the body alone
const RIVAL = 172; // the rig of the rival of the Daily
const HOP_PX = 12;
const NO_CTX = Object.freeze({ drawImage() {} }); // a still made ahead is drawn nowhere
const MINUTE_MS = 60000; // how often the page looks at the date, as Home does

const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const VIEW = Object.freeze({ road: "road", today: "today" });

export function buildRoadLayout() {
  const line = GRID.bottom - HIT.primary;
  const daily = rect(360, 88, GRID.right - 360, GRID.bottom - 88);
  const ticket = rect((DESIGN_BOX.width - TICKET.w) / 2, 98, TICKET.w, TICKET.h);
  return {
    swipe: rect(0, 84, DESIGN_BOX.width, 230), // a finger here walks the road
    goal: rect(GRID.left, GRID.bottom - HIT.touch - 4, 480, HIT.touch + 4),
    play: rect(GRID.right - 200, line, 200, HIT.primary),
    goals: rect(GRID.left, 88, 300, GRID.bottom - 88),
    daily,
    dailyKey: rect(GRID.right - 12 - 240, GRID.bottom - 12 - HIT.primary, 240, HIT.primary),
    dailySide: rect(GRID.right - 12 - 240 - HIT.touchGap - 206, GRID.bottom - 12 - HIT.primary, 206, HIT.primary), // the smaller key of a played Daily
    rival: { x: daily.x + RIVAL_PLACE.x, feetY: RIVAL_PLACE.feetY },
    ticket,
    ticketKey: rect(ticket.x + 16, ticket.y + ticket.height - 16 - HIT.primary, ticket.width - 32, HIT.primary),
    ticketClose: rect(ticket.x + ticket.width - HIT.touch - 6, ticket.y + 6, HIT.touch, HIT.touch),
  };
}

// The state of every gift of the road for a save: { ...stop, index, key, look, left }. look: "won" (it is the player's),
// "next" (the one the road leads to now) or "far". left: the stars still to go.
export function roadStops(progress) {
  const { next } = roadProgress(progress.stars, progress);
  return STOPS.map((stop, index) => ({
    ...stop, index, key: itemKey(stop.kind, stop.id),
    look: isUnlocked(progress, stop.kind, stop.id) ? "won" : next === ROAD[index] ? "next" : "far",
    left: Math.max(0, stop.stars - progress.stars),
  }));
}

// What comes after the road, when stars open nothing any more: the next gift of the levels, { level, kind, id }, and
// when those are all won the next level, { level, kind: "level" }. Null while the road still leads on.
export function afterRoad(progress) {
  if (!roadProgress(progress.stars, progress).done) return null;
  return nextLevelGift(progress) ?? { level: nextLevel(progress), kind: "level" };
}

// Does the hero in use wear this toy or colour?
function wears(progress, kind, id) {
  const world = worldOf(progress, progress.equipped.hero);
  return kind === "thing" ? world.things.some((t) => t.id === id) : world.colour === id;
}

// Where the ticket of a gift leads: { text, scene, payload, play, wear }. A map that is open is played on at once. The
// hero page is told the tab and the gift (item): it tries on one that is still far. wear: the hero puts it on first.
export function giftWay({ kind, id }, won, worn = false) {
  if (kind === "map") return won ? { text: WORDS.KEYS.playHere, play: true, id } : { text: "SEE THE MAPS", scene: "duel", payload: undefined };
  const way = wayTo({ kind, id });
  if (!won) return { text: "TRY IT ON", ...way };
  return worn ? { text: "SEE IT", ...way } : { text: WORDS.KEYS.wearIt, ...way, wear: { kind, id } };
}

// ---------- what is made ahead ----------
const giftHeight = (kind, r) => r * (kind === "thing" ? 1.75 : 2.5);
function drawGift(ctx, { stills, progress, kind, id, r, px, ready }) {
  if (kind === "map") {
    const image = mapPicture(id, r * 2, r * 2, px);
    if (image) ctx.drawImage(image, 0, 0, r * 2, r * 2);
    return true;
  }
  const toy = kind === "thing";
  return drawItem(ctx, { stills, progress, kind, id, x: r, bottom: r * (toy ? 1.84 : 1.9), height: giftHeight(kind, r), px, ready });
}
// The size of the hero on the road: units to design px.
const heroUnit = (def) => Math.min(HERO.top / def.top, HERO.body / HERO_RIG_HEIGHT_UNITS);
const heroOnRoad = (progress, px, stills, more) => {
  const { hero } = progress.equipped;
  return drawItem(more.ctx, { stills, progress, kind: "hero", id: hero, x: more.x, bottom: more.y, height: heroUnit(getHeroDef(lookOf(progress))) * STILL_BOX.h, px, glowUp: wearsGlowUp(progress, hero), ready: more.ready });
};

// LIGHTS OUT!: who the player meets in the Daily, a dark copy where the hero of the day is on the team (story/team.js).
const dailyFoe = (p, daily) => (LIGHTS_OUT ? facing(p, [daily.botHero])[0] : null);
// The rival of the Daily, as tall as its place on TODAY lets it be.
const RIVAL_PLACE = Object.freeze({ x: 332, feetY: 292 }); // x: in its window
export const rivalHeight = (def) => Math.min(RIVAL / HERO_RIG_HEIGHT_UNITS, (RIVAL_PLACE.feetY - GRID.top) / def.top) * STILL_BOX.h;
function rivalStill(stills, id, px, ready = () => true, haunt = null) {
  const def = getHeroDef(id);
  const h = Math.round(rivalHeight(def) * px);
  return stills.get(`rival|${id}|${haunt ? "copy|" : ""}${h}`, () => (ready() ? heroLayer.snapshot(def, "idle", Math.round((h * STILL_BOX.w) / STILL_BOX.h), h, { rim: COLORS.text, haunt }) : null));
}

// The twist of the Daily in large letters, a word on a line: the longest would run into the rival on one line.
export const twistWords = (label) => label.split(" ");
const TWIST_LINE = 31; // from line to line

// The sprites of the road, kept across visits and given back when a match starts.
const sprites = new Map();
whenMenusEnd(() => sprites.clear());

registerPlace("road", paintEvening, 6);
registerWarm((view) => {
  const p = loadProgress();
  const x = standX(p.stars);
  const px = view.scale * view.dpr;
  const still = (key, rank, draw) => ({
    key, rank,
    work() {
      const made = menuStills.made;
      return !draw() ? "wait" : menuStills.made > made ? "done" : "none";
    },
  });
  const far = (s) => (Math.abs(s.x - x) < DESIGN_BOX.width / 2 + BUBBLE.next ? 0 : 3); // those that show first, the rest after the other places
  const gifts = roadStops(p).filter((s) => s.kind !== "map");
  return [
    ...tilesAhead(view.dpr, view.scale, cameraFor(x), x).map((t, i) => ({ key: t.key, rank: 6.1 + i / 100, build: t.build })),
    still("road:hero", 0.5, () => heroOnRoad(p, px, menuStills, { ctx: NO_CTX, x: 0, y: 0 })), // before all: the lobby has its shader already
    still("road:rival", 2.6, () => rivalStill(menuStills, dailyFor(dayKey()).botHero, px, undefined, dressOfFoe(dailyFoe(p, dailyFor(dayKey()))))),
    ...gifts.map((s, i) => still(`road:${s.key}`, 6.5 + far(s) + i / 100, () => drawGift(NO_CTX, { stills: menuStills, progress: p, kind: s.kind, id: s.id, r: s.look === "next" ? BUBBLE.next : BUBBLE.r, px }))),
  ];
});
registerRehearsal("road", 6.9);

export class RoadScene extends ScreenBase {
  sceneName = "road";

  constructor() {
    super();
    this.box = buildRoadLayout();
    this.stills = menuStills; // kept across visits
    this.parts = sprites; // of this screen size
    this.came = new Map(); // gift -> when its picture was made on screen, for its fade
    this.waits = new Map(); // the stills that are missing or coming up (fadeInStill)
    this.tab = VIEW.road;
    this.at = 0; // the x of the road at the left edge of the design box
    this.ledTo = null; // the place a ticket led to: who comes straight back by the stars of its bar finds the road as it was
    this.visit = {}; // of this page: a share that resolves after the player left it must not mark the next one
    this.bus = null; // the event bus of the game: it says when the player goes on from there to another place
    this.onKeyDown = (event) => {
      if (event.repeat && !event.code.startsWith("Arrow")) return;
      const way = event.code === "ArrowLeft" ? -1 : event.code === "ArrowRight" ? 1 : 0;
      if (way && this.tab === VIEW.road && !this.activeDialog()) this.step(way);
      else if (event.code === "Tab" || event.code.startsWith("Arrow")) this.moveFocus(event.shiftKey || way < 0 || event.code === "ArrowUp" ? -1 : 1);
      else if (event.code === "Enter" || event.code === "Space") this.pressFocused(this.game);
      else return;
      event.preventDefault?.();
    };
    this.onVisible = () => {
      if (document.visibilityState === "visible" && dayKey() !== this.today) this.refreshDay();
    };
  }

  onResize(width, height, game) {
    const was = this.cacheFor;
    super.onResize(width, height, game);
    if (this.cacheFor !== was) this.parts.clear();
  }

  // payload: { tab: "road" | "today" }.
  onEnter(game, transition) {
    this.enterBase(game, transition);
    const back = this.ledTo !== null && transition?.from === this.ledTo;
    this.ledTo = null;
    this.setUp(transition?.payload, back);
    saveProgress(this.progress); // the day is open: its goals and its Daily
    globalThis.window?.addEventListener("keydown", this.onKeyDown);
    globalThis.document?.addEventListener?.("visibilitychange", this.onVisible);
  }

  // back: the player comes from where a ticket led: the road stands as it was left.
  setUp(payload, back = false) {
    const look = this.look?.id;
    this.read();
    if (look !== this.look.id) for (const key of [...this.parts.keys()]) if (/^gift:(palette|design|hero)/.test(key)) this.parts.delete(key);
    this.waits.clear();
    this.came.clear();
    this.glide = null;
    this.stillMs = 0;
    this.stillsMade = this.stills.made;
    this.heroMade = false;
    this.toMake = [...this.stops].sort((a, b) => Math.abs(b.x - this.heroX) - Math.abs(a.x - this.heroX)); // the nearest at the end
    this.lightsMs = null; // when the lights began to come on; null: not yet
    this.lightsOn = back || this.reduceFlashing;
    this.litFrom = 0;
    if (!back) this.at = cameraFor(this.heroX);
    this.showTab(payload?.tab === VIEW.today ? VIEW.today : VIEW.road);
  }

  // The save as it is now, with the day opened.
  read() {
    this.today = dayKey();
    this.dayAtMs = nowMs();
    this.progress = openDay(loadProgress(), this.today);
    const p = this.progress;
    this.daily = dailyFor(this.today);
    this.stops = roadStops(p);
    this.road = roadProgress(p.stars, p);
    this.ahead = afterRoad(p);
    this.heroX = standX(p.stars);
    const id = lookOf(p);
    this.look = { id, def: getHeroDef(id) };
    this.goalsNow = p.goals.ids.filter((g) => GOALS[g]).map((g) => {
      const { label, target } = GOALS[g];
      const done = p.goals.done.includes(g);
      const count = done ? target : Math.min(target, p.goals.counts[g] ?? 0);
      return { id: g, label, target, count, done, fraction: count / target };
    });
  }

  // Midnight may pass while the page is open: then the new Daily and the new goals stand there. Not under an open ticket
  // or a finger.
  lookAtDay(now) {
    if (now - this.dayAtMs < MINUTE_MS || this.activeDialog() || this.moving || this.kitPressed.size || this.pending || this.game?.travelling) return;
    this.dayAtMs = now;
    if (dayKey() !== this.today) this.refreshDay();
  }

  refreshDay() {
    this.closeDialog();
    this.read();
    saveProgress(this.progress);
    this.layout();
  }

  onExit() {
    globalThis.window?.removeEventListener("keydown", this.onKeyDown);
    globalThis.document?.removeEventListener?.("visibilitychange", this.onVisible);
    this.stills.again();
    this.exitBase();
  }

  // Back closes an open ticket first.
  onBack() {
    return this.dialogBack();
  }

  setTab(tab) {
    this.dropFingers();
    this.glide = null;
    this.showTab(tab);
  }

  showTab(tab) {
    this.tab = tab;
    this.visit = {};
    this.layout();
  }

  // ---------- controls ----------
  layout() {
    const { box, progress: p } = this;
    this.barControls = this.frameControls({ active: this.tab, change: (id) => this.setTab(id) });
    if (this.tab === VIEW.today) {
      // A played Daily has two keys, as its Result: SHARE is the main one after a win, PLAY after a loss.
      const main = { kind: "primary", touch: box.dailyKey };
      const side = { touch: box.dailySide };
      const play = { id: "play", haptic: "medium", onPress: (g) => this.play(g) };
      const share = { id: "share", haptic: "none", onPress: () => this.share() }; // starts no match
      if (p.matches === 0) this.pageControls = [{ ...play, ...main }];
      else if (!p.daily.played) this.pageControls = [{ id: "daily", ...main, onPress: (g) => this.playDaily(g) }];
      else this.pageControls = p.daily.won ? [{ ...share, ...main }, { ...play, ...side }] : [{ ...play, ...main }, { ...share, ...side }];
    } else {
      this.pageControls = [
        { id: "goal", touch: box.goal, radius: RADII.panel, sound: "pod_open", onPress: (g) => this.pressGoal(g) },
        { id: "play", kind: "primary", touch: box.play, onPress: (g) => this.play(g) },
      ];
      this.stopControls = this.stops.map((s) => ({ id: `stop:${s.key}`, stop: s, sound: "pod_open", onPress: () => this.openTicket(s) }));
      if (this.ahead) this.stopControls.push({ id: "stop:ahead", stop: { ...END, look: "next" }, sound: "pod_open", onPress: (g) => this.goAhead(g) });
    }
    this.placeStops();
  }

  // The gifts move with the road: their rects follow it. A gift that is not whole on the screen is no control; a tap on
  // it brings it to the middle (handlePointerUp).
  placeStops() {
    const stops = [];
    if (this.tab === VIEW.road) {
      for (const c of this.stopControls) {
        const r = stopRect(c.stop, c.stop.look === "next");
        c.touch = rect(r.x - this.at, r.y, r.width, r.height);
        if (c.touch.x >= GRID.left && c.touch.x + c.touch.width <= GRID.right) stops.push(c);
      }
    }
    this.controls = [...this.barControls, ...stops, ...this.pageControls];
    this.byId = new Map(this.controls.map((c) => [c.id, c]));
  }

  // ---------- the travel contract ----------
  // Where the iris of a PLAY closes: the hero on the road, or the rival of the Daily. None while the hero is off screen.
  heroSpot() {
    const { box } = this;
    if (this.tab === VIEW.today) return this.chestAt(getHeroDef(this.daily.botHero), box.rival.x, box.rival.feetY, RIVAL);
    const x = this.heroX - this.at;
    if (x < 0 || x > DESIGN_BOX.width) return null;
    return this.chestAt(this.look.def, x, roadY(this.heroX), heroUnit(this.look.def) * HERO_RIG_HEIGHT_UNITS);
  }

  // The next level, as PLAY on Home. The hero is a picture here, so nothing stays lit in the dark.
  play(game) {
    this.go(game, "versus", nextMatch(), { lit: false });
  }

  playDaily(game) {
    if (dayKey() !== this.today) return this.refreshDay(); // over midnight: there is a new one to look at first
    return this.go(game, "versus", { daily: true }, { lit: false });
  }

  async share() {
    const { visit } = this;
    const page = challengePage({ native: Capacitor.isNativePlatform() });
    const result = await shareCard(withDailyLink(shareText(this.progress, this.daily), this.daily, this.progress.daily, page), visit);
    if (visit === this.visit) this.markShared("share", result);
  }

  // The line at the foot: back to where the player stands, and from there on into the ticket of the next gift.
  pressGoal(game) {
    const c = this.byId.get(this.ahead ? "stop:ahead" : `stop:${this.stops.find((s) => s.look === "next")?.key}`);
    if (c) c.onPress(game);
    else this.runTo(cameraFor(this.ahead ? END.x : this.heroX));
  }

  // To the map, at the level that gives it.
  goAhead(game) {
    this.leadTo(game, "levels", { level: this.ahead.level });
  }

  leadTo(game, scene, payload) {
    const bus = (game ?? this.game)?.eventBus;
    if (bus && this.bus !== bus) {
      this.bus = bus;
      bus.on("scene:switch", (e) => { if (e?.from === this.ledTo && e.to !== "road") this.ledTo = null; });
    }
    this.ledTo = scene;
    return this.go(game, scene, payload);
  }

  // ---------- the ticket ----------
  openTicket(stop) {
    const { box } = this;
    const won = stop.look === "won";
    const way = giftWay(stop, won, wears(this.progress, stop.kind, stop.id));
    this.endLights();
    this.openDialog({
      title: itemName(stop.kind, stop.id),
      buttons: [
        { id: "ticket:close", text: "CLOSE", kind: "secondary" },
        { id: "ticket:go", text: way.text, kind: "primary", sound: way.play ? "confirm" : "pod_open", haptic: way.play ? "medium" : "none", onPress: (g) => this.follow(g, way) },
      ],
      safeId: "ticket:close",
    });
    const d = this.dlg;
    d.ticket = { stop, won, from: { x: stop.x - this.at, y: bubbleAt(stop, stop.look === "next").y } };
    Object.assign(d.layout, { panel: box.ticket });
    d.controls.find((c) => c.id === "dialog:panel").touch = box.ticket;
    const [close, key] = d.buttons;
    Object.assign(close, { touch: box.ticketClose, radius: HIT.touch / 2 });
    key.touch = box.ticketKey;
  }

  // A gift that is put to use here is new no more, as on Result.
  follow(game, way) {
    const use = (gift) => saveProgress(seeLeaves(useGift(loadProgress(), gift), [itemKey(gift.kind, gift.id)]));
    if (way.play) {
      const p = use({ kind: "map", id: way.id }); // not read again: the device may refuse it
      return this.go(game, "versus", playPayload(p), { lit: false });
    }
    if (!way.wear) return this.leadTo(game, way.scene, way.payload);
    use(way.wear); // WEAR IT: the hero page opens with it on the hero, or says why not
    return this.leadTo(game, way.scene, { ...way.payload, notSaved: !progressSaved() });
  }

  // ---------- walking the road ----------
  get moving() {
    return Boolean(this.drag?.moved || (this.glide && Math.abs(this.glide.to - this.at) > SLOW_PX));
  }

  // The road runs to camera x and slows down on its way. tau: its time constant.
  runTo(to, tau = MOTION.glideMs) {
    this.glide = { from: this.at, to: clamp(to, 0, CAMERA_MAX), atMs: nowMs(), tau };
    if (this.reduceFlashing) this.settle();
  }

  settle() {
    this.at = this.glide.to;
    this.glide = null;
    this.placeStops();
  }

  // One gift further, from the keyboard.
  step(way) {
    const mid = (this.glide?.to ?? this.at) + DESIGN_BOX.width / 2;
    const xs = [this.heroX, ...this.stops.map((s) => s.x), END.x].sort((a, b) => a - b);
    const to = way > 0 ? xs.find((x) => x > mid + 1) : xs.filter((x) => x < mid - 1).at(-1);
    this.runTo(cameraFor(to ?? mid));
  }

  // Read in every frame: where the road is now.
  walk(now) {
    const g = this.glide;
    if (!g) return;
    const at = glideAt(g, now - g.atMs);
    if (at === g.to) return this.settle();
    this.at = at;
    this.placeStops();
  }

  handlePointerDown(pointer, game) {
    const p = this.toDesign(pointer);
    if (!pointer.echo) this.endLights();
    if (this.tab !== VIEW.road || this.activeDialog() || !inRect(p, this.swipeArea())) return super.handlePointerDown(pointer, game);
    this.walk(nowMs());
    const caught = Boolean(this.glide && Math.abs(this.glide.to - this.at) > CATCH_PX);
    this.glide = null;
    this.fingerDown(pointer, { x: p.x, at: this.at, caught, trail: track([], p.x, nowMs()) });
    return caught ? true : super.handlePointerDown(pointer, game);
  }

  // As wide as the screen, also where it is wider than the design box.
  swipeArea() {
    const { scale, offsetX } = this.transform;
    const { y, height } = this.box.swipe;
    return rect(-offsetX / scale, y, this.width / scale, height);
  }

  handlePointerMove(pointer, game) {
    const d = this.fingerMoves(pointer);
    if (!d) return super.handlePointerMove(pointer, game);
    const { x } = this.toDesign(pointer);
    if (!d.moved && Math.abs(x - d.x) >= DRAG_PX) {
      d.moved = true;
      Object.assign(d, { x, at: this.at }); // it starts under the finger, without a jump
      this.glide = null;
      this.endLights();
      this.cancelPresses();
    }
    if (!d.moved) return true;
    track(d.trail, x, nowMs());
    this.at = pulled(d.at + d.x - x, CAMERA_MAX);
    this.placeStops();
    return true;
  }

  handlePointerUp(pointer, game) {
    const d = this.fingerUp(pointer);
    if (!d) return super.handlePointerUp(pointer, game);
    if (!d.moved) {
      if (!this.drag?.moved && (d.caught || this.at < 0 || this.at > CAMERA_MAX)) this.runTo(this.at);
      if (d.caught || d.quiet) return true;
      const p = this.toDesign(pointer);
      const cut = this.stopControls.find((c) => !this.byId.has(c.id) && inRect(p, c.touch)); // it stands half off the screen
      if (cut) this.runTo(cameraFor(cut.stop.x));
      return super.handlePointerUp(pointer, game);
    }
    // It runs on with the speed of the finger and comes to rest softly, also at an end of the road.
    const { to, tau } = runOn(this.at, speedOf(d.trail, nowMs()), CAMERA_MAX);
    this.runTo(to, tau);
    return true;
  }

  handlePointerCancel(pointer) {
    if (this.fingerUp(pointer) && !this.drag?.moved) this.runTo(this.at);
    return super.handlePointerCancel(pointer);
  }

  update(dt) {
    this.tickPress(dt);
  }

  // ---------- the lights come on ----------
  // Once per visit: along the road up to the hero, then the ring of the next gift fills. Any touch ends it.
  endLights() {
    if (this.lightsMs !== null || this.tab === VIEW.road) this.lightsOn = true;
  }

  // { x: the road is lit up to here, ring: 0..1 of the fill of the ring, hop: 0..1 through the hop of the hero }.
  lights(now) {
    if (!this.lightsOn) {
      if (this.game?.rehearsal) return { x: this.heroX, ring: 1, hop: 1 };
      if (this.lightsMs === null) {
        this.litFrom = Math.max(STOPS[0].x - DESIGN_BOX.width, this.at);
        if (this.game?.travelling) return { x: Math.min(this.litFrom, this.heroX), ring: 0, hop: 0 };
        this.lightsMs = now;
      }
      const all = MOTION.roadLightsMs;
      const road = tween(now, this.lightsMs, all * 0.6, EASE.inOutCubic);
      const half = all / 2;
      const ring = tween(now, this.lightsMs + half, half, EASE.outQuad);
      if (now - this.lightsMs >= all) this.lightsOn = true;
      return { x: this.litFrom + (this.heroX - this.litFrom) * road, ring, hop: tween(now, this.lightsMs + half, half) };
    }
    return { x: this.heroX, ring: 1, hop: 1 };
  }

  // ---------- drawing ----------
  render(ctx, _alpha, game) {
    const now = nowMs();
    this.lookAtDay(now);
    const d = this.activeDialog();
    this.ms = this.reduceFlashing ? 0 : now; // the clock of what lives at rest
    this.px = this.transform.scale * (Number(game?.dpr) || 1);
    this.walk(now);
    this.beginPlace(ctx, "road", paintEvening);
    this.drawStreak(ctx);
    if (this.tab === VIEW.road) this.drawStarRoad(ctx, now);
    else this.drawToday(ctx, now);
    this.drawFrame(ctx);
    if (d) this.drawTicket(ctx, d, now);
    this.endBox(ctx);
    this.renderHeroes(game, HERO.body, []);
  }

  // One new still a moment, and none while the road moves: a still stops the picture for a moment.
  readyFor(now) {
    return () => {
      if (this.stills.made !== this.stillsMade) {
        this.stillsMade = this.stills.made;
        this.stillMs = now;
      }
      return !this.moving && !this.game?.travelling && now - this.stillMs >= MOTION.staggerMs;
    };
  }

  // A shooting star now and then, high over the road.
  drawStreak(ctx) {
    const t = (this.ms % MOTION.streakEveryMs) / MOTION.streakMs;
    if (!this.ms || t >= 1) return;
    const turn = Math.floor(this.ms / MOTION.streakEveryMs);
    const x = 330 + ((turn * 173) % 420);
    ctx.save();
    ctx.globalAlpha *= Math.sin(Math.PI * t);
    put(ctx, streak(this.parts, this.px), x - STREAK.w * 2 * t, 84 + STREAK.h * 2 * t);
    ctx.restore();
  }

  // While the road rests, the pictures further along it are made one by one, so a swipe finds them there.
  makeAhead(now) {
    if (!this.lightsOn || this.moving || this.game?.travelling || this.game?.rehearsal || now - this.stillMs < NEXT_GAP_MS || !this.toMake.length) return;
    const stop = this.toMake.pop();
    const r = bubbleAt(stop, stop.look === "next").r;
    if (!this.pictureOf(stop, r, now)) this.toMake.unshift(stop);
    this.stillMs = now;
  }

  drawStarRoad(ctx, now) {
    const { scale, offsetX } = this.transform;
    const [left, right] = [-offsetX / scale, (this.width - offsetX) / scale];
    const lit = this.lights(now);
    drawRoad(ctx, { dpr: this.dpr, scale, camera: this.at, litTo: lit.x, left, right });
    this.drawLamps(ctx, lit, left, right);
    const shows = (x) => x - this.at > left - 80 && x - this.at < right + 80;
    this.heroMade ||= heroOnRoad(this.progress, this.px, this.stills, { ctx: NO_CTX, x: 0, y: 0, ready: this.readyFor(now) }); // the hero comes first
    this.drawEnd(ctx, now, shows);
    for (const c of this.stopControls) if (shows(c.stop.x) && c.stop.kind) this.drawStop(ctx, c, now, lit);
    if (shows(this.heroX)) this.drawHero(ctx, now, lit);
    this.drawGoal(ctx);
    this.makeAhead(now);
    this.primary(ctx, this.byId.get("play"), "PLAY", { sub: this.playSub() });
  }

  // What PLAY starts, in the word of every page.
  get starts() {
    return playStarts(this.progress).word;
  }

  // On STAR ROAD the key says what a win gives while the stars still open something.
  playSub() {
    if (!playStarts(this.progress).level) return this.starts;
    if (!this.ahead) return `A WIN GIVES ${STARS.win} STARS`;
    return this.ahead.kind === "level" ? "" : this.starts; // the page names that level already
  }

  // A few lamps of the lit road breathe, and one light runs ahead of the others while they come on.
  drawLamps(ctx, lit, left, right) {
    const light = lampLight(this.parts, this.px);
    const r = light ? light.w / 2 : 0;
    if (!this.lightsOn && this.lightsMs !== null && lit.x < this.heroX) put(ctx, light, lit.x - this.at - r, roadY(lit.x) - r);
    if (!this.ms) return;
    lampSpots.forEach((s, i) => {
      const x = s.x - this.at;
      if (i % 3 || s.x > lit.x || x < left - r || x > right + r) return;
      ctx.save();
      ctx.globalAlpha *= ROAD_LOOK.soft * (1 + Math.sin(this.ms / 700 + i * 1.9)) / 2;
      put(ctx, light, x - r, s.y - r);
      ctx.restore();
    });
  }

  // How a gift answers when the lights reach it: 0..1 of a small bump.
  bump(stop, lit) {
    if (this.lightsOn || stop.look !== "won") return 1;
    const t = clamp((lit.x - stop.x) / 90, 0, 1);
    return 1 + (MOTION.bumpScale - 1) * Math.sin(Math.PI * t);
  }

  // A gift: its light, its glass with its picture, and its tag under the road.
  drawStop(ctx, c, now, lit) {
    const { stop } = c;
    const next = stop.look === "next";
    const won = stop.look === "won";
    const look = won && !this.lightsOn && lit.x < stop.x ? "far" : stop.look;
    const b = bubbleAt(stop, next);
    const x = b.x - this.at;
    const y = b.y + (this.ms ? Math.sin(this.ms / 900 + stop.index * 1.7) * 1.6 : 0);
    const [parts, px, r] = [this.parts, this.px, b.r];
    c.visual = rect(x - r, y - r, r * 2, r * 2);
    this.kitPress(ctx, c, (_v, st) => {
      ctx.save();
      const k = this.bump(stop, lit);
      if (k !== 1) this.about(ctx, x, y, k);
      if (next && this.ms) {
        const halo = nextHalo(parts, px, r + 22);
        ctx.save();
        ctx.globalAlpha *= lit.ring * (1 - ROAD_LOOK.soft + ROAD_LOOK.soft * Math.sin(this.ms / 520) ** 2);
        put(ctx, halo, x - r - 22, y - r - 22);
        ctx.restore();
      }
      ctx.save();
      if (look === "far") ctx.globalAlpha *= ROAD_LOOK.far;
      put(ctx, bubbleBack(parts, px, look, r), x - r, y - r);
      ctx.restore();
      this.drawPicture(ctx, stop, x, y, r, look === "far" ? ROAD_LOOK.dim : 1, now);
      if (st.pressed > 0) this.highlight(ctx, c.visual, st.pressed, r);
      put(ctx, bubbleFront(parts, px, look, r), x - r, y - r);
      if (next) drawRing(ctx, parts, px, x, y, r, this.road.fraction * lit.ring, !this.lightsOn);
      ctx.restore();
    });
    this.drawTag(ctx, stop, look);
  }

  // Scales what follows round x, y.
  about(ctx, x, y, k) {
    ctx.translate(x, y);
    ctx.scale(k, k);
    ctx.translate(-x, -y);
  }

  // The picture of a gift, cut to its glass; null until its still is made.
  pictureOf({ kind, id }, r, now) {
    return roundPicture(this.parts, this.px, this.pictureKey(kind, id, r), r, (c) => drawGift(c, { stills: this.stills, progress: this.progress, kind, id, r, px: this.px, ready: this.readyFor(now) }));
  }

  pictureKey(kind, id, r) {
    return `${kind}:${id}${kind === "palette" || kind === "design" ? `:${this.look.id}` : ""}:${r}`;
  }

  // Draws it. While it is missing a star stands in, or the picture of the road (small: its radius) for a larger one;
  // then it comes up over it.
  drawPicture(ctx, item, x, y, r, alpha, now, small = 0) {
    const key = this.pictureKey(item.kind, item.id, r);
    const under = small ? this.parts.get(`gift:${this.pictureKey(item.kind, item.id, small)}@${this.px}`) : null;
    if (under && (!this.came.has(key) || this.came.get(key) === null || now - this.came.get(key) < MOTION.heroInMs)) ctx.drawImage(under.canvas, x - r, y - r, r * 2, r * 2);
    const made = this.pictureOf(item, r, now);
    if (!made) {
      this.came.set(key, null);
      if (under) return undefined;
      const sign = tagStar(this.parts, this.px, r / 3, COLORS.muted);
      return put(ctx, sign, x - r / 3, y - r / 3);
    }
    if (this.came.get(key) === null) this.came.set(key, now);
    const up = this.came.has(key) ? tween(now, this.came.get(key), MOTION.heroInMs, EASE.outQuad) : 1;
    ctx.save();
    ctx.globalAlpha *= alpha * up;
    put(ctx, made, x - r, y - r);
    ctx.restore();
    return undefined;
  }

  // The stars a gift costs, and its kind; under the next one the stars still to go. The check on the glass says "yours".
  drawTag(ctx, stop, look) {
    const x = stop.x - this.at;
    const top = stop.y + TAG.y;
    const next = stop.look === "next";
    const owner = rect(x - TAG.w / 2, top, TAG.w, TAG.h);
    const color = look === "won" ? ROAD_LOOK.rimLit : next ? COLORS.accent : COLORS.mutedOn;
    const sign = tagStar(this.parts, this.px, 6, color);
    put(ctx, tagGlass(this.parts, this.px, look, TAG.w, TAG.h), owner.x, owner.y);
    this.kitLine(ctx, [{ glyph: (g, gx, gy, gr) => put(g, sign, gx - gr, gy - gr), r: 6 }, { text: String(stop.stars), role: "display", size: TYPE.t1 }], x, top + TAG.first, { align: "center", color: stop.look === "far" ? COLORS.mutedOn : COLORS.text, owner, kind: "stop" });
    this.kitLabel(ctx, next ? `${stop.left} TO GO` : KIND_NAMES[stop.kind], x, top + TAG.second, { align: "center", color, owner, kind: "stop" });
  }

  // The end of the road: its great star, and when the road is done the one that waits after it.
  drawEnd(ctx, now, shows) {
    if (!shows(END.x)) return;
    const { ahead, parts, px } = this;
    const star = endStar(parts, px, Boolean(ahead));
    const r = star ? star.w / 2 : 0;
    const float = this.ms ? Math.sin(this.ms / 1100) * 2 : 0;
    put(ctx, star, END.x - this.at - r + (ahead ? 112 : 0), END.y - (ahead ? 128 : 96) + float);
    if (!ahead) return;
    const c = this.stopControls.at(-1);
    const b = bubbleAt(END, true);
    const [x, y] = [b.x - this.at, b.y + float / 2];
    c.visual = rect(x - b.r, y - b.r, b.r * 2, b.r * 2);
    const level = ahead.kind === "level";
    this.kitPress(ctx, c, (_v, st) => {
      put(ctx, bubbleBack(parts, px, "next", b.r), x - b.r, y - b.r);
      if (level) put(ctx, numberShade(parts, px, b.r), x - b.r, y - b.r);
      if (level) this.kitLabel(ctx, String(ahead.level), x, y, { size: ahead.level < 100 ? TYPE.d1 : ahead.level < 1000 ? TYPE.d2 : TYPE.t1, role: "display", align: "center", kind: "stop" });
      else this.drawPicture(ctx, ahead, x, y, b.r, 1, now); // as it will look: that is what the player wants
      if (st.pressed > 0) this.highlight(ctx, c.visual, st.pressed, b.r);
      put(ctx, bubbleFront(parts, px, "far", b.r), x - b.r, y - b.r);
    });
    this.endTag(ctx, x, level ? `LEVEL ${ahead.level}` : itemName(ahead.kind, ahead.id), level ? levelTitle(levelFor(ahead.level)) : `AT LEVEL ${ahead.level}`, "next");
    this.endTag(ctx, x + 112, "ROAD", "DONE", "won");
  }

  // A tag of the end of the road, as wide as its words.
  endTag(ctx, x, first, second, look) {
    const big = { role: "display", size: TYPE.t1 };
    const w = Math.max(TAG.w, Math.ceil(Math.max(this.measureLabel(ctx, first, big), this.measureLabel(ctx, second)) / 4) * 4 + 16);
    const owner = rect(x - w / 2, END.y + TAG.y, w, TAG.h);
    const o = { align: "center", owner, kind: "stop" };
    put(ctx, tagGlass(this.parts, this.px, look, w, TAG.h), owner.x, owner.y);
    this.kitLabel(ctx, first, x, owner.y + TAG.first, { ...o, ...big });
    this.kitLabel(ctx, second, x, owner.y + TAG.second, { ...o, color: look === "won" ? ROAD_LOOK.rimLit : COLORS.accent });
  }

  // The hero in use on the road: a still that breathes, and one hop when the lights have reached it.
  drawHero(ctx, now, lit) {
    const { def, id } = this.look;
    const x = this.heroX - this.at;
    const y = roadY(this.heroX) + 3;
    const hop = lit.hop > 0 && lit.hop < 1 ? Math.sin(Math.PI * lit.hop) : 0;
    const height = heroUnit(def) * STILL_BOX.h;
    const shadow = heroShadow(this.parts, this.px);
    if (shadow) put(ctx, shadow, x - shadow.w / 2, y - shadow.h / 2);
    ctx.save();
    ctx.translate(x, y - HOP_PX * hop);
    if (this.ms) {
      const breath = Math.sin(this.ms / 620) * 0.012 + hop * 0.05;
      ctx.scale(1 - breath, 1 + breath);
    }
    fadeInStill(ctx, this.waits, `hero:${id}`, now, () => drawShade(ctx, def, 0, 0, height), () => heroOnRoad(this.progress, this.px, this.stills, { ctx, x: 0, y: 0, ready: this.readyFor(now) }));
    ctx.restore();
  }

  // The one next goal, at the foot: how far it is, its kind and its name.
  drawGoal(ctx) {
    const { next } = this.road;
    const { ahead } = this;
    const gift = next ?? (ahead.kind === "level" ? null : ahead);
    const left = next ? next.stars - this.progress.stars : 0;
    const way = next ? `${left} ${left === 1 ? "STAR" : "STARS"} TO GO` : `BEAT LEVEL ${ahead.level}`;
    const where = next ? "NEXT ON THE ROAD" : "NEXT FROM THE LEVELS"; // not NEXT GIFT: on Result and in the bubble that is the nearest one of all
    this.kitPress(ctx, this.byId.get("goal"), (r, st) => {
      this.highlight(ctx, r, st.pressed, RADII.panel);
      const o = { owner: r, kind: "goal" };
      const y = r.y + r.height / 2;
      const x = r.x + 12;
      const quiet = { color: COLORS.mutedOn };
      const big = { size: TYPE.d2, role: "display" };
      if (gift) {
        this.kitLine(ctx, [{ text: where, ...quiet }, { text: "·", ...quiet }, { text: way, color: COLORS.accent }], x, y - 13, o);
        this.kitLine(ctx, [{ text: KIND_NAMES[gift.kind], ...big, ...quiet }, { text: "·", ...big, ...quiet }, { text: itemName(gift.kind, gift.id), ...big }], x, y + 11, o);
      } else {
        this.kitLabel(ctx, "THE ROAD IS DONE", x, y - 13, { ...o, color: ROAD_LOOK.rimLit });
        this.kitLabel(ctx, `NEXT: LEVEL ${ahead.level}`, x, y + 11, { ...o, ...big });
      }
    });
  }

  // The ticket grows out of its gift, and goes away in a short fade.
  drawTicket(ctx, d, now) {
    const { box, parts, px } = this;
    const { scale, offsetX, offsetY } = this.transform;
    const { stop, won, from } = d.ticket;
    const closing = d.closingAtMs != null;
    const shown = closing ? 1 - tween(now, d.closingAtMs, MOTION.sheetOutMs, EASE.outQuad) : tween(now, d.openedAtMs, MOTION.fadeMs, EASE.outQuad);
    const k = closing || this.reduceFlashing ? 1 : tween(now, d.openedAtMs, MOTION.sheetInMs, EASE.settle);
    const t = box.ticket;
    ctx.save();
    ctx.globalAlpha *= shown;
    ctx.fillStyle = COLORS.scrim;
    ctx.fillRect(-offsetX / scale, -offsetY / scale, this.width / scale, this.height / scale);
    const w = TICKET.window;
    if (k !== 1) { // its window starts as the glass of the gift
      const s = BUBBLE.r / w.r + (1 - BUBBLE.r / w.r) * k;
      const [wx, wy] = [t.x + w.x, t.y + w.y];
      ctx.translate(from.x + (wx - from.x) * k, from.y + (wy - from.y) * k);
      ctx.scale(s, s);
      ctx.translate(-wx, -wy);
    }
    put(ctx, ticketPaper(parts, px, won), t.x, t.y);
    this.drawPicture(ctx, stop, t.x + w.x, t.y + w.y, w.r, 1, now, bubbleAt(stop, stop.look === "next").r);
    put(ctx, bubbleFront(parts, px, stop.look === "won" ? "won" : "far", w.r), t.x + w.x - w.r, t.y + w.y - w.r);
    const x = t.x + w.x + w.r + 26;
    const o = { owner: t, kind: "ticket" };
    this.kitLabel(ctx, KIND_NAMES[stop.kind], x, t.y + 44, { ...o, color: COLORS.mutedOn });
    const name = itemName(stop.kind, stop.id);
    const wide = this.measureLabel(ctx, name, { size: TYPE.d1, role: "display" }) > t.x + t.width - GRID.row - x;
    this.kitLabel(ctx, name, x, t.y + 72, { ...o, size: wide ? TYPE.d2 : TYPE.d1, role: "display" });
    const sign = tagStar(parts, px, 8, won ? ROAD_LOOK.rimLit : COLORS.accent);
    const glyph = { glyph: (g, gx, gy, gr) => put(g, sign, gx - gr, gy - gr), r: 8 };
    const big = { size: TYPE.t1, role: "display" };
    if (won) this.kitLine(ctx, [glyph, { text: "YOURS", ...big, color: ROAD_LOOK.rimLit }], x, t.y + 108, o);
    else {
      this.kitLine(ctx, [{ text: `AT ${stop.stars}`, ...big }, glyph], x, t.y + 108, o);
      this.kitLabel(ctx, `${stop.left} TO GO`, x, t.y + 132, { ...o, color: COLORS.accent });
    }
    const [close, key] = d.buttons;
    this.primary(ctx, key, key.text);
    this.kitPress(ctx, close, (r, st) => {
      this.highlight(ctx, r, st.pressed, r.height / 2);
      const [cx, cy, s] = [r.x + r.width / 2, r.y + r.height / 2, 7];
      ctx.beginPath();
      ctx.moveTo(cx - s, cy - s);
      ctx.lineTo(cx + s, cy + s);
      ctx.moveTo(cx + s, cy - s);
      ctx.lineTo(cx - s, cy + s);
      ctx.strokeStyle = COLORS.text;
      ctx.lineWidth = 2.4;
      ctx.lineCap = "round";
      ctx.stroke();
    });
    ctx.restore();
  }

  // ---------- TODAY ----------
  drawToday(ctx, now) {
    this.drawGoals(ctx);
    this.drawDaily(ctx, now);
  }

  // The three goals of the day with their bars.
  drawGoals(ctx) {
    const r = this.box.goals;
    const all = this.goalsNow;
    put(ctx, goalsCard(this.parts, this.px, r.width, r.height, all), r.x, r.y);
    const o = { owner: r, kind: "goal" };
    const sign = tagStar(this.parts, this.px, 6, COLORS.accent);
    const right = r.x + r.width - GOAL.right;
    const done = all.length > 0 && all.every((g) => g.done);
    this.kitLabel(ctx, done ? "ALL GOALS DONE" : "GOALS", r.x + GOAL.right, r.y + 26, { ...o, size: TYPE.t1, role: "display" });
    // What they give. With the road done stars open nothing: then it counts all goals so far, as RECORDS does.
    const stars = [{ text: `+${STARS.goal * (done ? all.length : 1)}` }, { glyph: (g, gx, gy, gr) => put(g, sign, gx - gr, gy - gr), r: 6 }];
    const each = [...stars, { text: "EACH", color: COLORS.mutedOn }];
    const count = [{ text: `${this.progress.goalsDone} DONE SO FAR`, color: COLORS.mutedOn }];
    const says = this.road.done ? (done ? [{ glyph: "check", r: 8, color: COLORS.accent }] : count) : done ? stars : each;
    this.kitLine(ctx, says, right, r.y + 26, { ...o, align: "right" });
    all.forEach((g, i) => {
      const y = r.y + GOAL.top + GOAL.pitch * (i + 0.5);
      this.kitLabel(ctx, g.label, r.x + GOAL.textX, y - 17, { ...o, color: g.done ? COLORS.mutedOn : COLORS.text });
      this.kitLabel(ctx, g.done ? "DONE" : `${g.count} OF ${g.target}`, r.x + GOAL.textX, y + 3, { ...o, color: g.done ? COLORS.accent : COLORS.mutedOn });
    });
  }

  // The Daily Duel: a window on its place with its rival in it, and the key.
  drawDaily(ctx, now) {
    const { box, daily: d, progress: p, parts, px } = this;
    const r = box.daily;
    const shut = p.matches === 0;
    const wide = 690;
    const middle = box.rival.x - r.x;
    put(ctx, dailyWindow(parts, px, r.width, r.height, d.map, () => mapPicture(d.map, wide, r.height, px, { dial: false }), wide, middle - wide / 2, shut), r.x, r.y);
    this.drawRival(ctx, now);
    const o = { owner: r, kind: "daily" };
    const x = r.x + 20;
    this.kitLabel(ctx, `DAILY DUEL #${d.number}`, x, r.y + 28, { ...o, color: COLORS.mutedOn });
    const twist = DAILY_TWISTS[d.twist].label;
    const map = `MAP · ${itemName("map", d.map)}`;
    const vs = `VS ${dailyFoe(p, d) ? foeName(dailyFoe(p, d)) : itemName("hero", d.botHero)} · ${BOT_RANKS[d.rank]}`;
    if (p.daily.played && !shut) {
      const [mine, theirs] = p.daily.score ?? [0, 0];
      this.kitLabel(ctx, `${p.daily.won ? "WON" : "LOST"} ${mine}\u2013${theirs}`, x, r.y + 60, { ...o, size: TYPE.d1, role: "display", color: p.daily.won ? COLORS.accent : COLORS.text });
      p.daily.rounds.forEach((won, i) => put(ctx, roundLight(parts, px, won), x + i * 26, r.y + 84));
      this.kitLabel(ctx, twist, x, r.y + 126, { ...o, size: TYPE.t1, role: "display" });
      this.kitLabel(ctx, map, x, r.y + 150, o);
      this.kitLabel(ctx, vs, x, r.y + 170, { ...o, color: COLORS.mutedOn });
      this.kitLabel(ctx, "NEW TOMORROW", x, r.y + 200, { ...o, size: TYPE.t1, role: "display" });
      for (const c of this.pageControls) {
        const words = c.id === "play" ? ["PLAY", { sub: this.starts }] : ["SHARE", { sub: p.daily.won ? "SHOW A FRIEND" : "" }];
        if (c.kind === "primary") this.primary(ctx, c, ...words);
        else this.secondary(ctx, c, ...words);
      }
      return;
    }
    const words = twistWords(twist);
    words.forEach((word, i) => this.kitLabel(ctx, word, x, r.y + 59 + i * TWIST_LINE, { ...o, size: TYPE.d1, role: "display", color: shut ? COLORS.mutedOn : COLORS.text }));
    const under = r.y + 59 + (words.length - 1) * TWIST_LINE;
    this.kitLabel(ctx, map, x, under + 31, o);
    this.kitLabel(ctx, vs, x, under + 51, { ...o, color: COLORS.mutedOn });
    const [key] = this.pageControls;
    const mid = key.touch.y + key.touch.height / 2;
    if (shut) {
      this.kitLine(ctx, [{ glyph: "lock" }, { text: WORDS.HOME.dailyLocked }], x, mid, o);
      this.primary(ctx, key, "PLAY", { sub: this.starts });
      return;
    }
    // Its two rules, before the child finds them out in the match (recordMatch counts one, TowerScene leaves the upgrades out).
    this.drawRule(ctx, "oneTry", "ONE TRY A DAY", x, mid - 13, o);
    this.drawRule(ctx, "noUpgrades", "UPGRADES ARE OFF", x, mid + 13, o);
    this.primary(ctx, key, "PLAY DAILY", { sub: this.dailyGives() });
  }

  // What a won Daily gives (recordMatch): its stars while they still open something, and its coins.
  dailyGives() {
    const coin = { glyph: "coin", r: 7 };
    if (this.road.done) return [{ text: `A WIN GIVES ${COINS.dailyWin} ${MONEY}` }, coin];
    const stars = STARS.win + STARS.dailyPlay + STARS.dailyWin;
    return [{ text: `A WIN GIVES ${stars}` }, { glyph: "star", r: 7 }, { text: String(COINS.dailyWin), gap: 10 }, coin];
  }

  drawRule(ctx, id, text, x, y, o) {
    const sign = ruleSign(this.parts, this.px, id);
    this.kitLine(ctx, [{ glyph: (g, gx, gy, gr) => put(g, sign, gx - gr, gy - gr), r: RULE_R }, { text }], x, y, o);
    if (id === "oneTry") this.kitLabel(ctx, "1", x + RULE_R, y, { ...o, role: "display", align: "center" });
  }

  // The rival of the day looks at the player's side.
  drawRival(ctx, now) {
    const { x, feetY } = this.box.rival;
    const def = getHeroDef(this.daily.botHero);
    const height = rivalHeight(def);
    const still = () => {
      const image = rivalStill(this.stills, this.daily.botHero, this.px, this.readyFor(now), dressOfFoe(dailyFoe(this.progress, this.daily)));
      if (!image) return false;
      const width = (height * STILL_BOX.w) / STILL_BOX.h;
      ctx.drawImage(image, -width / 2, -height + (STILL_BOX.floor * height) / STILL_BOX.h, width, height);
      return true;
    };
    ctx.save();
    ctx.translate(x, feetY);
    const breath = this.ms ? Math.sin(this.ms / 700) * 0.01 : 0;
    ctx.scale(-(1 - breath), 1 + breath);
    fadeInStill(ctx, this.waits, "rival", now, () => drawShade(ctx, def, 0, 0, height), still);
    ctx.restore();
  }
}
