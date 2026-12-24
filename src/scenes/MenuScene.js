import {
  BOT_RANKS, COINS, DAILY_TWISTS, GOALS, STARS, dailyFor, dayKey, isUnlocked, loadProgress, nextLevel, openDay, roadProgress, saveProgress, shareText,
} from "../config/progress.js";
import { getSettings } from "../config/settings.js";
import { POWERS, heroLevel, stepsOf } from "../config/powers.js";
import { marks } from "../config/marks.js";
import { nextThing } from "../config/nextThing.js";
import { wearsGlowUp } from "../hero/lantern/glowups.js";
import { HERO_RIG_HEIGHT_UNITS, STILL_BOX, getHeroDef, heroLayer, lookOf, lookWith } from "./versus/versusHeroLayer.js";
import { ROSTER } from "../hero/roster.js";
import { ScreenBase, rect } from "../ui/uiKit.js";
import { drawShade, fadeInStill, menuStills } from "../ui/lanternCard.js";
import { Flights } from "../ui/motion.js";
import * as haptics from "../platform/haptics.js";
import { ROOF, ROOF_LIGHT, lightPicture, mapPicture, menuWorld } from "../ui/menuWorld.js";
import { POD_COLORS } from "../ui/hallWorld.js";
import { UPGRADE_COLORS, coinGlyph } from "../ui/powerGlyphs.js";
import { hallHeroes } from "./HallScene.js";
import { itemName } from "../ui/itemNames.js";
import { drawItem } from "../ui/itemPicture.js";
import { shareText as shareCard } from "../platform/share.js";
import { challengePage, goalLine, withDailyLink } from "../config/challenge.js";
import { CHAPTER, levelFor, playPayload, playsLevel } from "../config/levels.js";
import { Capacitor } from "@capacitor/core";
import { COLORS, EASE, GRID, LOBBY, MOTION, RADII, TYPE } from "../theme/tokens.js";
import {
  BAR, BUBBLE, KEY, NAME, OF_LOOK, TODAY, brandEyes, brandTimeline, bubbleGlass, bubblePicture, bubbleTip, buildLobbyLayout, coin, dotSpot, drawFlyer, emptyRing, eyeSpots,
  flyPicture, gear, giftRing, goalLight, dropOf, idleTurn, jumpRoom, keyBase, keyFace, lobbyRig, lock, nameShade, newDot, powerSign, put, RAIL, railGlass, railPicture, rewardPlan,
  rewardShow, ringBurst, roadBar, shineBand, sprite, stillOfLook, todayCard, winInTime,
} from "../ui/lobbyParts.js";
import { bumped, paintCoins, paintStars, starsPlace } from "../ui/topBar.js";

// Home is a lobby (harness/design/lobby.md 3 and 4): the hero in use stands big on its roof at night, PLAY is the one
// key, and round it stand a card for today, one bubble with the next thing, a rail of four places and a quiet top bar.
// One tap on PLAY from a cold start starts a match. Every number, word and mark comes from the save.
// Nothing opens by itself, except the sheet of a friend's challenge when the game was opened from a challenge link
// (main.js puts it in game.challenge).
// The parts are painted once (ui/lobbyParts.js) and every move is read from time in render.

const SLOT = "home-p1";
const TURN = -0.34; // radians: the hero turns a little more to the player than on other menu pages
const LOOKS = Object.freeze({ ahead: [0.16, 0.03], bubble: [0.55, 0.32], play: [0.5, -0.34], finger: [0.55, 0.36] }); // where its eyes go
const AURA_R = 180;
const FRIEND = Object.freeze({ w: 38, h: 46, foot: 1.6 }); // the still of a hero on a far roof: the body is about 28 high
const BIG_LINE = Object.freeze({ size: TYPE.t1, role: "display" }); // the second line of the bubble: the thing itself
const BRAND_WORD_Y = ROOF.y + 34; // the large wordmark stands on the dark front of the roof: the hero lands on it
const TRAIL = Object.freeze([[2, 56], [1, 28], [0, 0]]); // a flying star and what follows it: how pale, and ms behind it
const STIFF = 230; // the spring of a body (the usual k of hero/dots/motion.js)
const LIMIT = 20; // per second: how fast a stretch may still grow close to the top of the screen

const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
const calm = () => Boolean(getSettings().reduceFlashing);
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const sentence = (text) => `${text.charAt(0).toUpperCase()}${text.slice(1).toLowerCase()}`;

export class MenuScene extends ScreenBase {
  sceneName = "menu";

  static brandShown = false; // the brand moment plays once per start of the app

  constructor() {
    super();
    this.layoutBox = buildLobbyLayout();
    this.progress = loadProgress();
    this.stills = menuStills; // the pictures in the bubble and in the ring of the next gift, kept across visits
    this.fades = new Map(); // the pictures that are missing or coming up (fadeInStill)
    this.parts = new Map(); // the painted parts of this screen size
    this.waits = new Map(); // a picture that waits for its still: key -> when to ask again
    this.brand = null; // the clock of the cold start, else null
    this.fresh = false; // no frame was drawn since onEnter: the clocks of an arrival start with the first one
    this.enterAtMs = null; // the scene fade of an arrival from a match, else null
    this.before = null; // the save as it was when the first match since the last lobby began
    this.heard = null; // the event bus it listens to for that
    this.step = null; // after a match with something won: the reward show (planRewards)
    this.lastMs = 0; // the time of the last frame
    this.firstMs = 0; // the time of the first frame of this visit
    this.glance = 0; // 0..1: how far the body has turned with its eyes
    this.won = false; // the hero hops once after a won match
    this.landAtMs = null; // cold start: when the hero began to drop on its roof
    this.landed = false; // it stands on the roof
    this.restAtMs = 0; // the last touch, or the end of the arrival: the idle director counts from here
    this.turnDone = 0; // the last turn of the director the hero has acted on
    this.pokes = []; // times of the last pokes
    this.pokeNow = false; // a poke waits for the next frame
    this.quirkNow = false; // the quirk is asked for (the third poke, a turn of the director), until the motion took it
    this.finger = null; // { x, y, atMs }: where a finger touched the hero
    this.heroGone = false; // the rig left for a dialog
    this.heroBackAtMs = null; // when it came back
    this.heroFade = 1; // fighter canvas opacity this frame, read by Game.renderSceneFade
    this.toMatch = false; // it leaves for a match
    // Tab and the arrows move the kit focus; Enter and Space press the focused control (a dialog's own buttons
    // while it is up), else start a match when no dialog owns input (open or in its close fade).
    this.onKeyDown = (event) => {
      if (event.repeat) return;
      this.wake();
      if (event.code === "Tab" || event.code.startsWith("Arrow")) {
        const back = (event.code === "Tab" && event.shiftKey) || event.code === "ArrowLeft" || event.code === "ArrowUp";
        this.moveFocus(back ? -1 : 1);
        event.preventDefault?.();
      } else if (event.code === "Enter" || event.code === "Space") {
        if (!this.pressFocused(this.game) && !this.activeDialog()) this.startMatch(this.game, false);
        event.preventDefault?.();
      }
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

  onEnter(game, transition) {
    this.enterBase(game, transition);
    this.watchMatches(game);
    const before = this.before ?? this.progress;
    this.before = null;
    const now = nowMs();
    this.today = dayKey();
    this.progress = saveProgress(openDay(loadProgress(), this.today));
    this.daily = dailyFor(this.today);
    const from = transition?.from;
    const afterMatch = from === "versus" || from === "game_over";
    // Three arrivals: the cold start (once), from a match (the scene fade, then the rewards), from a place (the travel
    // shows the lobby as it stands: nothing replays).
    const cold = !from && !this.arrival && !MenuScene.brandShown;
    MenuScene.brandShown = true;
    this.brand = cold && !calm() ? brandTimeline(this.layoutBox.rail.length) : null;
    this.enterAtMs = afterMatch || (cold && !this.brand) ? now : null;
    this.step = null;
    this.fresh = true;
    this.glance = 0;
    // The last match was won: a loss sets the streak to 0, and a rematch does not pass through the lobby.
    this.won = Boolean(afterMatch && before && this.progress.wins > before.wins && this.progress.streak > 0);
    this.landAtMs = null;
    this.landed = false;
    this.restAtMs = now;
    this.turnDone = 0;
    this.pokes = [];
    this.pokeNow = false;
    this.quirkNow = false;
    this.finger = null;
    this.heroGone = false;
    this.heroBackAtMs = null;
    this.buildControls();
    if (afterMatch && !calm()) this.step = this.planRewards(before, now);
    window.addEventListener("keydown", this.onKeyDown);
    document.addEventListener("visibilitychange", this.onVisible);
    if (game?.challenge) this.offerChallenge(game);
    heroLayer.prepare(ROSTER.map((c) => c.id)); // any of them can be the next rival
  }

  // The old numbers of a reward show are those of the moment the match began: coins spent in a place before it, and stars
  // the level map has shown, are not counted twice. A rematch goes on from the first match.
  watchMatches(game) {
    const bus = game?.eventBus;
    if (typeof bus?.on !== "function" || this.heard === bus) return;
    this.heard = bus;
    bus.on("scene:switch", (e) => {
      if (e?.to === "versus" && e.from !== "game_over" && e.from !== "versus") this.before = loadProgress();
    });
  }

  // What was won since `before`, as a show (ui/lobbyParts.js rewardPlan). Null when nothing was. thing: what the bubble
  // says until it turns; marks: the dots of before.
  planRewards(before, now) {
    const p = this.progress;
    const was = before.goals.day === this.today ? before.goals.done : [];
    const goals = p.goals.ids.filter((id) => p.goals.done.includes(id) && !was.includes(id));
    if (!goals.length && p.stars <= before.stars && p.coins <= before.coins) return null;
    const old = { ...before, seen: p.seen, equipped: p.equipped, upgrades: p.upgrades };
    return { plan: rewardPlan(before, p, goals.length), goals, atMs: now, old, marks: marks(old).sections, thing: null, thingFor: null, flights: null, tickMs: 0, rang: false, levels: nextLevel(old) - 1 };
  }

  // The next thing while the stars still come in: that of the save before, with the stars counted so far. The gift they
  // reach stays the next one until the bubble turns.
  thingSoFar(stars) {
    const { step } = this;
    const n = step.plan.first ? Math.min(stars, step.plan.first.next.stars - 1) : stars;
    if (step.thingFor !== n) {
      step.thingFor = n;
      step.thing = nextThing({ ...step.old, stars: n }, this.today);
    }
    return step.thing;
  }

  // The stars and the coins on their way, from the chest of the hero to the glyph of their count.
  drawFlights(ctx, now) {
    const { step } = this;
    if (!step?.plan || !this.starAt) return;
    const { plan, atMs } = step;
    if (!step.flights) {
      const { fly } = LOBBY;
      step.flights = new Flights();
      const add = (kind, to) => (f, i) => {
        const side = i % 2 ? 1 : -1;
        step.flights.add({ from: this.look.chest, to, atMs: atMs + f.atMs, lift: kind === "star" ? fly.lift + (side * fly.fan * (1 + (i % 3))) / 2 : fly.coinLift, ease: EASE.toss, data: { kind, side } });
      };
      plan.stars.forEach(add("star", this.starAt));
      plan.coins.forEach(add("coin", this.coinAt));
    }
    for (const [back, ms] of TRAIL) {
      for (const f of step.flights.read(now - ms)) drawFlyer(ctx, flyPicture(this.parts, this.px, f.data.kind), f, back);
    }
    // A soft tick for each star that is down, two notes for the coins; a gift rings.
    for (const { data } of step.flights.landed(now)) {
      if (data.kind === "coin") {
        if (!step.paid) this.sound("coin");
        step.paid = true;
      } else if (now - step.tickMs >= MOTION.tickGapMs) {
        step.tickMs = now;
        this.sound("click");
      }
    }
    if (plan.giftMs != null && !step.rang && now - atMs >= plan.giftMs) {
      step.rang = true;
      this.sound("power_ready");
      haptics.win();
    }
  }

  // A friend's challenge (config/challenge.js), opened from a link: PLAY starts it, LATER (safe) drops it.
  offerChallenge(game) {
    const c = game.challenge;
    game.challenge = null; // offered once; the link opens it again
    this.wake(); // the sheet does not wait for the brand moment
    const [p, b] = c.score;
    const bot = `${sentence(BOT_RANKS[c.botRank])} ${sentence(itemName("hero", c.botHero))}`;
    const rivals = c.botHeroes?.map((id) => sentence(itemName("hero", id))).join(" and ");
    this.openDialog({
      title: "A FRIEND'S CHALLENGE",
      lines: [
        { text: `They ${p > b ? "won" : "lost"} ${p}\u2013${b} on ${c.level ? `level ${c.level}` : sentence(itemName("map", c.map))}.` },
        // Three lines fit above the buttons: the bot and the twist share one.
        { text: c.level ? `${sentence(itemName("map", c.map))}, against ${rivals}.` : c.twist ? `${bot} bot, ${DAILY_TWISTS[c.twist].label.toLowerCase()}.` : `Same bot: ${bot}.`, color: COLORS.muted },
        { text: `${sentence(goalLine(c))}.` },
      ],
      buttons: [
        { id: "challenge:later", text: "LATER", kind: "secondary" },
        { id: "challenge:play", text: "PLAY", kind: "primary", onPress: (g) => { this.toMatch = true; this.go(g, "versus", { challenge: c }, { kind: "fade" }); } },
      ],
      safeId: "challenge:later",
    });
  }

  onExit() {
    window.removeEventListener("keydown", this.onKeyDown);
    document.removeEventListener("visibilitychange", this.onVisible);
    this.stills.again();
    this.waits.clear();
    this.fades.clear();
    this.step = null;
    // The painted parts stay for the next visit, so a way back from a place shows the lobby whole in its first
    // frame. When a match starts, only the pictures on screen now stay: after it the show begins with them.
    if (this.toMatch) {
      const { next } = roadProgress(this.progress.stars);
      const keep = [this.thing && `thing:${this.thing.picture.kind}:${this.thing.picture.id}:`, next && `gift:${next.kind}:${next.id}:`];
      for (const key of [...this.parts.keys()]) if (/^(thing|gift):/.test(key) && !keep.some((k) => k && key.startsWith(k))) this.parts.delete(key);
    }
    this.toMatch = false;
    this.exitBase();
  }

  // Back: an open sheet closes; otherwise the router sends the app to the background.
  onBack() {
    return this.dialogBack();
  }

  // Over midnight: a new day, new goals and a new Daily.
  refreshDay() {
    this.closeDialog(); // an open Daily card would show yesterday's result
    this.today = dayKey();
    this.progress = saveProgress(openDay(loadProgress(), this.today));
    this.daily = dailyFor(this.today);
    this.step = null;
    this.buildControls();
  }

  buildControls() {
    const box = this.layoutBox;
    const p = this.progress;
    const to = (scene, payload) => (g) => this.open(g, scene, payload);
    this.thing = nextThing(p, this.today); // what the bubble says
    this.bubbleRects = new Map(); // the glass of the bubble, fitted to its words
    this.marks = marks(p);
    this.controls = [
      { id: "play", kind: "primary", touch: box.play, radius: LOBBY.radius.key, onPress: (g) => this.startMatch(g, false) },
      { id: "today", touch: box.today, radius: LOBBY.radius.card, sound: "pod_open", onPress: to("road", { tab: "today" }) },
      ...(this.thing ? [{ id: "bubble", touch: box.bubble, radius: LOBBY.radius.bubble, sound: "pod_open", onPress: to(this.thing.target.scene, this.thing.target.payload) }] : []),
      ...box.rail.map((s) => ({ id: `rail:${s.id}`, touch: s.touch, visual: s.visual, radius: s.disc.r, sound: "pod_open", onPress: to(s.scene) })),
      { id: "name", touch: box.name, radius: RADII.panel, sound: "pod_open", onPress: to("workshop") },
      // A poke never leads anywhere; the hero answers with its own voice.
      { id: "hero", touch: box.poke, radius: RADII.panel, sound: "none", haptic: "none", onPress: () => this.poke() },
      ...box.frame.controls.map((c) => ({ id: c.id, touch: c.touch, radius: RADII.panel, sound: "pod_open", onPress: to(c.target.scene, c.target.payload) })),
    ];
    this.byId = new Map(this.controls.map((c) => [c.id, c]));
    this.level = playsLevel(this.asLevels(p)) ? levelFor(nextLevel(p)) : null; // what PLAY starts; null: the tutorial again
    // The look changes only with the progress, which is reloaded here.
    const { hero } = p.equipped;
    const lookId = lookOf(p);
    const def = getHeroDef(lookId);
    const rig = lobbyRig(def);
    this.look = {
      lookId, hero, def, rig,
      drop: dropOf(def, rig),
      member: def.member,
      name: itemName("hero", hero),
      power: POWERS[hero].name,
      level: heroLevel(stepsOf(p, hero)),
      heroColor: def.colors.body,
      tint: def.colors.tint,
      glowUp: wearsGlowUp(p, hero),
      eyes: eyeSpots(def, rig, TURN),
      chest: { x: ROOF.x, y: ROOF.y - (def.member.centre[1] * def.member.size * rig) / HERO_RIG_HEIGHT_UNITS },
    };
    // What a picture in a round window is made of: a still of the hero layer, or a painted map.
    this.draw = {
      look: lookId, // a picture of the hero in use is of this look
      colors: { ...UPGRADE_COLORS, power: POD_COLORS[hero] },
      map: (id, size) => mapPicture(id, size, size, this.px),
      item: (k, kind, id, x, y, r, unlit = false) => {
        const toy = kind === "thing";
        return drawItem(k, { stills: this.stills, progress: this.progress, kind, id, x, bottom: y + r * (toy ? 0.78 : 1.02), height: r * (toy ? 1.7 : 3), px: this.px, unlit });
      },
    };
    // The rest of the family is out there on the roofs: a pair of eyes in the dark until a hero is opened.
    this.friends = hallHeroes().filter((id) => id !== hero).map((id) => ({ hero: id, open: isUnlocked(p, "hero", id), look: lookOf(p, id), picture: null, atMs: 0, alpha: 0 }));
    this.beaten = nextLevel(p) - 1; // one window of the town each
  }

  // ---------- the travel contract (lobby.md 5) ----------
  // The control that leads to the place `from`: a close ends in it.
  originOf(from) {
    const box = this.layoutBox;
    const disc = (id) => box.rail.find((s) => s.id === id)?.visual ?? null;
    if (from === "levels" || from === "duel") return disc("map");
    if (from === "hall" || from === "workshop") return disc("heroes");
    if (from === "road") return disc("road");
    if (from === "book") return disc("book");
    if (from === "settings") return box.gear;
    return null;
  }

  // The chest of the hero, in CSS px: the iris of PLAY closes on it.
  heroSpot() {
    const { scale, offsetX, offsetY } = this.transform;
    const { x, y } = this.look.chest;
    return { x: offsetX + x * scale, y: offsetY + y * scale };
  }

  // To a place. ROAD is a page of its own; in a build without it its controls open a sheet with the same facts, so
  // no tap is dead.
  open(game, scene, payload) {
    const g = game ?? this.game;
    if (scene === "road" && g?.scenes instanceof Map && !g.scenes.has("road")) {
      if (payload?.tab === "today") this.openToday();
      else this.openRoad();
      return true;
    }
    return this.go(g, scene, payload);
  }

  // PLAY on Home is the next level, also after a free duel.
  asLevels(p) {
    return { ...p, playMode: "levels" };
  }

  // The goals of the day and the Daily Duel.
  openToday() {
    if (dayKey() !== this.today) this.refreshDay();
    const p = this.progress;
    const open = p.matches > 0;
    const goals = p.goals.ids.filter((id) => GOALS[id]).map((id) => {
      const done = p.goals.done.includes(id);
      const { label, target } = GOALS[id];
      return { text: `${done ? "Done" : `${Math.min(target, p.goals.counts[id] ?? 0)} of ${target}`} · ${sentence(label)}`, color: done ? COLORS.accent : COLORS.text };
    });
    const daily = !open ? null : p.daily.played
      ? { id: "today:result", text: "DAILY RESULT", kind: "secondary", width: 196, keepOpen: true, onPress: () => this.openDailyCard() }
      : { id: "today:daily", text: "DAILY DUEL", kind: "primary", haptic: "medium", width: 196, onPress: (g) => this.startMatch(g, true) };
    const close = { id: "today:close", text: "CLOSE", kind: daily?.kind === "primary" ? "secondary" : "primary" };
    this.openDialog({
      title: `TODAY · ${STARS.goal} STARS EACH`,
      lines: goals,
      buttons: close.kind === "primary" ? [...(daily ? [daily] : []), close] : [close, daily],
      safeId: "today:close",
    });
  }

  // The Star Road in two lines.
  openRoad() {
    const p = this.progress;
    const { next } = roadProgress(p.stars);
    this.openDialog({
      title: "STAR ROAD",
      lines: [
        { text: `${p.stars} ${p.stars === 1 ? "star" : "stars"}.` },
        next ? { text: `Next: ${sentence(itemName(next.kind, next.id))} at ${next.stars}.`, color: COLORS.muted } : { text: "Every gift of the road is yours.", color: COLORS.muted },
      ],
      buttons: [{ id: "road:close", text: "CLOSE", kind: "primary" }],
      safeId: "road:close",
    });
  }

  // Daily result card (direction 5.1, dialog 11): SHARE on the left, CLOSE (safe) on the right.
  openDailyCard() {
    const p = this.progress;
    const d = this.daily;
    const score = p.daily.score ?? [0, 0];
    this.openDialog({
      title: `DAILY #${d.number}`,
      lines: [
        { text: `${p.daily.won ? "Won" : "Lost"} ${score[0]}\u2013${score[1]} on ${sentence(itemName("map", d.map))}.` },
        { text: `Twist: ${DAILY_TWISTS[d.twist].label.toLowerCase()}.`, color: COLORS.muted },
        { text: "New tomorrow.", color: COLORS.muted },
      ],
      buttons: [
        { id: "card:share", text: "SHARE", kind: "secondary", keepOpen: true, onPress: () => this.share() },
        { id: "card:close", text: "CLOSE", kind: "primary" },
      ],
      safeId: "card:close",
      instant: true,
    });
  }

  async share() {
    const page = challengePage({ native: Capacitor.isNativePlatform() });
    const result = await shareCard(withDailyLink(shareText(this.progress, this.daily), this.daily, this.progress.daily, page));
    if (result === "copied") this.markCopied("card:share");
  }

  // The iris closes on the hero; from a sheet (the hero is away) it is the plain fade.
  startMatch(game, daily) {
    if (!game) return;
    const opts = this.activeDialog() ? { kind: "fade" } : { origin: this.heroSpot() };
    this.toMatch = true;
    if (daily) {
      this.go(game, "versus", { daily }, opts);
      return;
    }
    this.progress = saveProgress(this.asLevels(loadProgress())); // read again: another tab may have saved
    this.go(game, "versus", playPayload(this.progress), opts);
  }

  // ---------- touch ----------
  // Any touch ends an arrival at once and gives the idle director a pause.
  wake(now = nowMs()) {
    this.brand?.snap();
    this.step = null;
    this.enterAtMs = null;
    this.restAtMs = now;
  }

  handlePointerDown(pointer, game) {
    const now = nowMs();
    this.wake(now);
    const out = super.handlePointerDown(pointer, game);
    if (this.kitPressed.get(pointer.id) === "hero") {
      this.finger = this.toDesign(pointer);
      this.pokeNow = true; // it gives way in the next frame, not on release
    }
    return out;
  }

  handlePointerMove(pointer) {
    const out = super.handlePointerMove(pointer);
    if (this.kitPressed.get(pointer?.id) === "hero") this.finger = this.toDesign(pointer);
    return out;
  }

  // A finger on the hero: it squashed on the touch (pokeNow); on release it answers with its voice. Three pokes inside MOTION.pokeRunMs: its quirk.
  poke() {
    const now = nowMs();
    this.pokes = [...this.pokes.filter((t) => now - t < MOTION.pokeRunMs), now];
    const { sounds } = this.look.member;
    if (this.pokes.length >= 3) {
      this.pokes = [];
      this.quirkNow = true;
      this.sound(`voice_${sounds.hit}`);
    } else this.sound(`voice_${sounds.land}`);
    this.restAtMs = now;
  }

  update(dt) {
    this.tickPress(dt);
  }

  // ---------- drawing ----------
  render(ctx, _alpha, game) {
    const box = this.layoutBox;
    const p = this.progress;
    const now = nowMs();
    const quiet = calm();
    if (this.fresh) { // an arrival begins with its first drawn frame
      this.fresh = false;
      if (this.enterAtMs != null) this.enterAtMs = now;
      if (this.step) this.step.atMs = now;
      this.firstMs = this.lastMs = now;
      this.restAtMs = now;
    }
    if (quiet) this.brand = null;
    const brand = this.brand;
    const at = (cue) => (brand ? brand.at(cue, now) : 1);
    const c = (id) => this.byId.get(id);
    if (quiet) this.step = null;
    const show = this.step ? rewardShow(this.step.plan, now - this.step.atMs) : null;
    const levels = show && now - this.step.atMs < this.step.plan.starEnd ? Math.min(this.beaten, this.step.levels) : this.beaten; // the window of the level just beaten

    this.startFrame(ctx);
    this.px = this.transform.scale * this.dpr;
    const { scale, offsetX, offsetY } = this.transform;
    ctx.save();
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, this.width, this.height);
    menuWorld.draw(ctx, {
      width: this.width, height: this.height, transform: this.transform, dpr: this.dpr, map: p.equipped.map, now, quiet,
      stage: ROOF, light: ROOF_LIGHT, open: true, eyes: [], friends: this.friends, levels, bright: at("lights"),
    });
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    const look = this.look;
    const lit = at("lights");
    const dialog = Boolean(this.activeDialog());
    const live = heroLayer.isAvailable();
    // The light of the hero's own colour behind it, and a body in its colour where no rig can be drawn.
    if (lit > 0) {
      ctx.save();
      ctx.globalAlpha *= lit;
      const aura = sprite(this.parts, `aura:${look.tint}`, this.px, AURA_R * 2, AURA_R * 2, 0, (k) => {
        const image = lightPicture(look.tint, AURA_R, this.px, LOBBY.aura);
        if (image) k.drawImage(image, 0, 0, AURA_R * 2, AURA_R * 2);
      });
      put(ctx, aura, look.chest.x - AURA_R, look.chest.y - AURA_R);
      if (!live) put(ctx, this.standIn(), ROOF.x - look.rig / 2, ROOF.y - look.rig);
      else if (!dialog) this.drawWaiting(ctx, now, brand);
      ctx.restore();
    }
    this.kitPress(ctx, c("hero"), () => {}); // nothing of its own to draw: the ring of the keyboard focus only

    // The idle director: one actor at a time, and none while an arrival runs, a finger is down or a sheet is up.
    const arriving = Boolean(brand && !(brand.done(now) && this.landed)) || Boolean(show && !show.over);
    const busy = arriving || dialog || this.kitPressed.size > 0 || Boolean(this.pending);
    if (busy) this.restAtMs = now; // the rest counts from the release, not from the touch
    const turn = busy ? null : idleTurn(now - this.restAtMs, { calm: quiet, bubble: Boolean(this.thing) });
    const shineT = turn?.actor === "shine" ? turn.ms / MOTION.shineMs : brand && brand.began("shine", now) && !brand.snapped ? brand.at("shine", now) : 0;

    this.drawBar(ctx, p, show, at);
    this.drawRail(ctx, at, show);
    this.drawName(ctx, at("name"));
    this.drawToday(ctx, p, now, at("card"));
    if (show) this.drawFlights(ctx, now); // behind the bubble: no word is crossed
    if (this.thing) this.drawNext(ctx, now, at("bubble"), turn?.actor === "breath" ? turn.ms / MOTION.breathMs : 0, show);
    this.drawPlay(ctx, at("play"), shineT);
    if (brand) this.drawBrand(ctx, now, brand);
    if (show?.over) this.step = null;

    this.dialog(ctx);
    this.endBox(ctx);

    // The rig sits on its own canvas over this one, so it would cover a sheet: it leaves while a sheet is up and
    // comes back with a fade (in every mode). The fade is the fighter canvas opacity: Game.renderSceneFade reads
    // this.heroFade. Never the rig dim: a dim ramp leaves the rig black (versusHeroLayer #setDim keeps the original
    // colour per mesh, but the meshes share materials).
    if (dialog) {
      this.heroGone = true;
      this.won = false;
      this.heroFade = 1;
      this.renderHeroes(game, look.rig, []);
      return;
    }
    if (this.heroGone) {
      this.heroGone = false;
      this.heroBackAtMs = now;
    }
    const landing = this.land(now, brand);
    const reveal = this.enterAtMs == null ? 1 : EASE.outQuad(clamp01((now - this.enterAtMs) / MOTION.revealMs));
    const back = this.heroBackAtMs == null ? 1 : EASE.outQuad(clamp01((now - this.heroBackAtMs) / MOTION.fadeMs));
    this.heroFade = Math.min(reveal, back, landing.fade);
    this.direct(now, turn, quiet);
    const dt = Math.min(MOTION.pressMs, now - this.lastMs);
    this.lastMs = now;
    const lift = this.hold(dt / 1000, quiet);
    const looks = turn?.actor.startsWith("look:") && turn.ms < MOTION.glanceMs - MOTION.baseMs;
    this.glance = clamp01(this.glance + ((looks ? 1 : -1) * dt) / MOTION.baseMs);
    this.renderHeroes(game, look.rig, [{
      slot: SLOT, heroId: look.lookId, x: ROOF.x, feetY: ROOF.y - landing.drop + lift, facing: 1, rim: COLORS.text, dim: 1, glowUp: look.glowUp,
      arm: null, turn: TURN + MOTION.glanceTurn * EASE.inOutCubic(this.glance), win: this.won, poke: landing.down,
    }]);
    if (brand && brand.done(now) && this.landed) this.brand = null;
    if (!arriving && !dialog) this.meetFriends(now);
    if (!busy && !turn) (game ?? this.game)?.idleWork?.(now); // at rest: a little work ahead, so the next place opens without a stop
  }

  // The body of the hero under a finger and at the top of the screen. A touch squashes it at once and it stays a little
  // pressed under a finger that rests; no jump and no stretch takes its highest toy off the screen. It returns how far
  // the rig is held down in a jump, in design px.
  hold(seconds, quiet) {
    const motion = heroLayer.actors?.get(SLOT)?.motion;
    const s = motion?.state;
    if (!s) return 0; // the poke waits for the rig
    if (this.won) winInTime(s, (this.lastMs - this.firstMs) / 1000);
    if (this.pokeNow) {
      this.pokeNow = false;
      motion.poke();
    } else if (!quiet && s.act === "idle" && [...this.kitPressed.values()].includes("hero")) s.sqV -= STIFF * MOTION.holdSquash * seconds;
    const { def, rig } = this.look;
    const unit = rig / HERO_RIG_HEIGHT_UNITS;
    const { hop, tall } = jumpRoom(def, rig, s.act, s.at);
    const jump = Math.max(0, s.bob) * def.member.size * unit;
    s.sqV = Math.min(s.sqV, (tall - s.sq) * LIMIT);
    return jump * (1 - hop);
  }

  // The still of a friend for its roof (made at twice its size, so its outline is thin), one at a time and only when its shader is there, so no frame waits for it.
  meetFriends(now) {
    for (const f of this.friends) {
      if (f.picture) f.alpha = calm() ? 1 : clamp01((now - f.atMs) / MOTION.baseMs);
    }
    const f = this.friends.find((x) => x.open && !x.picture);
    if (!f || !heroLayer.kept?.get(f.hero)?.ready) return;
    const made = this.waiting(`friend:${f.look}`, () => sprite(this.parts, `friend:${f.look}`, this.px, FRIEND.w, FRIEND.h, 0, (k) => drawItem(k, {
      stills: this.stills, progress: this.progress, kind: "hero", id: f.hero, x: FRIEND.w / 2, bottom: FRIEND.h, height: FRIEND.h, px: this.px * 2,
    })));
    if (made) Object.assign(f, { picture: { ...FRIEND, canvas: made.canvas }, atMs: now });
  }

  // Cold start: the hero drops on its roof when its cue has come and its rig is built, and the eyes in the dark
  // have shut: from then on it has only its own. A tap puts it there at once.
  // fade: the opacity of its canvas; drop: design px over the roof; down: true in the frame it lands.
  land(now, brand) {
    if (!brand || !heroLayer.isAvailable()) {
      this.landed = true;
      return { fade: 1, drop: 0, down: false };
    }
    if (this.landAtMs == null) {
      const built = heroLayer.actors?.get(SLOT)?.place?.visible === true;
      if (!built || !brand.began("shut", now)) return { fade: 0, drop: 0, down: false };
      this.landAtMs = brand.snapped ? now : now + MOTION.tapInMs;
    }
    if (brand.snapped) this.landAtMs = Math.min(this.landAtMs, now);
    if (now < this.landAtMs) return { fade: 0, drop: 0, down: false };
    const fade = EASE.outQuad(clamp01((now - this.landAtMs) / MOTION.heroInMs));
    const t = (now - this.landAtMs) / MOTION.dropMs;
    if (brand.snapped || t >= 1) {
      const down = !this.landed && !brand.snapped;
      this.landed = true;
      return { fade, drop: 0, down };
    }
    return { fade, drop: this.look.drop * (1 - EASE.inCubic(t)), down: false };
  }

  // What the hero does with its eyes and its habits. Its motion owns breath and blink; the lobby gives it one thing
  // to look at, holds its own habit back so the director can give it its turn, and lets it rest after a long quiet.
  direct(now, turn, quiet) {
    const s = heroLayer.actors?.get(SLOT)?.motion?.state;
    if (!s) return;
    const seconds = MOTION.glanceMs / 1000;
    const lookAt = (to) => {
      s.lookTo = [...to];
      s.lookAt = seconds;
    };
    if (this.won && s.won && s.act === "idle") { // the hop after a win is over: it stands as ever
      s.won = false;
      this.won = false;
    }
    // The motion ticks at 60 Hz and a screen may draw more frames than that: the request stands until the motion has
    // begun an act.
    if (this.quirkNow && s.act !== "idle" && s.act !== "win") this.quirkNow = false;
    s.quirkAt = this.quirkNow ? 0 : Math.max(s.quirkAt, 1);
    if (this.finger) {
      const { x, y } = this.finger;
      const e = this.look.eyes;
      const reach = this.look.rig / 2;
      const [far, high] = LOOKS.finger;
      lookAt([far * Math.max(-1, Math.min(1, (x - (e[0].x + e[1].x) / 2) / reach)), high * Math.max(-1, Math.min(1, (e[0].y - y) / reach))]);
      if (![...this.kitPressed.values()].includes("hero")) this.finger = null; // it follows while it is held
      return;
    }
    if (quiet || now - this.restAtMs >= MOTION.idleQuietMs) { // a long quiet: breath and blink only
      s.lookTo = [...LOOKS.ahead];
      s.lookAt = Math.max(s.lookAt, 1);
      return;
    }
    if (!turn || turn.turn === this.turnDone) return;
    this.turnDone = turn.turn;
    if (turn.actor === "look:bubble") lookAt(LOOKS.bubble);
    else if (turn.actor === "look:play") lookAt(LOOKS.play);
    else if (turn.actor === "quirk") {
      this.quirkNow = true;
      s.quirkAt = 0;
    }
  }

  // A body in the colour of the hero with its two eyes, where the rig cannot be drawn (no WebGL).
  standIn() {
    const { rig, heroColor, tint, eyes } = this.look;
    return sprite(this.parts, `standin:${this.look.lookId}`, this.px, rig, rig, 0, (k) => {
      k.beginPath();
      k.arc(rig / 2, rig * 0.6, rig * 0.36, 0, Math.PI * 2);
      k.fillStyle = heroColor;
      k.fill();
      k.translate(rig / 2 - ROOF.x, rig - ROOF.y);
      brandEyes(k, eyes, tint, 1, 1);
    });
  }

  // While the rig is not built (a slow start): the best picture of the hero there is, a still another place has made or
  // its dark shape. It comes up when the hero should have landed and leaves when it drops in.
  drawWaiting(ctx, now, brand) {
    if (heroLayer.actors?.get(SLOT)?.place?.visible === true && this.landAtMs === null && !brand) return;
    const late = brand ? (brand.began("hero", now) ? brand.at("hero", now) : 0) : clamp01((now - this.firstMs - MOTION.pressMs) / MOTION.dropMs);
    const gone = this.landAtMs === null ? 0 : clamp01(1 + (now - this.landAtMs) / MOTION.tapInMs);
    if (!(late > gone)) return;
    const { lookId, def, rig } = this.look;
    const height = (STILL_BOX.h * rig) / HERO_RIG_HEIGHT_UNITS;
    ctx.save();
    ctx.globalAlpha *= late * (1 - gone);
    const still = stillOfLook(this.stills, lookId);
    if (still) ctx.drawImage(still, ROOF.x - (height * STILL_BOX.w) / STILL_BOX.h / 2, ROOF.y - height + (STILL_BOX.floor * height) / STILL_BOX.h, (height * STILL_BOX.w) / STILL_BOX.h, height);
    else drawShade(ctx, def, ROOF.x, ROOF.y, height);
    ctx.restore();
  }

  // The dark shape of the hero in a round window, until its picture is made. kind and id as in bubblePicture().
  shadeIn(ctx, { kind, id }, x, y, r) {
    if (!OF_LOOK.has(kind) || kind === "upgrade") return;
    const look = lookWith(this.progress, kind, id);
    const key = `shade:${look.split("~")[0]}:${r}`; // a shape is of the hero alone
    put(ctx, this.waiting(key, () => sprite(this.parts, key, this.px, r * 2, r * 2, 0, (k) => {
      k.beginPath();
      k.arc(r, r, r, 0, Math.PI * 2);
      k.clip();
      return drawShade(k, getHeroDef(look), r, r * 2.02, r * 3);
    })), x - r, y - r);
  }

  // A picture that waits for a still of the hero layer is asked for again a little later, not in every frame.
  waiting(key, make) {
    const now = nowMs();
    if ((this.waits.get(key) ?? 0) > now) return null;
    const made = make();
    if (!made) this.waits.set(key, now + MOTION.pressMs);
    return made;
  }

  // The top bar, without boxes: the wordmark, the stars with the road to the next gift, the coins, the gear.
  // show: what it counts after a match (rewardShow), or null.
  drawBar(ctx, p, show, at) {
    const box = this.layoutBox;
    const a = clamp01(at("bar"));
    const mid = (r) => r.y + r.height / 2;
    // The wordmark takes its small place when the large one of the cold start has gone.
    const slot = clamp01(at("slot"));
    if (slot > 0) {
      ctx.save();
      ctx.globalAlpha *= slot;
      this.kitLabel(ctx, "BLIND DUEL", box.wordmark.x, mid(box.wordmark), { size: TYPE.t1, role: "display", kind: "wordmark" });
      ctx.restore();
    }
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha *= a;
    const bar = { parts: this.parts, px: this.px, show }; // the counts are drawn as on every page (ui/topBar.js)
    const veil = (r, st) => this.highlight(ctx, r, st.pressed, RADII.panel);

    this.kitPress(ctx, this.byId.get("stars"), (r, st) => {
      veil(r, st);
      const over = show ? EASE.outQuad(show.next) : 1; // the next step of the road takes the place of the reached one
      const place = starsPlace(this, ctx, r, { stars: p.stars, show });
      const { y, left, now, end } = place;
      paintStars(this, ctx, r, place, { ...bar, stars: p.stars });
      this.starAt = { x: place.x + BAR.star, y };
      const step = (road, alpha, ring) => {
        if (road.done || alpha <= 0) return;
        const ringX = r.x + r.width - BAR.ring * 2 - 3;
        const w = ringX - 10 - left;
        const by = y + BAR.roadY;
        ctx.save();
        ctx.globalAlpha *= alpha;
        put(ctx, roadBar(this.parts, this.px, w, false), left, by);
        const full = roadBar(this.parts, this.px, w, true);
        const part = clamp01(road.fraction);
        if (full && part > 0) ctx.drawImage(full.canvas, 0, 0, Math.max(1, Math.round(full.canvas.width * part)), full.canvas.height, left, by, w * part, BAR.roadH);
        const key = `gift:${road.next.kind}:${road.next.id}`;
        bumped(ctx, ringX + BAR.ring, y, ring, () => fadeInStill(ctx, this.fades, key, nowMs(), () => {
          put(ctx, emptyRing(this.parts, this.px), ringX, y - BAR.ring);
          this.shadeIn(ctx, road.next, ringX + BAR.ring, y, BAR.ring - 1);
        }, () => {
          const made = this.waiting(key, () => giftRing(this.parts, this.px, road.next, this.draw));
          put(ctx, made, ringX, y - BAR.ring);
          return Boolean(made);
        }));
        ctx.restore();
      };
      const swaps = show && now.next !== end.next; // the road reached a gift
      if (swaps && end.next) this.waiting(`gift:${end.next.kind}:${end.next.id}`, () => giftRing(this.parts, this.px, end.next, this.draw)); // ready for its turn
      step(now, swaps ? 1 - over : 1, show?.ring);
      if (swaps) step(end, over, 1);
      if (show) ringBurst(ctx, r.x + r.width - BAR.ring - 3, y, show.burst);
    });

    this.kitPress(ctx, this.byId.get("coins"), (r, st) => {
      veil(r, st);
      paintCoins(this, ctx, r, { ...bar, coins: p.coins });
      if (show) this.coinAt = { x: r.x + r.width - 4 - this.measureLabel(ctx, String(p.coins), { size: TYPE.t1, role: "display" }) - 6 - BAR.coin, y: mid(r) };
    });

    this.kitPress(ctx, this.byId.get("settings"), (r, st) => {
      veil(r, st);
      const g = gear(this.parts, this.px);
      put(ctx, g, r.x + r.width / 2 - g.w / 2, mid(r) - g.h / 2);
    });
    ctx.restore();
  }

  // The rail: four glass discs with a small picture each, and a mint dot while something new waits behind one. A dot of
  // what was just won pops when the bubble turns.
  drawRail(ctx, at, show) {
    this.layoutBox.rail.forEach((s, i) => {
      const k = at(`rail${i}`);
      if (k <= 0) return;
      ctx.save();
      if (k !== 1) { // it pops in
        ctx.globalAlpha *= clamp01(k);
        ctx.translate(s.disc.x, s.disc.y);
        ctx.scale(k, k);
        ctx.translate(-s.disc.x, -s.disc.y);
      }
      this.kitPress(ctx, this.byId.get(`rail:${s.id}`), (r, st) => {
        // A disc is small, so it squashes more than the kit does with a button; its word keeps its size. The veil lies
        // under the picture, which keeps its colours.
        ctx.save();
        if (st.shape) {
          const wide = (1 + (MOTION.railWide - 1) * st.shape) / (1 + (MOTION.tapWide - 1) * st.shape);
          const tall = (1 - (1 - MOTION.railTall) * st.shape) / (1 - (1 - MOTION.tapScale) * st.shape);
          ctx.translate(s.disc.x, s.disc.y);
          ctx.scale(wide, tall);
          ctx.translate(-s.disc.x, -s.disc.y);
        }
        put(ctx, railGlass(this.parts, this.px), r.x, r.y);
        if (st.pressed > 0) this.highlight(ctx, r, st.pressed, s.disc.r);
        put(ctx, railPicture(this.parts, this.px, s.id, this.look.heroColor), r.x, r.y);
        if (this.marks.sections[s.id]) {
          const d = dotSpot(s.disc);
          const size = show && !this.step.marks[s.id] ? EASE.settle(clamp01(show.turn / MOTION.popMs)) : 1;
          if (size > 0) bumped(ctx, d.x + RAIL.dot, d.y + RAIL.dot, size, () => put(ctx, newDot(this.parts, this.px), d.x, d.y));
        }
        ctx.restore();
        this.kitLabel(ctx, s.word, s.wordAt.x, s.wordAt.y, { align: "center", kind: "rail", owner: s.touch });
      });
      ctx.restore();
    });
  }

  // The hero in use: its name under its feet, its superpower and how strong it is. No box.
  drawName(ctx, k) {
    const a = clamp01(k);
    if (a <= 0) return;
    const look = this.look;
    ctx.save();
    ctx.globalAlpha *= a;
    this.kitPress(ctx, this.byId.get("name"), (r, st) => {
      const cx = r.x + r.width / 2;
      put(ctx, nameShade(this.parts, this.px), cx - NAME.shade.w / 2, r.y + r.height / 2 - NAME.shade.h / 2);
      this.highlight(ctx, r, st.pressed, RADII.panel);
      const o = { kind: "name", owner: r };
      this.kitLabel(ctx, look.name, cx, r.y + NAME.nameY, { ...o, size: TYPE.d2, role: "display", align: "center" });
      const sign = powerSign(this.parts, this.px);
      this.kitLine(ctx, [
        { text: look.power, color: COLORS.muted },
        { glyph: (g, gx, gy, gr) => put(g, sign, gx - gr, gy - gr), r: NAME.sign },
        { text: String(look.level) },
      ], cx, r.y + NAME.subY, { ...o, align: "center" });
    });
    ctx.restore();
  }

  // A painted picture of a map, made once per screen size.
  mapCard(id, size) {
    return this.cached(`map:${id}:${size}@${this.px}`, () => mapPicture(id, size, size, this.px));
  }

  // TODAY: the Daily Duel with its map in a round window, and one light for each goal of the day.
  drawToday(ctx, p, now, k) {
    const a = clamp01(k);
    if (a <= 0) return;
    const d = this.daily;
    const locked = p.matches === 0;
    ctx.save();
    ctx.globalAlpha *= a;
    if (k !== 1) ctx.translate(0, MOTION.risePx * (1 - k));
    this.kitPress(ctx, this.byId.get("today"), (r, st) => {
      const card = todayCard(this.parts, this.px, r.width, r.height, d.map, this.mapCard(d.map, TODAY.window.r * 2), locked);
      put(ctx, card, r.x, r.y);
      this.highlight(ctx, r, st.pressed, LOBBY.radius.card);
      const o = { kind: "today", owner: r };
      const x = r.x + TODAY.textX;
      this.kitLabel(ctx, "DAILY DUEL", x, r.y + TODAY.titleY, { ...o, color: COLORS.muted });
      const y = r.y + TODAY.lineY;
      if (locked) {
        const glyph = lock(this.parts, this.px);
        this.kitLine(ctx, [{ glyph: (g, gx, gy) => put(g, glyph, gx - glyph.w / 2, gy - glyph.h / 2), r: glyph.w / 2 }, { text: "AFTER 1 DUEL" }], x, y, { ...o, color: COLORS.muted });
      } else if (p.daily.played) {
        const score = p.daily.score ?? [0, 0];
        this.kitLabel(ctx, `${p.daily.won ? "WON" : "LOST"} ${score[0]}\u2013${score[1]}`, x, y, { ...o, size: TYPE.t1, role: "display" });
      } else this.kitLabel(ctx, DAILY_TWISTS[d.twist].label, x, y, { ...o, size: TYPE.t1, role: "display" });
      // The lights of the goals. A goal done in the match just played: its light pops on, one after the other.
      const L = TODAY.light;
      const ids = p.goals.ids;
      ids.forEach((id, i) => {
        const done = p.goals.done.includes(id);
        const lx = r.x + r.width - L.right - (ids.length - 1 - i) * L.pitch - L.r;
        const ly = r.y + L.y - L.r;
        const turn = this.step ? this.step.goals.indexOf(id) : -1;
        const on = turn < 0 ? 1 : clamp01((now - this.step.atMs - this.step.plan.goalMs[turn]) / MOTION.popMs);
        if (!done || on < 1) put(ctx, goalLight(this.parts, this.px, false), lx, ly);
        if (!done || on <= 0) return;
        const size = on < 1 ? 1 + (MOTION.giftPop - 1) * Math.sin(Math.PI * on) : 1;
        ctx.save();
        ctx.globalAlpha *= EASE.outQuart(on);
        bumped(ctx, lx + L.r, ly + L.r, size, () => put(ctx, goalLight(this.parts, this.px, true), lx, ly));
        ctx.restore();
      });
    });
    ctx.restore();
  }

  // What the bubble says. During a reward show it is the next thing of before, which counts down with the stars; then
  // that one goes back into the tail and the new one grows out of it.
  drawNext(ctx, now, k, breath, show) {
    const control = this.byId.get("bubble");
    control.touch = this.bubbleRect(ctx, this.thing);
    const was = show ? this.thingSoFar(show.stars) : this.thing;
    if (!show || !was || was.id === this.thing.id) {
      // The same thing, with the stars counted so far.
      this.drawBubble(ctx, now, was ?? this.thing, control, k, breath);
      return;
    }
    const out = clamp01(show.turn / MOTION.sheetOutMs);
    if (out < 1) this.drawBubble(ctx, now, was, { id: "bubble", touch: this.bubbleRect(ctx, was) }, 1 - EASE.inCubic(out), 0);
    else this.drawBubble(ctx, now, this.thing, control, EASE.settle(clamp01((show.turn - MOTION.sheetOutMs) / MOTION.popMs)), 0);
  }

  // The glass is as wide as its longer line needs: a word is 12 real px on every screen, the box is not.
  bubbleRect(ctx, thing) {
    const base = this.layoutBox.bubble;
    const fit = `${thing.lines.join("|")}@${this.px}`;
    let r = this.bubbleRects.get(fit);
    if (!r) {
      const widest = Math.max(this.measureLabel(ctx, thing.lines[0]), this.measureLabel(ctx, thing.lines[1], BIG_LINE));
      r = rect(base.x, base.y, Math.min(GRID.right - base.x, Math.max(base.width, Math.ceil(BUBBLE.textX + widest + BUBBLE.pad))), base.height);
      this.bubbleRects.set(fit, r);
    }
    return r;
  }

  // The bubble by the head of the hero: a next thing, with its picture. breath: 0..1 through one breath.
  drawBubble(ctx, now, thing, control, k, breath) {
    const a = clamp01(k);
    if (a <= 0) return;
    const tip = bubbleTip(this.layoutBox.bubble);
    const picture = { ...thing.picture, unlit: thing.kind === "ahead" };
    ctx.save();
    ctx.globalAlpha *= a;
    const grow = (k === 1 ? 1 : 0.8 + 0.2 * k) * (1 + (MOTION.breathScale - 1) * Math.sin(Math.PI * clamp01(breath)));
    if (grow !== 1) { // it grows out of its tail
      ctx.translate(tip.x, tip.y);
      ctx.scale(grow, grow);
      ctx.translate(-tip.x, -tip.y);
    }
    this.kitPress(ctx, control, (r, st) => {
      put(ctx, bubbleGlass(this.parts, this.px, r.width, r.height), r.x, r.y);
      this.highlight(ctx, r, st.pressed, LOBBY.radius.bubble);
      const pr = BUBBLE.picture.r - 1.5;
      const [px, py] = [r.x + BUBBLE.picture.x, r.y + BUBBLE.picture.y];
      fadeInStill(ctx, this.fades, `thing:${thing.id}`, now, () => this.shadeIn(ctx, picture, px, py, pr), () => {
        const made = this.waiting(`thing:${thing.id}`, () => bubblePicture(this.parts, this.px, picture, this.draw));
        put(ctx, made, px - pr, py - pr);
        return Boolean(made);
      });
      const o = { kind: "bubble", owner: r };
      this.kitLabel(ctx, thing.lines[0], r.x + BUBBLE.textX, r.y + BUBBLE.firstY, { ...o, color: COLORS.muted });
      this.kitLabel(ctx, thing.lines[1], r.x + BUBBLE.textX, r.y + BUBBLE.secondY, { ...o, ...BIG_LINE });
    });
    ctx.restore();
  }

  // PLAY: the next level and what it can give. k: its arrival (it pops from 0.9); shineT: 0..1 through one shine.
  drawPlay(ctx, k, shineT) {
    const a = clamp01(k);
    if (a <= 0) return;
    const p = this.progress;
    const play = this.byId.get("play");
    this.keyIds.add("play");
    ctx.save();
    ctx.globalAlpha *= a;
    if (k !== 1) {
      const r = play.touch;
      const s = 0.9 + 0.1 * k;
      ctx.translate(r.x + r.width / 2, r.y + r.height / 2);
      ctx.scale(s, s);
      ctx.translate(-r.x - r.width / 2, -r.y - r.height / 2);
    }
    this.kitPress(ctx, play, (r, st) => {
      put(ctx, keyBase(this.parts, this.px, r.width, r.height), r.x, r.y);
      ctx.save();
      ctx.translate(0, st.sink);
      put(ctx, keyFace(this.parts, this.px, r.width, r.height), r.x, r.y);
      shineBand(ctx, r, shineT);
      const face = rect(r.x, r.y, r.width, r.height - LOBBY.keyBase);
      this.highlight(ctx, face, st.pressed, LOBBY.radius.key);
      const cx = face.x + face.width / 2;
      const cy = face.y + face.height / 2;
      this.kitLabel(ctx, "PLAY", cx, cy + KEY.mainY, { size: TYPE.d1, role: "display", color: COLORS.accentInk, align: "center", kind: "primary", owner: r });
      const o = { align: "center", color: COLORS.accentInk, kind: "sub", owner: r };
      if (this.level) {
        // What the level gives at best: the level, three flames, and the champion of a chapter.
        const best = COINS.level + COINS.flame * 3 + (this.level.n % CHAPTER ? 0 : COINS.champion);
        const gold = coin(this.parts, this.px, KEY.coin, coinGlyph);
        this.kitLine(ctx, [
          { text: `LEVEL ${this.level.n}` },
          { text: "·" },
          { text: `UP TO +${best}` },
          { glyph: (g, gx, gy, gr) => put(g, gold, gx - gr, gy - gr), r: KEY.coin },
        ], cx, cy + KEY.subY, o);
      } else {
        // Until the tutorial is done (first duel, or REPLAY TUTORIAL), the next PLAY is the tutorial at ROOKIE.
        const rank = p.tutorialDone ? (BOT_RANKS[p.botRank] ?? BOT_RANKS[0]) : BOT_RANKS[0];
        this.kitLabel(ctx, `${rank} · FIRST TO 3`, cx, cy + KEY.subY, o);
      }
      ctx.restore();
    }, { key: true });
    ctx.restore();
  }

  // The brand moment of a cold start: two eyes open in the dark where the face of the hero will be, the wordmark
  // stands large under them, they blink once, and both leave when the lights are on and the hero is there.
  drawBrand(ctx, now, brand) {
    if (brand.done(now) && this.landed) return;
    const look = this.look;
    const gone = clamp01(brand.at("away", now));
    const word = brand.at("word", now);
    if (word > 0 && gone < 1) {
      const e = look.eyes;
      ctx.save();
      ctx.globalAlpha *= clamp01(word) * (1 - gone);
      ctx.translate(0, MOTION.risePx * (1 - word) + MOTION.risePx * gone);
      this.kitLabel(ctx, "BLIND DUEL", (e[0].x + e[1].x) / 2, BRAND_WORD_Y, { size: TYPE.d0, role: "display", align: "center", kind: "brand" });
      ctx.restore();
    }
    // The eyes stay until the rig comes: they are shut before it shows, and the hero drops in with its own.
    const here = this.landAtMs == null ? 0 : clamp01(1 + (now - this.landAtMs) / MOTION.tapInMs);
    const blink = brand.began("blink", now) ? brand.at("blink", now) : 1;
    brandEyes(ctx, look.eyes, look.tint, brand.at("eyes", now) * Math.abs(1 - 2 * blink) ** 0.5 * (1 - here), here < 1 ? 1 : 0);
  }
}
