import { BOT_RANKS, dailyFor, dayKey, loadProgress, roadProgress, shareText } from "../config/progress.js";
import { getSettings } from "../config/settings.js";
import { RESULT_INPUT_GUARD_SECONDS } from "../config/constants.js";
import { ScreenBase, panel, rect, star } from "../ui/uiKit.js";
import { itemName, KIND_NAMES } from "../ui/itemNames.js";
import { shareText as shareCard } from "../platform/share.js";
import * as haptics from "../platform/haptics.js";
import { COLORS, EASE, MOTION, RADII, TYPE } from "../theme/tokens.js";

// Result: who won, the stars this match earned, the Star Road filling up, anything new it unlocked, and how the
// bot rank moved. REMATCH is the main action; after the Daily Duel it is SHARE.
// Kit parts (DESIGN-DIRECTION.md 5.5): the primary and secondary buttons, kit labels at real px (no size 11 or 13),
// COPIED in place of SHARE, the kit progress bar. The rest keeps the old Result look: team colours, the d0 title,
// the spotlight, the two panels, and its timing: rows MOTION.fadeMs apart, the road fill after MOTION.slowMs (the old
// 0.15 s and 0.4 s). Gone on purpose: the raw-blur glows on the win title and the unlock card (the lint bans a raw
// blur; the kit keeps glow for the primary only).

const FIGHTER = { x: 150, feetY: 292, rig: 150 };
const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
// Panel text rows, from the panel top (design px).
const ROWS = Object.freeze({ head: 20, first: 48, pitch: 24, rank: 140, nextKind: 76, nextName: 98, toGo: 124, done: 80 });
const UNLOCK = Object.freeze({ inset: 12, top: 62, height: 82, pad: 14, kind: 20, name: 46, hint: 68 });

export function buildResultLayout(daily) {
  return {
    // The d0 title sits 10 higher than before and the score line 7, so at 800x360 (type at real px) the score
    // line has clear space to the title and to the STARS panel.
    title: { x: 300, y: 60 },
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
    this.daily = Boolean(payload.daily);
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

  async share() {
    const visit = this.visit;
    const p = loadProgress();
    const result = await shareCard(shareText(p, dailyFor(p.daily.day ?? dayKey())));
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
    const head = this.daily ? `DAILY #${dailyFor(dayKey()).number} · ${map}` : `${map} · VS ${rank}`;
    const scoreW = this.kitLabel(ctx, `${stats.p1Kills ?? 0} \u2013 ${stats.p2Kills ?? 0}`, box.score.x, box.score.y, { size: TYPE.d2, role: "display" });
    this.kitLabel(ctx, head, box.score.x + scoreW + 16, box.score.y, { color: COLORS.muted });

    if (s) {
      this.drawStars(ctx, box.stars, s);
      this.drawRoad(ctx, box.road, s);
    }

    if (this.daily) this.primary(ctx, c("share"), "SHARE", { sub: "YOUR DAILY CARD" });
    else this.primary(ctx, c("rematch"), "REMATCH", { sub: s && s.rankTo !== s.rankFrom ? `NEXT: VS ${BOT_RANKS[s.rankTo]}` : `VS ${BOT_RANKS[this.progress.botRank]}` });
    this.secondary(ctx, c("menu"), "MENU");
    this.endBox(ctx);

    const look = this.result?.playerLook ?? this.progress.equipped.hero;
    this.renderHeroes(game, FIGHTER.rig, [
      { slot: "result-p1", heroId: look, x: FIGHTER.x, feetY: FIGHTER.feetY, facing: 1, dim: won ? 1 : 0.45, rim: won ? COLORS.p1 : COLORS.dim },
    ]);
  }

  // Breakdown rows fade in one after another (MOTION.fadeMs apart, MOTION.baseMs each), then the rank line as the
  // next step; all at once with REDUCE FLASHING.
  drawStars(ctx, r, s) {
    const quiet = Boolean(getSettings().reduceFlashing);
    const fade = (step) => (quiet ? 1 : EASE.outQuad((this.ms - MOTION.fadeMs * step) / MOTION.baseMs));
    panel(ctx, r);
    this.kitLabel(ctx, "STARS", r.x + 16, r.y + ROWS.head, { color: COLORS.muted, owner: r });
    const rows = s.breakdown.slice(0, 4);
    rows.forEach((b, i) => {
      ctx.save();
      ctx.globalAlpha = fade(i);
      const y = r.y + ROWS.first + i * ROWS.pitch;
      this.kitLabel(ctx, b.label, r.x + 16, y, { owner: r });
      this.kitLabel(ctx, `+${b.stars}`, r.x + r.width - 30, y, { color: COLORS.accent, align: "right", owner: r });
      star(ctx, r.x + r.width - 20, y, 5);
      ctx.restore();
    });
    if (s.rankTo !== s.rankFrom) {
      const up = s.rankTo > s.rankFrom;
      ctx.save();
      ctx.globalAlpha = fade(rows.length);
      this.kitLabel(ctx, `BOT RANK ${up ? "UP" : "DOWN"}: ${BOT_RANKS[s.rankTo]}`, r.x + 16, r.y + ROWS.rank, {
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
    this.kitLabel(ctx, "STAR ROAD", r.x + 16, r.y + ROWS.head, { color: COLORS.muted, owner: r });
    const count = [{ glyph: "star", r: 7, color: COLORS.accent }, { text: String(stars), size: TYPE.t1, role: "display" }];
    this.kitLine(ctx, count, r.x + r.width - 16, r.y + ROWS.head, { align: "right", owner: r });
    const road = roadProgress(stars);
    this.progressBar(ctx, rect(r.x + 16, r.y + 40, r.width - 32, 10), roadProgress(barStars).fraction);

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
      const u = fresh[fresh.length - 1];
      const x = card.x + UNLOCK.pad;
      this.kitLabel(ctx, `NEW ${KIND_NAMES[u.kind]}`, x, card.y + UNLOCK.kind, { color: COLORS.accent, owner: card });
      this.kitLabel(ctx, itemName(u.kind, u.id), x, card.y + UNLOCK.name, { size: TYPE.d2, role: "display", owner: card });
      this.kitLabel(ctx, u.kind === "map" ? "PICK IT ON HOME" : "WEAR IT IN STYLE", x, card.y + UNLOCK.hint, { color: COLORS.muted, owner: card });
      ctx.restore();
    } else if (road.next) {
      const left = road.next.stars - stars;
      this.kitLabel(ctx, `NEXT: ${KIND_NAMES[road.next.kind]}`, r.x + 16, r.y + ROWS.nextKind, { color: COLORS.muted, owner: r });
      this.kitLabel(ctx, itemName(road.next.kind, road.next.id), r.x + 16, r.y + ROWS.nextName, { size: TYPE.t1, role: "display", owner: r });
      this.kitLabel(ctx, `${left} ${left === 1 ? "STAR" : "STARS"} TO GO`, r.x + 16, r.y + ROWS.toGo, { color: COLORS.accent, owner: r });
    } else {
      this.kitLabel(ctx, "ROAD COMPLETE", r.x + 16, r.y + ROWS.done, { size: TYPE.t1, owner: r });
    }
  }
}
