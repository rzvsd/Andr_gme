import {
  BOT_RANKS, DAILY_TWISTS, GOALS, STARS, dailyFor, dayKey, equip, isUnlocked, loadProgress, nextLevel, openDay, roadProgress,
  roadStep, saveProgress, shareText,
} from "../config/progress.js";
import { getSettings } from "../config/settings.js";
import { MAP_IDS } from "../tower/towerMaps.js";
import { wearsGlowUp } from "../hero/lantern/glowups.js";
import { HERO_RIG_HEIGHT_UNITS, STILL_BOX, getHeroDef, heroLayer, heroLookId } from "./versus/versusHeroLayer.js";
import { ScreenBase, checkGlyph, glass, rect } from "../ui/uiKit.js";
import { StillCache } from "../ui/lanternCard.js";
import { LEDGE, mapPicture } from "../ui/menuWorld.js";
import { YAW } from "../hero/lantern/buildLantern.js";
import { itemsOf } from "./LockerScene.js";
import { itemName, KIND_NAMES } from "../ui/itemNames.js";
import { shareText as shareCard } from "../platform/share.js";
import { challengePage, goalLine, withDailyLink } from "../config/challenge.js";
import { KINDS, levelFor, playPayload, playsLevel } from "../config/levels.js";
import { Capacitor } from "@capacitor/core";
import { COLORS, EASE, GRID, HIT, MOTION, RADII, SPACE, STAR_R, TYPE, colX, span } from "../theme/tokens.js";

// Home, option 2 "Corner PLAY" (harness/DESIGN-DIRECTION.md 5.1). Left: the fighter on its stage (tap: the creature screen).
// Right: the Star Road line, today's goals, what PLAY starts, then the Daily Duel and PLAY on the bottom line.
// PLAY starts the next level of the ladder; LEVELS opens the ladder. A tap on a map chip makes PLAY a free duel on that
// map. One tap on PLAY from a cold start starts a match. Nothing opens by itself, except the card of a friend's challenge
// when the game was opened from a challenge link (main.js puts it in game.challenge).

const RIGHT = { x: colX(5), width: span(7) }; // 388..840
const CHECK_R = 7;
const TILE_CHECK_R = 8; // the check before the Daily result
const MAP_CHIP_W = 84;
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
  const mapsX = RIGHT.x + RIGHT.width - MAP_IDS.length * MAP_CHIP_W - (MAP_IDS.length - 1) * HIT.touchGap;
  const stage = rect(colX(0), GRID.top, span(5), GRID.bottom - GRID.top);
  return {
    wordmark: { x: GRID.left, y: 40 },
    day: { x: GRID.left, y: 66 },
    settings: {
      touch: rect(colX(9), GRID.bandTop, span(3), HIT.touch),
      visual: rect(colX(9), GRID.bandTop + (HIT.touch - HIT.min) / 2, span(3), HIT.min),
    },
    stage,
    plate: rect(colX(1), GRID.bottom - HIT.touch, span(3), HIT.touch),
    fighter: { x: stage.x + stage.width / 2, feetY: FEET_Y, rig: FIGHTER_RIG },
    info: rect(RIGHT.x, 84, RIGHT.width, 134), // the glass panel of the road and the goals
    road: { x: RIGHT.x + PAD, y: 104, width: RIGHT.width - PAD * 2 - 48 }, // header line centre; the bar is its rule at y + 12
    prize: { x: RIGHT.x + RIGHT.width - PAD - 22, y: 110, r: 22 }, // the picture of the next unlock, at the end of the road
    today: { x: RIGHT.x + PAD, y: 146, width: RIGHT.width - PAD * 2 },
    goals: { checkX: RIGHT.x + PAD + CHECK_R, labelX: RIGHT.x + PAD + 22, rightX: RIGHT.x + RIGHT.width - PAD, ys: [166, 184, 202] },
    levels: rect(RIGHT.x, chipY, mapsX - HIT.touchGap - RIGHT.x, HIT.touch),
    maps: MAP_IDS.map((id, i) => ({ id, rect: rect(mapsX + i * (MAP_CHIP_W + HIT.touchGap), chipY, MAP_CHIP_W, HIT.touch) })),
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
    this.stills = new StillCache(); // the picture of the next unlock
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
    // Reveal and entrance on a cold start and after a match only; from Settings or the creature screen the scene fade is enough.
    this.enterAtMs = !from || afterMatch ? nowMs() : null;
    this.step = afterMatch && before
      ? { fromStars: before.stars, fromDone: before.goals.day === this.today ? [...before.goals.done] : [], atMs: nowMs() }
      : null;
    this.heroGone = false;
    this.heroBackAtMs = null;
    this.buildControls();
    window.addEventListener("keydown", this.onKeyDown);
    document.addEventListener("visibilitychange", this.onVisible);
    if (game?.challenge) this.offerChallenge(game);
  }

  // A friend's challenge (config/challenge.js), opened from a link: PLAY starts it, LATER (safe) drops it.
  offerChallenge(game) {
    const c = game.challenge;
    game.challenge = null; // offered once; the link opens it again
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
        { id: "challenge:play", text: "PLAY", kind: "primary", onPress: (g) => g?.switchScene?.("versus", { challenge: c }) },
      ],
      safeId: "challenge:later",
    });
  }

  onExit() {
    window.removeEventListener("keydown", this.onKeyDown);
    document.removeEventListener("visibilitychange", this.onVisible);
    this.stills.clear();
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
      { id: "levels", kind: "chip", touch: box.levels, onPress: (g) => this.openLevels(g) },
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
    this.level = playsLevel(p) ? levelFor(playPayload(p).level) : null; // what PLAY starts; null: a free duel
    // The look changes only with the progress, which is reloaded here (the map pick does not touch it).
    const lookId = heroLookId(p.equipped.hero, p.equipped.hat, p.equipped.palette);
    const heroes = itemsOf("hero");
    this.look = {
      lookId,
      name: itemName("hero", p.equipped.hero),
      owned: `${heroes.filter((id) => isUnlocked(p, "hero", id)).length} / ${heroes.length} CREATURES`,
      heroColor: getHeroDef(lookId).colors?.body,
      tint: getHeroDef(lookId).colors?.tint,
      glowUp: wearsGlowUp(p, p.equipped.hero),
      dot: this.hasNewInLocker(),
    };
  }

  pickMap(id) {
    if (!isUnlocked(this.progress, "map", id)) return;
    this.progress = saveProgress({ ...equip(loadProgress(), "map", id), playMode: "duel" });
    this.buildControls();
  }

  openLevels(game) {
    this.progress = saveProgress({ ...loadProgress(), playMode: "levels" }); // read again: another tab may have saved
    game?.switchScene?.("levels");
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
    const page = challengePage({ native: Capacitor.isNativePlatform() });
    const result = await shareCard(withDailyLink(shareText(this.progress, this.daily), this.daily, this.progress.daily, page));
    if (result === "copied") this.markCopied("card:share");
  }

  startMatch(game, daily) {
    if (!game) return;
    game.switchScene("versus", daily ? { daily } : playPayload(this.progress));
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
    this.px = this.transform.scale * (Number(game?.dpr) || 1);
    this.beginScreen(ctx, { map: this.level?.map ?? p.equipped.map, stage: LEDGE, ahead: true });

    // Top band: the wordmark, the days played, SETTINGS.
    this.kitLabel(ctx, "BLIND DUEL", box.wordmark.x, box.wordmark.y, { size: TYPE.d1, role: "display" });
    if (p.dayCount > 0) this.kitLabel(ctx, `DAY ${p.dayCount}`, box.day.x, box.day.y, { color: COLORS.muted });
    this.iconPill(ctx, c("settings"), "SETTINGS");

    // Left: the fighter's stage (2D part; the rig is drawn after endBox).
    const look = this.look;
    this.fighterStage(ctx, c("stage"), {
      name: look.name,
      sub: look.owned,
      plate: box.plate,
      fighter: box.fighter,
      heroColor: look.heroColor,
      tint: look.tint,
      dot: look.dot,
    });

    // Right: the blocks and both actions enter together (fade and rise; fade only with REDUCE FLASHING).
    ctx.save();
    if (this.enterAtMs != null) {
      const t = (now - this.enterAtMs) / (quiet ? MOTION.fadeMs : MOTION.baseMs);
      const a = quiet ? EASE.outQuad(t) : EASE.outQuart(t);
      ctx.globalAlpha = a;
      if (!quiet) ctx.translate(0, MOTION.risePx * (1 - a));
    }
    glass(ctx, box.info, { stroke: COLORS.line, radius: RADII.panel });
    this.drawRoad(ctx, p, now, quiet);
    this.drawGoals(ctx, p, now, quiet);
    const next = levelFor(nextLevel(p));
    this.chip(ctx, c("levels"), "LEVELS", { selected: Boolean(this.level), picture: this.mapCard(next.map, box.levels) });
    for (const m of box.maps) {
      const step = roadStep({ kind: "map", id: m.id });
      this.chip(ctx, c(`map:${m.id}`), itemName("map", m.id), { selected: !this.level && p.equipped.map === m.id, lockAt: step?.stars, picture: this.mapCard(m.id, m.rect) });
    }
    this.tile(ctx, c("daily"), (r) => this.drawDaily(ctx, r, p));
    // Until the tutorial is done (first duel, or REPLAY TUTORIAL), the next PLAY is the tutorial at ROOKIE.
    const rank = p.tutorialDone ? (BOT_RANKS[p.botRank] ?? BOT_RANKS[0]) : BOT_RANKS[0];
    const sub = this.level ? `LEVEL ${this.level.n} · ${KINDS[this.level.kind]}` : p.matches < 3 || !p.tutorialDone ? `${rank} · FIRST TO 3` : `VS ${rank}`;
    this.primary(ctx, c("play"), "PLAY", { sub, hero: true });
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
    this.block(ctx, road.done ? { ...r, width: this.layoutBox.today.width } : r, { left, right, fraction: road.done ? 1 : roadProgress(barStars).fraction });
    if (!road.done) this.drawPrize(ctx, p, road.next);
  }

  // A painted picture of a map, made once per screen size.
  mapCard(id, r) {
    return this.cached(`map:${id}:${r.width}x${r.height}@${this.px}`, () => mapPicture(id, r.width, r.height, this.px));
  }

  // The map of the day fills the right side of its tile and runs out under the words.
  dailyPicture(ctx, r, map, locked) {
    const image = this.mapCard(map, r);
    if (!image) return;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(r.x + 1, r.y + 1, r.width - 2, r.height - 2, RADII.control - 1);
    ctx.clip();
    ctx.save();
    ctx.globalAlpha *= locked ? 0.25 : 0.9;
    ctx.drawImage(image, r.x + 40, r.y, r.width, r.height);
    ctx.restore();
    ctx.fillStyle = this.cached(`daily:${r.x}`, () => {
      const g = ctx.createLinearGradient(r.x, 0, r.x + r.width, 0);
      g.addColorStop(0, COLORS.dialog);
      g.addColorStop(0.45, COLORS.scrim);
      g.addColorStop(1, "transparent");
      return g;
    });
    ctx.fillRect(r.x, r.y, r.width, r.height);
    ctx.restore();
  }

  // The next unlock in a round window at the end of the road: the creature in use with that cap or colour, or the map.
  drawPrize(ctx, p, next) {
    const { x, y, r } = this.layoutBox.prize;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.dialog;
    ctx.fill();
    ctx.clip();
    if (next.kind === "map") {
      const image = this.mapCard(next.id, { width: r * 2, height: r * 2 });
      if (image) ctx.drawImage(image, x - r, y - r, r * 2, r * 2);
    } else {
      const e = p.equipped;
      const hat = next.kind === "hat";
      const look = heroLookId(next.kind === "hero" ? next.id : e.hero, hat ? next.id : e.hat, next.kind === "palette" ? next.id : e.palette);
      const [capX, capUp] = hat ? getHeroDef(e.hero).anchors.cap : [0, 0.95];
      const tall = r * (hat ? 4.2 : 2.7);
      const unit = tall / STILL_BOX.h; // design px per rig unit
      const h = Math.round(tall * this.px);
      const w = Math.round((h * STILL_BOX.w) / STILL_BOX.h);
      const still = this.stills.get(`${look}|${h}`, () => heroLayer.snapshot(getHeroDef(look), "idle", w, h, { rim: COLORS.text }));
      const feetY = y + capUp * unit;
      if (still) ctx.drawImage(still, x - capX * Math.cos(YAW) * unit - w / this.px / 2, feetY - tall + STILL_BOX.floor * unit, w / this.px, tall);
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = COLORS.accent;
    ctx.lineWidth = 2;
    ctx.stroke();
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
    this.dailyPicture(ctx, r, d.map, p.matches === 0);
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
