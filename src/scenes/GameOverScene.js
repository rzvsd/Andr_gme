import { BOT_RANKS, dailyFor, dayKey, equip, itemKey, loadProgress, nextLevel, progressSaved, roadProgress, saveProgress, shareText } from "../config/progress.js";
import { useGift, wayTo } from "../config/gifts.js";
import { upgradeAfterLoss } from "../config/nextThing.js";
import { cardDef } from "../hero/lantern/cards.js";
import { wearsGlowUp } from "../hero/lantern/glowups.js";
import { cardPath, cardRect, cardRig, cardStills, drawCard, menuStills } from "../ui/lanternCard.js";
import { NOT_SENT, ScreenBase, glass, panel, rect } from "../ui/uiKit.js";
import { HERO_RIG_HEIGHT_UNITS, STILL_BOX, getHeroDef, lookOf } from "./versus/versusHeroLayer.js";
import { chevron } from "./WorkshopScene.js";
import { RESULT_INPUT_GUARD_SECONDS } from "../config/constants.js";
import * as haptics from "../platform/haptics.js";
import { itemName, KIND_NAMES } from "../ui/itemNames.js";
import * as WORDS from "../ui/words.js";
import { EVENT_DUELS, eventNext, eventOf, eventWon, weekKey } from "../config/weeklyEvent.js";
import { shareText as shareCard } from "../platform/share.js";
import { challengeLink, challengePage, challengeText, compareToChallenge, verdict, withArm, withRelics, withDailyLink, withUpgrades } from "../config/challenge.js";
import { levelFor, levelTitle, nextMatch, playPayload, playStarts } from "../config/levels.js";
import { seeLeaves } from "../config/marks.js";
import { flames } from "../ui/levelGlyphs.js";
import { VisitClock, railPicture } from "../ui/lobbyParts.js";
import { put, vertical } from "../ui/sprites.js";
import { POD_COLORS } from "../ui/hallWorld.js";
import { nextHalo, roundLight } from "../ui/roadWorld.js";
import { robotHead } from "../ui/robotRanks.js";
import { powerOf } from "../config/powers.js";
import { powerGlyph } from "../ui/powerGlyphs.js";
import {
  FLOAT, PANEL_INSET, POP_MS, REST_MS, ROWS_MAX, WORDS_MS, drawSparks, giftBall, giftKey, giftRing, giftsOf, gotRows, nextPrize, panelGlass, raysOf, slotAt, slotStart, slotsMs, slotsOf,
  softLight, standOf, wrapMoment, wrappedBall,
} from "../ui/resultParts.js";
import { Capacitor } from "@capacitor/core";
import { CARD_COLORS, COLORS, EASE, HIT, LOBBY, MOTION, ROAD_LOOK, SPACE, STAR_R, TYPE } from "../theme/tokens.js";
import { heroTint } from "../hero/championPowers.js";
import { LIGHTS_OUT } from "../config/edition.js";
import { formLook } from "../hero/dots/lightsout/index.js";
import { afterWinLine } from "../ui/storyWords.js";
import { glimGone, glimOnResult, glimLook, glimStage } from "../story/glim.js";
import { drawGlim, drawGlimSays, glimFloat } from "../ui/glim.js";
import { GLIM_TIME } from "../theme/storyTokens.js";

// Result, the page of the rewards: who won, what the match gave (YOU GOT), and the gift. A new hero steps out of its
// card to the player's fighter; it is the "guest" below (DDC 7.8). Any other gift comes wrapped, lands on its pad and
// pops open; the rest of the gifts and the new cards stand under the fighter. A match without a gift shows the nearest
// prize and how far it is, as the bubble of Home. Every gift opens the page where it is used; a map is played on at once.
// REMATCH is the main key; on the level ladder it is NEXT LEVEL (won) or TRY AGAIN (lost), after a friend's challenge
// CHALLENGE (beaten: it goes back) or TRY AGAIN, after a Daily SHARE (won) or PLAY (lost). It works from the first frame
// after the input guard, and every other key and gift from the frame it is lit.
// The parts and their paint: ui/resultParts.js.

// ---------- where things stand (design px) ----------
const FEET_Y = 292;
const STAGE = Object.freeze({ y: FEET_Y, right: 288 }); // the ledge
const ALONE = Object.freeze({ x: 160, rig: 196, top: 14 }); // top: no look and no jump reaches higher
const PAIR = Object.freeze({ x: 92, guestX: 206, rig: 128, top: 84 }); // the player's fighter and the guest, under the key over them
const LIGHT_Y = 176; // the big light of the world stands behind the fighters
// Before it shows, the guest stands out of the view, in the pose of its picture: its rig is made then, not in the moment.
const WAITING = Object.freeze({ x: -400, feetY: FEET_Y, dim: 1, win: "still" });
const LOSS_DIM = 0.72; // the creatures on the stage after a lost match
const JUMP = 0.62; // a win goes this high (hero/dots/motion.js), in units of the body
const CARD_W = 225; // the smallest card whose detail side holds every text
const HEAD = Object.freeze({ x: 296, width: 304, lineY: 23, titleY: 66, scoreY: 108 });
const ANSWER = Object.freeze({ titleY: 42, y: 90, scoreY: 123, room: 18 }); // the head after a friend's challenge: the answer has a line of its own, and the panel under it stands lower by room
const CLUE_Y = 86; // LIGHTS OUT!: the clue under the title, in place of the small line over it
const LIGHTS = Object.freeze({ gap: 18, pitch: 24, r: 9, flame: 7 }); // the lights of the rounds beside the score
const GOT = Object.freeze({ y: 128, headY: 21, first: 34, bare: 10, tight: 24, foot: 42, pitch: 40, room: 186, ball: 15, key: 8, strip: 32, in: 8 }); // the panel; first: over the rows, with the head YOU GOT, bare: without it, tight: a row lower than this has no room for the head; foot: the stars and their bar; key: how much more a row takes that is a key; strip, in: its glass, and how far it stands in
const PRIZE = Object.freeze({ x: 726, y: 131, r: 54, kindY: 41, nameY: 242, lineY: 270, key: rect(640, 266, 172, 48) }); // the ball of the gift, or of the next one
const SLOT = Object.freeze({ y: 304, height: 80, wide: 108, small: 74, gap: 8, r: 21, ballY: 24, kindY: 56, nameY: 71 });
const RIGHT = rect(612, 322, 228, 62); // the small keys beside the main key
const SENT = Object.freeze({ share: NOT_SENT, challenge: NOT_SENT }); // the longest word that a key says after a tap (copiedLabel)
// The picture of the big card stays under the light of the primary key (DDC 7.8); its text does not dim. A new hero comes
// alive where its picture stood, so that one has the full light.
const PICTURE_ALPHA = 0.92;

const stageMiddle = (guest) => (guest ? (PAIR.x + PAIR.guestX) / 2 : ALONE.x);
const GLIM_RESULT = Object.freeze({ x: 34, y: 40, width: 222 });
const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
const clamp01 = (k) => Math.min(1, Math.max(0, k));

// The rects of the page. card: the large place holds a card (a guest always comes out of one). side: there is a key
// beside HOME; with a guest that place is for PLAY AS <HERO> and the other key goes to the free top left. Two keys beside
// each other share their room by their words when they are drawn (drawPair). slots: how many places stand under the fighter.
export function buildResultLayout({ card = false, guest = false, side = false, slots = 0 } = {}) {
  const w = slots > 2 ? SLOT.small : SLOT.wide;
  const left = Math.max(48, stageMiddle(guest) - (slots * w + (slots - 1) * SLOT.gap) / 2);
  const half = (RIGHT.width - SPACE.s2) / 2;
  return {
    primary: rect(HEAD.x, 322, HEAD.width, 62),
    home: guest || side ? rect(RIGHT.x + half + SPACE.s2, RIGHT.y, half, RIGHT.height) : RIGHT,
    as: guest ? rect(RIGHT.x, RIGHT.y, half, RIGHT.height) : null,
    side: !side ? null : guest ? rect(48, 20, 184, 56) : rect(RIGHT.x, RIGHT.y, half, RIGHT.height),
    prize: card ? cardRect(615, 14, CARD_W) : rect(RIGHT.x, 28, RIGHT.width, 286),
    slots: Array.from({ length: slots }, (_, i) => rect(left + i * (w + SLOT.gap), SLOT.y, w, SLOT.height)),
  };
}
// The panel YOU GOT is as tall as its rows. answer: it stands under the answer to a friend's challenge. key: its last row
// is a key (BIGGER TOY). { rect, pitch: from row to row, mid(i): the middle of a row, head: there is room for the
// words YOU GOT, foot: the middle of its last line, and key: { touch, visual }, or null }.
export function gotPanel(rows, { answer = false, key = false } = {}) {
  const down = answer ? ANSWER.room : 0;
  const more = key ? GOT.key : 0;
  const pitchUnder = (first) => Math.min(GOT.pitch, (GOT.room - down - first - GOT.foot - more) / rows);
  const head = pitchUnder(GOT.first) >= GOT.tight; // many rows need its place, and they say it themselves
  const first = head ? GOT.first : GOT.bare;
  const pitch = pitchUnder(first);
  const box = rect(HEAD.x, GOT.y + down, HEAD.width, first + rows * pitch + more + GOT.foot);
  const mid = (i) => box.y + first + (i + 0.5) * pitch + (i === rows - 1 ? more / 2 : 0);
  const y = mid(rows - 1);
  const strip = Math.min(GOT.strip, pitch + more - 2);
  return {
    rect: box, pitch, mid, head, foot: box.y + box.height - GOT.foot / 2,
    key: !key ? null : {
      touch: rect(box.x, Math.min(y - HIT.touch / 2, box.y + box.height - HIT.touch), box.width, HIT.touch),
      visual: rect(box.x + GOT.in, y - strip / 2, box.width - GOT.in * 2, strip),
    },
  };
}

const levelLine = (n) => WORDS.RESULT.level(n, levelTitle(levelFor(n)));

// ---------- the show ----------
// All times are ms after the first frame of the page. First the page itself comes in: title, lights, panel, rows, count.
// The show of the large place starts when the input guard ends, so the pictures are made ahead and the primary key works
// from its first frame. A tap ends all of it at its end state; with REDUCE FLASHING it is there at once, with one fade.
export const SHOW_START_MS = RESULT_INPUT_GUARD_SECONDS * 1000;
export const SKIP_GUARD_SECONDS = 0.3; // after a tap ends the show, the next tap on a gift waits this long
const ENTER = Object.freeze({ lights: MOTION.fadeMs, panel: MOTION.fadeMs, rows: MOTION.baseMs, count: MOTION.slowMs, next: MOTION.revealMs });
const ENTERED_MS = MOTION.slowMs * 3;

// The card moment, ms from its start (DDC 7.8): slide in 250, light up 300, turn 300, settle 150; then a creature steps
// out for 500 and starts its win, which has the rest of the 1,000.
const SLIDE_MS = 250;
export const STEP_MS = 500;
const CREATURE_MS = 1000;
const LIGHT_AT = SLIDE_MS;
const TURN_AT = LIGHT_AT + MOTION.revealMs;
const SETTLE_AT = TURN_AT + MOTION.revealMs;
const SHOWN_AT = SETTLE_AT + MOTION.fadeMs;
export const cardTimes = (creature) => ({ shown: SHOWN_AT, end: creature ? SHOWN_AT + CREATURE_MS : SHOWN_AT });
// slide: 1 is off the screen. light, turn: 0 to 1. lift: 1 is a little larger. step: the guest goes out of the card (0 to
// 0.5) and onto the stage (0.5 to 1).
export function cardMoment(ms) {
  const at = (from, length) => clamp01((ms - from) / length);
  const turn = at(TURN_AT, MOTION.revealMs);
  return {
    slide: 1 - EASE.outQuad(at(0, SLIDE_MS)), light: at(LIGHT_AT, MOTION.revealMs), turn,
    lift: turn * (1 - EASE.outQuad(at(SETTLE_AT, MOTION.fadeMs))), step: at(SHOWN_AT, STEP_MS),
  };
}

// What a new hero leaves in the window of its card, from the line it stood on up: the sign, the two words, and the dark
// behind them.
export const POWER = Object.freeze({ disc: 33, sign: 98, word: 37, name: 13, fade: 90, dark: 0.8 });
const signY = (floor) => floor - POWER.sign;

// Scales what follows round x, y.
function about(ctx, x, y, kx, ky = kx) {
  ctx.translate(x, y);
  ctx.scale(kx, ky);
  ctx.translate(-x, -y);
}

export class GameOverScene extends ScreenBase {
  sceneName = "game_over";

  constructor() {
    super();
    this.parts = new Map(); // sprites of this result
    // Tab and the arrows move the kit focus; Enter and Space press the focused control (the main action when
    // nothing has focus); Escape goes to Home.
    this.onKeyDown = (event) => {
      // A key still held from the match repeats; only a fresh press counts.
      if (event.repeat || this.t < RESULT_INPUT_GUARD_SECONDS) return;
      if (event.code === "Tab" || event.code.startsWith("Arrow")) {
        const back = (event.code === "Tab" && event.shiftKey) || event.code === "ArrowLeft" || event.code === "ArrowUp";
        this.endShow();
        this.moveFocus(back ? -1 : 1);
        event.preventDefault?.();
      } else if (event.code === "Enter" || event.code === "Space") {
        this.focusId ??= this.controls[0].id;
        this.pressFocused(this.game);
        event.preventDefault?.();
      } else if (event.code === "Escape") {
        this.go(this.game, "menu");
      }
    };
  }

  onResize(width, height, game) {
    const was = this.cacheFor;
    super.onResize(width, height, game);
    if (this.cacheFor !== was) this.parts.clear();
  }

  onEnter(game, transition) {
    this.enterBase(game, transition);
    const payload = transition?.payload ?? transition ?? {};
    this.result = payload;
    this.summary = payload.progress ?? null;
    this.progress = loadProgress();
    this.parts.clear();
    // A Daily finished after midnight counts as a normal match (recordMatch): then Result is a normal Result.
    this.daily = Boolean(payload.daily) && this.summary?.dailyCounted !== false;
    this.dailyLate = Boolean(payload.daily) && !this.daily; // the head says why it is not the Daily any more
    this.won = Boolean(this.summary?.won ?? payload.versus?.winnerIndex === 0);
    this.ladder = this.summary?.level ?? null; // a match on the level ladder: recordMatch says what it changed there
    this.event = this.summary?.event ? { ...payload.event, ...this.summary.event } : null; // a duel of the weekly event
    this.eventNow = eventOf(this.progress, weekKey(dayKey())); // how it stands now: over midnight on Sunday a new one
    this.visit = {}; // a share that resolves after the player left this Result must not mark the next one
    // seen: back from the Star Book, so the screen opens as it ended. No finger is on SHOOT then.
    this.seen = Boolean(payload.seen);
    this.t = this.seen ? RESULT_INPUT_GUARD_SECONDS : 0; // dt clock, for the guards
    this.clock = new VisitClock(); // of the show, read in render
    this.done = this.seen;
    this.skippedAt = -Infinity; // when a tap ended the show
    // Every match gives a star or more, so a save with another count did not take this match. Then nothing is new.
    this.kept = !this.summary || this.progress.stars === this.summary.starsTo;
    this.notSaved = !this.kept;
    const gained = (this.kept && this.summary) || { unlocked: [], cards: [] };
    const cards = (gained.cards ?? []).map(cardDef).filter((c) => c?.ready);
    this.guest = cards.find((c) => c.kind === "creature")?.creature ?? null;
    const told = this.kept ? this.summary?.story : null; // LIGHTS OUT!: what the win did for the story (story/storyRules.js)
    const gifts = giftsOf([...gained.unlocked, ...(told?.formReady ? [{ kind: "form", id: formLook(told.formReady, 4) }] : []), ...(told?.relic ? [{ kind: "relic", id: told.relic }] : [])], this.guest);
    // The large place: the card of a new hero, else the first gift, else a new card, else the next gift.
    this.card = cards.find((c) => c.creature === this.guest && c.kind === "creature") ?? (gifts.length ? null : cards[0] ?? null);
    this.gift = this.card ? null : gifts[0] ?? null;
    this.cardState = this.progress; // the card keeps the look of this match
    this.slots = slotsOf(this.gift ? gifts.slice(1) : gifts, cards.filter((c) => c !== this.card));
    const theirs = payload.challenge; // the duel of a friend: how this one compares
    const score = [payload.stats?.p1Kills ?? 0, payload.stats?.p2Kills ?? 0];
    this.answer = theirs?.score ? verdict(theirs, ...score) : null;
    this.beaten = Boolean(this.answer) && compareToChallenge(theirs, ...score) > 0;
    // LIGHTS OUT!: the clue of a won level of the story has the line of the answer to a friend.
    this.clue = LIGHTS_OUT && !this.answer && this.won && this.ladder ? afterWinLine(this.ladder.n) : "";
    // A lost match that was nearly won says so in the same place.
    const near = !this.won && !this.answer ? payload.near ?? null : null;
    if (near) this.clue = WORDS.RESULT.near(near);
    // Glim cheers a won level of the story, comforts after a lost one, and has his quiet moments at 5, 10, 15, 20.
    this.glim = LIGHTS_OUT && !this.answer && this.ladder?.n && !glimGone(this.progress) ? glimOnResult({ n: this.ladder.n, won: this.won, near: Boolean(near) }) : null;
    const second = Boolean(this.answer || this.clue); // the head has this second line
    this.rows = this.summary ? gotRows(this.summary, { kept: this.kept, ranked: !this.ladder && !this.daily && !this.event && !theirs, max: second ? ROWS_MAX - 1 : ROWS_MAX }) : [];
    this.panel = gotPanel(this.rows.length, { answer: second, key: Boolean(this.rows.at(-1)?.grows) });
    this.planShow();
    this.playerLook = payload.playerLook ?? lookOf(this.progress);
    const looks = this.guest ? [this.playerLook, lookOf(this.progress, this.guest)] : [this.playerLook];
    const place = this.guest ? PAIR : ALONE;
    this.rig = Math.min(place.rig, ...looks.map(getHeroDef).map(({ top, member }) => ((FEET_Y - place.top) * HERO_RIG_HEIGHT_UNITS) / (top + JUMP * member.size)));
    // The match just played as a challenge for a friend: its setup and this score. Not the Daily (SHARE carries its
    // link) nor a duel of the event, whose twist is no part of a link, and only when there is a page for the link to open.
    this.challengeOut = this.daily || this.event ? null : this.outgoingChallenge(payload);
    this.challengePage = challengePage({ native: Capacitor.isNativePlatform() });
    this.setKeys(Boolean(this.challengeOut && this.challengePage));
    if (this.won && !this.seen) haptics.win();
    if (this.reduceFlashing && !this.seen && (this.gift || this.guest)) this.sound("power_ready"); // the gift is there at once
    globalThis.window?.addEventListener("keydown", this.onKeyDown);
  }

  // When the parts of the show come, and its sounds: [ms, name].
  planShow() {
    const { shown, end } = cardTimes(this.guest);
    const [opened, over] = this.card ? [shown + (this.guest ? STEP_MS : 0), end] : this.gift ? [WORDS_MS, REST_MS] : [0, 0];
    this.slotsAtMs = SHOW_START_MS + opened; // the smaller gifts open
    this.endMs = Math.max(ENTERED_MS, SHOW_START_MS + over, this.slotsAtMs + slotsMs(this.slots.length));
    this.cues = [
      ...(this.guest ? [[SHOW_START_MS + shown + STEP_MS / 2, "power_ready"]] : []),
      ...(this.gift ? [[SHOW_START_MS + MOTION.dropMs, "voice_puff"], [SHOW_START_MS + POP_MS, "pop"], [SHOW_START_MS + POP_MS, "power_ready"]] : []),
      ...this.slots.map((_, i) => [this.slotsAtMs + slotStart(i), "voice_pop"]),
    ];
    // The pictures of the big card, made one a frame before its moment.
    this.warm = !this.card || this.quiet ? [] : [{ lit: false }, {}, { turn: 1 }];
  }

  // No show at all: the page stands there as it ends.
  get quiet() {
    return this.seen || this.reduceFlashing;
  }

  get running() {
    return !this.done && !this.reduceFlashing && this.clock.ms < this.endMs;
  }

  // The time every part of the page reads: past the end of the show once it is over.
  get at() {
    return this.running ? this.clock.ms : Infinity;
  }

  // How far a part that starts at `from` has come, 0 to 1.
  part(from, ms = MOTION.baseMs, ease = EASE.outQuad) {
    return ease(clamp01((this.at - from) / ms));
  }

  // pressed: the finger that ends it lies on a key or a gift that is lit, which takes the tap.
  endShow(pressed = false) {
    if (!this.running) return;
    this.done = true;
    if (!pressed) this.skippedAt = this.t;
  }

  setKeys(challenge) {
    const { daily, won, guest } = this;
    const share = { id: "share", haptic: "none", onPress: () => this.share() }; // starts no match
    const level = { id: "play", haptic: "medium", onPress: (g) => this.playLevel(g) };
    const rematch = { id: "rematch", haptic: "medium", onPress: (g) => this.rematch(g) };
    const send = challenge ? { id: "challenge", haptic: "none", onPress: () => this.sendChallenge() } : null;
    const back = this.beaten ? send : null; // a friend's challenge that is beaten goes back to the friend
    // LIGHTS OUT!: after a lost level the key beside TRY AGAIN shows the way to a stronger hero, when the coins can pay a step.
    this.stronger = LIGHTS_OUT && this.ladder && !won && !this.result?.challenge ? upgradeAfterLoss(this.progress) : null;
    const help = this.stronger ? { id: "upgrade", sound: "pod_open", onPress: (g) => this.go(g, this.stronger.target.scene, this.stronger.target.payload) } : null;
    const main = daily ? (won ? share : level) : this.eventOver ? level : back ?? rematch;
    // The key beside HOME. After a won Daily PLAY AS <HERO> starts the next level too, so PLAY makes room for it.
    const side = daily ? (won ? (guest ? null : level) : share) : back ? rematch : help ?? send;
    this.box = buildResultLayout({ card: Boolean(this.card), guest: Boolean(guest), side: Boolean(side), slots: this.slots.length });
    const { box } = this;
    const scene = this;
    // A gift works from the moment it is lit (from: ms). After a tap that ended the show before, it waits a moment more: a
    // fast double tap opens nothing.
    const early = (from) => scene.at < from || scene.t - scene.skippedAt < SKIP_GUARD_SECONDS;
    const opens = (id, touch, onPress, from = this.slotsAtMs, can = () => true) => ({ id, touch, sound: "pod_open", onPress, get disabled() { return early(from) || !can(); } });
    const large = this.card ? opens("prize", box.prize, (g) => this.openBook(g, this.card), this.slotsAtMs, () => scene.hasBook()) : opens("prize", box.prize, (g) => this.pressPrize(g));
    if (this.gift?.kind === "map") Object.assign(large, { sound: "confirm", haptic: "medium" }); // it starts a match
    const { key } = this.panel;
    this.controls = [
      { ...main, touch: box.primary, kind: "primary" },
      ...(side ? [{ ...side, touch: box.side }] : []),
      ...(guest ? [{ id: "as", touch: box.as, haptic: "medium", onPress: (g) => this.playAs(g), get disabled() { return early(scene.slotsAtMs); } }] : []), // from the moment the hero stands there
      // After a level this key goes to the level map, where the hero walks on; after a duel of the event to its island.
      { id: "menu", touch: box.home, onPress: (g) => (this.ladder && this.go(g, "levels")) || (this.event && this.go(g, "event")) || this.go(g, "menu") },
      large,
      ...this.slots.map((slot, i) => opens(`slot:${i}`, box.slots[i], (g) => this.openSlot(g, slot), this.slotsAtMs + slotStart(i))),
      ...(key ? [{ id: "toys", ...key, radius: key.visual.height / 2, sound: "pod_open", onPress: (g) => this.go(g, "workshop", { tab: "thing" }) }] : []),
    ];
    this.byId = new Map(this.controls.map((c) => [c.id, c]));
  }

  onExit() {
    globalThis.window?.removeEventListener("keydown", this.onKeyDown);
    cardStills.again();
    menuStills.again();
    this.exitBase();
  }

  // Android Back waits out the same input guard as Escape and taps.
  onBack() {
    return this.t < RESULT_INPUT_GUARD_SECONDS;
  }

  // Any tap ends the show. A key or a gift under the finger still takes it when it is lit already.
  handlePointerDown(pointer, game) {
    if (this.t < RESULT_INPUT_GUARD_SECONDS) return true;
    const held = super.handlePointerDown(pointer, game);
    this.endShow(this.kitPressed.has(pointer.id));
    return held;
  }

  // ---------- where the keys lead ----------
  rematch(game) {
    // After a friend's challenge, TRY AGAIN plays the same challenge.
    if (this.result?.challenge) {
      this.go(game, "versus", { challenge: this.result.challenge, again: !this.won || undefined });
      return;
    }
    if (this.event) {
      if (weekKey(dayKey()) === this.eventNow.week) this.go(game, "versus", { event: { duel: this.duelAfter() }, again: !this.won || undefined });
      else this.go(game, "event"); // a new one came while this page was open: its island first
      return;
    }
    if (this.ladder) {
      this.go(game, "versus", { level: this.levelAfter(), again: !this.won || undefined });
      return;
    }
    const p = loadProgress();
    this.go(game, "versus", { daily: false, map: p.equipped.map, botRank: p.botRank });
  }

  // The event is won: on with the levels.
  get eventOver() {
    return Boolean(this.event) && eventWon(this.eventNow);
  }

  // In the event: the duel that comes next, after a loss the one just played.
  duelAfter() {
    const next = eventNext(this.eventNow);
    return this.won ? next : Math.min(this.event.duel, next);
  }

  // On the ladder: the level the main button starts, never one past the next level of the save. A phone that saves
  // nothing goes on from the level just played.
  levelAfter() {
    const after = this.won ? this.ladder.n + 1 : this.ladder.n;
    return this.kept ? Math.min(after, nextLevel(this.progress)) : after;
  }

  // The next level, as PLAY on every page.
  playLevel(game) {
    this.go(game, "versus", nextMatch());
  }

  // The new hero is the one in use from now on, it is new no more, and the next match starts with it.
  playAs(game) {
    const id = this.guest;
    const p = loadProgress();
    saveProgress(seeLeaves(equip(p, "hero", id), [itemKey("hero", id)]));
    this.progress = loadProgress();
    this.notSaved = this.progress.equipped.hero !== id;
    if (this.notSaved) return;
    if (this.daily || this.eventOver) this.playLevel(game);
    else this.rematch(game);
  }

  // The large place: the gift is put to use and its page opens there, or the match on the new map; the nearest prize leads
  // to its place. When storage refuses the gift the first tap only says so, as in the hall; the next one opens the page.
  pressPrize(game) {
    const { gift } = this;
    if (!gift) {
      const { scene, payload } = nextPrize(this.progress).way;
      this.go(game, scene, payload);
      return;
    }
    const p = saveProgress(seeLeaves(useGift(loadProgress(), gift), [itemKey(gift.kind, gift.id)])); // not read again: the phone may refuse it
    const told = this.notSaved;
    this.notSaved = !progressSaved();
    if (gift.kind === "map") this.go(game, "versus", playPayload(p));
    else if (told || !this.notSaved) this.openGift(game, gift);
  }

  openGift(game, gift) {
    const { scene, payload } = wayTo(gift);
    this.go(game, scene, payload);
  }

  openSlot(game, { gift, cards, first }) {
    if (first) this.openSlot(game, first);
    else if (gift) this.openGift(game, gift);
    else this.openBook(game, cards[0]);
  }

  hasBook() {
    return Boolean(this.game?.scenes?.has?.("book"));
  }

  // The Star Book at a card. BACK there comes here again, to this result as it ended.
  openBook(game, card) {
    this.go(game, "book", { card: card.id, back: { scene: "game_over", payload: { ...this.result, seen: true } } });
  }

  // The duel of this Result with this score. Null when the match did not finish as first to 3.
  outgoingChallenge(payload) {
    const score = [Number(payload.stats?.p1Kills) || 0, Number(payload.stats?.p2Kills) || 0];
    const rounds = Array.isArray(payload.rounds) ? payload.rounds.map(Boolean) : [];
    if (!payload.map || !payload.botKey || !Number.isFinite(payload.botRank) || rounds.length !== score[0] + score[1] || Math.max(...score) !== 3) return null;
    const duel = { map: payload.map, botHero: String(payload.botKey).split("~")[0], botRank: payload.botRank, twist: payload.twist ?? null, score, rounds, ...withUpgrades(payload.upgrades), ...withArm(payload.arm), ...withRelics(payload.relics) };
    return payload.level ? { ...duel, level: payload.level.n, ease: payload.level.ease, short: Boolean(payload.level.short), ...(payload.level.links ? { links: payload.level.links } : {}), botHeroes: payload.botKeys } : duel;
  }

  async sendChallenge() {
    const visit = this.visit;
    const c = this.challengeOut;
    const link = challengeLink(c, this.challengePage);
    if (!link) return;
    const result = await shareCard(challengeText(c, link), visit);
    if (visit === this.visit && this.game) this.markShared("challenge", result);
  }

  async share() {
    const visit = this.visit;
    const s = this.summary;
    const p = s?.dailyResult ? { daily: s.dailyResult } : loadProgress();
    const daily = dailyFor(s?.dailyResult ? s.dailyDay : p.daily.day ?? dayKey());
    // The card carries the Daily as a challenge, so a friend can play the same duel on any day.
    const text = withDailyLink(shareText(p, daily), daily, p.daily, this.challengePage);
    if (!text) return; // nothing to share: never an empty text, never COPIED
    const result = await shareCard(text, visit);
    if (visit === this.visit && this.game) this.markShared("share", result);
  }

  update(dt) {
    this.tickPress(dt);
    this.t += Math.max(0, Number(dt) || 0);
  }

  // ---------- drawing ----------
  render(ctx, _alpha, game) {
    const now = nowMs();
    this.clock.tick(now);
    this.ms = this.quiet ? 0 : now; // the clock of what lives at rest
    this.px = this.transform.scale * (Number(game?.dpr) || 1);
    this.stillsMade = cardStills.made + menuStills.made;
    if (!this.done && !this.reduceFlashing) this.playCues();
    this.done ||= this.clock.ms >= this.endMs;
    this.beginScreen(ctx, { map: this.result?.map, stage: STAGE, light: { x: stageMiddle(this.guest), y: LIGHT_Y }, veil: this.won ? 0.15 : 0.34 });
    // With REDUCE FLASHING what the match gave fades in, where it ends.
    this.fade = this.reduceFlashing && !this.seen ? clamp01(this.clock.ms / MOTION.fadeMs) : 1;
    this.drawAura(ctx, this.playerLook, this.guest ? PAIR.x : ALONE.x, 1);
    if (this.guest) this.drawAura(ctx, this.guest, PAIR.guestX, this.fade * this.part(this.slotsAtMs - STEP_MS / 2));
    const guest = this.card ? this.drawCardMoment(ctx) : null;
    this.drawHead(ctx);
    if (this.glim) this.drawGlim(ctx, now);
    if (this.rows.length) this.drawGot(ctx);
    if (!this.card) this.kitPress(ctx, this.byId.get("prize"), (_r, st) => (this.gift ? this.drawGift(ctx, st) : this.drawNext(ctx)));
    this.slots.forEach((slot, i) => this.drawSlot(ctx, slot, i));
    this.drawKeys(ctx);
    this.drawHeroes(ctx, game, guest);
    this.endBox(ctx);
  }

  // Glim at the top left, over the hero's head, his line beside him (LIGHTS OUT!).
  drawGlim(ctx, now) {
    const t = this.clock.ms;
    const at = glimFloat(GLIM_RESULT.x, GLIM_RESULT.y, this.quiet ? 0 : t, this.glim.mood);
    drawGlim(ctx, at.x, at.y, { mood: this.glim.mood, t: this.quiet ? 0 : now, stage: glimStage(this.progress), look: glimLook(this.progress), reduce: this.quiet });
    drawGlimSays(this, ctx, GLIM_RESULT.x + 18, GLIM_RESULT.y, this.glim.line, { width: GLIM_RESULT.width, alpha: this.reduceFlashing ? 1 : clamp01((t - GLIM_TIME.resultAfterMs) / GLIM_TIME.inMs) });
  }

  playCues() {
    while (this.cues.length && this.clock.ms >= this.cues[0][0]) this.sound(this.cues.shift()[1]);
  }

  // At most one new still a frame: a still stops the picture for a moment.
  ready = () => cardStills.made + menuStills.made === this.stillsMade;

  // Text that is made smaller where it is wider than `width`, down to TYPE.t2.
  fitLabel(ctx, text, x, y, width, { size, ...opts }) {
    const wide = this.measureLabel(ctx, text, { size, role: opts.role });
    const small = Math.max(TYPE.t2, (size * width * 0.98) / wide); // a little under it: a size is rounded to whole px
    return this.kitLabel(ctx, text, x, y, { ...opts, size: wide > width ? small : size, fit: width });
  }

  headLine() {
    const { result, daily, dailyLate, ladder } = this;
    if (dailyLate) return WORDS.RESULT.dailyOver;
    const map = result?.map ? itemName("map", result.map) : "";
    // The number of the Daily is the day it counted on (from recordMatch), not today after midnight.
    if (daily) return WORDS.RESULT.daily(dailyFor(this.summary?.dailyDay ?? this.progress.daily.day ?? dayKey()).number, map);
    if (ladder) return levelLine(ladder.n);
    if (this.event) return WORDS.RESULT.event(this.event.duel, EVENT_DUELS, this.event.label);
    return [map, WORDS.RESULT.vs(BOT_RANKS[result?.botRank])].filter(Boolean).join(" · ");
  }

  // Who won, the score, a light for every round and the flames of a level. After a friend's challenge the answer to it
  // stands under the title, in the place of the small line over it, and the score of the friend beside the player's.
  drawHead(ctx) {
    const { won, result, parts, px, answer, clue } = this;
    const { x, width, lineY } = HEAD;
    const { titleY, scoreY } = answer || clue ? ANSWER : HEAD;
    const title = WORDS.RESULT.title(won, result?.botKeys?.length);
    ctx.save();
    ctx.globalAlpha *= this.part(0, MOTION.fadeMs);
    if (!answer && !clue) this.kitLabel(ctx, this.headLine(), x, lineY, { color: COLORS.mutedOn });
    about(ctx, x, titleY, 0.7 + 0.3 * this.part(0, MOTION.revealMs, EASE.settle));
    this.fitLabel(ctx, title, x, titleY, width, { size: TYPE.d0, role: "display", color: won ? COLORS.p1 : COLORS.p2 });
    ctx.restore();
    if (clue) {
      ctx.save();
      ctx.globalAlpha *= this.part(ENTER.panel);
      this.fitLabel(ctx, clue, x, CLUE_Y, width, { size: TYPE.t1, role: "body", color: COLORS.accent });
      ctx.restore();
    }
    const theirs = result?.stats?.p2Kills ?? 0;
    let at = x + this.kitLabel(ctx, `${result?.stats?.p1Kills ?? 0} \u2013 ${theirs}`, x, scoreY, { size: TYPE.d2, role: "display" }) + LIGHTS.gap + LIGHTS.r;
    const pop = (i, paint) => {
      const k = this.part(ENTER.lights + i * MOTION.staggerMs * 2, MOTION.popMs, EASE.settle);
      if (k <= 0) return;
      ctx.save();
      about(ctx, at, scoreY, k);
      paint();
      ctx.restore();
    };
    if (answer) {
      const k = this.part(ENTER.lights, MOTION.revealMs, EASE.settle);
      ctx.save();
      ctx.globalAlpha *= clamp01(k);
      about(ctx, x, ANSWER.y, 0.7 + 0.3 * k);
      this.fitLabel(ctx, answer, x, ANSWER.y, width, { size: TYPE.d1, role: "display", color: COLORS.coin });
      ctx.restore();
    }
    const rounds = Array.isArray(result?.rounds) ? result.rounds : [];
    rounds.forEach((mine, i) => {
      pop(i, () => put(ctx, roundLight(parts, px, Boolean(mine)), at - LIGHTS.r, scoreY - LIGHTS.r));
      at += LIGHTS.pitch;
    });
    at += LIGHTS.gap;
    if (this.ladder && won) pop(rounds.length, () => flames(ctx, at, scoreY, 3 - theirs, CARD_COLORS.edge, COLORS.dim, LIGHTS.flame));
    if (!answer) return;
    this.kitLabel(ctx, WORDS.RESULT.friendScore(result.challenge.score), x + width, scoreY, { color: COLORS.mutedOn, align: "right", fit: x + width - at });
  }

  // YOU GOT: a row for everything the match gave, and under a line the stars there are now with the road to the next gift.
  drawGot(ctx) {
    const { rows, parts, px } = this;
    const { rect: box, mid, head, foot } = this.panel;
    const [left, right] = [box.x + PANEL_INSET, box.x + box.width - PANEL_INSET];
    const come = this.part(ENTER.panel);
    ctx.save();
    ctx.globalAlpha *= come;
    ctx.translate(0, MOTION.risePx * (1 - come));
    put(ctx, panelGlass(parts, px, box.width, box.height, [box.height - GOT.foot]), box.x, box.y);
    if (head) this.kitLabel(ctx, WORDS.RESULT.got, left, box.y + GOT.headY, { color: COLORS.mutedOn, owner: box });
    rows.forEach((row, i) => {
      ctx.save();
      ctx.globalAlpha *= this.part(ENTER.rows + i * MOTION.staggerMs * 2);
      const paint = () => this.drawRow(ctx, row, left, right, mid(i), box);
      if (row.grows) this.drawToyKey(ctx, paint);
      else paint();
      ctx.restore();
    });
    this.drawTotal(ctx, left, right, foot, box);
    ctx.restore();
  }

  drawRow(ctx, { label, stars, coins, grows, rank }, left, right, y, owner) {
    const big = { size: TYPE.t1 };
    const what = stars ? [{ text: `+${stars}`, ...big, color: COLORS.accent }, { glyph: "star", r: STAR_R.count, color: COLORS.accent }]
      : coins ? [{ text: `+${coins}`, ...big, color: COLORS.coin }, { glyph: "coin", r: STAR_R.count }]
        : grows ? [{ text: `+${grows}`, ...big }, { glyph: (_g, x, at) => chevron(ctx, x, at, 1), r: STAR_R.count }]
          : [{ text: BOT_RANKS[rank] }, { glyph: (_g, x, at, r) => this.putMiddle(ctx, robotHead(this.parts, this.px, rank, r), x, at), r: STAR_R.count }];
    const w = this.kitLine(ctx, what, right, y, { align: "right", owner });
    this.fitLabel(ctx, label, left, y, right - left - w - SPACE.s3, { size: TYPE.t1, owner });
  }

  // The row that leads to the toys: a strip of glass under it.
  drawToyKey(ctx, paint) {
    const c = this.byId.get("toys");
    this.kitPress(ctx, c, (r, st) => {
      panel(ctx, r, { fill: COLORS.surface3, stroke: COLORS.lineStrong, radius: c.radius });
      this.highlight(ctx, r, st.pressed, c.radius);
      paint();
    });
  }

  putMiddle(ctx, s, x, y) {
    if (s) put(ctx, s, x - s.w / 2, y - s.h / 2);
  }

  // The stars while they are counted up: the count, and the finer step the bar and the ring follow.
  starsNow() {
    const { starsFrom, starsTo } = this.summary ?? { starsFrom: this.progress.stars, starsTo: this.progress.stars };
    if (!this.kept) return { count: this.progress.stars, filled: this.progress.stars };
    const gain = starsTo - starsFrom;
    return {
      count: Math.round(starsFrom + gain * this.part(ENTER.count, MOTION.slowMs, EASE.outQuart)),
      filled: starsFrom + gain * this.part(ENTER.count, MOTION.slowMs, EASE.inOutCubic),
    };
  }

  drawTotal(ctx, left, right, y, owner) {
    if (this.notSaved) {
      this.kitLabel(ctx, WORDS.NOT_SAVED, left, y, { owner });
      return;
    }
    const { count, filled } = this.starsNow();
    const at = left + this.kitLine(ctx, [{ glyph: "star", r: STAR_R.count, color: COLORS.accent }, { text: String(count), size: TYPE.t1, role: "display" }], left, y, { owner }) + SPACE.s3;
    const { next, fraction } = roadProgress(filled, this.progress);
    if (!next) {
      this.kitLabel(ctx, WORDS.RESULT.roadDone, right, y, { color: COLORS.mutedOn, align: "right", owner });
      return;
    }
    const seen = !this.card && !this.gift && nextPrize(this.progress).way.scene === "road"; // the same gift stands beside the panel: no second picture of it
    const end = seen ? right : right - GOT.ball * 2 - SPACE.s2;
    this.drawBar(ctx, rect(at, y - 3, end - at, 6), fraction);
    if (!seen) this.putBall(ctx, next, right - GOT.ball, y, GOT.ball);
  }

  drawBar(ctx, r, fraction) {
    const radius = r.height / 2;
    panel(ctx, r, { fill: LOBBY.track, stroke: null, radius });
    if (fraction > 0) panel(ctx, rect(r.x, r.y, Math.max(r.height, r.width * fraction), r.height), { fill: COLORS.accent, stroke: null, radius });
  }

  // The ball with a gift in it, its middle on x, y. An empty one stands in until its picture is made.
  putBall(ctx, item, x, y, r, ringed = false) {
    put(ctx, this.ballOf(item, r, ringed) ?? giftBall(this.parts, this.px, null, r, { ringed }), x - r, y - r);
  }

  ballOf(item, r, ringed = false) {
    return giftBall(this.parts, this.px, item, r, { look: this.progress.equipped.hero, ringed, stills: menuStills, progress: this.progress, ready: this.ready });
  }

  // How far a ball that floats is off its place, in design px.
  get bob() {
    return Math.sin(this.ms / 900) * 2;
  }

  // The nearest prize on its pad, in its own colours, its ring as full as the way to it is done.
  drawNext(ctx) {
    const { x, y, r } = PRIZE;
    const { count, filled } = this.starsNow();
    const prize = nextPrize(this.progress, count);
    const { fraction } = nextPrize(this.progress, filled);
    const come = this.part(ENTER.next, MOTION.revealMs, EASE.settle);
    ctx.save();
    ctx.globalAlpha *= this.part(ENTER.next, MOTION.fadeMs);
    put(ctx, standOf(this.parts, this.px, r, false), x - r, y - r);
    ctx.save();
    about(ctx, x, y, 0.6 + 0.4 * come);
    const at = y + this.bob;
    const halo = nextHalo(this.parts, this.px, r + 34);
    ctx.save();
    ctx.globalAlpha *= 1 - ROAD_LOOK.soft + ROAD_LOOK.soft * Math.sin(this.ms / 520) ** 2; // it breathes, as on the road
    if (this.won) this.putMiddle(ctx, halo, x, at); // after a loss it does not shine as if it was won (T-470, eleventh owner)
    ctx.restore();
    this.putBall(ctx, prize, x, at, r, true);
    giftRing(ctx, x, at, r, fraction);
    ctx.restore();
    this.kitLabel(ctx, prize.title, x, PRIZE.kindY, { size: TYPE.t1, color: COLORS.mutedOn, align: "center" });
    this.fitLabel(ctx, prize.lines[0], x, PRIZE.nameY, this.box.prize.width, { size: TYPE.d2, role: "display", align: "center" });
    this.fitLabel(ctx, prize.lines[1], x, PRIZE.lineY, this.box.prize.width, { size: TYPE.t1, color: COLORS.mutedOn, align: "center" });
    ctx.restore();
  }

  // The gift of this match: wrapped, then open on its pad, with its name and the key that puts it to use.
  drawGift(ctx, { pressed = 0 } = {}) {
    const { gift, parts, px } = this;
    const { x, y, r, key } = PRIZE;
    const ms = this.at - SHOW_START_MS;
    ctx.save();
    ctx.globalAlpha *= this.fade;
    put(ctx, standOf(parts, px, r, true), x - r, y - r);
    if (ms < POP_MS) {
      this.ballOf(gift, r); // made ahead
      this.drawWrapped(ctx, ms);
    } else {
      const open = this.part(SHOW_START_MS + POP_MS, MOTION.revealMs, EASE.settle);
      const wide = r * 1.9;
      ctx.save();
      ctx.globalAlpha *= this.part(SHOW_START_MS + POP_MS, MOTION.revealMs);
      ctx.translate(x, y);
      ctx.rotate(this.ms / 14000);
      put(ctx, raysOf(parts, px, wide), -wide, -wide);
      ctx.restore();
      ctx.save();
      const at = y + this.bob + FLOAT * (1 - open);
      about(ctx, x, at, 0.6 + 0.4 * open);
      this.putBall(ctx, gift, x, at, r);
      ctx.restore();
      drawSparks(ctx, x, y, r, (ms - POP_MS) / MOTION.flashMs);
    }
    ctx.globalAlpha *= this.part(SHOW_START_MS + WORDS_MS, MOTION.fadeMs);
    const [word, sub] = giftKey(gift);
    this.kitLabel(ctx, WORDS.RESULT.newKind(KIND_NAMES[gift.kind]), x, PRIZE.kindY, { size: TYPE.t1, color: COLORS.accent, align: "center" });
    this.fitLabel(ctx, itemName(gift.kind, gift.id), x, PRIZE.nameY, this.box.prize.width, { size: TYPE.d1, role: "display", align: "center" });
    glass(ctx, key);
    this.highlight(ctx, key, pressed);
    this.kitLabel(ctx, word, key.x + key.width / 2, key.y + key.height / 2 - (sub ? 8 : 0), { size: TYPE.t1, align: "center", owner: key });
    if (sub) this.kitLabel(ctx, sub, key.x + key.width / 2, key.y + key.height / 2 + 12, { color: COLORS.mutedOn, align: "center", owner: key });
    ctx.restore();
  }

  // The wrapped ball on its way: it gives way about its foot, where it touches the pad.
  drawWrapped(ctx, ms) {
    if (ms <= 0) return;
    const { x, y, r } = PRIZE;
    const { fall, flat, tilt, swell } = wrapMoment(ms);
    const foot = y + FLOAT + r;
    ctx.save();
    ctx.translate(x, foot * (1 - fall));
    ctx.rotate(tilt);
    ctx.scale(swell * (1 + flat * 0.7), swell * (1 - flat));
    put(ctx, wrappedBall(this.parts, this.px, r), -r, -r * 2);
    ctx.restore();
  }

  // A place under the fighter: one more gift, the new cards, or how many more there are. It opens after the large place.
  drawSlot(ctx, { gift, cards, more }, i) {
    const c = this.byId.get(`slot:${i}`);
    const { x: left, y: top, width } = c.touch;
    const { r } = SLOT;
    const [x, y] = [left + width / 2, top + SLOT.ballY];
    const open = slotAt(this.at - this.slotsAtMs, i);
    ctx.save();
    ctx.globalAlpha *= this.fade;
    if (open > 0) {
      this.kitPress(ctx, c, () => {
        ctx.save();
        about(ctx, x, y, open);
        if (cards) this.putMiddle(ctx, railPicture(this.parts, this.px, "book", ""), x, y);
        else this.putBall(ctx, gift ?? { kind: "more" }, x, y, r);
        if (more) this.kitLabel(ctx, `+${more}`, x, y, { size: TYPE.t1, role: "display", align: "center" });
        ctx.restore();
        ctx.globalAlpha *= clamp01(open);
        const kind = gift ? KIND_NAMES[gift.kind] : "";
        const name = gift ? itemName(gift.kind, gift.id) : cards ? WORDS.RESULT.cards(cards.length) : WORDS.RESULT.more;
        const fits = (text) => this.measureLabel(ctx, text) <= width;
        const fresh = cards ? WORDS.NEW : gift ? WORDS.RESULT.newKind(kind) : "";
        // Two words that are too long for a small place, NIGHT LIGHTS, have both lines for them.
        const [over, under] = fits(name) || !name.includes(" ") ? [fits(fresh) ? fresh : kind, name] : name.split(" ");
        this.kitLabel(ctx, over, x, top + SLOT.kindY, { color: COLORS.accent, align: "center" });
        this.kitLabel(ctx, under, x, top + (more ? SLOT.kindY : SLOT.nameY), { align: "center", fit: width });
      });
      drawSparks(ctx, x, y, r, (this.at - this.slotsAtMs - slotStart(i)) / MOTION.slowMs);
    } else if (gift) {
      this.ballOf(gift, r); // made ahead
      const come = slotAt(this.at - SHOW_START_MS, i);
      if (come > 0) {
        about(ctx, x, y + r, come);
        this.putMiddle(ctx, wrappedBall(this.parts, this.px, r), x, y);
      }
    }
    ctx.restore();
  }

  // The card of the large place in its moment. It returns the guest for drawHeroes.
  drawCardMoment(ctx) {
    const { box, card, cardState: state, seen } = this;
    const ms = this.at - SHOW_START_MS;
    const look = { px: this.px, scale: this.transform.scale, nowMs: this.t * 1000, reduceFlashing: this.reduceFlashing, dim: this.guest ? 1 : PICTURE_ALPHA };
    const r = box.prize;
    if (ms < 0) {
      const next = this.warm.shift();
      if (next) {
        ctx.save();
        ctx.globalAlpha = 0;
        drawCard(ctx, card, state, r, { ...look, ...next });
        ctx.restore();
      }
      return this.guest && WAITING;
    }
    const m = cardMoment(ms);
    const out = this.guest ? m.step : 0; // the creature is out of its picture from its first step on
    const big = (k, opts) => {
      ctx.globalAlpha = this.fade * k;
      drawCard(ctx, card, state, r, { ...look, open: true, turn: m.turn, ...opts });
    };
    this.kitPress(ctx, this.byId.get("prize"), () => {
      const [cx, cy] = [r.x + r.width / 2 + m.slide * (this.width / this.transform.scale - r.x), r.y + r.height / 2];
      ctx.translate(cx - r.x - r.width / 2, 0);
      about(ctx, r.x + r.width / 2, cy, 1 + 0.03 * m.lift);
      if (m.light < 1) big(1, { lit: false });
      if (m.light > 0) big(m.light, { live: out > 0 });
      ctx.globalAlpha = this.fade * m.light;
      if (out > 0) this.drawPower(ctx, r, cardRig(ctx, card, state, r, { scale: this.transform.scale }), out);
      ctx.globalAlpha = this.fade * m.light * (1 - clamp01(out * STEP_MS / MOTION.fadeMs));
      if (!seen) this.kitLabel(ctx, WORDS.NEW, r.x + r.width, r.y + 10, { color: COLORS.accent, align: "right" });
    });
    if (!this.guest) return null;
    // It comes alive where its picture stood, as large and in the same pose, jumps into the sign of its power, and lands
    // on the stage out of the same jump. It never crosses the text between them: the hero layer is drawn over this canvas.
    if (m.step === 0) return WAITING;
    if (m.step >= 0.5) return { x: PAIR.guestX, feetY: FEET_Y, dim: this.stageDim, size: EASE.settle(2 * m.step - 1), win: this.won && !seen };
    const spot = cardRig(ctx, card, state, r, { scale: this.transform.scale });
    const left = 1 - EASE.inCubic(2 * m.step);
    return { x: spot.x, feetY: spot.feetY + (signY(spot.feetY) - spot.feetY) * (1 - left), dim: 1, size: (left * spot.rig) / this.rig, win: false };
  }

  // The light on the creatures of the stage.
  get stageDim() {
    return this.won ? 1 : LOSS_DIM;
  }

  // What the new hero leaves in its card: the sign of its superpower in its light, and the name of it. The foot of the
  // window is dark behind the words, as the plate under it. floor: where it stood; k: how much of it shows.
  drawPower(ctx, r, { feetY: floor, rig }, k) {
    const { guest, parts, px } = this;
    const [x, y] = [r.x + r.width / 2, signY(floor)];
    const { disc, word, name, fade, dark } = POWER;
    const sill = floor + (STILL_BOX.floor * rig) / HERO_RIG_HEIGHT_UNITS + 3; // the lower end of the window
    const color = POD_COLORS[guest];
    const words = clamp01(2 * k - 1); // they come when the hero is out of the window
    ctx.save();
    ctx.globalAlpha *= k;
    ctx.save();
    ctx.beginPath();
    ctx.rect(r.x, r.y, r.width, sill - r.y);
    ctx.clip(); // the words under the window stay as they are
    cardPath(ctx, r, 6); // inside its frame
    ctx.clip();
    const wide = r.width * 0.8;
    put(ctx, softLight(parts, px, wide, color, 0.95), x - wide, y - wide);
    ctx.fillStyle = vertical(ctx, floor - fade, floor - word - TYPE.t2, [ROAD_LOOK.cardShadeOff, ROAD_LOOK.cardShade]);
    ctx.globalAlpha *= words * dark;
    ctx.fillRect(r.x, floor - fade, r.width, sill - floor + fade);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(x, y, disc, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = COLORS.impact;
    ctx.stroke();
    powerGlyph(ctx, guest, x, y, disc * 0.62, COLORS.impact);
    ctx.globalAlpha *= words;
    this.kitLabel(ctx, WORDS.RESULT.newPower, x, floor - word, { color: heroTint(guest), align: "center" });
    this.fitLabel(ctx, powerOf(guest).name, x, floor - name, r.width - 32, { size: TYPE.d2, role: "display", align: "center" });
    ctx.restore();
  }

  drawKeys(ctx) {
    const { box, byId, won, ladder, guest, beaten, progress: p, summary: s } = this;
    const W = WORDS.KEYS;
    const pair = []; // the keys beside each other
    const draw = (id, text, sub = "", shown = 1) => {
      const c = byId.get(id);
      if (!c) return;
      if (c.kind === "primary") this.primary(ctx, c, text, { sub });
      else if (c.touch.y === RIGHT.y) pair.push({ c, text, sub, shown });
      else this.secondary(ctx, c, text, { sub });
    };
    draw("share", W.share, won ? WORDS.RESULT.showFriend : "");
    const { level, word } = playStarts(p);
    draw("play", W.play, level ? word : W.tutorial);
    if (this.result?.challenge) draw("rematch", W.tryAgain, beaten ? "" : WORDS.RESULT.sameMatch);
    else if (ladder) draw("rematch", won ? W.nextLevel : W.tryAgain, levelLine(this.levelAfter()));
    else if (this.event) draw("rematch", won ? W.nextDuel : W.tryAgain, WORDS.EVENT.duel(this.duelAfter(), EVENT_DUELS));
    else {
      // REMATCH plays the saved rank (rankTo) on the equipped map; NEXT: when that is not the robot just played (rank
      // moved, replayed tutorial, a Daily after midnight), with the map's name when that differs too.
      const rank = (this.kept ? s?.rankTo : null) ?? p.botRank;
      const nextMap = p.equipped.map;
      const newMap = Boolean(this.result?.map) && this.result.map !== nextMap;
      const moved = newMap || (s && this.kept && s.rankTo !== s.rankFrom) || (Number.isFinite(this.result?.botRank) && this.result.botRank !== rank);
      const who = `${newMap ? `${itemName("map", nextMap)} · ` : ""}${WORDS.RESULT.vs(BOT_RANKS[rank])}`;
      draw("rematch", W.rematch, moved ? WORDS.RESULT.next(who) : who);
    }
    if (this.stronger) draw("upgrade", W.upgrade, this.stronger.lines[1]);
    draw("challenge", W.challenge, beaten ? WORDS.RESULT.sendBack : WORDS.RESULT.aFriend);
    if (box.as) draw("as", W.play, WORDS.AS(itemName("hero", guest)), this.fade * this.part(this.slotsAtMs, MOTION.fadeMs)); // when the new hero stands on the stage
    if (this.event) draw("menu", W.event);
    else draw("menu", ladder ? W.map : W.home);
    this.drawPair(ctx, pair);
  }

  // The keys beside the main key, [{ c, text, sub, shown }]: each is as wide as its words need, and their words have one
  // size, TYPE.t1 or the largest under it that fits. They are laid out when they are drawn, as the bubble of Home: a word
  // keeps its real size on every screen, the box does not. A key looks as secondary() paints it.
  drawPair(ctx, keys) {
    const wide = (text, size) => this.measureLabel(ctx, text, { size });
    const needs = (size) => keys.map(({ c, text, sub }) => 2 * SPACE.s3 + Math.max(wide(text, size), wide(SENT[c.id], size), wide(sub, TYPE.t2)));
    const spare = (size) => needs(size).reduce((left, w) => left - w, RIGHT.width - SPACE.s2 * (keys.length - 1));
    let size = TYPE.t1;
    while (size > TYPE.t2 && spare(size) < 0) size -= 0.5;
    const more = spare(size) / keys.length;
    let { x } = RIGHT;
    needs(size).forEach((need, i) => {
      const { c, text, sub, shown } = keys[i];
      c.touch = rect(x, RIGHT.y, need + more, RIGHT.height);
      x += need + more + SPACE.s2;
      if (shown <= 0) return;
      ctx.save();
      ctx.globalAlpha *= shown;
      this.tile(ctx, c, (r) => {
        const [cx, cy] = [r.x + r.width / 2, r.y + r.height / 2];
        const o = { size, color: c.disabled ? COLORS.dim : COLORS.text, kind: "secondary" };
        if (this.copiedLabel(ctx, c, cx, cy, o)) return;
        this.kitLabel(ctx, text, cx, sub ? cy - 8 : cy, { ...o, align: "center", owner: r });
        if (sub) this.kitLabel(ctx, sub, cx, cy + 12, { color: COLORS.muted, align: "center", kind: "sub", owner: r });
      });
      ctx.restore();
    });
  }

  // The fighter and the guest, on the canvas of the rigs over this one. Without WebGL a disc in the colour of the
  // fighter stands in, as on Home.
  drawHeroes(ctx, game, guest) {
    const { won, rig, playerLook: look, stageDim: dim } = this;
    const { x } = this.guest ? PAIR : ALONE;
    const own = String(look).split("~")[0];
    const both = { facing: 1, rim: COLORS.text, arm: null };
    const drawn = this.renderHeroes(game, rig, [
      { ...both, slot: "result-p1", heroId: look, x, feetY: FEET_Y, dim, win: won && !this.seen, glowUp: wearsGlowUp(this.progress, own), hop: won ? 1 : 0 }, // no laugh after a lost match
      ...(guest ? [{ ...both, slot: "result-guest", heroId: lookOf(this.progress, this.guest), ...guest }] : []),
    ]);
    if (drawn) return;
    ctx.save();
    ctx.globalAlpha = dim;
    ctx.beginPath();
    ctx.arc(x, FEET_Y - rig * 0.4, rig * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = getHeroDef(look).colors?.body ?? COLORS.muted;
    ctx.fill();
    ctx.restore();
  }

  // The light of a hero's own colour behind it, as on Home.
  drawAura(ctx, look, x, k) {
    const r = this.rig * 0.95;
    ctx.save();
    ctx.globalAlpha *= k;
    put(ctx, softLight(this.parts, this.px, r, heroTint(String(look).split("~")[0]), LOBBY.aura), x - r, FEET_Y - this.rig * 0.5 - r);
    ctx.restore();
  }
}
