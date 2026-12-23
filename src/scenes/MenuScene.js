import {
  BOT_RANKS, DAILY_TWISTS, FREE, GOALS, STARS, dailyFor, dayKey, isUnlocked, itemKey, loadProgress, nextLevel, openDay, roadProgress, saveProgress, shareText,
} from "../config/progress.js";
import { getSettings } from "../config/settings.js";
import { POWERS, UPGRADES, heroLevel, priceOf, stepsOf } from "../config/powers.js";
import { wearsGlowUp } from "../hero/lantern/glowups.js";
import { getHeroDef, heroLayer, lookOf } from "./versus/versusHeroLayer.js";
import { ROSTER } from "../hero/roster.js";
import { ScreenBase, checkGlyph, glass, panel, rect } from "../ui/uiKit.js";
import { StillCache } from "../ui/lanternCard.js";
import { LEDGE, mapPicture } from "../ui/menuWorld.js";
import { DOOR_COLORS, doorPictures } from "../ui/doors.js";
import { POD_COLORS } from "../ui/hallWorld.js";
import { powerGlyph } from "../ui/powerGlyphs.js";
import { hallHeroes } from "./HallScene.js";
import { rigFor } from "./WorkshopScene.js";
import { itemName, KIND_NAMES } from "../ui/itemNames.js";
import { drawItem } from "../ui/itemPicture.js";
import { shareText as shareCard } from "../platform/share.js";
import { challengePage, goalLine, withDailyLink } from "../config/challenge.js";
import { CHAPTER, levelFor, playPayload, playsLevel } from "../config/levels.js";
import { Capacitor } from "@capacitor/core";
import { COLORS, EASE, GRID, HIT, MOTION, RADII, SPACE, STAR_R, TYPE, colX, span } from "../theme/tokens.js";

// Home (harness/design/hero-hall.md): the hero in use on its roof at night, and three picture doors to the places of the
// game: the hero hall, the workshop and the level map. Over the doors the Star Road and the goals of the day; under them
// the Daily Duel, the free duel and PLAY, which starts the next level. One tap on PLAY from a cold start starts a match.
// Nothing opens by itself, except the card of a friend's challenge when the game was opened from a challenge link
// (main.js puts it in game.challenge).

const RIGHT = { x: colX(5), width: span(7) }; // 388..840
const CHECK_R = 7;
const TILE_CHECK_R = 8; // the check before the Daily result
const PAD = SPACE.s3; // kit padding inside the plate and the tiles
const DOORS = Object.freeze([
  { id: "hall", name: "HERO HALL", },
  { id: "workshop", name: "WORKSHOP", },
  { id: "levels", name: "LEVEL MAP", },
]);
const DOOR_FOOT = 40; // the words of a door
// Text rows of the two tiles on the bottom line (centres, from the tile top): title, second line, third line, the lock line.
const TILE_ROWS = Object.freeze({ title: 24, second: 50, third: 68, lock: 58 });

// Design-box geometry of the Home screen. Pure, so tests can check the touch and grid rules.
export function buildMenuLayout() {
  const gap = HIT.touchGap;
  const bottomLine = GRID.bottom - HIT.hero; // 296: Daily, free duel and PLAY
  const topLine = GRID.bandBottom + gap; // 86
  const doorY = topLine + HIT.touch + gap; // 152
  const doorW = (RIGHT.width - gap * 2) / 3; // 144
  const stage = rect(colX(0), GRID.top, span(5), GRID.bottom - GRID.top);
  const dailyW = 140;
  const duelW = 116;
  const roadW = doorW * 2 + gap;
  return {
    wordmark: { x: GRID.left, y: 40 },
    day: { x: GRID.left, y: 66 },
    settings: {
      touch: rect(colX(9), GRID.bandTop, span(3), HIT.touch),
      visual: rect(colX(9), GRID.bandTop + (HIT.touch - HIT.min) / 2, span(3), HIT.min),
    },
    coins: { x: colX(9) - SPACE.s5, y: (GRID.bandTop + GRID.bandBottom) / 2 },
    stage,
    plate: rect(colX(1) - 14, GRID.bottom - HIT.touch, span(3) + 28, HIT.touch),
    fighter: { x: 188, feetY: LEDGE.y, rig: 180 },
    roadBox: rect(RIGHT.x, topLine, roadW, HIT.touch),
    road: { x: RIGHT.x + PAD, y: topLine + 20, width: roadW - PAD * 2 - 46 }, // header line centre; the bar is its rule at y + 12
    prize: { x: RIGHT.x + roadW - PAD - 18, y: topLine + HIT.touch / 2, r: 20 }, // the picture of the next unlock, at the end of the road
    today: rect(RIGHT.x + roadW + gap, topLine, doorW, HIT.touch),
    doors: DOORS.map(({ id }, i) => ({ id, rect: rect(RIGHT.x + i * (doorW + gap), doorY, doorW, bottomLine - gap - doorY) })),
    daily: rect(RIGHT.x, bottomLine, dailyW, HIT.hero),
    duel: rect(RIGHT.x + dailyW + gap, bottomLine, duelW, HIT.hero),
    play: rect(RIGHT.x + dailyW + duelW + gap * 2, bottomLine, RIGHT.width - dailyW - duelW - gap * 2, HIT.hero),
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
    heroLayer.prepare(ROSTER.map((c) => c.id)); // any of them can be the next rival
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
      { id: "stage", touch: box.stage, visual: box.plate, onPress: (g) => g?.switchScene?.("hall", { hero: p.equipped.hero }) },
      { id: "today", touch: box.today, onPress: () => this.openToday() },
      ...box.doors.map((d) => ({ id: `door:${d.id}`, touch: d.rect, onPress: (g) => g?.switchScene?.(d.id) })),
      { id: "duel", touch: box.duel, onPress: (g) => g?.switchScene?.("duel") },
      { id: "daily", touch: box.daily, locked: p.matches === 0, onPress: (g) => this.pressDaily(g) },
      { id: "play", kind: "primary", touch: box.play, onPress: (g) => this.startMatch(g, false) },
    ];
    this.byId = new Map(this.controls.map((c) => [c.id, c]));
    this.level = playsLevel(this.asLevels(p)) ? levelFor(nextLevel(p)) : null; // what PLAY starts; null: the tutorial again
    // The look changes only with the progress, which is reloaded here.
    const { hero } = p.equipped;
    const lookId = lookOf(p);
    const def = getHeroDef(lookId);
    const heroes = hallHeroes();
    const open = heroes.filter((id) => isUnlocked(p, "hero", id));
    const isNew = (key) => !(p.seen ?? []).includes(key);
    this.look = {
      lookId, hero,
      rig: rigFor(def, box.fighter.feetY),
      name: itemName("hero", hero),
      power: POWERS[hero].name,
      level: heroLevel(stepsOf(p, hero)),
      heroColor: def.colors.body,
      tint: def.colors.tint,
      glowUp: wearsGlowUp(p, hero),
    };
    // The words on the doors, and a mark on a door with something new behind it
    const steps = stepsOf(p, hero);
    this.doors = {
      hall: { sub: `${open.length} / ${heroes.length} HEROES`, news: open.some((id) => !FREE.hero.includes(id) && isNew(itemKey("hero", id))) ? "NEW" : "" },
      workshop: {
        sub: "UPGRADES",
        news: p.unlocked.some((k) => /^(thing|palette|design):/.test(k) && isNew(k)) ? "NEW" : UPGRADES.some((u) => (priceOf(steps, u.id) ?? Infinity) <= p.coins) ? "READY" : "",
      },
      levels: { sub: `LEVEL ${nextLevel(p)}`, news: "" },
    };
  }

  // PLAY on Home is the next level, also after a free duel.
  asLevels(p) {
    return { ...p, playMode: "levels" };
  }

  // The goals of the day and the stars they give.
  openToday() {
    const p = this.progress;
    this.openDialog({
      title: `TODAY · ${STARS.goal} STARS EACH`,
      lines: p.goals.ids.filter((id) => GOALS[id]).map((id) => {
        const done = p.goals.done.includes(id);
        const { label, target } = GOALS[id];
        return { text: `${done ? "Done" : `${Math.min(target, p.goals.counts[id] ?? 0)} of ${target}`} · ${sentence(label)}`, color: done ? COLORS.accent : COLORS.text };
      }),
      buttons: [{ id: "today:close", text: "CLOSE", kind: "primary" }],
      safeId: "today:close",
    });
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
    if (daily) {
      game.switchScene("versus", { daily });
      return;
    }
    this.progress = saveProgress(this.asLevels(loadProgress())); // read again: another tab may have saved
    game.switchScene("versus", playPayload(this.progress));
  }

  update(dt) {
    this.tickPress(dt);
  }

  render(ctx, _alpha, game) {
    const box = this.layoutBox;
    const p = this.progress;
    const now = nowMs();
    const quiet = calm();
    const c = (id) => this.byId.get(id);
    this.px = this.transform.scale * (Number(game?.dpr) || 1);
    this.beginScreen(ctx, { map: p.equipped.map, stage: LEDGE });

    // Top band: the wordmark, the days played, SETTINGS.
    this.kitLabel(ctx, "BLIND DUEL", box.wordmark.x, box.wordmark.y, { size: TYPE.d1, role: "display" });
    if (p.dayCount > 0) this.kitLabel(ctx, `DAY ${p.dayCount}`, box.day.x, box.day.y, { color: COLORS.muted });
    this.iconPill(ctx, c("settings"), "SETTINGS");
    this.kitLine(ctx, [{ glyph: "coin", r: 9 }, { text: String(p.coins), size: TYPE.t1, role: "display" }], box.coins.x, box.coins.y, { align: "right" });

    // Left: the fighter's stage (2D part; the rig is drawn after endBox).
    const look = this.look;
    this.stageLight(ctx, { ...box.fighter, heroColor: look.heroColor, tint: look.tint });
    this.kitPress(ctx, c("stage"), (r, st) => this.drawPlate(ctx, r, st, look));

    // Right: the blocks and both actions enter together (fade and rise; fade only with REDUCE FLASHING).
    ctx.save();
    if (this.enterAtMs != null) {
      const t = (now - this.enterAtMs) / (quiet ? MOTION.fadeMs : MOTION.baseMs);
      const a = quiet ? EASE.outQuad(t) : EASE.outQuart(t);
      ctx.globalAlpha = a;
      if (!quiet) ctx.translate(0, MOTION.risePx * (1 - a));
    }
    glass(ctx, box.roadBox, { stroke: COLORS.line });
    this.drawRoad(ctx, p, now, quiet);
    this.tile(ctx, c("today"), (r) => this.drawToday(ctx, r, p, now, quiet));
    for (const d of box.doors) this.kitPress(ctx, c(`door:${d.id}`), (r, st) => this.drawDoor(ctx, r, st, d.id, now));
    this.tile(ctx, c("daily"), (r) => this.drawDaily(ctx, r, p));
    this.tile(ctx, c("duel"), (r) => this.drawDuel(ctx, r, p));
    // Until the tutorial is done (first duel, or REPLAY TUTORIAL), the next PLAY is the tutorial at ROOKIE.
    const rank = p.tutorialDone ? (BOT_RANKS[p.botRank] ?? BOT_RANKS[0]) : BOT_RANKS[0];
    const sub = this.level ? `LEVEL ${this.level.n}` : `${rank} · FIRST TO 3`;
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
      this.renderHeroes(game, look.rig, []);
      return;
    }
    if (this.heroGone) {
      this.heroGone = false;
      this.heroBackAtMs = now;
    }
    const reveal = this.enterAtMs == null ? 1 : EASE.outQuad((now - this.enterAtMs) / MOTION.revealMs);
    const back = this.heroBackAtMs == null ? 1 : EASE.outQuad((now - this.heroBackAtMs) / MOTION.fadeMs);
    this.heroFade = Math.min(reveal, back);
    this.renderHeroes(game, look.rig, [
      { slot: "home-p1", heroId: look.lookId, x: f.x, feetY: f.feetY, facing: 1, rim: COLORS.text, dim: 1, glowUp: look.glowUp },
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
      ? [{ text: `BEST STREAK ${p.bestStreak}`, color: COLORS.text }]
      : [{ text: `${KIND_NAMES[road.next.kind]} ${itemName(road.next.kind, road.next.id)}`, color: COLORS.text }, { text: `AT ${road.next.stars}`, color: COLORS.muted }, { glyph: "star", r: STAR_R.small, color: COLORS.muted }];
    this.block(ctx, road.done ? { ...r, width: this.layoutBox.roadBox.width - PAD * 2 } : r, { left, right, fraction: road.done ? 1 : roadProgress(barStars).fraction });
    if (!road.done) this.drawPrize(ctx, p, road.next);
  }

  // A painted picture of a map, made once per screen size.
  mapCard(id, r) {
    return this.cached(`map:${id}:${r.width}x${r.height}@${this.px}`, () => mapPicture(id, r.width, r.height, this.px));
  }

  // The map of the day fills the right side of its tile and runs out under the words.
  dailyPicture(ctx, r, map, locked, shift = 40) {
    const image = this.mapCard(map, r);
    if (!image) return;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(r.x + 1, r.y + 1, r.width - 2, r.height - 2, RADII.control - 1);
    ctx.clip();
    ctx.save();
    ctx.globalAlpha *= locked ? 0.25 : 0.9;
    ctx.drawImage(image, r.x + shift, r.y, r.width, r.height);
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

  // The next unlock in a round window at the end of the road.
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
      const toy = next.kind === "thing";
      drawItem(ctx, { stills: this.stills, progress: p, kind: next.kind, id: next.id, x, bottom: y + r * (toy ? 0.78 : 1.02), height: r * (toy ? 1.7 : 3), px: this.px });
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = COLORS.accent;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // The hero in use: its name, its superpower and how strong it is.
  drawPlate(ctx, r, st, look) {
    glass(ctx, r);
    this.highlight(ctx, r, st.pressed);
    const [x, y] = [r.x + 30, r.y + r.height / 2];
    ctx.beginPath();
    ctx.arc(x, y, 18, 0, Math.PI * 2);
    ctx.fillStyle = POD_COLORS[look.hero];
    ctx.fill();
    ctx.strokeStyle = COLORS.text;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    powerGlyph(ctx, look.hero, x, y, 11.5, COLORS.impact);
    const o = { kind: "plate", owner: r };
    this.kitLabel(ctx, look.name, r.x + 58, r.y + 21, { ...o, size: TYPE.d2, role: "display" });
    this.kitLabel(ctx, look.power, r.x + 58, r.y + 42, { ...o, color: COLORS.muted });
    this.kitLine(ctx, [{ glyph: (c, gx, gy, gr, color) => powerGlyph(c, "power", gx, gy, gr * 1.2, color), r: 5, color: COLORS.coin }, { text: String(look.level) }], r.x + r.width - 14, y, { ...o, align: "right" });
  }

  // A door: the place behind it as a picture, its name, one line, and a mark when something waits there.
  drawDoor(ctx, r, st, id, now) {
    const { name } = DOORS.find((d) => d.id === id);
    const { sub, news } = this.doors[id];
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, r.width, r.height, RADII.control);
    ctx.clip();
    doorPictures[id](ctx, r, {
      progress: this.progress, stills: this.stills, px: this.px, chapter: Math.floor((nextLevel(this.progress) - 1) / CHAPTER),
      cached: (key, build) => this.cached(`door:${key}@${this.px}`, build), ms: this.reduceFlashing ? 0 : now,
    });
    ctx.fillStyle = COLORS.scrim;
    ctx.fillRect(r.x, r.y + r.height - DOOR_FOOT, r.width, DOOR_FOOT);
    ctx.restore();
    this.highlight(ctx, r, st.pressed);
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, r.width, r.height, RADII.control);
    ctx.strokeStyle = DOOR_COLORS[id];
    ctx.lineWidth = 2;
    ctx.stroke();
    const o = { kind: "door", owner: r };
    const y = r.y + r.height - DOOR_FOOT;
    this.kitLabel(ctx, name, r.x + 11, y + 14, { ...o, role: "display" });
    this.kitLabel(ctx, sub, r.x + 11, y + 29, { ...o, color: COLORS.muted, role: "body" });
    if (!news) return;
    const w = this.measureLabel(ctx, news) + 16;
    const tag = rect(r.x + r.width - w - 7, r.y + 7, w, 20);
    panel(ctx, tag, { fill: COLORS.accent, stroke: null, radius: RADII.tag });
    this.kitLabel(ctx, news, tag.x + w / 2, tag.y + 10.5, { ...o, align: "center", color: COLORS.accentInk });
  }

  // TODAY: one check for each goal of the day. A tap opens the list.
  drawToday(ctx, r, p, now, quiet) {
    const o = { kind: "tile", owner: r };
    this.kitLabel(ctx, "TODAY", r.x + PAD, r.y + 18, o);
    this.kitLine(ctx, [{ text: `+${STARS.goal}`, color: COLORS.muted }, { glyph: "star", r: STAR_R.small, color: COLORS.muted }], r.x + r.width - PAD, r.y + 18, { ...o, align: "right" });
    p.goals.ids.forEach((id, i) => {
      const done = p.goals.done.includes(id);
      // A goal done in the match just played: its check fades in (at once with REDUCE FLASHING).
      const fresh = done && this.step && !quiet && !this.step.fromDone.includes(id);
      ctx.save();
      if (fresh) ctx.globalAlpha *= EASE.outQuad((now - this.step.atMs) / MOTION.fadeMs);
      checkGlyph(ctx, r.x + PAD + 8 + i * 24, r.y + 39, 8, COLORS.accent, done);
      ctx.restore();
    });
    const done = p.goals.ids.filter((id) => p.goals.done.includes(id)).length;
    this.kitLabel(ctx, `${done} / ${p.goals.ids.length}`, r.x + r.width - PAD, r.y + 39, { ...o, align: "right" });
  }

  // The free duel: a map of the player's choice, chosen on its own page.
  drawDuel(ctx, r, p) {
    this.dailyPicture(ctx, r, p.equipped.map, false, 0);
    const o = { kind: "tile", owner: r };
    this.kitLabel(ctx, "FREE DUEL", r.x + PAD, r.y + TILE_ROWS.title, o);
    this.kitLabel(ctx, itemName("map", p.equipped.map), r.x + PAD, r.y + TILE_ROWS.second, o);
    this.kitLabel(ctx, `VS ${BOT_RANKS[p.botRank] ?? BOT_RANKS[0]}`, r.x + PAD, r.y + TILE_ROWS.third, { ...o, color: COLORS.muted });
  }

  // Daily tile content. Locked until the first duel; done: the result and when the next one comes.
  drawDaily(ctx, r, p) {
    const x = r.x + PAD;
    const o = { kind: "tile", owner: r };
    const d = this.daily;
    this.dailyPicture(ctx, r, d.map, p.matches === 0);
    if (p.matches === 0) {
      this.kitLabel(ctx, "DAILY DUEL", x, r.y + TILE_ROWS.title, { ...o, color: COLORS.muted });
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
      this.kitLabel(ctx, "DAILY DUEL", x, r.y + TILE_ROWS.title, o);
      this.kitLabel(ctx, `#${d.number} · ${itemName("map", d.map)}`, x, r.y + TILE_ROWS.second, { ...o, color: COLORS.muted });
      this.kitLabel(ctx, DAILY_TWISTS[d.twist].label, x, r.y + TILE_ROWS.third, { ...o, color: COLORS.muted });
    }
  }
}
