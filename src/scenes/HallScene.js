import { playPayload, playsLevel } from "../config/levels.js";
import { POWERS, gainSays, gainText, heroLevel, isFull, stepsOf } from "../config/powers.js";
import { seeLeaves } from "../config/marks.js";
import { equip, isUnlocked, itemKey, loadProgress, nextLevel, saveProgress } from "../config/progress.js";
import { wearsGlowUp } from "../hero/lantern/glowups.js";
import { ROSTER } from "../hero/roster.js";
import { HERO_RIG_HEIGHT_UNITS, getHeroDef, lookOf } from "./versus/versusHeroLayer.js";
import { POD_COLORS, drawGlass, drawPod, drawWake, insidePod, paintHall, tubeOf } from "../ui/hallWorld.js";
import { itemName } from "../ui/itemNames.js";
import { drawItem } from "../ui/itemPicture.js";
import { FRAME } from "../ui/frame.js";
import { drawShade, fadeInStill, menuStills } from "../ui/lanternCard.js";
import { RAIL, railPicture } from "../ui/lobbyParts.js";
import { powerGlyph } from "../ui/powerGlyphs.js";
import { powerShow } from "../ui/powerShow.js";
import { DRAG_PX } from "../ui/softScroll.js";
import { put } from "../ui/sprites.js";
import { TileMarks } from "../ui/tileMarks.js";
import { barParts } from "../ui/topBar.js";
import { ScreenBase, glass, inRect, lockGlyph, rect, registerPlace, registerRehearsal, registerWarm } from "../ui/uiKit.js";
import { COLORS, DESIGN_BOX, GRID, HIT, MOTION, RADII, TYPE } from "../theme/tokens.js";

// The hero hall (harness/design/hero-hall.md): every hero stands in its own glass pod, with the sign of its superpower
// over it. The chosen pod steps forward, opens, and shows the power; the strip under it says what the power does. A
// locked hero is behind glass and says which level opens it. A tap on an open hero puts it in use; UPGRADE opens its hero
// page (DRESS UP, at the toys, when every upgrade is bought). PLAY starts the next level, as on Home. A swipe or the
// arrows walk along the pods. The bar over it is the one of every page (ScreenBase), with the star book as its tool.

const FEET_Y = 282; // where the pods stand; the chosen one is nearer
const NEAR_Y = 294;
const SMALL = Object.freeze({ width: 80, height: 148, cap: 9, base: 36 });
const BIG = Object.freeze({ width: 158, height: 208, cap: 12, base: 42 });
const GAP = HIT.touchGap;
const UNDER_BAR = GRID.bandBottom + HIT.touchGap; // nothing of the page is higher
const TITLE = Object.freeze({ text: "HERO HALL", size: TYPE.d2, role: "display", gap: 14 });
const DOT = Object.freeze({ in: 7, down: 3 }); // the mint dot of a new hero, from the corner of its name plate
const GROW_RATE = 11; // per second
const STEP_PX = 74; // a swipe of this length goes one pod on
const SIGN_R = 15; // the sign over a pod
const SIGN_DIM = 0.5;
const LOCKED_ALPHA = Object.freeze([0.7, 0.88]); // the picture of a hero behind glass: in the row, and in front
const WAKE_AT_MS = MOTION.fadeMs; // the light of a pod goes up when the pod is nearly there
const REST = 0.001; // nearer than this to its goal, a pod or a door stands still
const NO_CTX = Object.freeze({ drawImage() {} }); // a still made ahead is drawn nowhere
const mix = (a, b, t) => a + (b - a) * t;
const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

// The heroes along the hall, in the order in which they open.
export const hallHeroes = (roster = ROSTER) => roster.filter((c) => c.ready).sort((a, b) => (a.earn.value ?? 0) - (b.earn.value ?? 0)).map((c) => c.id);

// PLAY of the hall and of the hero page: always the next level, as PLAY on Home, also after a free duel. nextMatch
// saves that and gives its payload; playLine is the second line of the key: which match it is, and with which hero.
// After REPLAY TUTORIAL the next match is the tutorial (playsLevel).
export const nextMatch = () => playPayload(saveProgress({ ...loadProgress(), playMode: "levels" }));
export const playLine = (p, hero) => (playsLevel({ ...p, playMode: "levels" }) ? `LEVEL ${nextLevel(p)} · AS ${itemName("hero", hero)}` : "THE TUTORIAL AGAIN");

// The row of pods for how far each one has stepped forward (0..1).
export function podRow(grow) {
  const widths = grow.map((g) => mix(SMALL.width, BIG.width, g));
  let x = (DESIGN_BOX.width - widths.reduce((sum, w) => sum + w, 0) - GAP * (grow.length - 1)) / 2;
  return grow.map((g, i) => {
    const height = mix(SMALL.height, BIG.height, g);
    const pod = { ...rect(x, mix(FEET_Y, NEAR_Y, g) - height, widths[i], height), cap: mix(SMALL.cap, BIG.cap, g), base: mix(SMALL.base, BIG.base, g) };
    x += widths[i] + GAP;
    return pod;
  });
}

// Where everything is at rest, with pod `chosen` in front.
export function buildHallLayout(chosen = 0, count = hallHeroes().length) {
  const y = GRID.bottom - 78;
  const strip = rect(GRID.left, y, GRID.right - GRID.left, 78);
  const line = y + (strip.height - HIT.primary) / 2;
  const play = rect(GRID.right - 7 - 176, line, 176, HIT.primary);
  return {
    book: FRAME.tool, // of the bar: where the book closes into
    pods: podRow(Array.from({ length: count }, (_, i) => (i === chosen ? 1 : 0))),
    swipe: rect(0, UNDER_BAR, DESIGN_BOX.width, NEAR_Y - UNDER_BAR),
    strip,
    sign: { x: strip.x + 41, y: y + strip.height / 2, r: 27 },
    text: { x: strip.x + 82, ys: [y + 20, y + 42, y + 61] },
    side: rect(play.x - HIT.touchGap - 132, line, 132, HIT.primary), // UPGRADE or DRESS UP, or what opens a locked hero
    play,
  };
}

// Where a hero stands in a pod, and how big: with all its toys it stays under the cap.
function standIn(pod, def) {
  const t = tubeOf(pod, pod);
  const height = t.height - 12;
  return { x: pod.x + pod.width / 2, feetY: t.y + t.height - 3, rig: Math.min(height * 0.86, t.width * 0.94, (height * HERO_RIG_HEIGHT_UNITS) / def.top) };
}

// The height of the still of a hero in a pod, design px. Two sizes are kept: in the row, and in front (near).
const stillHeight = (def, near) => (standIn(podRow([near ? 1 : 0])[0], def).rig / HERO_RIG_HEIGHT_UNITS) * 3;

// Makes the still of a hero in the row, drawn nowhere. False while it cannot be made.
function rowStill(stills, progress, id, px) {
  const glowUp = isUnlocked(progress, "hero", id) && wearsGlowUp(progress, id);
  return drawItem(NO_CTX, { stills, progress, kind: "hero", id, x: 0, bottom: 0, height: stillHeight(getHeroDef(lookOf(progress, id)), false), px, glowUp });
}

// The hall is painted ahead while the lobby rests (the kit, Game.idleWork): its picture, then the stills of the
// heroes in the row, one per slot. The first draw of a hero stops the picture for a moment, so no place pays it
// while it opens (harness/evidence/T-360/hall-spikes.md).
registerPlace("hall", paintHall, 1);
registerRehearsal("hall", 1.5);
registerWarm((view) => hallHeroes().map((id, i) => ({
  key: `hall:still:${id}`,
  rank: id === loadProgress().equipped.hero ? 0.6 : 2 + i / 100, // the hero in use has its shader already
  work() {
    const { made } = menuStills;
    const drawn = rowStill(menuStills, loadProgress(), id, view.scale * view.dpr);
    return !drawn ? "wait" : menuStills.made > made ? "done" : "none";
  },
})));

export class HallScene extends ScreenBase {
  sceneName = "hall";

  constructor(roster = ROSTER) {
    super();
    this.roster = roster;
    this.heroes = hallHeroes(roster);
    this.stills = menuStills; // kept across visits
    this.pods = new Map(); // the pictures of the pods at rest
    this.waits = new Map(); // the stills that are missing or coming up (fadeInStill)
    this.marks = new TileMarks(); // the heroes that are new
    this.turnOf = 0;
    this.onKeyDown = (event) => {
      if (event.code === "ArrowLeft" || event.code === "ArrowRight") this.choose(this.chosen + (event.code === "ArrowLeft" ? -1 : 1));
      else if (event.repeat) return;
      else if (event.code === "Tab") this.moveFocus(event.shiftKey ? -1 : 1);
      else if (event.code === "Enter" || event.code === "Space") {
        if (!this.pressFocused(this.game)) this.byId.get("play").onPress(this.game);
      } else return;
      event.preventDefault?.();
    };
  }

  // payload: { hero } opens the hall at that hero. Back from the hero page: the hero in use. Else a hero
  // that is new, else the hero in use.
  onEnter(game, transition) {
    this.enterBase(game, transition);
    this.setUp(transition?.payload ?? (transition?.from === "workshop" ? { hero: loadProgress().equipped.hero } : undefined));
    globalThis.window?.addEventListener("keydown", this.onKeyDown);
  }

  setUp(payload) {
    this.progress = loadProgress();
    this.notSaved = false;
    this.waits.clear();
    this.marks.open(this.progress);
    const asked = payload?.hero;
    const first = this.heroes.includes(asked) ? asked : this.heroes.find((id) => this.marks.has(itemKey("hero", id))) ?? this.progress.equipped.hero;
    this.chosen = -1;
    this.choose(Math.max(0, this.heroes.indexOf(first)), { quiet: true });
    this.grow = this.heroes.map((_, i) => (i === this.chosen ? 1 : 0));
    this.doors = this.heroes.map((_, i) => (this.reduceFlashing && i === this.chosen && this.isOpen(this.heroes[i]) ? 0 : 1));
  }

  onExit() {
    globalThis.window?.removeEventListener("keydown", this.onKeyDown);
    this.stills.again();
    this.exitBase();
  }

  // A new hero has been seen when its pod stood on the screen long enough. A locked one keeps its mark for later.
  seePods(now) {
    const seen = this.marks.look(this.heroes.map((id) => itemKey("hero", id)), now, this.game?.travelling);
    if (seen.length) this.progress = saveProgress(seeLeaves(loadProgress(), seen));
  }

  isOpen(id) {
    return isUnlocked(this.progress, "hero", id);
  }

  get hero() {
    return this.heroes[this.chosen];
  }

  // The hero in front is the hero in use from now on, if it is open. A match and the hero page read the stored save, so
  // when storage refuses it the hero before stays in use, and the strip says so.
  use() {
    const id = this.hero;
    if (!this.isOpen(id) || this.progress.equipped.hero === id) return;
    saveProgress(equip(loadProgress(), "hero", id));
    this.progress = loadProgress();
    this.notSaved = this.progress.equipped.hero !== id;
  }

  // Before a match or the hero page: puts the hero in front in use and goes on. When storage refuses it the first tap only
  // says so (the strip, and the name under PLAY); the next one goes on with the hero the phone keeps.
  goOn(lead) {
    const told = this.notSaved;
    this.use();
    return told || !this.notSaved ? lead() : false;
  }

  // Pod i steps forward. quiet: the hall opens there, which does not change the hero in use yet.
  choose(i, { quiet = false } = {}) {
    const to = Math.min(this.heroes.length - 1, Math.max(0, i));
    if (to === this.chosen) {
      this.use();
      this.poked = true;
      return;
    }
    this.chosen = to;
    this.notSaved = false;
    this.chosenAtMs = this.wakeAtMs = nowMs();
    for (const key of this.pods.keys()) if (key.startsWith("1|")) this.pods.delete(key); // one large pod is kept
    if (!quiet) {
      this.use();
      this.game?.eventBus?.emit("tower:sfx", { name: this.isOpen(this.hero) ? "pod_open" : "pod_locked" });
    }
    this.layout();
  }

  layout() {
    const box = buildHallLayout(this.chosen, this.heroes.length);
    const open = this.isOpen(this.hero);
    this.full = isFull(stepsOf(this.progress, this.hero));
    const tab = this.full ? "thing" : "upgrades";
    this.box = box;
    this.controls = [
      ...this.frameControls({
        title: TITLE.text,
        tool: { id: "book", draw: (ctx, x, y) => this.drawBook(ctx, x, y), sound: "pod_open", onPress: (g) => this.go(g, "book", { back: { scene: "hall", payload: { hero: this.hero } } }) },
      }),
      // A pod that steps forward has its own voice (choose); a tap on the one in front is a plain click.
      ...this.heroes.map((id, i) => ({ id: `pod:${id}`, touch: box.pods[i], sound: i === this.chosen ? undefined : "none", onPress: () => this.choose(i) })),
      ...(open ? [{ id: "upgrade", touch: box.side, sound: "pod_open", onPress: (g) => this.goOn(() => this.go(g, "workshop", { tab })) }] : []),
      // Beside a locked hero PLAY is the way to it, with the hero in use.
      { id: "play", kind: "primary", touch: box.play, onPress: (g) => (open ? this.goOn(() => this.play(g)) : this.play(g)) },
    ];
    this.byId = new Map(this.controls.map((c) => [c.id, c]));
    // The coins lead to the upgrades of the hero that stands in front, as UPGRADE does.
    const coins = this.byId.get("coins");
    const lead = coins?.onPress;
    if (lead) coins.onPress = (g) => this.goOn(() => lead(g));
  }

  play(game) {
    return this.go(game, "versus", nextMatch());
  }

  // The control that leads to `from`: a close from there ends on it (Game.travel).
  originOf(from) {
    return from === "workshop" ? this.box.side : from === "book" ? this.box.book : null;
  }

  // The iris of PLAY closes on the hero in front. None while it is a picture or behind glass.
  heroSpot() {
    if (!this.isLive(this.chosen)) return null;
    const def = getHeroDef(lookOf(this.progress, this.hero));
    const { x, feetY, rig } = this.standIn(podRow(this.grow)[this.chosen], def);
    return this.chestAt(def, x, feetY, rig);
  }

  // ---------- a finger along the pods ----------
  handlePointerDown(pointer) {
    const p = this.toDesign(pointer);
    this.wakeAtMs = -Infinity; // a touch ends the light that goes up in the pod
    if (inRect(p, this.box.swipe)) this.fingerDown(pointer, { x: p.x, first: this.chosen });
    return super.handlePointerDown(pointer);
  }

  handlePointerMove(pointer) {
    const d = this.fingerMoves(pointer);
    if (!d) return super.handlePointerMove(pointer);
    const dx = this.toDesign(pointer).x - d.x;
    if (!d.moved && Math.abs(dx) >= DRAG_PX) {
      d.moved = true;
      d.first = this.chosen; // another finger may have swiped since
      this.cancelPresses(); // a swipe taps nothing
    }
    if (!d.moved) return true;
    const to = Math.min(this.heroes.length - 1, Math.max(0, d.first - Math.round(dx / STEP_PX)));
    if (to !== this.chosen) this.choose(to);
    return true;
  }

  handlePointerUp(pointer, game) {
    return this.fingerUp(pointer)?.moved ? true : super.handlePointerUp(pointer, game);
  }

  handlePointerCancel(pointer) {
    this.fingerUp(pointer);
    return super.handlePointerCancel(pointer);
  }

  update(dt) {
    this.tickPress(dt);
    const k = this.reduceFlashing ? 1 : 1 - Math.exp(-dt * GROW_RATE);
    // Near its goal a value takes it, so a pod at rest stands exactly where the layout has it.
    const toward = (v, to, rate) => (Math.abs(to - v) < REST ? to : mix(v, to, rate));
    this.grow.forEach((g, i) => {
      const on = i === this.chosen;
      this.grow[i] = toward(g, on ? 1 : 0, k);
      const doorTo = on && this.isOpen(this.heroes[i]) && this.grow[i] > 0.8 ? 0 : 1;
      this.doors[i] = toward(this.doors[i], doorTo, k * 0.7);
    });
  }

  // ---------- drawing ----------
  render(ctx, _alpha, game) {
    this.px = this.transform.scale * (Number(game?.dpr) || 1);
    this.turnOf = (this.turnOf + 1) % this.heroes.length; // one pod a frame may make a new picture
    if (this.podsPx !== this.px) this.pods.clear();
    this.podsPx = this.px;
    this.beginPlace(ctx, "hall", paintHall);
    this.now = nowMs();
    this.seePods(this.now);
    // The hero in front is a rig. Its picture for the row is made in its turn, so it is there when the pod steps back.
    if (this.turnOf === this.chosen && this.isLive(this.chosen) && !game?.travelling) rowStill(this.stills, this.progress, this.hero, this.px);
    this.drawFrame(ctx);
    this.drawCount(ctx);

    const row = podRow(this.grow);
    this.heroes.forEach((id, i) => i !== this.chosen && this.drawHero(ctx, id, i, row[i]));
    this.drawHero(ctx, this.hero, this.chosen, row[this.chosen]);
    this.drawStrip(ctx);
    this.endBox(ctx);
    this.drawLive(game, row[this.chosen]);
  }

  // How many heroes are open, after the title.
  drawCount(ctx) {
    const open = this.heroes.filter((id) => this.isOpen(id)).length;
    const x = FRAME.tabsX + this.measureLabel(ctx, TITLE.text, TITLE) + TITLE.gap;
    this.kitLabel(ctx, `${open} / ${this.heroes.length}`, x, FRAME.titleY + 1, { size: TYPE.t1, color: COLORS.muted });
  }

  // The star book: the picture it has on the rail of Home.
  drawBook(ctx, x, y) {
    put(ctx, railPicture(barParts(this.px), this.px, "book"), x - RAIL.r, y - RAIL.r);
  }

  // The chosen hero is the real one, once its pod stands in front. A locked hero stays a picture behind the glass.
  drawLive(game, pod) {
    const id = this.hero;
    const poke = this.poked || this.pokeNow;
    this.poked = this.pokeNow = false;
    if (!this.isLive(this.chosen)) {
      this.renderHeroes(game, 100, []);
      return;
    }
    const look = lookOf(this.progress, id);
    const { rig, x, feetY } = this.standIn(pod, getHeroDef(look));
    this.renderHeroes(game, rig, [{ slot: "hall", heroId: look, x, feetY, facing: 1, rim: COLORS.text, dim: 1, glowUp: wearsGlowUp(this.progress, id), poke, arm: null }]);
  }

  isLive(i) {
    return i === this.chosen && this.isOpen(this.heroes[i]) && this.grow[i] > 0.97;
  }

  standIn(pod, def) {
    return standIn(pod, def);
  }

  drawHero(ctx, id, i, pod) {
    const p = this.progress;
    const open = this.isOpen(id);
    const g = this.grow[i];
    const color = POD_COLORS[id];
    const light = open ? 0.72 + 0.28 * g : 0.1 + 0.3 * g;
    const def = getHeroDef(lookOf(p, id));
    const { x, feetY, rig } = this.standIn(pod, def);
    const shut = open ? this.doors[i] : 1;
    const inUse = p.equipped.hero === id;
    // A pod of the row, and the one in front at rest, comes from two pictures: what is behind the hero, and the glass in
    // front of it. While the pods walk only the two that change their size are drawn live.
    const kept = (g === 0 || g === 1) && (shut === 0 || shut === 1) ? `${g}|${id}|${open}|${shut}|${inUse}` : null;
    const w = pod.width;
    this.kitPress(ctx, { ...this.byId.get(`pod:${id}`), visual: pod }, () => {
      const back = (c) => drawPod(c, pod, pod, { color, light, beam: g, night: !open });
      if (kept) this.podPicture(ctx, `${kept}|back`, pod, { x: -w / 2 - 1, y: (g ? GRID.bandBottom : pod.y - 3) - pod.y, width: 2 * w + 2, height: pod.height + w * 0.2 + 2 + (g ? pod.y - GRID.bandBottom : 3) }, back);
      else back(ctx);
      if (g > 0.6) {
        insidePod(ctx, pod, pod, () => {
          ctx.globalAlpha *= ((g - 0.6) / 0.4) * (open ? 1 : 0.8);
          powerShow(ctx, id, x, feetY - rig * 0.52, rig * 0.5, def.colors.tint, nowMs() - this.chosenAtMs, this.reduceFlashing);
          if (i === this.chosen && !this.reduceFlashing) drawWake(ctx, pod, pod, def.colors.tint, (nowMs() - this.wakeAtMs - WAKE_AT_MS) / MOTION.shineMs);
        });
      }
      if (!this.isLive(i)) this.drawStill(ctx, id, i, { x, feetY, rig, open });
      const front = (c) => drawGlass(c, pod, pod, { color, light, shut, chosen: inUse ? COLORS.accent : null });
      if (kept) this.podPicture(ctx, `${kept}|front`, pod, { x: -3, y: -5, width: w + 6, height: pod.height + 9 }, front);
      else front(ctx);
      this.drawPlate(ctx, id, i, pod, open);
      this.drawSign(ctx, id, pod, open, g, color);
    });
  }

  // Draws paint(ctx) for this pod from a picture that is painted once. part: the rect it may touch, from the corner
  // of the pod. The picture lies on whole device px, so it is as sharp as the live drawing; under a press it is scaled.
  podPicture(ctx, key, pod, part, paint) {
    const px = this.px;
    const at = { x: pod.x + part.x, y: pod.y + part.y };
    let canvas = this.pods.get(key);
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.width = Math.ceil(part.width * px);
      canvas.height = Math.ceil(part.height * px);
      const c = canvas.getContext("2d");
      c.setTransform(px, 0, 0, px, -at.x * px, -at.y * px);
      paint(c);
      this.pods.set(key, canvas);
    }
    const m = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
    if (m && m.b === 0 && m.c === 0 && Math.abs(m.a - px) < 1e-6 && Math.abs(m.d - px) < 1e-6) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(canvas, Math.round(m.e + at.x * px), Math.round(m.f + at.y * px));
      ctx.restore();
    } else ctx.drawImage(canvas, at.x, at.y, canvas.width / px, canvas.height / px);
  }

  drawStill(ctx, id, i, { x, feetY, rig, open }) {
    ctx.save();
    if (!open) ctx.globalAlpha *= mix(...LOCKED_ALPHA, this.grow[i]);
    const at = { stills: this.stills, progress: this.progress, kind: "hero", id, x, bottom: feetY, glowUp: open && wearsGlowUp(this.progress, id) };
    // Two sizes are kept: in the row and in front. On the way between them the nearer one is stretched.
    const def = getHeroDef(lookOf(this.progress, id));
    const near = this.grow[i] > 0.5;
    const kept = stillHeight(def, near);
    const k = ((rig / HERO_RIG_HEIGHT_UNITS) * 3) / kept;
    ctx.translate(x, feetY);
    ctx.scale(k, k);
    fadeInStill(ctx, this.waits, `${id}|${near}`, nowMs(), () => drawShade(ctx, def, 0, 0, kept),
      () => drawItem(ctx, { ...at, x: 0, bottom: 0, height: kept, px: this.px, ready: () => near || this.turnOf === i }));
    ctx.restore();
  }

  // The name and one line: how strong the hero is, or the level that opens it.
  drawPlate(ctx, id, i, pod, open) {
    const g = this.grow[i];
    const x = pod.x + pod.width / 2;
    const y = pod.y + pod.height - pod.base;
    const big = g > 0.5;
    this.kitLabel(ctx, itemName("hero", id), x, y + (big ? 15 : 12), { size: big ? TYPE.t1 : TYPE.t2, role: big ? "display" : "caps", align: "center", color: open ? COLORS.text : COLORS.mutedOn, kind: "chip", owner: pod });
    const row = open
      ? this.marks.has(itemKey("hero", id)) ? [{ text: "NEW" }] : [{ glyph: flash, r: 5 }, { text: String(heroLevel(stepsOf(this.progress, id))) }]
      : [{ text: `LEVEL ${this.levelOf(id)}` }];
    this.kitLine(ctx, row, x, y + (big ? 32 : 26), { align: "center", color: open ? COLORS.accent : COLORS.text, kind: "chip", owner: pod });
    this.marks.draw(ctx, this.px, itemKey("hero", id), pod.x + pod.width - DOT.in, y + DOT.down, this.now, this.reduceFlashing);
  }

  levelOf(id) {
    return this.roster.find((c) => c.id === id).earn.value ?? 0;
  }

  // The sign of the superpower on the cap of the pod.
  drawSign(ctx, id, pod, open, g, color) {
    const x = pod.x + pod.width / 2;
    const r = SIGN_R * (1 - g); // the strip shows it large for the pod in front
    if (r < 3) return;
    const y = pod.y - 13;
    const whole = ctx.globalAlpha;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.dialog;
    ctx.fill();
    ctx.globalAlpha *= open ? 1 : SIGN_DIM; // the power of a locked hero shows too, not lit yet
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = COLORS.text;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.globalAlpha = whole;
    powerGlyph(ctx, id, x, y, r * 0.62, open ? COLORS.impact : COLORS.mutedOn);
    if (!open) lockBadge(ctx, x + r * 0.95, y + r * 0.6, 9 * (1 - g));
  }

  drawStrip(ctx) {
    const { box, progress: p } = this;
    const id = this.hero;
    const c = (key) => this.byId.get(key);
    const open = this.isOpen(id);
    const power = POWERS[id];
    const steps = stepsOf(p, id);
    glass(ctx, box.strip, { stroke: COLORS.lineStrong, radius: RADII.panel });
    const { x, y, r } = box.sign;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = POD_COLORS[id];
    ctx.fill();
    ctx.strokeStyle = COLORS.text;
    ctx.lineWidth = 2;
    ctx.stroke();
    powerGlyph(ctx, id, x, y, r * 0.64, COLORS.impact);
    if (!open) lockBadge(ctx, x + r * 0.78, y + r * 0.7, 11);
    const o = { owner: box.strip };
    this.kitLabel(ctx, power.name, box.text.x, box.text.ys[0], { ...o, size: TYPE.d2, role: "display" });
    this.kitLabel(ctx, power.line, box.text.x, box.text.ys[1], o);
    if (this.notSaved) this.kitLabel(ctx, "NOT SAVED ON THIS PHONE", box.text.x, box.text.ys[2], o);
    else this.kitLabel(ctx, ["power", "charge"].map((u) => `${gainSays(id, u)} ${gainText(id, u, steps[u])}`).join(" · "), box.text.x, box.text.ys[2], { ...o, color: COLORS.muted });

    if (open) {
      this.secondary(ctx, c("upgrade"), this.full ? "DRESS UP" : "UPGRADE");
      this.primary(ctx, c("play"), "PLAY", { sub: playLine(p, this.notSaved ? p.equipped.hero : id) });
      return;
    }
    const level = this.levelOf(id);
    const s = box.side;
    this.kitLine(ctx, [{ glyph: "lock" }, { text: `BEAT LEVEL ${level}` }], s.x + s.width / 2, s.y + 14, { align: "center", owner: box.strip });
    this.progressBar(ctx, rect(s.x, s.y + 28, s.width, 8), p.levels.length / level);
    this.kitLabel(ctx, `${p.levels.length} / ${level}`, s.x + s.width / 2, s.y + 51, { align: "center", color: COLORS.muted, owner: box.strip });
    this.primary(ctx, c("play"), "PLAY", { sub: playLine(p, p.equipped.hero) });
  }
}

function lockBadge(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.dialog;
  ctx.fill();
  ctx.strokeStyle = COLORS.text;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.save();
  ctx.translate(x, y - 0.5);
  ctx.scale(r / 11, r / 11);
  lockGlyph(ctx, 0, 0, COLORS.text);
  ctx.restore();
}

// How strong a hero is: the flash of POWER.
function flash(ctx, x, y, r, color) {
  powerGlyph(ctx, "power", x, y, r * 1.2, color);
}
