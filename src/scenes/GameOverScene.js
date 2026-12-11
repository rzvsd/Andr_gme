import { BOT_RANKS, dailyFor, dayKey, loadProgress, roadProgress, shareText } from "../config/progress.js";
import { ScreenBase, bar, label, panel, rect, star } from "../ui/uiKit.js";
import { itemName, KIND_NAMES } from "../ui/itemNames.js";
import { shareText as shareCard } from "../platform/share.js";
import { COLORS, withAlpha } from "../theme/tokens.js";

// Result: who won, the stars this match earned, the Star Road filling up, anything new it unlocked, and how the
// bot rank moved. REMATCH is the main action; after the Daily Duel it is SHARE.

const FIGHTER = { x: 150, feetY: 292, rig: 150 };
const FILL_SECONDS = 1.1;
// A finger still hammering SHOOT when the match ends must not press a button here.
const INPUT_GUARD_SECONDS = 0.8;

export function buildResultLayout(daily) {
  return {
    title: { x: 300, y: 70 },
    stars: rect(300, 120, 300, 156),
    road: rect(616, 120, 235, 156),
    primary: rect(300, 300, 300, 64),
    secondary: rect(616, 300, 235, 64),
    daily,
  };
}

export class GameOverScene extends ScreenBase {
  onEnter(game, transition) {
    this.enterBase(game);
    const payload = transition?.payload ?? transition ?? {};
    this.result = payload;
    this.summary = payload.progress ?? null;
    this.progress = loadProgress();
    this.daily = Boolean(payload.daily);
    this.t = 0;
    this.toast = null;
    this.box = buildResultLayout(this.daily);
    const box = this.box;
    this.controls = this.daily
      ? [
          { id: "share", rect: box.primary, kind: "primary", onPress: () => this.share() },
          { id: "menu", rect: box.secondary, onPress: (g) => g?.switchScene?.("menu") },
        ]
      : [
          { id: "rematch", rect: box.primary, kind: "primary", onPress: (g) => this.rematch(g) },
          { id: "menu", rect: box.secondary, onPress: (g) => g?.switchScene?.("menu") },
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

  async share() {
    const p = loadProgress();
    const result = await shareCard(shareText(p, dailyFor(p.daily.day ?? dayKey())));
    if (result === "copied") this.toast = { text: "COPIED. PASTE IT TO A FRIEND", t: 2.5 };
  }

  update(dt) {
    this.tickPress(dt);
    this.t += Math.max(0, Number(dt) || 0);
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
    this.spotlight(ctx, FIGHTER.x, FIGHTER.feetY, FIGHTER.rig, won ? COLORS.p1 : COLORS.dim, won ? 0.18 : 0.08);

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
    const head = this.daily ? `DAILY #${dailyFor(dayKey()).number} · ${map}` : `${map} · VS ${rank}`;
    label(ctx, `${stats.p1Kills ?? 0} - ${stats.p2Kills ?? 0}`, box.title.x + 2, box.title.y + 38, { size: 24, display: true });
    label(ctx, head, box.title.x + 86, box.title.y + 39, { size: 12, color: COLORS.muted });

    if (s) {
      this.drawStars(ctx, box.stars, s);
      this.drawRoad(ctx, box.road, s);
    }

    if (this.daily) this.button(ctx, c("share"), "SHARE", "YOUR DAILY CARD", "primary");
    else this.button(ctx, c("rematch"), "REMATCH", s && s.rankTo !== s.rankFrom ? `NEXT: VS ${BOT_RANKS[s.rankTo]}` : `VS ${BOT_RANKS[this.progress.botRank]}`, "primary");
    this.button(ctx, c("menu"), "MENU");

    if (this.toast) {
      panel(ctx, rect(300, 262, 300, 30), { fill: withAlpha(COLORS.bg, 0.95), stroke: COLORS.lineStrong, radius: 15 });
      label(ctx, this.toast.text, 450, 277.5, { size: 11, align: "center" });
    }
    this.endBox(ctx);

    const look = this.result?.playerLook ?? this.progress.equipped.hero;
    this.renderHeroes(game, FIGHTER.rig, [
      { slot: "result-p1", heroId: look, x: FIGHTER.x, feetY: FIGHTER.feetY, facing: 1, dim: won ? 1 : 0.45, rim: won ? COLORS.p1 : COLORS.dim },
    ]);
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
    if (s.rankTo !== s.rankFrom) {
      const up = s.rankTo > s.rankFrom;
      label(ctx, up ? `BOT RANK UP: ${BOT_RANKS[s.rankTo]}` : `BOT RANK DOWN: ${BOT_RANKS[s.rankTo]}`, r.x + 16, r.y + r.height - 16, {
        size: 11,
        color: up ? COLORS.p2 : COLORS.muted,
      });
    }
  }

  drawRoad(ctx, r, s) {
    panel(ctx, r);
    const k = Math.min(1, Math.max(0, (this.t - 0.4) / FILL_SECONDS));
    const ease = 1 - (1 - k) ** 3;
    const stars = Math.round(s.starsFrom + (s.starsTo - s.starsFrom) * ease);
    label(ctx, "STAR ROAD", r.x + 16, r.y + 20, { size: 12, color: COLORS.muted });
    star(ctx, r.x + r.width - 50, r.y + 20, 7);
    label(ctx, String(stars), r.x + r.width - 16, r.y + 21, { size: 16, display: true, align: "right" });
    const road = roadProgress(stars);
    bar(ctx, rect(r.x + 16, r.y + 40, r.width - 32, 10), road.fraction);

    const fresh = k >= 1 ? s.unlocked : [];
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
