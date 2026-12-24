import { BOT_RANKS, GOALS, dailyFor, dayKey, equip, isUnlocked, loadProgress, nextLevel, roadProgress, saveProgress, shareText } from "../config/progress.js";
import { CARDS, ROAD_CARDS, cardDef, cardProgress } from "../hero/lantern/cards.js";
import { wearsGlowUp } from "../hero/lantern/glowups.js";
import { cardRect, cardRig, cardStills, drawCard, isCardLit } from "../ui/lanternCard.js";
import { ScreenBase, label, glass, panel, rect, star } from "../ui/uiKit.js";
import { getHeroDef, lookOf } from "./versus/versusHeroLayer.js";
import { getSettings } from "../config/settings.js";
import { RESULT_INPUT_GUARD_SECONDS } from "../config/constants.js";
import * as haptics from "../platform/haptics.js";
import { itemName, KIND_NAMES } from "../ui/itemNames.js";
import { shareText as shareCard } from "../platform/share.js";
import { challengeLink, challengePage, challengeText, verdict, withDailyLink } from "../config/challenge.js";
import { KINDS, levelFor } from "../config/levels.js";
import { flames } from "../ui/levelGlyphs.js";
import { POWERS } from "../config/powers.js";
import { powerGlyph } from "../ui/powerGlyphs.js";
import { Capacitor } from "@capacitor/core";
import { CARD_COLORS, COLORS, EASE, MOTION, RADII, SPACE, STAR_R, TYPE } from "../theme/tokens.js";

// Result: who won, the stars this match earned, the Star Road filling up, anything new it unlocked, and how the
// bot rank moved. REMATCH is the main action; after the Daily Duel it is SHARE, after a friend's challenge TRY AGAIN,
// on the level ladder NEXT LEVEL (won) or TRY AGAIN (lost).
// CHALLENGE beside MENU sends this duel and its score to a friend as a link (config/challenge.js).
// A new lantern card takes the place of the Star Road panel and plays its moment (DDC 7.8). A new creature then steps
// out of its card to the player's fighter; it is the "guest" below.

const FEET_Y = 292;
const STAGE = Object.freeze({ y: FEET_Y, right: 292 }); // the ledge
const ALONE_LIGHT = Object.freeze({ x: 150, y: 180 }); // the big light of the world stands behind the fighters
const PAIR_LIGHT = Object.freeze({ x: 163, y: 180 });
const ALONE = { x: 150, rig: 150 };
const PAIR = { x: 104, guestX: 222, rig: 128 }; // the player's fighter and the guest
const OFF_STAGE_X = -400; // a guest whose rig is made before it shows stands here, out of the view
const LOSS_DIM = 0.45; // the creatures on the stage after a lost match
const INTRO_SECONDS = 2; // the stars, the road and its reveal are done
const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
// Panel text rows, from the panel top (design px). The rows sit on the 24 pitch from the head; the rank line is the
// row after the last star row, so its bottom inset matches the head's top inset. The road's NEXT rows sit on the
// same pitch as STARS rows 2 to 4, so the two side-by-side panels share baselines. inset: the panel's text inset;
// bar: the road bar's top and height.
const ROW_FIRST = 44;
const PITCH = SPACE.s5;
const ROWS = Object.freeze({
  head: 20, first: ROW_FIRST, pitch: PITCH,
  nextKind: ROW_FIRST + PITCH, nextName: ROW_FIRST + PITCH * 2, toGo: ROW_FIRST + PITCH * 3, done: ROW_FIRST + PITCH * 2,
  inset: SPACE.s4, bar: 40, barH: 10,
});
const UNLOCK = Object.freeze({ inset: SPACE.s3, top: 62, height: 82, pad: SPACE.s4, kind: 20, name: 46, hint: 68 });

// The STARS panel holds 4 rows. The "PLAY THE DAILY DUEL" goal adds its stars to the DAILY DUEL row, so the Daily
// does not read as paying twice. Every other goal keeps its own row while the rows fit; when they do not, the goal
// rows fold into one "N GOALS" row (at most 3 other rows: WIN or PLAYED, FLAWLESS, DAILY DUEL), so the rows always
// add up to the stars the road counts.
export const STAR_ROWS_MAX = 4;
export function starRows(breakdown, max = STAR_ROWS_MAX) {
  const duel = breakdown.find((b) => !b.goal && b.label === "DAILY DUEL");
  const dailyGoal = duel ? breakdown.find((b) => b.goal && b.label === GOALS.daily.label) : null;
  const rows = dailyGoal
    ? breakdown.filter((b) => b !== dailyGoal).map((b) => (b === duel ? { ...b, stars: b.stars + dailyGoal.stars } : b))
    : breakdown;
  const goals = rows.filter((b) => b.goal);
  if (rows.length <= max || goals.length === 0) return rows.slice(0, max);
  const stars = goals.reduce((n, b) => n + b.stars, 0);
  const label = `${goals.length} ${goals.length === 1 ? "GOAL" : "GOALS"}`;
  return [...rows.filter((b) => !b.goal), { label, stars, goal: true }].slice(0, max);
}

export const SKIP_GUARD_SECONDS = 0.3; // after a tap skips the card moment, the next tap on the card waits this long

const CARD_W = 225; // the smallest card whose detail side holds every text
const SMALL_CARD_W = 48;
const MAX_FACES = 4;
// The pictures of the cards are dimmed (drawCard `dim`), so the whitest point of a card stays under the light of the
// primary button (DDC 7.8). The text is not, so it keeps its contrast.
const PICTURE_ALPHA = 0.78;
const ROAD_ITEMS = new Map(ROAD_CARDS.map((r) => [`road.${r.id}`, r.items])); // "kind:id" of every item of a road card

// cards: how many new cards. guest: one of them is a creature. challenge: the CHALLENGE button shares the place of
// MENU; with a guest PLAY IT has that place, so CHALLENGE goes to the free top left, above the fighters.
export function buildResultLayout({ cards = 0, guest = false, challenge = false } = {}) {
  const others = Math.max(0, cards - 1);
  const faces = others > MAX_FACES ? MAX_FACES - 1 : others;
  const face = (i) => cardRect(48 + i * (SMALL_CARD_W + 8), 323, SMALL_CARD_W);
  return {
    title: { x: 300, y: 54 },
    score: { x: 302, y: 101 },
    stars: rect(300, 120, 300, 156),
    road: cards ? null : rect(616, 120, 235, 156),
    roadLine: cards ? rect(300, 282, 300, 18) : null,
    nextLine: { x: 300, y: cards ? 309 : 300 },
    card: cards ? cardRect(621, 15, CARD_W) : null,
    faces: Array.from({ length: faces }, (_, i) => face(i)),
    more: others > faces ? { count: others - faces, rect: face(faces) } : null,
    primary: rect(300, 323, 300, 64),
    play: guest ? rect(616, 323, 113, 64) : null,
    challenge: !challenge ? null : guest ? rect(48, 15, 184, 56) : rect(616, 323, 113, 64),
    secondary: guest || challenge ? rect(737, 323, 114, 64) : rect(616, 323, 235, 64),
  };
}

const levelLine = (n) => `LEVEL ${n} · ${KINDS[levelFor(n).kind]}`;
const clamp01 = (k) => Math.min(1, Math.max(0, k));
const easeOut = (k) => 1 - (1 - k) ** 3;

// The card moment, ms from its start (DDC 7.8): slide in 250, light up 300, turn 300, settle 150; then a creature steps
// out for 500 and starts its win, which has the rest of the 1,000. With reduceFlashing the card fades in as it ends,
// in 400. The moment starts when the input guard ends, so REMATCH works from its first frame.
export const CARD_START_MS = RESULT_INPUT_GUARD_SECONDS * 1000;
const SLIDE_MS = 250;
const STEP_MS = 500;
const CREATURE_MS = 1000;
const REDUCE_FADE_MS = 400;
const LIGHT_AT = SLIDE_MS;
const TURN_AT = LIGHT_AT + MOTION.revealMs;
const SETTLE_AT = TURN_AT + MOTION.revealMs;
const SHOWN_AT = SETTLE_AT + MOTION.fadeMs;
export function cardTimes(creature, reduceFlashing) {
  const shown = reduceFlashing ? REDUCE_FADE_MS : SHOWN_AT;
  return { shown, end: creature && !reduceFlashing ? shown + CREATURE_MS : shown };
}
// alpha: the card. slide: 1 is off the screen. light, turn: 0 to 1. lift: 1 is a little larger. step: the guest goes
// out of the card (0 to 0.5) and onto the stage (0.5 to 1).
export function cardMoment(ms, reduceFlashing) {
  const at = (from, length) => clamp01((ms - from) / length);
  if (reduceFlashing) return { alpha: at(0, REDUCE_FADE_MS), slide: 0, light: 1, turn: 1, lift: 0, step: 1 };
  const turn = at(TURN_AT, MOTION.revealMs);
  return {
    alpha: 1, slide: 1 - easeOut(at(0, SLIDE_MS)), light: at(LIGHT_AT, MOTION.revealMs), turn,
    lift: turn * (1 - easeOut(at(SETTLE_AT, MOTION.fadeMs))), step: at(SHOWN_AT, STEP_MS),
  };
}

// The unearned card with the largest part of its rule done, as one line: "WIN WITH 2 MORE HEROES: RAY". The words
// come from the rule of the card, so a new card needs nothing here. A card for stars is left out: the Star Road beside
// the line names the next step and its stars. Null when nothing is left.
export function nextCardLine(state) {
  let best = null;
  let most = -1;
  for (const card of CARDS) {
    if (!card.ready || isCardLit(state, card) || /^REACH \d+ STARS$/.test(card.rule)) continue;
    const { count, target } = cardProgress(state, card);
    if (count / target > most) [best, most] = [{ card, left: target - count }, count / target];
  }
  if (!best) return null;
  const { card, left } = best;
  let { rule } = card;
  if (card.target > 1 && !/^BEAT LEVEL/.test(rule)) rule = rule.replace(/\d+/, `${left} MORE`);
  if (left === 1) rule = rule.replace(/\b(DUEL|GOAL|HERO)E?S\b/, "$1");
  if (card.title.split(" ").every((word) => rule.includes(word))) return rule; // "FIND BOTH SECRETS IN TOWER"
  return `${rule}: ${card.id.startsWith("moment.glowup.") ? "NIGHT LIGHTS" : card.title}`; // the rule of the night lights names the hero
}

export class GameOverScene extends ScreenBase {
  sceneName = "game_over";

  constructor() {
    super();
    // Tab and the arrows move the kit focus; Enter and Space press the focused control (the main action when
    // nothing has focus); Escape goes to Home.
    this.onKeyDown = (event) => {
      // A key still held from the match repeats; only a fresh press counts.
      if (event.repeat || this.t < RESULT_INPUT_GUARD_SECONDS) return;
      if (event.code === "Tab" || event.code.startsWith("Arrow")) {
        const back = (event.code === "Tab" && event.shiftKey) || event.code === "ArrowLeft" || event.code === "ArrowUp";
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

  onEnter(game, transition) {
    this.enterBase(game, transition);
    const payload = transition?.payload ?? transition ?? {};
    this.result = payload;
    this.summary = payload.progress ?? null;
    this.progress = loadProgress();
    // A Daily finished after midnight counts as a normal match (recordMatch): then Result is a normal Result.
    this.daily = Boolean(payload.daily) && this.summary?.dailyCounted !== false;
    this.dailyLate = Boolean(payload.daily) && !this.daily; // the head says why it is not the Daily any more
    this.won = Boolean(this.summary?.won ?? payload.versus?.winnerIndex === 0);
    this.ladder = this.summary?.level ?? null; // a match on the level ladder: recordMatch says what it changed there
    this.visit = {}; // a share that resolves after the player left this Result must not mark the next one
    // seen: back from the Lantern Book, so the screen opens as it ended. No finger is on SHOOT then.
    this.seen = Boolean(payload.seen);
    this.t = this.seen ? INTRO_SECONDS : 0; // dt clock, for the input guard and the card moment
    this.enterAtMs = nowMs() - this.t * 1000; // animation clock, read in render
    // Every match gives a star or more, so a save with another count did not take this match. Then nothing is new.
    this.kept = !this.summary || this.progress.stars === this.summary.starsTo;
    this.notSaved = !this.kept;
    const cards = (this.kept ? this.summary?.cards ?? [] : []).map(cardDef).filter((c) => c?.ready);
    // The big card is the first one: a creature if there is one.
    this.cards = [...cards.filter((c) => c.kind === "creature"), ...cards.filter((c) => c.kind !== "creature")];
    this.cardState = this.progress; // the cards keep the look of this match after PLAY IT
    this.guest = this.cards[0]?.kind === "creature" ? this.cards[0].creature : null;
    this.times = cardTimes(this.guest, this.reduceFlashing);
    this.cardMs = this.seen ? this.times.end : -CARD_START_MS;
    this.skippedAt = -Infinity; // when a tap on the big card skipped its moment
    this.nextLine = nextCardLine(this.progress);
    this.warm = null;
    // The duel just played as a challenge for a friend: its setup and this score. Not the Daily (SHARE carries its
    // link), and only when there is a page for the link to open.
    this.challengeOut = this.daily ? null : this.outgoingChallenge(payload);
    this.challengePage = challengePage({ native: Capacitor.isNativePlatform() });
    const offerChallenge = Boolean(this.challengeOut && this.challengePage);
    this.box = buildResultLayout({ cards: this.cards.length, guest: Boolean(this.guest), challenge: offerChallenge });
    const { box } = this;
    // Back from the book the moment is over, so its pictures were not made ahead: the big card makes its still in the
    // first frame and each small card in a frame of its own after it.
    this.facesShown = this.seen ? 0 : box.faces.length;
    const scene = this;
    const early = () => scene.cardMs < scene.times.shown;
    this.controls = [
      this.daily
        ? { id: "share", touch: box.primary, kind: "primary", haptic: "none", onPress: () => this.share() } // starts no match
        : { id: "rematch", touch: box.primary, kind: "primary", onPress: (g) => this.rematch(g) },
      ...(box.challenge ? [{ id: "challenge", touch: box.challenge, onPress: () => this.sendChallenge() }] : []),
      // After a level this button goes to the level map, where the hero walks on.
      { id: "menu", touch: box.secondary, onPress: (g) => (this.ladder && this.go(g, "levels")) || this.go(g, "menu") },
      ...(box.card ? [{ id: "card", touch: box.card, get sound() { return scene.cardMs >= scene.times.end ? "pod_open" : undefined; }, get disabled() { return scene.cardMs >= scene.times.end && !scene.hasBook(); }, onPress: (g) => this.pressCard(g) }] : []),
      ...(box.play ? [{ id: "play", touch: box.play, get disabled() { return early() || !isUnlocked(scene.progress, "hero", scene.guest); }, onPress: () => this.playGuest() }] : []),
      ...box.faces.map((r, i) => ({ id: `face:${i}`, touch: r, sound: "pod_open", get disabled() { return early(); }, onPress: (g) => this.pressFace(g, i + 1) })),
      ...(box.more ? [{ id: "more", touch: box.more.rect, sound: "pod_open", get disabled() { return early(); }, onPress: (g) => this.pressMore(g) }] : []),
    ];
    if (this.won && !this.seen) haptics.win();
    globalThis.window?.addEventListener("keydown", this.onKeyDown);
  }

  onExit() {
    globalThis.window?.removeEventListener("keydown", this.onKeyDown);
    cardStills.again();
    this.exitBase();
  }

  // Android Back waits out the same input guard as Escape and taps.
  onBack() {
    return this.t < RESULT_INPUT_GUARD_SECONDS;
  }

  handlePointerDown(pointer) {
    if (this.t < RESULT_INPUT_GUARD_SECONDS) return true;
    return super.handlePointerDown(pointer);
  }

  rematch(game) {
    // After a friend's challenge, TRY AGAIN plays the same challenge.
    if (this.result?.challenge) {
      this.go(game, "versus", { challenge: this.result.challenge });
      return;
    }
    if (this.ladder) {
      this.go(game, "versus", { level: this.levelAfter() });
      return;
    }
    const p = loadProgress();
    this.go(game, "versus", { daily: false, map: p.equipped.map, botRank: p.botRank });
  }

  // On the ladder: the level the main button starts, never one past the next level of the save. A phone that saves
  // nothing goes on from the level just played.
  levelAfter() {
    const after = this.won ? this.ladder.n + 1 : this.ladder.n;
    return this.kept ? Math.min(after, nextLevel(this.progress)) : after;
  }

  skipMoment() {
    this.cardMs = Math.max(this.cardMs, this.times.end);
  }

  // The big card skips its moment; after the moment it opens the Lantern Book at that card. A fast double tap only
  // skips: the book opens on a tap SKIP_GUARD_SECONDS or more after the skip.
  pressCard(game) {
    if (this.cardMs < this.times.end) {
      this.skipMoment();
      this.skippedAt = this.t;
    } else if (this.t - this.skippedAt >= SKIP_GUARD_SECONDS) {
      this.openBook(game, this.cards[0]);
    }
  }

  hasBook() {
    return Boolean(this.game?.scenes?.has?.("book"));
  }

  // The guest is the creature of the next match.
  playGuest() {
    saveProgress(equip(loadProgress(), "hero", this.guest));
    this.progress = loadProgress();
    this.notSaved = this.progress.equipped.hero !== this.guest;
  }

  // The Lantern Book at a card, or at its start. BACK there comes here again, to this result as it ended.
  openBook(game, card) {
    const back = { scene: "game_over", payload: { ...this.result, seen: true } };
    return this.go(game, "book", { ...(card && { card: card.id }), back });
  }

  // A small card opens the Lantern Book at that card. Without a "book" scene (T-215) it changes places with the big
  // card. The guest stays the creature of the first card, with its PLAY IT.
  pressFace(game, i) {
    const card = this.cards[i];
    if (this.openBook(game, card)) return;
    [this.cards[0], this.cards[i]] = [card, this.cards[0]];
    this.skipMoment();
  }

  // "+N" opens the Lantern Book. Without it the small cards show the next ones.
  pressMore(game) {
    if (this.openBook(game, null)) return;
    const n = this.box.faces.length;
    const rest = this.cards.slice(1);
    this.cards = [this.cards[0], ...rest.slice(n), ...rest.slice(0, n)];
  }

  // The duel of this Result with this score. Null when the match did not finish as first to 3.
  outgoingChallenge(payload) {
    const score = [Number(payload.stats?.p1Kills) || 0, Number(payload.stats?.p2Kills) || 0];
    const rounds = Array.isArray(payload.rounds) ? payload.rounds.map(Boolean) : [];
    if (!payload.map || !payload.botKey || !Number.isFinite(payload.botRank) || rounds.length !== score[0] + score[1] || Math.max(...score) !== 3) return null;
    const duel = { map: payload.map, botHero: String(payload.botKey).split("~")[0], botRank: payload.botRank, twist: payload.twist ?? null, score, rounds };
    return payload.level ? { ...duel, level: payload.level.n, ease: payload.level.ease, botHeroes: payload.botKeys } : duel;
  }

  async sendChallenge() {
    const visit = this.visit;
    const c = this.challengeOut;
    const link = challengeLink(c, this.challengePage);
    if (!link) return;
    const result = await shareCard(challengeText(c, link));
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
    const result = await shareCard(text);
    if (visit === this.visit && this.game) this.markShared("share", result);
  }

  update(dt) {
    this.tickPress(dt);
    this.t += Math.max(0, Number(dt) || 0);
    this.cardMs += Math.max(0, Number(dt) || 0) * 1000;
  }

  // Milliseconds since the scene opened, from performance.now() so animations step at the display rate.
  get ms() {
    return nowMs() - this.enterAtMs;
  }

  render(ctx, _alpha, game) {
    const s = this.summary;
    const box = this.box;
    const { won } = this;
    const stats = this.result?.stats ?? {};
    const c = (id) => this.controls.find((x) => x.id === id);
    const stage = this.guest ? PAIR : ALONE;
    this.beginScreen(ctx, { map: this.result?.map, stage: STAGE, light: this.guest ? PAIR_LIGHT : ALONE_LIGHT, veil: won ? 0.15 : 0.45 });

    // Left: your fighter, lit on a win, dimmed on a loss.
    this.spotlight(ctx, stage.x, FEET_Y, stage.rig, won ? COLORS.p1 : COLORS.dim, won ? 0.18 : 0.08);

    // Title and score.
    this.kitLabel(ctx, won ? "YOU WIN" : this.result?.botKeys?.length > 1 ? "BOTS WIN" : "BOT WINS", box.title.x, box.title.y, { size: TYPE.d0, role: "display", color: won ? COLORS.p1 : COLORS.p2 });
    const map = this.result?.map ? itemName("map", this.result.map) : "";
    const rank = Number.isFinite(this.result?.botRank) ? BOT_RANKS[this.result.botRank] : "BOT";
    // The Daily's number is the day it counted on (from recordMatch), not today after midnight.
    const dailyDay = this.summary?.dailyDay ?? this.progress.daily.day ?? dayKey();
    const theirs = this.result?.challenge?.score;
    const head = this.daily
      ? `DAILY #${dailyFor(dailyDay).number} · ${map}`
      : this.dailyLate
        ? "DAILY ENDED AT MIDNIGHT"
        : theirs
          ? `${verdict(this.result.challenge, stats.p1Kills ?? 0, stats.p2Kills ?? 0)} · THEIRS ${theirs[0]}\u2013${theirs[1]}`
          : this.ladder
            ? box.card ? `LEVEL ${this.ladder.n}` : levelLine(this.ladder.n) // the card leaves no room for the name
            : [map, `VS ${rank}`].filter(Boolean).join(" · ");
    const scoreW = this.kitLabel(ctx, `${stats.p1Kills ?? 0} \u2013 ${stats.p2Kills ?? 0}`, box.score.x, box.score.y, { size: TYPE.d2, role: "display" });
    const headW = this.kitLabel(ctx, head, box.score.x + scoreW + 16, box.score.y, { color: COLORS.muted });
    if (this.ladder && won) flames(ctx, box.score.x + scoreW + headW + 42, box.score.y, 3 - (stats.p2Kills ?? 0), CARD_COLORS.edge, COLORS.dim);

    if (s) {
      const y = box.roadLine ? box.roadLine.y - 2 : box.nextLine.y - 11;
      glass(ctx, rect(box.stars.x - 8, y, box.stars.width + 16, box.nextLine.y + 10 - y), { stroke: null }); // behind the free lines
      this.drawStars(ctx, box.stars, s);
      if (box.road) this.drawRoad(ctx, box.road, s);
      else this.drawRoadLine(ctx, box.roadLine, s);
      const power = this.guest && !this.notSaved ? POWERS[this.guest] : null; // what the new hero can do
      let line = this.notSaved ? "NOT SAVED ON THIS PHONE" : power ? null : this.nextLine;
      if (power) {
        this.kitLine(ctx, [
          { glyph: (g, x, y, r, color) => powerGlyph(g, this.guest, x, y, r * 1.5, color), r: 6 },
          { text: "NEW POWER:" }, { text: power.name, color: COLORS.accent },
        ], box.nextLine.x, box.nextLine.y);
      }
      // Too long for the column on a small phone: the rule stands alone, without the name of its card.
      if (line && this.measureLabel(ctx, line) > box.stars.width) line = line.split(": ")[0];
      if (line) this.kitLabel(ctx, line, box.nextLine.x, box.nextLine.y, { color: this.notSaved ? COLORS.text : COLORS.muted });
    }
    const guest = this.cards.length ? this.drawCards(ctx, game, stage, won) : null;

    if (this.daily) this.primary(ctx, c("share"), "SHARE", { sub: "YOUR DAILY CARD" });
    else if (this.result?.challenge) this.primary(ctx, c("rematch"), "TRY AGAIN", { sub: "SAME CHALLENGE" });
    else if (this.ladder) this.primary(ctx, c("rematch"), won ? "NEXT LEVEL" : "TRY AGAIN", { sub: levelLine(this.levelAfter()) });
    else {
      // REMATCH plays the saved rank (the rank line's rankTo) on the equipped map; NEXT: when that is not the bot just
      // played (rank moved, replayed tutorial, a Daily after midnight), with the map's name when that differs too.
      const next = (this.kept ? s?.rankTo : null) ?? this.progress.botRank;
      const nextMap = this.progress.equipped.map;
      const newMap = Boolean(this.result?.map) && this.result.map !== nextMap;
      const moved = newMap || (s && this.kept && s.rankTo !== s.rankFrom) || (Number.isFinite(this.result?.botRank) && this.result.botRank !== next);
      const vs = `${newMap ? `${itemName("map", nextMap)} · ` : ""}VS ${BOT_RANKS[next]}`;
      this.primary(ctx, c("rematch"), "REMATCH", { sub: `${moved ? "NEXT: " : ""}${vs}` });
    }
    if (box.challenge) this.secondary(ctx, c("challenge"), "CHALLENGE", { sub: "A FRIEND" });
    this.secondary(ctx, c("menu"), this.ladder ? "MAP" : "MENU");
    const shown = clamp01((this.cardMs - this.times.shown) / MOTION.fadeMs);
    if (box.play && shown > 0 && isUnlocked(this.progress, "hero", this.guest)) {
      const on = this.progress.equipped.hero === this.guest;
      ctx.save();
      ctx.globalAlpha = shown;
      if (on) this.chip(ctx, c("play"), "ON", { selected: true });
      else this.secondary(ctx, c("play"), "PLAY IT");
      ctx.restore();
    }

    // The rig draws on its own canvas, so it can go first; without WebGL a disc in the body colour stands in (as Home).
    const look = this.result?.playerLook ?? lookOf(this.progress);
    const drawn = this.renderHeroes(game, stage.rig, [
      {
        slot: "result-p1", heroId: look, x: stage.x, feetY: FEET_Y, facing: 1, dim: won ? 1 : LOSS_DIM, rim: won ? COLORS.p1 : COLORS.dim, win: won && !this.seen,
        glowUp: wearsGlowUp(this.progress, String(look).split("~")[0]),
      },
      ...(guest ? [guest] : []),
    ]);
    if (!drawn) {
      ctx.save();
      ctx.globalAlpha = won ? 1 : LOSS_DIM;
      ctx.beginPath();
      ctx.arc(stage.x, FEET_Y - stage.rig * 0.4, stage.rig * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = getHeroDef(look).colors?.body ?? COLORS.muted;
      ctx.fill();
      ctx.restore();
    }
    this.endBox(ctx);
  }

  // The big card in its moment, then the small ones. Returns the guest for renderHeroes.
  drawCards(ctx, game, stage, won) {
    const { box, cards, cardState: state, cardMs: ms, reduceFlashing } = this;
    const card = cards[0];
    const look = { px: this.transform.scale * (Number(game?.dpr) || 1), nowMs: this.t * 1000, reduceFlashing, dim: PICTURE_ALPHA };
    // Before it shows, the guest stands out of the view: its rig is made then, not in the moment.
    const waiting = this.guest && { slot: "result-guest", heroId: lookOf(this.progress, this.guest), x: OFF_STAGE_X, feetY: FEET_Y, facing: 1, dim: 0, win: false };
    if (ms < 0) {
      // Make the pictures now, one a frame, so the moment itself does not wait for them.
      this.warm ??= [
        ...(reduceFlashing ? [] : [[card, box.card, { lit: false }], [card, box.card, {}]]),
        [card, box.card, { turn: 1 }],
        ...box.faces.map((r, i) => [cards[i + 1], r, {}]),
      ];
      const [next, r, opts] = this.warm.shift() ?? [];
      if (next) {
        ctx.globalAlpha = 0;
        drawCard(ctx, next, state, r, { ...look, ...opts });
        ctx.globalAlpha = 1;
      }
      return waiting || null;
    }

    const m = cardMoment(ms, reduceFlashing);
    const r = box.card;
    // The creature of the guest is out of its picture from its step on; the glass stays empty while it is on the stage.
    const out = card.kind === "creature" && card.creature === this.guest && m.step > 0;
    const big = (k, opts) => {
      ctx.globalAlpha = m.alpha * k;
      drawCard(ctx, card, state, r, { ...look, open: true, turn: m.turn, ...opts });
    };
    this.kitPress(ctx, this.controls.find((x) => x.id === "card"), () => {
      const [cx, cy, size] = [r.x + r.width / 2, r.y + r.height / 2, 1 + 0.03 * m.lift];
      ctx.translate(cx + m.slide * (this.width / this.transform.scale - r.x), cy);
      ctx.scale(size, size);
      ctx.translate(-cx, -cy);
      if (m.light < 1) big(1, { lit: false });
      if (m.light > 0) big(m.light, { live: out });
      ctx.globalAlpha = m.alpha * m.light;
      if (!this.seen) this.kitLabel(ctx, "NEW", r.x + r.width, r.y + 10, { color: COLORS.accent, align: "right" }); // left it runs into the title
    });

    ctx.save();
    ctx.globalAlpha = clamp01((ms - this.times.shown) / MOTION.fadeMs);
    if (ctx.globalAlpha > 0) {
      box.faces.slice(0, this.facesShown).forEach((f, i) => this.kitPress(ctx, this.controls.find((x) => x.id === `face:${i}`), () => drawCard(ctx, cards[i + 1], state, f, look)));
      if (box.more) this.kitPress(ctx, this.controls.find((x) => x.id === "more"), () => label(ctx, `+${box.more.count}`, box.more.rect.x + 24, box.more.rect.y + 32, { size: TYPE.t1, display: true, color: COLORS.muted, align: "center" }));
    }
    ctx.restore();
    this.facesShown = Math.min(box.faces.length, this.facesShown + 1);

    if (!this.guest) return null;
    if (m.step === 0) return waiting;
    // It steps out of the card and goes dark there, then lights up on the stage and plays its win. It never crosses
    // the text column between them: the hero layer is drawn over this canvas.
    const there = m.step >= 0.5;
    const { x, feetY } = there ? { x: stage.guestX, feetY: FEET_Y } : cardRig(ctx, card, state, r); // a swap skips to the end
    const light = there ? 2 * m.step - 1 : 1 - 2 * m.step;
    return {
      slot: "result-guest", heroId: lookOf(this.progress, this.guest), x, feetY, facing: 1, dim: m.alpha * light * (won ? 1 : LOSS_DIM),
      rim: won ? COLORS.p1 : COLORS.dim, win: there && won && !this.seen,
    };
  }

  // Breakdown rows fade in one after another, then the rank line as the next step; at once with REDUCE FLASHING.
  drawStars(ctx, r, s) {
    const quiet = Boolean(getSettings().reduceFlashing);
    const fade = (step) => (quiet || this.seen ? 1 : EASE.outQuad((this.ms - MOTION.fadeMs * step) / MOTION.baseMs));
    glass(ctx, r, { stroke: COLORS.line, radius: RADII.panel });
    const x = r.x + ROWS.inset;
    this.kitLabel(ctx, "STARS", x, r.y + ROWS.head, { color: COLORS.muted, owner: r });
    const coins = this.kept && s.coins ? s.coins.to - s.coins.from : 0;
    if (coins) this.kitLine(ctx, [{ glyph: "coin", r: 7 }, { text: `+${coins}` }], r.x + r.width - ROWS.inset, r.y + ROWS.head, { align: "right", owner: r });
    const grows = this.kept && s.grows > 0; // the toys on the planet can grow one more step (hero/dots/world.js)
    const rows = [...starRows(s.breakdown, STAR_ROWS_MAX - (grows ? 1 : 0)), ...(grows ? [{ label: "TOYS CAN GROW", stars: s.grows, plain: true }] : [])];
    const starX = r.x + r.width - ROWS.inset - STAR_R.small; // the star's right edge on the panel's text inset
    rows.forEach((b, i) => {
      ctx.save();
      ctx.globalAlpha = fade(i);
      const y = r.y + ROWS.first + i * ROWS.pitch;
      this.kitLabel(ctx, b.label, x, y, { owner: r });
      this.kitLabel(ctx, `+${b.stars}`, starX - STAR_R.small - SPACE.s1, y, { color: COLORS.accent, align: "right", owner: r });
      if (!b.plain) star(ctx, starX, y, STAR_R.small);
      ctx.restore();
    });
    if (this.kept && s.rankTo !== s.rankFrom) {
      const up = s.rankTo > s.rankFrom;
      ctx.save();
      ctx.globalAlpha = fade(rows.length);
      this.kitLabel(ctx, `BOT RANK ${up ? "UP" : "DOWN"}: ${BOT_RANKS[s.rankTo]}`, x, r.y + ROWS.first + STAR_ROWS_MAX * ROWS.pitch, {
        color: up ? COLORS.p2 : COLORS.muted,
        owner: r,
      });
      ctx.restore();
    }
  }

  // The road now: the count counts up (outQuart) and the bar steps (inOutCubic) over MOTION.slowMs, after the rows
  // start, as on Home after a match; with REDUCE FLASHING the new value at once. fresh: the new items once it is full.
  roadNow(s) {
    const quiet = Boolean(getSettings().reduceFlashing) || this.seen;
    const k = quiet ? 1 : clamp01((this.ms - MOTION.slowMs) / MOTION.slowMs);
    const gain = this.kept ? s.starsTo - s.starsFrom : 0;
    const stars = Math.round(s.starsFrom + gain * EASE.outQuart(k));
    return {
      quiet, stars, road: roadProgress(stars, this.progress), fraction: roadProgress(s.starsFrom + gain * EASE.inOutCubic(k), this.progress).fraction,
      fresh: this.kept && k >= 1 ? s.unlocked : [],
    };
  }

  // The road beside a new card: the total, the bar, and the new item or the next one.
  drawRoadLine(ctx, r, s) {
    const { stars, road, fraction, fresh } = this.roadNow(s);
    const y = r.y + r.height / 2;
    const w = this.kitLine(ctx, [{ glyph: "star", r: STAR_R.small, color: COLORS.accent }, { text: String(stars) }], r.x, y);
    this.progressBar(ctx, rect(r.x + w + SPACE.s3, y - 2, 64, 4), fraction);
    // A new creature, or an item of a new road card, has its card: then the line names the next step.
    const carded = new Set(this.cards.flatMap((c) => ROAD_ITEMS.get(c.id) ?? []));
    const item = fresh.filter((u) => u.kind !== "hero" && !carded.has(`${u.kind}:${u.id}`)).at(-1);
    const text = item ? `NEW ${KIND_NAMES[item.kind]}: ${itemName(item.kind, item.id)}`
      : road.next ? `${road.next.stars - stars} TO GO: ${itemName(road.next.kind, road.next.id)}` : "ROAD DONE";
    this.kitLabel(ctx, text, r.x + r.width, y, { color: item ? COLORS.accent : COLORS.muted, align: "right" });
  }

  drawRoad(ctx, r, s) {
    const { quiet, stars, road, fraction, fresh } = this.roadNow(s);
    glass(ctx, r, { stroke: COLORS.line, radius: RADII.panel });
    const x = r.x + ROWS.inset;
    this.kitLabel(ctx, "STAR ROAD", x, r.y + ROWS.head, { color: COLORS.muted, owner: r });
    const count = [{ glyph: "star", r: STAR_R.count, color: COLORS.accent }, { text: String(stars), size: TYPE.t1, role: "display" }];
    this.kitLine(ctx, count, r.x + r.width - ROWS.inset, r.y + ROWS.head, { align: "right", owner: r });
    this.progressBar(ctx, rect(x, r.y + ROWS.bar, r.width - ROWS.inset * 2, ROWS.barH), fraction);

    if (fresh.length) {
      // The unlock reveal: the new item's card lights up (MOTION.revealMs; at once with REDUCE FLASHING).
      const doneAtMs = MOTION.slowMs * 2;
      const lit = quiet ? 1 : EASE.outQuad((this.ms - doneAtMs) / MOTION.revealMs);
      const card = rect(r.x + UNLOCK.inset, r.y + UNLOCK.top, r.width - UNLOCK.inset * 2, UNLOCK.height);
      // The accent stays on NEW <KIND>; an accent stroke means selection (direction 3), so the card takes lineStrong.
      ctx.save();
      ctx.globalAlpha = lit;
      panel(ctx, card, { fill: COLORS.accentSoft, stroke: COLORS.lineStrong, radius: RADII.control, width: 2 });
      // A map shows first (maps sit 3+ steps apart, so at most one per match); the rest are all worn on the creature screen.
      const u = fresh.find((f) => f.kind === "map") ?? fresh[fresh.length - 1];
      const cx = card.x + UNLOCK.pad;
      this.kitLabel(ctx, `NEW ${KIND_NAMES[u.kind]}`, cx, card.y + UNLOCK.kind, { color: COLORS.accent, owner: card });
      // Two or more steps in one match: the count of the rest sits on the right of the NEW line (they are all worn
      // on the creature screen); the hint keeps saying where the item on the card is.
      const more = "MORE";
      if (fresh.length > 1) this.kitLabel(ctx, `+${fresh.length - 1} ${more}`, card.x + card.width - UNLOCK.pad, card.y + UNLOCK.kind, { color: COLORS.muted, align: "right", owner: card });
      this.kitLabel(ctx, itemName(u.kind, u.id), cx, card.y + UNLOCK.name, { size: TYPE.d2, role: "display", owner: card });
      this.kitLabel(ctx, u.kind === "map" ? "PLAY IT IN FREE DUEL" : u.kind === "hero" ? "PICK IT IN THE HALL" : "IT IS IN THE WORKSHOP", cx, card.y + UNLOCK.hint, { color: COLORS.muted, owner: card });
      ctx.restore();
    } else if (road.next) {
      const left = road.next.stars - stars;
      this.kitLabel(ctx, `NEXT: ${KIND_NAMES[road.next.kind]}`, x, r.y + ROWS.nextKind, { color: COLORS.muted, owner: r });
      this.kitLabel(ctx, itemName(road.next.kind, road.next.id), x, r.y + ROWS.nextName, { size: TYPE.t1, role: "display", owner: r });
      this.kitLabel(ctx, `${left} ${left === 1 ? "STAR" : "STARS"} TO GO`, x, r.y + ROWS.toGo, { color: COLORS.accent, owner: r });
    } else {
      this.kitLabel(ctx, "ROAD DONE", x, r.y + ROWS.done, { size: TYPE.t1, owner: r });
    }
  }
}
