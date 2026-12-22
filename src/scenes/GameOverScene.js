import { BOT_RANKS, GOALS, dailyFor, dayKey, loadProgress, progressSaved, roadProgress, shareText } from "../config/progress.js";
import { getSettings } from "../config/settings.js";
import { RESULT_INPUT_GUARD_SECONDS } from "../config/constants.js";
import { ScreenBase, panel, rect, star } from "../ui/uiKit.js";
import { itemName, KIND_NAMES } from "../ui/itemNames.js";
import { getHeroDef } from "./versus/versusHeroLayer.js";
import { shareText as shareCard } from "../platform/share.js";
import * as haptics from "../platform/haptics.js";
import { COLORS, EASE, MOTION, RADII, SPACE, STAR_R, TYPE } from "../theme/tokens.js";

// Result: who won, the stars this match earned, the Star Road filling up, anything new it unlocked, and how the
// bot rank moved. REMATCH is the main action; after the Daily Duel it is SHARE.
// Kit parts (DESIGN-DIRECTION.md 5.5): the primary and secondary buttons, kit labels at real px (no size 11 or 13),
// COPIED in place of SHARE, the kit progress bar. The rest keeps the old Result look: team colours, the d0 title,
// the spotlight, the two panels, and its timing: rows MOTION.fadeMs apart, the road fill after MOTION.slowMs (the old
// 0.15 s and 0.4 s). Gone on purpose: the raw-blur glows on the win title and the unlock card (the lint bans a raw
// blur; the kit keeps glow for the primary only).

const FIGHTER = { x: 150, feetY: 292, rig: 150 };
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

export function buildResultLayout(daily) {
  return {
    // The d0 title sits 16 higher than before and the score line 7, so at 800x360 (type at real px) the score
    // line has clear space to the title (em boxes apart, not only the glyphs) and to the STARS panel.
    title: { x: 300, y: 54 },
    score: { x: 302, y: 101 },
    stars: rect(300, 120, 300, 156),
    road: rect(616, 120, 235, 156),
    primary: rect(300, 300, 300, 64),
    secondary: rect(616, 300, 235, 64),
    daily,
  };
}

export class GameOverScene extends ScreenBase {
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
        this.game?.switchScene?.("menu");
      }
    };
  }

  onEnter(game, transition) {
    this.enterBase(game);
    const payload = transition?.payload ?? transition ?? {};
    this.result = payload;
    this.summary = payload.progress ?? null;
    this.progress = loadProgress();
    // A Daily finished after midnight counts as a normal match (recordMatch): then Result is a normal Result.
    this.daily = Boolean(payload.daily) && this.summary?.dailyCounted !== false;
    this.dailyLate = Boolean(payload.daily) && !this.daily; // the head says why it is not the Daily any more
    // Storage refused the match save (TowerScene saves just before it opens Result): say so, do not look saved.
    this.unsaved = Boolean(this.summary) && !progressSaved();
    this.won = Boolean(this.summary?.won ?? payload.versus?.winnerIndex === 0);
    this.t = 0; // dt clock, for the input guard
    this.visit = {}; // a share that resolves after the player left this Result must not mark the next one
    this.enterAtMs = nowMs(); // animation clock, read in render
    this.box = buildResultLayout(this.daily);
    const box = this.box;
    const menu = { id: "menu", touch: box.secondary, onPress: (g) => g?.switchScene?.("menu") };
    this.controls = this.daily
      ? [{ id: "share", kind: "primary", touch: box.primary, onPress: () => this.share() }, menu]
      : [{ id: "rematch", kind: "primary", touch: box.primary, onPress: (g) => this.rematch(g) }, menu];
    if (this.won) haptics.win();
    globalThis.window?.addEventListener("keydown", this.onKeyDown);
  }

  onExit() {
    globalThis.window?.removeEventListener("keydown", this.onKeyDown);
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
    const p = loadProgress();
    game?.switchScene?.("versus", { daily: false, map: p.equipped.map, botRank: p.botRank });
  }

  // The card comes from this match's summary (the Daily it counted), so a refused save still shares; the saved
  // state is the fallback.
  async share() {
    const visit = this.visit;
    const s = this.summary;
    const p = s?.dailyResult ? { daily: s.dailyResult } : loadProgress();
    const text = shareText(p, dailyFor(s?.dailyResult ? s.dailyDay : p.daily.day ?? dayKey()));
    if (!text) return; // nothing to share: never an empty text, never COPIED
    const result = await shareCard(text);
    if (result === "copied" && visit === this.visit && this.game) this.markCopied("share");
  }

  update(dt) {
    this.tickPress(dt);
    this.t += Math.max(0, Number(dt) || 0);
  }

  // Milliseconds since the scene opened, from performance.now() so animations step at the display rate.
  get ms() {
    return nowMs() - this.enterAtMs;
  }

  render(ctx, _alpha, game) {
    const s = this.summary;
    const box = this.box;
    const won = this.won;
    const stats = this.result?.stats ?? {};
    const c = (id) => this.controls.find((x) => x.id === id);
    this.beginBox(ctx);

    // Left: your fighter, lit on a win, dimmed on a loss.
    this.spotlight(ctx, FIGHTER.x, FIGHTER.feetY, FIGHTER.rig, won ? COLORS.p1 : COLORS.dim, won ? 0.18 : 0.08);

    // Title and score.
    this.kitLabel(ctx, won ? "YOU WIN" : "BOT WINS", box.title.x, box.title.y, { size: TYPE.d0, role: "display", color: won ? COLORS.p1 : COLORS.p2 });
    const map = this.result?.map ? itemName("map", this.result.map) : "";
    const rank = Number.isFinite(this.result?.botRank) ? BOT_RANKS[this.result.botRank] : "BOT";
    // The Daily's number is the day it counted on (from recordMatch), not today after midnight.
    const dailyDay = this.summary?.dailyDay ?? this.progress.daily.day ?? dayKey();
    const head = this.daily ? `DAILY #${dailyFor(dailyDay).number} · ${map}` : this.dailyLate ? "DAILY ENDED AT MIDNIGHT" : `${map} · VS ${rank}`;
    const scoreW = this.kitLabel(ctx, `${stats.p1Kills ?? 0} \u2013 ${stats.p2Kills ?? 0}`, box.score.x, box.score.y, { size: TYPE.d2, role: "display" });
    this.kitLabel(ctx, head, box.score.x + scoreW + 16, box.score.y, { color: COLORS.muted });

    if (s) {
      this.drawStars(ctx, box.stars, s);
      this.drawRoad(ctx, box.road, s);
    }

    if (this.daily) this.primary(ctx, c("share"), "SHARE", { sub: "YOUR DAILY CARD" });
    else {
      // REMATCH plays the saved rank (the rank line's rankTo) on the equipped map; NEXT: when that is not the bot just
      // played (rank moved, replayed tutorial, a Daily after midnight), with the map's name when that differs too.
      const next = s?.rankTo ?? this.progress.botRank;
      const nextMap = this.progress.equipped.map;
      const newMap = Boolean(this.result?.map) && this.result.map !== nextMap;
      const moved = newMap || (s && s.rankTo !== s.rankFrom) || (Number.isFinite(this.result?.botRank) && this.result.botRank !== next);
      const vs = `${newMap ? `${itemName("map", nextMap)} · ` : ""}VS ${BOT_RANKS[next]}`;
      this.primary(ctx, c("rematch"), "REMATCH", { sub: `${moved ? "NEXT: " : ""}${vs}` });
    }
    this.secondary(ctx, c("menu"), "MENU");

    // The rig draws on its own canvas, so it can go first; without WebGL a disc in the hero colour stands in (as Home).
    const look = this.result?.playerLook ?? this.progress.equipped.hero;
    const drawn = this.renderHeroes(game, FIGHTER.rig, [
      { slot: "result-p1", heroId: look, x: FIGHTER.x, feetY: FIGHTER.feetY, facing: 1, dim: won ? 1 : 0.45, rim: won ? COLORS.p1 : COLORS.dim },
    ]);
    if (!drawn) {
      ctx.save();
      ctx.globalAlpha = won ? 1 : 0.45;
      ctx.beginPath();
      ctx.arc(FIGHTER.x, FIGHTER.feetY - FIGHTER.rig * 0.4, FIGHTER.rig * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = getHeroDef(look).palette?.body ?? COLORS.muted;
      ctx.fill();
      ctx.restore();
    }
    this.endBox(ctx);
  }

  // Breakdown rows fade in one after another (MOTION.fadeMs apart, MOTION.baseMs each), then the rank line as the
  // next step; all at once with REDUCE FLASHING.
  drawStars(ctx, r, s) {
    const quiet = Boolean(getSettings().reduceFlashing);
    const fade = (step) => (quiet ? 1 : EASE.outQuad((this.ms - MOTION.fadeMs * step) / MOTION.baseMs));
    panel(ctx, r);
    const x = r.x + ROWS.inset;
    this.kitLabel(ctx, "STARS", x, r.y + ROWS.head, { color: COLORS.muted, owner: r });
    if (this.unsaved) this.kitLabel(ctx, "NOT SAVED", r.x + r.width - ROWS.inset, r.y + ROWS.head, { color: COLORS.muted, align: "right", owner: r });
    const rows = starRows(s.breakdown);
    const starX = r.x + r.width - ROWS.inset - STAR_R.small; // the star's right edge on the panel's text inset
    rows.forEach((b, i) => {
      ctx.save();
      ctx.globalAlpha = fade(i);
      const y = r.y + ROWS.first + i * ROWS.pitch;
      this.kitLabel(ctx, b.label, x, y, { owner: r });
      this.kitLabel(ctx, `+${b.stars}`, starX - STAR_R.small - SPACE.s1, y, { color: COLORS.accent, align: "right", owner: r });
      star(ctx, starX, y, STAR_R.small);
      ctx.restore();
    });
    if (s.rankTo !== s.rankFrom) {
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

  // The road fills after the rows start: the bar steps over MOTION.slowMs (inOutCubic), the count counts up
  // (outQuart), as on Home after a match (DESIGN-DIRECTION.md 4). REDUCE FLASHING: the new value at once.
  drawRoad(ctx, r, s) {
    const quiet = Boolean(getSettings().reduceFlashing);
    panel(ctx, r);
    const k = quiet ? 1 : Math.min(1, Math.max(0, (this.ms - MOTION.slowMs) / MOTION.slowMs));
    const stars = Math.round(s.starsFrom + (s.starsTo - s.starsFrom) * EASE.outQuart(k));
    const barStars = s.starsFrom + (s.starsTo - s.starsFrom) * EASE.inOutCubic(k);
    const x = r.x + ROWS.inset;
    this.kitLabel(ctx, "STAR ROAD", x, r.y + ROWS.head, { color: COLORS.muted, owner: r });
    const count = [{ glyph: "star", r: STAR_R.count, color: COLORS.accent }, { text: String(stars), size: TYPE.t1, role: "display" }];
    this.kitLine(ctx, count, r.x + r.width - ROWS.inset, r.y + ROWS.head, { align: "right", owner: r });
    const road = roadProgress(stars);
    this.progressBar(ctx, rect(x, r.y + ROWS.bar, r.width - ROWS.inset * 2, ROWS.barH), roadProgress(barStars).fraction);

    const fresh = k >= 1 ? s.unlocked : [];
    if (fresh.length) {
      // The unlock reveal: the new item's card lights up (MOTION.revealMs; at once with REDUCE FLASHING).
      const doneAtMs = MOTION.slowMs * 2;
      const lit = quiet ? 1 : EASE.outQuad((this.ms - doneAtMs) / MOTION.revealMs);
      const card = rect(r.x + UNLOCK.inset, r.y + UNLOCK.top, r.width - UNLOCK.inset * 2, UNLOCK.height);
      // The accent stays on NEW <KIND>; an accent stroke means selection (direction 3), so the card takes lineStrong.
      ctx.save();
      ctx.globalAlpha = lit;
      panel(ctx, card, { fill: COLORS.accentSoft, stroke: COLORS.lineStrong, radius: RADII.control, width: 2 });
      // A map shows first (maps sit 3+ steps apart, so at most one per match); the rest are all worn in STYLE.
      const u = fresh.find((f) => f.kind === "map") ?? fresh[fresh.length - 1];
      const cx = card.x + UNLOCK.pad;
      this.kitLabel(ctx, `NEW ${KIND_NAMES[u.kind]}`, cx, card.y + UNLOCK.kind, { color: COLORS.accent, owner: card });
      // Two or more steps in one match: the count of the rest sits on the right of the NEW line (they are all worn
      // in STYLE); the hint keeps saying where the item on the card is.
      const more = u.kind === "map" ? "IN STYLE" : "MORE";
      if (fresh.length > 1) this.kitLabel(ctx, `+${fresh.length - 1} ${more}`, card.x + card.width - UNLOCK.pad, card.y + UNLOCK.kind, { color: COLORS.muted, align: "right", owner: card });
      this.kitLabel(ctx, itemName(u.kind, u.id), cx, card.y + UNLOCK.name, { size: TYPE.d2, role: "display", owner: card });
      this.kitLabel(ctx, u.kind === "map" ? "PICK IT ON HOME" : "WEAR IT IN STYLE", cx, card.y + UNLOCK.hint, { color: COLORS.muted, owner: card });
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
