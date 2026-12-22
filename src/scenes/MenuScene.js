import { loadSettings, saveSettings } from "../config/settings.js";
import {
  BOT_RANKS, DAILY_TWISTS, GOALS, ROAD, dailyFor, dayKey, equip, isUnlocked, loadProgress, openDay, roadProgress,
  roadStep, saveProgress, shareText,
} from "../config/progress.js";
import { MAP_IDS } from "../tower/towerMaps.js";
import { wearsGlowUp } from "../hero/lantern/glowups.js";
import { heroLookId } from "./versus/versusHeroLayer.js";
import { ScreenBase, bar, label, lockGlyph, panel, rect, speakerGlyph, star } from "../ui/uiKit.js";
import { itemName, KIND_NAMES } from "../ui/itemNames.js";
import { shareText as shareCard } from "../platform/share.js";
import { COLORS, withAlpha } from "../theme/tokens.js";

// Home: the player's fighter on the left (tap: Locker), PLAY and the Daily Duel in the middle, the Star Road and
// today's goals on the right. One tap from a cold start to a match. Design: harness/design/come-back-loop.md.

const FIGHTER = { x: 168, feetY: 292, rig: 150 };

// Design-box geometry of the Home screen. Pure, so tests can check the touch rules.
export function buildMenuLayout() {
  const mapW = 80;
  const mapGap = 8;
  const mapsX = 445.5 - (MAP_IDS.length * mapW + (MAP_IDS.length - 1) * mapGap) / 2;
  return {
    title: { x: 445.5, y: 40 },
    sound: rect(795, 16, 48, 48),
    days: { x: 48, y: 40 },
    fighter: rect(78, 110, 180, 190),
    locker: rect(88, 318, 160, 48),
    play: rect(320, 118, 251, 76),
    maps: MAP_IDS.map((id, i) => ({ id, rect: rect(mapsX + i * (mapW + mapGap), 206, mapW, 48) })),
    daily: rect(320, 300, 251, 64),
    road: rect(600, 84, 251, 118),
    goals: rect(600, 214, 251, 150),
  };
}

export class MenuScene extends ScreenBase {
  constructor() {
    super();
    this.layoutBox = buildMenuLayout();
    this.settings = loadSettings();
    this.progress = loadProgress();
    this.toast = null;
    this.onKeyDown = (event) => {
      if (event.code === "Enter" || event.code === "Space") {
        this.startMatch(this.game, false);
        event.preventDefault?.();
      }
    };
  }

  onEnter(game) {
    this.enterBase(game);
    this.settings = loadSettings();
    this.today = dayKey();
    this.progress = saveProgress(openDay(loadProgress(), this.today));
    this.daily = dailyFor(this.today);
    this.toast = null;
    this.buildControls();
    window.addEventListener("keydown", this.onKeyDown);
  }

  onExit() {
    window.removeEventListener("keydown", this.onKeyDown);
    this.exitBase();
  }

  buildControls() {
    const box = this.layoutBox;
    const p = this.progress;
    this.controls = [
      { id: "sound", rect: box.sound, onPress: () => this.toggleSound() },
      { id: "fighter", rect: box.fighter, onPress: (g) => g?.switchScene?.("locker") },
      { id: "locker", rect: box.locker, onPress: (g) => g?.switchScene?.("locker") },
      { id: "play", rect: box.play, kind: "primary", onPress: (g) => this.startMatch(g, false) },
      ...box.maps.map((m) => ({
        id: `map:${m.id}`,
        rect: m.rect,
        mapId: m.id,
        locked: !isUnlocked(p, "map", m.id),
        onPress: () => this.pickMap(m.id),
      })),
      { id: "daily", rect: box.daily, onPress: (g) => (p.daily.played ? this.share() : this.startMatch(g, true)) },
    ];
  }

  pickMap(id) {
    if (!isUnlocked(this.progress, "map", id)) {
      const step = roadStep({ kind: "map", id });
      this.toast = { text: `${itemName("map", id)} OPENS AT ${step?.stars ?? "?"} STARS`, t: 2 };
      return;
    }
    this.progress = saveProgress(equip(this.progress, "map", id));
  }

  async share() {
    const result = await shareCard(shareText(this.progress, this.daily));
    if (result === "copied") this.toast = { text: "COPIED. PASTE IT TO A FRIEND", t: 2.5 };
  }

  startMatch(game, daily) {
    if (!game) return;
    game.switchScene("versus", { daily, map: this.progress.equipped.map, botRank: this.progress.botRank });
  }

  toggleSound() {
    const on = !(this.settings.soundEnabled && this.settings.musicEnabled);
    this.settings = saveSettings({ soundEnabled: on, musicEnabled: on });
    this.game?.audioManager?.setEnabled?.(on);
    this.game?.musicManager?.setEnabled?.(on);
  }

  update(dt) {
    this.tickPress(dt);
    if (this.toast) {
      this.toast.t -= dt;
      if (this.toast.t <= 0) this.toast = null;
    }
  }

  render(ctx, _alpha, game) {
    const box = this.layoutBox;
    const p = this.progress;
    const c = (id) => this.controls.find((x) => x.id === id);
    this.beginBox(ctx);

    // Top band: days played, the name, sound.
    label(ctx, "BLIND DUEL", box.title.x, box.title.y, { size: 24, display: true, align: "center" });
    const days = p.dayCount;
    if (days > 0) {
      label(ctx, `DAY ${days}`, box.days.x, box.days.y - 7, { size: 12, color: COLORS.accent });
      label(ctx, p.bestStreak > 1 ? `BEST STREAK ${p.bestStreak}` : `${p.wins} WINS`, box.days.x, box.days.y + 10, { size: 11, color: COLORS.muted });
    }
    this.roundIcon(ctx, c("sound"), (x, y) => speakerGlyph(ctx, x, y, this.settings.soundEnabled));

    // Left: your fighter.
    this.spotlight(ctx, FIGHTER.x, FIGHTER.feetY, FIGHTER.rig);
    const heroName = itemName("hero", p.equipped.hero);
    label(ctx, heroName, FIGHTER.x, FIGHTER.feetY + 12, { size: 16, display: true, align: "center", color: COLORS.p1 });
    this.button(ctx, c("locker"), "LOCKER", "");
    if (this.hasNewInLocker()) {
      ctx.beginPath();
      ctx.arc(box.locker.x + box.locker.width - 10, box.locker.y + 10, 4, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.accent;
      ctx.fill();
    }

    // Centre: PLAY, maps, Daily Duel.
    this.button(ctx, c("play"), "PLAY", p.tutorialDone ? `VS ${BOT_RANKS[p.botRank]} · FIRST TO 3` : "FIRST DUEL · FIRST TO 3", "primary");
    for (const m of box.maps) {
      const ctl = c(`map:${m.id}`);
      const selected = p.equipped.map === m.id;
      this.withPress(ctx, ctl, () => {
        panel(ctx, m.rect, { fill: selected ? withAlpha(COLORS.accent, 0.12) : COLORS.surface, stroke: selected ? COLORS.accent : COLORS.line, radius: 12, width: selected ? 2 : 1 });
        const cx = m.rect.x + m.rect.width / 2;
        if (ctl.locked) {
          label(ctx, itemName("map", m.id), cx, m.rect.y + 16, { size: 11, color: COLORS.dim, align: "center" });
          const step = roadStep({ kind: "map", id: m.id });
          lockGlyph(ctx, cx - 16, m.rect.y + 34, COLORS.dim);
          label(ctx, String(step?.stars ?? ""), cx + 4, m.rect.y + 33, { size: 11, color: COLORS.muted, align: "center" });
          star(ctx, cx + 20, m.rect.y + 33, 5, COLORS.muted);
        } else {
          label(ctx, itemName("map", m.id), cx, m.rect.y + 25, { size: 12, color: selected ? COLORS.text : COLORS.muted, align: "center" });
        }
      });
    }
    const d = this.daily;
    const daily = c("daily");
    if (p.daily.played) {
      daily.subColor = p.daily.won ? COLORS.accent : COLORS.muted;
      this.button(ctx, daily, `DAILY #${d.number} · SHARE`, `${p.daily.won ? "WON" : "LOST"} ${p.daily.score[0]}-${p.daily.score[1]} · NEW DUEL TOMORROW`);
    } else {
      daily.highlight = true;
      daily.subColor = COLORS.accent;
      this.button(ctx, daily, `DAILY DUEL #${d.number}`, `${itemName("map", d.map)} · ${DAILY_TWISTS[d.twist].label}`);
    }

    // Right: Star Road and today's goals.
    this.drawRoad(ctx, box.road, p);
    this.drawGoals(ctx, box.goals, p);

    if (this.toast) {
      const w = 360;
      panel(ctx, rect(445.5 - w / 2, 262, w, 30), { fill: withAlpha(COLORS.bg, 0.95), stroke: COLORS.lineStrong, radius: 15 });
      label(ctx, this.toast.text, 445.5, 277.5, { size: 11, align: "center" });
    }
    this.endBox(ctx);

    this.renderHeroes(game, FIGHTER.rig, [
      {
        slot: "home-p1", heroId: heroLookId(p.equipped.hero, p.equipped.hat, p.equipped.palette), x: FIGHTER.x, feetY: FIGHTER.feetY, facing: 1,
        glowUp: wearsGlowUp(p, p.equipped.hero),
      },
    ]);
  }

  hasNewInLocker() {
    return this.progress.unlocked.some((k) => !k.startsWith("map:") && !(this.progress.seen ?? []).includes(k));
  }

  drawRoad(ctx, r, p) {
    panel(ctx, r);
    label(ctx, "STAR ROAD", r.x + 16, r.y + 20, { size: 12, color: COLORS.muted });
    star(ctx, r.x + r.width - 56, r.y + 20, 7);
    label(ctx, String(p.stars), r.x + r.width - 16, r.y + 21, { size: 16, display: true, align: "right" });
    const road = roadProgress(p.stars);
    bar(ctx, rect(r.x + 16, r.y + 42, r.width - 32, 10), road.fraction);
    if (road.done) {
      label(ctx, "ROAD COMPLETE", r.x + 16, r.y + 76, { size: 13 });
      label(ctx, "EVERY STAR STILL COUNTS", r.x + 16, r.y + 96, { size: 11, color: COLORS.muted });
      return;
    }
    const next = road.next;
    label(ctx, `NEXT: ${KIND_NAMES[next.kind]}`, r.x + 16, r.y + 74, { size: 11, color: COLORS.muted });
    label(ctx, itemName(next.kind, next.id), r.x + 16, r.y + 94, { size: 16, display: true });
    label(ctx, `${next.stars - p.stars} TO GO`, r.x + r.width - 16, r.y + 94, { size: 11, color: COLORS.accent, align: "right" });
    const left = ROAD.length - ROAD.indexOf(next);
    label(ctx, `${left} LEFT`, r.x + r.width - 16, r.y + 74, { size: 11, color: COLORS.dim, align: "right" });
  }

  drawGoals(ctx, r, p) {
    panel(ctx, r);
    label(ctx, "TODAY", r.x + 16, r.y + 20, { size: 12, color: COLORS.muted });
    label(ctx, "+2", r.x + r.width - 30, r.y + 20, { size: 11, color: COLORS.muted, align: "right" });
    star(ctx, r.x + r.width - 20, r.y + 20, 5, COLORS.muted);
    p.goals.ids.forEach((id, i) => {
      const g = GOALS[id];
      const y = r.y + 50 + i * 34;
      const done = p.goals.done.includes(id);
      ctx.beginPath();
      ctx.arc(r.x + 26, y, 9, 0, Math.PI * 2);
      if (done) {
        ctx.fillStyle = COLORS.accent;
        ctx.fill();
        ctx.strokeStyle = COLORS.accentInk;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(r.x + 21.5, y);
        ctx.lineTo(r.x + 25, y + 3.5);
        ctx.lineTo(r.x + 31, y - 3.5);
        ctx.stroke();
      } else {
        ctx.strokeStyle = COLORS.lineStrong;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      label(ctx, g.label, r.x + 44, y + 1, { size: 11, color: done ? COLORS.muted : COLORS.text });
      label(ctx, `${Math.min(g.target, p.goals.counts[id] ?? 0)}/${g.target}`, r.x + r.width - 16, y + 1, { size: 11, color: done ? COLORS.accent : COLORS.muted, align: "right" });
    });
  }
}
