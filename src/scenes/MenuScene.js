import {
  BOT_RANKS, DAILY_TWISTS, GOALS, STARS, dailyFor, dayKey, equip, isUnlocked, loadProgress, openDay, roadProgress,
  roadStep, saveProgress, shareText,
} from "../config/progress.js";
import { getSettings } from "../config/settings.js";
import { MAP_IDS } from "../tower/towerMaps.js";
import { wearsGlowUp } from "../hero/lantern/glowups.js";
import { HERO_RIG_HEIGHT_UNITS, getHeroDef, heroLookId } from "./versus/versusHeroLayer.js";
import { ScreenBase, checkGlyph, rect } from "../ui/uiKit.js";
import { itemName, KIND_NAMES } from "../ui/itemNames.js";
import { shareText as shareCard } from "../platform/share.js";
import { COLORS, EASE, GRID, HIT, MOTION, SPACE, STAR_R, TYPE, colX, span } from "../theme/tokens.js";

// Home, option 2 "Corner PLAY" (harness/DESIGN-DIRECTION.md 5.1). Left: the fighter on its stage (tap: STYLE).
// Right: the Star Road line, today's goals, the map chips, then the Daily Duel and PLAY on the bottom line.
// One tap on PLAY from a cold start starts a match. Nothing opens by itself.

const RIGHT = { x: colX(5), width: span(7) }; // 388..840
const CHECK_R = 7;
const TILE_CHECK_R = 8; // the check before the Daily result
const PAD = SPACE.s4; // kit padding inside the plate and the tile
// Daily tile text rows (centres, from the tile top): title, second line, third line, the lock line.
const TILE_ROWS = Object.freeze({ title: 28, second: 54, third: 72, lock: 63 });
const FEET_Y = 316;
// The kit maps the rig height to HERO_RIG_HEIGHT_UNITS (the hit box, 1.9), but a flame goes higher: the tallest one
// is Fizz at the top of its idle hop (2.519 units, measured; a cap never goes over the flame tip), so 2.52.
// The rig is sized so that look stays between the band (y 76) and the feet: 180, top at about y 77.
const TALLEST_LOOK_UNITS = 2.52;
const FIGHTER_RIG = Math.floor(((FEET_Y - GRID.bandBottom) * HERO_RIG_HEIGHT_UNITS) / TALLEST_LOOK_UNITS / 4) * 4;

// Design-box geometry of the Home screen (direction 5.1). Pure, so tests can check the touch and grid rules.
export function buildMenuLayout() {
  const bottomLine = GRID.bottom - HIT.hero; // 296: Daily and PLAY
  const chipY = bottomLine - GRID.row - HIT.touch; // 228
  const chipW = (RIGHT.width - (MAP_IDS.length - 1) * HIT.touchGap) / MAP_IDS.length; // 144 for three maps
  const stage = rect(colX(0), GRID.top, span(5), GRID.bottom - GRID.top);
  return {
    wordmark: { x: GRID.left, y: 38 },
    day: { x: GRID.left, y: 62 },
    settings: {
      touch: rect(colX(9), GRID.bandTop, span(3), HIT.touch),
      visual: rect(colX(9), GRID.bandTop + (HIT.touch - HIT.min) / 2, span(3), HIT.min),
    },
    stage,
    plate: rect(colX(1), GRID.bottom - HIT.touch, span(3), HIT.touch),
    fighter: { x: stage.x + stage.width / 2, feetY: FEET_Y, rig: FIGHTER_RIG },
    road: { x: RIGHT.x, y: 104, width: RIGHT.width }, // header line centre; the bar is its rule at y + 12
    today: { x: RIGHT.x, y: 140, width: RIGHT.width },
    goals: { checkX: RIGHT.x + CHECK_R, labelX: RIGHT.x + 22, rightX: RIGHT.x + RIGHT.width, ys: [164, 186, 208] },
    maps: MAP_IDS.map((id, i) => ({ id, rect: rect(RIGHT.x + i * (chipW + HIT.touchGap), chipY, chipW, HIT.touch) })),
    daily: rect(colX(5), bottomLine, span(3), HIT.hero),
    play: rect(colX(8), bottomLine, span(4), HIT.hero),
  };
}

const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
const calm = () => Boolean(getSettings().reduceFlashing);
const sentence = (text) => `${text.charAt(0).toUpperCase()}${text.slice(1).toLowerCase()}`;

export class MenuScene extends ScreenBase {
  constructor() {
    super();
    this.layoutBox = buildMenuLayout();
    this.progress = loadProgress();
    this.enterAtMs = null; // entrance start (cold start or after a match), else null
    this.step = null; // after a match: { fromStars, fromDone, atMs }
    this.heroGone = false; // the rig left for a dialog
    this.heroBackAtMs = null; // when it came back
    this.heroFade = 1; // fighter canvas opacity this frame (reveal and come-back), read by Game.renderSceneFade
    // Tab and the arrows move the kit focus; Enter and Space press the focused control (a dialog's own buttons
    // while it is up), else start a match when no dialog owns input (open or in its close fade).
    this.onKeyDown = (event) => {
      if (event.repeat) return;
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

  onEnter(game, transition) {
    this.enterBase(game);
    const before = this.progress;
    this.today = dayKey();
    this.progress = saveProgress(openDay(loadProgress(), this.today));
    this.daily = dailyFor(this.today);
    const from = transition?.from;
    const afterMatch = from === "versus" || from === "game_over";
    // Reveal and entrance on a cold start and after a match only; from Settings or STYLE the scene fade is enough.
    this.enterAtMs = !from || afterMatch ? nowMs() : null;
    this.step = afterMatch && before
      ? { fromStars: before.stars, fromDone: before.goals.day === this.today ? [...before.goals.done] : [], atMs: nowMs() }
      : null;
    this.heroGone = false;
    this.heroBackAtMs = null;
    this.buildControls();
    window.addEventListener("keydown", this.onKeyDown);
    document.addEventListener("visibilitychange", this.onVisible);
  }

  onExit() {
    window.removeEventListener("keydown", this.onKeyDown);
    document.removeEventListener("visibilitychange", this.onVisible);
    this.exitBase();
  }

  // Back: an open Daily result card closes; otherwise the router sends the app to the background.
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
    this.controls = [
      { id: "settings", touch: box.settings.touch, visual: box.settings.visual, onPress: (g) => g?.switchScene?.("settings") },
      { id: "stage", touch: box.stage, visual: box.plate, onPress: (g) => g?.switchScene?.("locker") },
      ...box.maps.map((m) => ({
        id: `map:${m.id}`,
        kind: "chip",
        touch: m.rect,
        mapId: m.id,
        locked: !isUnlocked(p, "map", m.id),
        onPress: () => this.pickMap(m.id),
      })),
      { id: "daily", touch: box.daily, locked: p.matches === 0, onPress: (g) => this.pressDaily(g) },
      { id: "play", kind: "primary", touch: box.play, onPress: (g) => this.startMatch(g, false) },
    ];
    this.byId = new Map(this.controls.map((c) => [c.id, c]));
    // The look changes only with the progress, which is reloaded here (the map pick does not touch it).
    const lookId = heroLookId(p.equipped.hero, p.equipped.hat, p.equipped.palette);
    this.look = {
      lookId,
      name: itemName("hero", p.equipped.hero),
      heroColor: getHeroDef(lookId).colors?.body,
      glowUp: wearsGlowUp(p, p.equipped.hero),
      dot: this.hasNewInLocker(),
    };
  }

  pickMap(id) {
    if (!isUnlocked(this.progress, "map", id)) return;
    this.progress = saveProgress(equip(this.progress, "map", id));
  }

  pressDaily(game) {
    if (dayKey() !== this.today) {
      this.refreshDay(); // a stale tile refreshes first
      return;
    }
    if (this.progress.daily.played) this.openDailyCard();
    else this.startMatch(game, true);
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
      ],
      buttons: [
        { id: "card:share", text: "SHARE", kind: "secondary", keepOpen: true, onPress: () => this.share() },
        { id: "card:close", text: "CLOSE", kind: "primary" },
      ],
      safeId: "card:close",
    });
  }

  async share() {
    const result = await shareCard(shareText(this.progress, this.daily));
    if (result === "copied") this.markCopied("card:share");
  }

  startMatch(game, daily) {
    if (!game) return;
    game.switchScene("versus", { daily, map: this.progress.equipped.map, botRank: this.progress.botRank });
  }

  update(dt) {
    this.tickPress(dt);
  }

  hasNewInLocker() {
    return this.progress.unlocked.some((k) => !k.startsWith("map:") && !(this.progress.seen ?? []).includes(k));
  }

  render(ctx, _alpha, game) {
    const box = this.layoutBox;
    const p = this.progress;
    const now = nowMs();
    const quiet = calm();
    const c = (id) => this.byId.get(id);
    this.beginScreen(ctx);

    // Top band: the wordmark, the days played, SETTINGS.
    this.kitLabel(ctx, "BLIND DUEL", box.wordmark.x, box.wordmark.y, { size: TYPE.t1, role: "display" });
    if (p.dayCount > 0) this.kitLabel(ctx, `DAY ${p.dayCount}`, box.day.x, box.day.y, { color: COLORS.muted });
    this.iconPill(ctx, c("settings"), "SETTINGS");

    // Left: the fighter's stage (2D part; the rig is drawn after endBox).
    const look = this.look;
    // A long name (CHONK at 800x360, VECTOR) would run into STYLE on the 3-col plate: then the name stands alone.
    // Measured once per name and size (the kit cache is cleared on resize).
    const fits = this.cached(`fits:${look.name}`, () => ({
      ok: this.measureLabel(ctx, look.name, { size: TYPE.d2, role: "display" }) + SPACE.s3 + this.measureLabel(ctx, "STYLE")
        <= box.plate.width - PAD * 2,
    })).ok;
    this.fighterStage(ctx, c("stage"), {
      name: look.name,
      plate: box.plate,
      fighter: box.fighter,
      heroColor: look.heroColor,
      dot: look.dot,
      styleText: fits ? "STYLE" : "",
    });

    // Right: the blocks and both actions enter together (fade and rise; fade only with REDUCE FLASHING).
    ctx.save();
    if (this.enterAtMs != null) {
      const t = (now - this.enterAtMs) / (quiet ? MOTION.fadeMs : MOTION.baseMs);
      const a = quiet ? EASE.outQuad(t) : EASE.outQuart(t);
      ctx.globalAlpha = a;
      if (!quiet) ctx.translate(0, MOTION.risePx * (1 - a));
    }
    this.drawRoad(ctx, p, now, quiet);
    this.drawGoals(ctx, p, now, quiet);
    for (const m of box.maps) {
      const step = roadStep({ kind: "map", id: m.id });
      this.chip(ctx, c(`map:${m.id}`), itemName("map", m.id), { selected: p.equipped.map === m.id, lockAt: step?.stars });
    }
    this.tile(ctx, c("daily"), (r) => this.drawDaily(ctx, r, p));
    // Until the tutorial is done (first duel, or REPLAY TUTORIAL), the next PLAY is the tutorial at ROOKIE.
    const rank = p.tutorialDone ? (BOT_RANKS[p.botRank] ?? BOT_RANKS[0]) : BOT_RANKS[0];
    this.primary(ctx, c("play"), "PLAY", { sub: p.matches < 3 || !p.tutorialDone ? `${rank} · FIRST TO 3` : `VS ${rank}`, hero: true });
    ctx.restore();

    this.dialog(ctx);
    this.endBox(ctx);

    // The rig sits on its own canvas over this one, so it would cover a dialog: it leaves while a dialog is up
    // and comes back with a fade (in every mode), as it does on the entrance. The fade is the fighter canvas
    // opacity: Game.renderSceneFade reads this.heroFade. Never the rig dim: a dim ramp leaves the rig black
    // (versusHeroLayer #setDim keeps the original colour per mesh, but the meshes share materials).
    const f = box.fighter;
    if (this.activeDialog()) {
      this.heroGone = true;
      this.heroFade = 1;
      this.renderHeroes(game, f.rig, []);
      return;
    }
    if (this.heroGone) {
      this.heroGone = false;
      this.heroBackAtMs = now;
    }
    const reveal = this.enterAtMs == null ? 1 : EASE.outQuad((now - this.enterAtMs) / MOTION.revealMs);
    const back = this.heroBackAtMs == null ? 1 : EASE.outQuad((now - this.heroBackAtMs) / MOTION.fadeMs);
    this.heroFade = Math.min(reveal, back);
    this.renderHeroes(game, f.rig, [
      { slot: "home-p1", heroId: this.look.lookId, x: f.x, feetY: f.feetY, facing: 1, rim: COLORS.text, dim: 1, glowUp: this.look.glowUp },
    ]);
  }

  // Road block: star and count left, the next unlock right, the bar as the rule. After a match the count counts
  // up (outQuart) and the bar steps (inOutCubic) over MOTION.slowMs; at once with REDUCE FLASHING.
  drawRoad(ctx, p, now, quiet) {
    const r = this.layoutBox.road;
    let shownStars = p.stars;
    let barStars = p.stars;
    if (this.step && !quiet && this.step.fromStars < p.stars) {
      const t = (now - this.step.atMs) / MOTION.slowMs;
      shownStars = Math.round(this.step.fromStars + (p.stars - this.step.fromStars) * EASE.outQuart(t));
      barStars = this.step.fromStars + (p.stars - this.step.fromStars) * EASE.inOutCubic(t);
    }
    // The right label follows the bar: it names the next item once the bar passes a step, not before.
    const road = roadProgress(Math.floor(barStars));
    const left = [
      { glyph: "star", r: CHECK_R, color: COLORS.accent },
      { text: String(shownStars), size: TYPE.t1, role: "display", color: COLORS.text },
    ];
    const right = road.done
      ? [{ text: "ROAD DONE ·", color: COLORS.muted }, { text: `BEST STREAK ${p.bestStreak}`, color: COLORS.text }]
      : [{ text: `${KIND_NAMES[road.next.kind]} ${itemName(road.next.kind, road.next.id)}`, color: COLORS.text }, { text: `AT ${road.next.stars}`, color: COLORS.muted }, { glyph: "star", r: STAR_R.small, color: COLORS.muted }];
    this.block(ctx, r, { left, right, fraction: road.done ? 1 : roadProgress(barStars).fraction });
  }

  // TODAY block: the reward per goal on the header, then one row per goal (done: check and the whole row muted).
  drawGoals(ctx, p, now, quiet) {
    const t = this.layoutBox.today;
    const g = this.layoutBox.goals;
    this.block(ctx, t, {
      left: "TODAY",
      right: [{ text: `+${STARS.goal}`, color: COLORS.muted }, { glyph: "star", r: STAR_R.small, color: COLORS.muted }],
      rule: false,
    });
    p.goals.ids.slice(0, g.ys.length).forEach((id, i) => {
      const goal = GOALS[id];
      if (!goal) return;
      const y = g.ys[i];
      const done = p.goals.done.includes(id);
      const color = done ? COLORS.muted : COLORS.text;
      if (done) {
        // A goal done in the match just played: its check fades in (at once with REDUCE FLASHING).
        const fresh = this.step && !quiet && !this.step.fromDone.includes(id);
        ctx.save();
        if (fresh) ctx.globalAlpha *= EASE.outQuad((now - this.step.atMs) / MOTION.fadeMs);
        checkGlyph(ctx, g.checkX, y, CHECK_R, COLORS.accent, true);
        ctx.restore();
      } else {
        checkGlyph(ctx, g.checkX, y, CHECK_R, COLORS.accent, false);
      }
      this.kitLabel(ctx, goal.label, g.labelX, y, { color });
      this.kitLabel(ctx, `${Math.min(goal.target, p.goals.counts[id] ?? 0)}/${goal.target}`, g.rightX, y, { color, align: "right" });
    });
  }

  // Daily tile content. Locked until the first duel; done: the result and when the next one comes.
  drawDaily(ctx, r, p) {
    const x = r.x + PAD;
    const o = { kind: "tile", owner: r };
    const d = this.daily;
    if (p.matches === 0) {
      this.kitLabel(ctx, "DAILY DUEL", x, r.y + TILE_ROWS.title, { ...o, size: TYPE.t1, color: COLORS.muted });
      this.kitLine(ctx, [{ glyph: "lock" }, { text: "AFTER 1 DUEL" }], x, r.y + TILE_ROWS.lock, { ...o, color: COLORS.muted });
    } else if (p.daily.played) {
      const score = p.daily.score ?? [0, 0];
      this.kitLine(ctx, [
        // Accent means success: a lost Daily keeps the check, in muted.
        { glyph: "check", r: TILE_CHECK_R, color: p.daily.won ? COLORS.accent : COLORS.muted },
        { text: `${p.daily.won ? "WON" : "LOST"} ${score[0]}\u2013${score[1]}`, size: TYPE.t1 },
      ], x, r.y + TILE_ROWS.title, { ...o, color: COLORS.text });
      this.kitLabel(ctx, `DAILY #${d.number}`, x, r.y + TILE_ROWS.second, { ...o, color: COLORS.muted });
      this.kitLabel(ctx, "NEW TOMORROW", x, r.y + TILE_ROWS.third, { ...o, color: COLORS.muted });
    } else {
      this.kitLabel(ctx, "DAILY DUEL", x, r.y + TILE_ROWS.title, { ...o, size: TYPE.t1 });
      this.kitLabel(ctx, `#${d.number} · ${itemName("map", d.map)}`, x, r.y + TILE_ROWS.second, { ...o, color: COLORS.muted });
      this.kitLabel(ctx, DAILY_TWISTS[d.twist].label, x, r.y + TILE_ROWS.third, { ...o, color: COLORS.muted });
    }
  }
}
