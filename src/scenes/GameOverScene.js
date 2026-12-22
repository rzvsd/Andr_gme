import { BOT_RANKS, dailyFor, dayKey, equip, isUnlocked, loadProgress, roadProgress, saveProgress, shareText } from "../config/progress.js";
import { CARDS, ROAD_CARDS, cardDef, cardProgress } from "../hero/lantern/cards.js";
import { wearsGlowUp } from "../hero/lantern/glowups.js";
import { cardRect, cardRig, cardStills, drawCard, isCardLit } from "../ui/lanternCard.js";
import { ScreenBase, bar, label, panel, rect, star } from "../ui/uiKit.js";
import { itemName, KIND_NAMES } from "../ui/itemNames.js";
import { shareText as shareCard } from "../platform/share.js";
import { COLORS, MOTION, withAlpha } from "../theme/tokens.js";

// Result: who won, the stars this match earned, the Star Road filling up, anything new it unlocked, and how the
// bot rank moved. REMATCH is the main action; after the Daily Duel it is SHARE.
// A new lantern card takes the place of the Star Road panel and plays its moment (DDC 7.8). A new creature then steps
// out of its card to the player's fighter; it is the "guest" below.

const FEET_Y = 292;
const ALONE = { x: 150, rig: 150 };
const PAIR = { x: 104, guestX: 222, rig: 128 }; // the player's fighter and the guest
const OFF_STAGE_X = -400; // a guest whose rig is made before it shows stands here, out of the view
const LOSS_DIM = 0.45; // the creatures on the stage after a lost match
const FILL_SECONDS = 1.1;
const INTRO_SECONDS = 2; // the stars, the road and its reveal are done (0.4 + FILL_SECONDS + 0.3)
// A finger still hammering SHOOT when the match ends must not press a button here.
const INPUT_GUARD_SECONDS = 0.8;
export const SKIP_GUARD_SECONDS = 0.3; // after a tap skips the card moment, the next tap on the card waits this long

const CARD_W = 225; // the smallest card whose detail side holds every text
const SMALL_CARD_W = 48;
const MAX_FACES = 4;
// The pictures of the cards are dimmed (drawCard `dim`), so the whitest point of a card stays under the light of the
// primary button (DDC 7.8). The text is not, so it keeps its contrast.
const PICTURE_ALPHA = 0.78;
const ROAD_ITEMS = new Map(ROAD_CARDS.map((r) => [`road.${r.id}`, r.items])); // "kind:id" of every item of a road card

// cards: how many new cards. guest: one of them is a creature. The buttons never move between the cases.
export function buildResultLayout({ cards = 0, guest = false } = {}) {
  const others = Math.max(0, cards - 1);
  const faces = others > MAX_FACES ? MAX_FACES - 1 : others;
  const face = (i) => cardRect(48 + i * (SMALL_CARD_W + 8), 323, SMALL_CARD_W);
  return {
    title: { x: 300, y: 70 },
    stars: rect(300, 120, 300, 156),
    road: cards ? null : rect(616, 120, 235, 156),
    roadLine: cards ? rect(300, 282, 300, 18) : null,
    nextLine: { x: 300, y: cards ? 309 : 300 },
    card: cards ? cardRect(621, 15, CARD_W) : null,
    faces: Array.from({ length: faces }, (_, i) => face(i)),
    more: others > faces ? { count: others - faces, rect: face(faces) } : null,
    primary: rect(300, 323, 300, 64),
    play: guest ? rect(616, 323, 113, 64) : null,
    secondary: guest ? rect(737, 323, 114, 64) : rect(616, 323, 235, 64),
  };
}

const clamp01 = (k) => Math.min(1, Math.max(0, k));
const easeOut = (k) => 1 - (1 - k) ** 3;

// The card moment, ms from its start (DDC 7.8): slide in 250, light up 300, turn 300, settle 150; then a creature steps
// out for 500 and starts its win, which has the rest of the 1,000. With reduceFlashing the card fades in as it ends,
// in 400. The moment starts when the input guard ends, so REMATCH works from its first frame.
export const CARD_START_MS = INPUT_GUARD_SECONDS * 1000;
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

// The unearned card with the largest part of its rule done, as one line: "WIN WITH 2 MORE CREATURES: GLINT". The words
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
  if (card.target > 1) rule = rule.replace(/\d+/, `${left} MORE`);
  if (left === 1) rule = rule.replace(/\b(DUEL|GOAL|CREATURE)S\b/, "$1");
  if (card.title.split(" ").every((word) => rule.includes(word))) return rule; // "FIND BOTH SECRETS IN TOWER"
  return `${rule}: ${card.id.startsWith("moment.glowup.") ? "GLOW-UP" : card.title}`; // the rule of a glow-up names the creature
}

export class GameOverScene extends ScreenBase {
  onEnter(game, transition) {
    this.enterBase(game);
    const payload = transition?.payload ?? transition ?? {};
    this.result = payload;
    this.summary = payload.progress ?? null;
    this.progress = loadProgress();
    this.daily = Boolean(payload.daily);
    // seen: back from the Lantern Book, so the screen opens as it ended. No finger is on SHOOT then.
    this.seen = Boolean(payload.seen);
    this.t = this.seen ? INTRO_SECONDS : 0;
    this.toast = null;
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
    this.box = buildResultLayout({ cards: this.cards.length, guest: Boolean(this.guest) });
    const { box } = this;
    // Back from the book the moment is over, so its pictures were not made ahead: the big card makes its still in the
    // first frame and each small card in a frame of its own after it.
    this.facesShown = this.seen ? 0 : box.faces.length;
    const scene = this;
    const early = () => scene.cardMs < scene.times.shown;
    this.controls = [
      this.daily
        ? { id: "share", rect: box.primary, kind: "primary", onPress: () => this.share() }
        : { id: "rematch", rect: box.primary, kind: "primary", onPress: (g) => this.rematch(g) },
      { id: "menu", rect: box.secondary, onPress: (g) => g?.switchScene?.("menu") },
      ...(box.card ? [{ id: "card", rect: box.card, get disabled() { return scene.cardMs >= scene.times.end && !scene.hasBook(); }, onPress: (g) => this.pressCard(g) }] : []),
      ...(box.play ? [{ id: "play", rect: box.play, get disabled() { return early() || !isUnlocked(scene.progress, "hero", scene.guest); }, onPress: () => this.playGuest() }] : []),
      ...box.faces.map((r, i) => ({ id: `face:${i}`, rect: r, get disabled() { return early(); }, onPress: (g) => this.pressFace(g, i + 1) })),
      ...(box.more ? [{ id: "more", rect: box.more.rect, get disabled() { return early(); }, onPress: (g) => this.pressMore(g) }] : []),
    ];
    this.onKeyDown = (event) => {
      if (this.t < INPUT_GUARD_SECONDS) return;
      if (event.code === "Enter" || event.code === "Space") this.controls[0].onPress(this.game);
      else if (event.code === "Escape") this.game?.switchScene?.("menu");
    };
    window.addEventListener("keydown", this.onKeyDown);
  }

  onExit() {
    window.removeEventListener("keydown", this.onKeyDown);
    cardStills.clear();
    this.exitBase();
  }

  handlePointerDown(pointer) {
    if (this.t < INPUT_GUARD_SECONDS) return true;
    return super.handlePointerDown(pointer);
  }

  rematch(game) {
    const p = loadProgress();
    game?.switchScene?.("versus", { daily: false, map: p.equipped.map, botRank: p.botRank });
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
    return Boolean(game?.switchScene?.("book", { ...(card && { card: card.id }), back }));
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

  async share() {
    const p = loadProgress();
    const result = await shareCard(shareText(p, dailyFor(p.daily.day ?? dayKey())));
    if (result === "copied") this.toast = { text: "COPIED. PASTE IT TO A FRIEND", t: 2.5 };
  }

  update(dt) {
    this.tickPress(dt);
    this.t += Math.max(0, Number(dt) || 0);
    this.cardMs += Math.max(0, Number(dt) || 0) * 1000;
    if (this.toast) {
      this.toast.t -= dt;
      if (this.toast.t <= 0) this.toast = null;
    }
  }

  render(ctx, _alpha, game) {
    const s = this.summary;
    const box = this.box;
    const won = Boolean(s?.won ?? this.result?.versus?.winnerIndex === 0);
    const stats = this.result?.stats ?? {};
    const c = (id) => this.controls.find((x) => x.id === id);
    this.beginBox(ctx);

    // Left: your fighter, lit on a win, dimmed on a loss.
    const stage = this.guest ? PAIR : ALONE;
    this.spotlight(ctx, stage.x, FEET_Y, stage.rig, won ? COLORS.p1 : COLORS.dim, won ? 0.18 : 0.08);

    // Title and score.
    ctx.save();
    if (won) {
      ctx.shadowColor = COLORS.p1Glow;
      ctx.shadowBlur = 24;
    }
    label(ctx, won ? "YOU WIN" : "BOT WINS", box.title.x, box.title.y, { size: 56, display: true, color: won ? COLORS.p1 : COLORS.p2 });
    ctx.restore();
    const map = this.result?.map ? itemName("map", this.result.map) : "";
    const rank = Number.isFinite(this.result?.botRank) ? BOT_RANKS[this.result.botRank] : "BOT";
    const head = (this.daily ? [`DAILY #${dailyFor(dayKey()).number}`, map] : [map, `VS ${rank}`]).filter(Boolean).join(" · ");
    label(ctx, `${stats.p1Kills ?? 0} - ${stats.p2Kills ?? 0}`, box.title.x + 2, box.title.y + 38, { size: 24, display: true });
    label(ctx, head, box.title.x + 86, box.title.y + 39, { size: 12, color: COLORS.muted });

    if (s) {
      this.drawStars(ctx, box.stars, s);
      if (box.road) this.drawRoad(ctx, box.road, s);
      else this.drawRoadLine(ctx, box.roadLine, s);
      const line = this.notSaved ? "NOT SAVED ON THIS PHONE" : this.nextLine;
      if (line) label(ctx, line, box.nextLine.x, box.nextLine.y, { size: 11, color: this.notSaved ? COLORS.text : COLORS.muted });
    }
    const guest = this.cards.length ? this.drawCards(ctx, game, stage, won) : null;

    if (this.daily) this.button(ctx, c("share"), "SHARE", "YOUR DAILY CARD", "primary");
    else this.button(ctx, c("rematch"), "REMATCH", s && this.kept && s.rankTo !== s.rankFrom ? `NEXT: VS ${BOT_RANKS[s.rankTo]}` : `VS ${BOT_RANKS[this.progress.botRank]}`, "primary");
    this.button(ctx, c("menu"), "MENU");
    const shown = clamp01((this.cardMs - this.times.shown) / MOTION.fadeMs);
    if (box.play && shown > 0 && isUnlocked(this.progress, "hero", this.guest)) {
      const on = this.progress.equipped.hero === this.guest;
      c("play").highlight = on;
      ctx.globalAlpha = shown;
      this.button(ctx, c("play"), on ? "ON" : "PLAY IT");
      ctx.globalAlpha = 1;
    }

    if (this.toast) {
      panel(ctx, rect(300, 285, 300, 30), { fill: withAlpha(COLORS.bg, 0.95), stroke: COLORS.lineStrong, radius: 15 });
      label(ctx, this.toast.text, 450, 300.5, { size: 11, align: "center" });
    }
    this.endBox(ctx);

    const look = this.result?.playerLook ?? this.progress.equipped.hero;
    this.renderHeroes(game, stage.rig, [
      {
        slot: "result-p1", heroId: look, x: stage.x, feetY: FEET_Y, facing: 1, dim: won ? 1 : LOSS_DIM, rim: won ? COLORS.p1 : COLORS.dim, win: won && !this.seen,
        glowUp: wearsGlowUp(this.progress, String(look).split("~")[0]),
      },
      ...(guest ? [guest] : []),
    ]);
  }

  // The big card in its moment, then the small ones. Returns the guest for renderHeroes.
  drawCards(ctx, game, stage, won) {
    const { box, cards, cardState: state, cardMs: ms, reduceFlashing } = this;
    const card = cards[0];
    const look = { px: this.transform.scale * (Number(game?.dpr) || 1), nowMs: this.t * 1000, reduceFlashing, dim: PICTURE_ALPHA };
    // Before it shows, the guest stands out of the view: its rig is made then, not in the moment.
    const waiting = this.guest && { slot: "result-guest", heroId: this.guest, x: OFF_STAGE_X, feetY: FEET_Y, facing: 1, dim: 0, win: false };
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
    this.withPress(ctx, this.controls.find((x) => x.id === "card"), () => {
      const [cx, cy, size] = [r.x + r.width / 2, r.y + r.height / 2, 1 + 0.03 * m.lift];
      ctx.translate(cx + m.slide * (this.width / this.transform.scale - r.x), cy);
      ctx.scale(size, size);
      ctx.translate(-cx, -cy);
      if (m.light < 1) big(1, { lit: false });
      if (m.light > 0) big(m.light, { live: out });
      ctx.globalAlpha = m.alpha * m.light;
      if (!this.seen) label(ctx, "NEW", r.x, r.y + 10, { size: 11, color: COLORS.accent });
    });

    ctx.save();
    ctx.globalAlpha = clamp01((ms - this.times.shown) / MOTION.fadeMs);
    if (ctx.globalAlpha > 0) {
      box.faces.slice(0, this.facesShown).forEach((f, i) => this.withPress(ctx, this.controls.find((x) => x.id === `face:${i}`), () => drawCard(ctx, cards[i + 1], state, f, look)));
      if (box.more) this.withPress(ctx, this.controls.find((x) => x.id === "more"), () => label(ctx, `+${box.more.count}`, box.more.rect.x + 24, box.more.rect.y + 32, { size: 16, display: true, color: COLORS.muted, align: "center" }));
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
      slot: "result-guest", heroId: this.guest, x, feetY, facing: 1, dim: m.alpha * light * (won ? 1 : LOSS_DIM),
      rim: won ? COLORS.p1 : COLORS.dim, win: there && won && !this.seen,
    };
  }

  drawStars(ctx, r, s) {
    panel(ctx, r);
    label(ctx, "STARS", r.x + 16, r.y + 20, { size: 12, color: COLORS.muted });
    const shown = s.breakdown.slice(0, 4);
    shown.forEach((b, i) => {
      const appear = Math.min(1, Math.max(0, (this.t - 0.15 * i) / 0.25));
      ctx.globalAlpha = appear;
      const y = r.y + 48 + i * 24;
      label(ctx, b.label, r.x + 16, y, { size: 11 });
      label(ctx, `+${b.stars}`, r.x + r.width - 30, y, { size: 12, color: COLORS.accent, align: "right" });
      star(ctx, r.x + r.width - 20, y, 5);
      ctx.globalAlpha = 1;
    });
    if (this.kept && s.rankTo !== s.rankFrom) {
      const up = s.rankTo > s.rankFrom;
      label(ctx, up ? `BOT RANK UP: ${BOT_RANKS[s.rankTo]}` : `BOT RANK DOWN: ${BOT_RANKS[s.rankTo]}`, r.x + 16, r.y + r.height - 16, {
        size: 11,
        color: up ? COLORS.p2 : COLORS.muted,
      });
    }
  }

  // The stars on the road now, and the new items once it is full.
  roadNow(s) {
    const k = clamp01((this.t - 0.4) / FILL_SECONDS);
    const stars = this.kept ? Math.round(s.starsFrom + (s.starsTo - s.starsFrom) * easeOut(k)) : s.starsFrom;
    return { stars, road: roadProgress(stars), fresh: this.kept && k >= 1 ? s.unlocked : [] };
  }

  // The road beside a new card: the total, the bar, and the new item or the next one.
  drawRoadLine(ctx, r, s) {
    const { stars, road, fresh } = this.roadNow(s);
    const y = r.y + r.height / 2;
    star(ctx, r.x + 6, y, 6);
    label(ctx, String(stars), r.x + 18, y + 0.5, { size: 12 });
    bar(ctx, rect(r.x + 52, y - 3, 80, 6), road.fraction);
    // A new creature, or an item of a new road card, has its card: then the line names the next step.
    const carded = new Set(this.cards.flatMap((c) => ROAD_ITEMS.get(c.id) ?? []));
    const item = fresh.filter((u) => u.kind !== "hero" && !carded.has(`${u.kind}:${u.id}`)).at(-1);
    const text = item ? `NEW ${KIND_NAMES[item.kind]}: ${itemName(item.kind, item.id)}`
      : road.next ? `${road.next.stars - stars} TO GO: ${itemName(road.next.kind, road.next.id)}` : "ROAD COMPLETE";
    label(ctx, text, r.x + r.width, y + 0.5, { size: 11, color: item ? COLORS.accent : COLORS.muted, align: "right" });
  }

  drawRoad(ctx, r, s) {
    panel(ctx, r);
    const { stars, road, fresh } = this.roadNow(s);
    label(ctx, "STAR ROAD", r.x + 16, r.y + 20, { size: 12, color: COLORS.muted });
    star(ctx, r.x + r.width - 50, r.y + 20, 7);
    label(ctx, String(stars), r.x + r.width - 16, r.y + 21, { size: 16, display: true, align: "right" });
    bar(ctx, rect(r.x + 16, r.y + 40, r.width - 32, 10), road.fraction);

    if (fresh.length) {
      // The unlock reveal: a light comes on over the new item.
      const glowT = Math.min(1, (this.t - 0.4 - FILL_SECONDS) / 0.3);
      const card = rect(r.x + 12, r.y + 62, r.width - 24, 82);
      ctx.save();
      ctx.shadowColor = COLORS.accentGlow;
      ctx.shadowBlur = 24 * glowT;
      panel(ctx, card, { fill: withAlpha(COLORS.accent, 0.1 * glowT), stroke: withAlpha(COLORS.accent, glowT), radius: 12, width: 2 });
      ctx.restore();
      const u = fresh[fresh.length - 1];
      label(ctx, `NEW ${KIND_NAMES[u.kind]}`, card.x + 14, card.y + 20, { size: 11, color: COLORS.accent });
      label(ctx, itemName(u.kind, u.id), card.x + 14, card.y + 46, { size: 24, display: true });
      label(ctx, u.kind === "map" ? "PICK IT ON HOME" : "WEAR IT IN THE LOCKER", card.x + 14, card.y + 68, { size: 11, color: COLORS.muted });
    } else if (road.next) {
      label(ctx, `NEXT: ${KIND_NAMES[road.next.kind]}`, r.x + 16, r.y + 76, { size: 11, color: COLORS.muted });
      label(ctx, itemName(road.next.kind, road.next.id), r.x + 16, r.y + 98, { size: 16, display: true });
      label(ctx, `${road.next.stars - stars} ${road.next.stars - stars === 1 ? "STAR" : "STARS"} TO GO`, r.x + 16, r.y + 124, { size: 11, color: COLORS.accent });
    } else {
      label(ctx, "ROAD COMPLETE", r.x + 16, r.y + 80, { size: 13 });
    }
  }
}
