import { nextMatch, playStarts } from "../config/levels.js";
import { gainSays, gainText, heroLevel, powerOf, stepsOf } from "../config/powers.js";
import { MEDALS } from "../config/awards.js";
import { SECTIONS } from "../core/nav.js";
import { seeLeaves } from "../config/marks.js";
import { equip, isUnlocked, itemKey, loadProgress, normalizeProgress, saveProgress } from "../config/progress.js";
import { championPower } from "../hero/championPowers.js";
import { wearsGlowUp } from "../hero/lantern/glowups.js";
import { LATER, ROSTER, championEntry, championOrder, heroOrder, ownedChampions } from "../hero/roster.js";
import { FAMILY_ORDER, championRole, familyOf, laterLine, laterTag } from "../story/families.js";
import { LIGHTS_OUT } from "../config/edition.js";
import { HERO_RIG_HEIGHT_UNITS, getHeroDef, lookOf } from "./versus/versusHeroLayer.js";
import { drawGlass, drawPod, drawWake, insidePod, paintHall, paintVault, podColor, tubeOf } from "../ui/hallWorld.js";
import { itemName } from "../ui/itemNames.js";
import { paintMedalShelf } from "../ui/medalShelf.js";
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
import * as WORDS from "../ui/words.js";
import { COLORS, DESIGN_BOX, GRID, HIT, MOTION, RADII, TYPE } from "../theme/tokens.js";

// The hero hall (harness/design/hero-hall.md): every hero stands in its own glass pod, with the sign of its superpower
// over it. The chosen pod steps forward, opens, and shows the power; the strip under it says what the power does. A
// locked hero is behind glass and says which level opens it. A tap on an open hero puts it in use; UPGRADE opens its hero
// page (DRESS UP, at the toys, when every upgrade is bought). PLAY starts the next level, as on Home. A swipe or the
// arrows walk along the pods. A mint dot on a pod: the hero is new, or the night lights on its page are. The bar over it
// is the one of every page (ScreenBase), with the star book as its tool.
// Two wings, two tabs of the bar (T-396): HEROES, the Dot family, and CHAMPIONS, the bosses of the islands. A champion
// stands dark, a silhouette, until its island is beaten; then it is lit, and USE / PLAY puts it in use like a hero, once
// the save can hold a champion (wearable(); harness/evidence/T-396/handoff.md).
// LIGHTS OUT! (config/edition.js): the heroes and champions of before stand in the hall as dark shapes, LATER: each comes
// back with a story of its own (comesLater). Only Dot, Gulp and Nap play, and FORMS beside UPGRADE leads to their two forms.
// A third tab, MEDALS (T-399): the medal shelf (ui/medalShelf.js), every medal of config/awards.js, won or how far.

const FEET_Y = 282; // where the pods stand; the chosen one is nearer
const NEAR_Y = 294;
const SMALL = Object.freeze({ width: 80, height: 148, cap: 9, base: 36 });
const BIG = Object.freeze({ width: 158, height: 208, cap: 12, base: 42 });
const GAP = HIT.touchGap;
const UNDER_BAR = GRID.bandBottom + HIT.touchGap; // nothing of the page is higher
const COUNT_GAP = 14; // between the last tab and the count
const WINGS = Object.freeze(["heroes", "champions", "medals"].map((id) => [id, WORDS.TABS[id]]));
const SHELF_PAD = 16; // inside the glass of the medal shelf
const DOT = Object.freeze({ in: 7, down: 3 }); // the mint dot, from the corner of the name plate
const GROW_RATE = 11; // per second
const STEP_PX = 74; // a swipe of this length goes one pod on
const SIGN_R = 15; // the sign over a pod
const SIGN_DIM = 0.5;
const LOCKED_ALPHA = Object.freeze([0.7, 0.88]); // the picture of a hero behind glass: in the row, and in front
const WAKE_AT_MS = MOTION.fadeMs; // the light of a pod goes up when the pod is nearly there
const REST = 0.001; // nearer than this to its goal, a pod or a door stands still
const NO_CTX = Object.freeze({ drawImage() {} }); // a still made ahead is drawn nowhere
const mix = (a, b, t) => a + (b - a) * t;
const comesLater = (id) => LATER.includes(id) || (LIGHTS_OUT && Boolean(championEntry(id)));
const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

// The second line of PLAY in the hall and on the hero page: which match it starts (config/levels.js), and with which hero.
export function playLine(p, hero) {
  const { level, word } = playStarts(p);
  return level ? `${word} · ${WORDS.AS(itemName("hero", hero))}` : word;
}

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
export function buildHallLayout(chosen = 0, count = heroOrder().length) {
  const y = GRID.bottom - 78;
  const strip = rect(GRID.left, y, GRID.right - GRID.left, 78);
  const line = y + (strip.height - HIT.primary) / 2;
  const play = rect(GRID.right - 7 - 176, line, 176, HIT.primary);
  const side = rect(play.x - HIT.touchGap - 132, line, 132, HIT.primary);
  const half = (side.width + 34 - HIT.touchGap) / 2; // LIGHTS OUT!: two keys in its place, a little wider together
  return {
    book: FRAME.tool, // of the bar: where the book closes into
    pods: podRow(Array.from({ length: count }, (_, i) => (i === chosen ? 1 : 0))),
    swipe: rect(0, UNDER_BAR, DESIGN_BOX.width, NEAR_Y - UNDER_BAR),
    strip,
    sign: { x: strip.x + 41, y: y + strip.height / 2, r: 27 },
    text: { x: strip.x + 82, ys: [y + 20, y + 42, y + 61] },
    side, // UPGRADE or DRESS UP, or what opens a locked hero
    pair: [rect(side.x - 34, line, half - 4, HIT.primary), rect(side.x - 34 + half - 4 + HIT.touchGap, line, half + 4, HIT.primary)], // FORMS, UPGRADE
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
registerPlace("vault", paintVault, 2);
registerRehearsal("hall", 1.5);
registerWarm((view) => heroOrder().map((id, i) => ({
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
    // LIGHTS OUT! The heroes stand by family (story/families.js): Sprouts, Voids, Dreamers, Embers, Bolts, Royals.
    const heroes = [...heroOrder(roster), ...LATER];
    const byFamily = this.byFamily = (list) => [...list].sort((a, b) => FAMILY_ORDER.indexOf(a) - FAMILY_ORDER.indexOf(b));
    // The old champions: the bosses of chapters 3 and 7 first, then the relic guardians of chapter 8.
    const byRole = (list) => [...list].sort((a, b) => championRole(a).chapter - championRole(b).chapter);
    this.lists = Object.freeze({ heroes: LIGHTS_OUT ? byFamily(heroes) : heroes, champions: LIGHTS_OUT ? byRole(championOrder()) : championOrder() });
    this.wing = "heroes";
    this.heroes = this.lists.heroes; // the ids of the wing that is shown
    this.stills = menuStills; // kept across visits
    this.pods = new Map(); // the pictures of the pods at rest
    this.waits = new Map(); // the stills that are missing or coming up (fadeInStill)
    this.marks = new TileMarks(); // the heroes and the night lights that are new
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

  // payload.tab "champions", or a champion as payload.hero, opens the champions' wing.
  setUp(payload) {
    this.progress = loadProgress();
    if (LIGHTS_OUT) this.lists = Object.freeze({ ...this.lists, heroes: this.byFamily([...heroOrder(this.roster, this.progress), ...LATER]) }); // Hush once he has joined
    this.notSaved = false;
    this.waits.clear();
    this.marks.open(this.progress);
    const worn = this.progress.equipped.hero;
    const asked = payload?.hero ?? (!payload?.tab && championEntry(worn) ? worn : undefined); // a champion in use: its wing
    this.wing = payload?.tab === "medals" && !asked ? "medals" : payload?.tab === "champions" || this.lists.champions.includes(asked) ? "champions" : "heroes";
    if (this.wing === "medals") return this.setUpShelf();
    this.heroes = this.lists[this.wing];
    const first = this.heroes.includes(asked) ? asked
      : this.wing === "champions" ? (this.heroes.includes(worn) ? worn : ownedChampions(this.progress).at(-1)) // the last one beaten
        : this.heroes.find((id) => this.marks.has(itemKey("hero", id))) ?? worn;
    this.chosen = -1;
    this.choose(Math.max(0, this.heroes.indexOf(first)), { quiet: true });
    this.grow = this.heroes.map((_, i) => (i === this.chosen ? 1 : 0));
    this.doors = this.heroes.map((_, i) => (this.reduceFlashing && i === this.chosen && this.isOpen(this.heroes[i]) ? 0 : 1));
  }

  // The medal wing has no pods: the hero in use stays chosen for the bar and for PLAY.
  setUpShelf() {
    this.heroes = [this.progress.equipped.hero];
    this.chosen = 0;
    this.grow = [1];
    this.doors = [1];
    this.layout();
  }

  get shelf() {
    return this.wing === "medals";
  }

  onExit() {
    globalThis.window?.removeEventListener("keydown", this.onKeyDown);
    this.stills.again();
    this.exitBase();
  }

  // A new hero has been seen when its pod stood on the screen long enough. A locked one keeps its mark for later.
  seePods(now) {
    if (this.shelf) return;
    const seen = this.marks.look(this.heroes.map((id) => itemKey("hero", id)), now, this.game?.travelling);
    if (seen.length) this.progress = saveProgress(seeLeaves(loadProgress(), seen));
  }

  isOpen(id) {
    return championEntry(id) ? ownedChampions(this.progress).includes(id) : isUnlocked(this.progress, "hero", id);
  }

  // The save can hold this hero in use: equip() takes it and a load keeps it. A champion cannot be worn until the save
  // knows champions (T-399); till then its pod is lit, and PLAY goes on with the hero in use.
  wearable(id) {
    return normalizeProgress(equip(this.progress, "hero", id)).equipped.hero === id;
  }

  get hero() {
    return this.heroes[this.chosen];
  }

  // The hero in front is the hero in use from now on, if it is open. A match and the hero page read the stored save, so
  // when storage refuses it the hero before stays in use, and the strip says so.
  use() {
    const id = this.hero;
    if (!this.isOpen(id) || this.progress.equipped.hero === id || (championEntry(id) && !this.wearable(id))) return;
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
    this.canWear = open && (!championEntry(this.hero) || this.wearable(this.hero));
    // The upgrades never end (config/powers.js), so UPGRADE always leads to them.
    const tab = "upgrades";
    this.box = box;
    this.shelfBox = rect(GRID.left, UNDER_BAR, GRID.right - GRID.left, box.strip.y - GAP - UNDER_BAR);
    this.controls = [
      ...this.frameControls({
        tabs: WINGS,
        active: this.wing,
        change: (wing) => this.setUp({ tab: wing }),
        payload: (wing) => ({ tab: wing }),
        tool: { id: "book", draw: (ctx, x, y) => this.drawBook(ctx, x, y), sound: "pod_open", onPress: (g) => this.go(g, SECTIONS.find((s) => s.id === "book").scene, { back: { scene: "hall", payload: { hero: this.hero } } }) },
      }),
      // A pod that steps forward has its own voice (choose); a tap on the one in front is a plain click.
      ...(this.shelf ? [] : this.heroes.map((id, i) => ({ id: `pod:${id}`, touch: box.pods[i], sound: i === this.chosen ? undefined : "none", onPress: () => this.choose(i) }))),
      ...(this.canWear && !this.shelf ? [
        ...(LIGHTS_OUT ? [{ id: "forms", touch: box.pair[0], sound: "pod_open", onPress: (g) => this.goOn(() => this.go(g, "story_form", { hero: this.hero })) }] : []),
        { id: "upgrade", touch: LIGHTS_OUT ? box.pair[1] : box.side, sound: "pod_open", onPress: (g) => this.goOn(() => this.go(g, "workshop", { tab })) }] : []),
      // Beside a locked hero PLAY is the way to it, with the hero in use.
      { id: "play", kind: "primary", touch: box.play, onPress: (g) => (this.canWear ? this.goOn(() => this.play(g)) : this.play(g)) },
    ];
    this.byId = new Map(this.controls.map((c) => [c.id, c]));
    // The wings are two pages of this one scene: a tab slides the page under the bar (followBar), as on the hero page.
    // core/nav.js does not list the hall as a scene with tabs of its own, so its tabs are told here.
    for (const c of this.bar.frame.controls) if (c.id.startsWith("tab:")) c.travel = "slide";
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
    return from === "workshop" ? (LIGHTS_OUT ? this.box.pair[1] : this.box.side) : from === "story_form" ? this.box.pair[0] : from === "book" || from === "story" ? this.box.book : null;
  }

  // The iris of PLAY closes on the hero in front. None while it is a picture or behind glass.
  heroSpot() {
    if (this.shelf || !this.isLive(this.chosen)) return null;
    const def = getHeroDef(lookOf(this.progress, this.hero));
    const { x, feetY, rig } = this.standIn(podRow(this.grow)[this.chosen], def);
    return this.chestAt(def, x, feetY, rig);
  }

  // ---------- a finger along the pods ----------
  handlePointerDown(pointer) {
    const p = this.toDesign(pointer);
    this.wakeAtMs = -Infinity; // a touch ends the light that goes up in the pod
    if (!this.shelf && inRect(p, this.box.swipe)) this.fingerDown(pointer, { x: p.x, first: this.chosen });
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
    if (this.wing === "champions") this.beginPlace(ctx, "vault", paintVault);
    else this.beginPlace(ctx, "hall", paintHall);
    this.now = nowMs();
    this.seePods(this.now);
    // The hero in front is a rig. Its picture for the row is made in its turn, so it is there when the pod steps back.
    if (!this.shelf && this.turnOf === this.chosen && this.isLive(this.chosen) && !game?.travelling) rowStill(this.stills, this.progress, this.hero, this.px);
    this.drawFrame(ctx);
    this.drawCount(ctx);
    if (this.shelf) {
      this.drawShelf(ctx);
      this.endBox(ctx);
      return;
    }

    const row = podRow(this.grow);
    this.heroes.forEach((id, i) => i !== this.chosen && this.drawHero(ctx, id, i, row[i]));
    this.drawHero(ctx, this.hero, this.chosen, row[this.chosen]);
    this.drawStrip(ctx);
    this.endBox(ctx);
    this.drawLive(game, row[this.chosen]);
  }

  // How many of the wing are open, after the tabs.
  drawCount(ctx) {
    const here = this.heroes.filter((id) => !comesLater(id)); // who comes later is no goal yet
    const open = this.shelf ? this.progress.medals.length : here.filter((id) => this.isOpen(id)).length;
    const all = this.shelf ? MEDALS.length : here.length;
    if (!all) return;
    const last = this.bar.frame.tabs.at(-1)?.rect;
    const x = last ? last.x + last.width + COUNT_GAP : FRAME.tabsX;
    this.kitLabel(ctx, `${open} / ${all}`, x, FRAME.titleY + 1, { size: TYPE.t1, color: COLORS.muted });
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
    const color = podColor(id);
    const champ = championEntry(id);
    const later = comesLater(id);
    const light = open ? 0.72 + 0.28 * g : champ || later ? 0.04 + 0.16 * g : 0.1 + 0.3 * g; // a champion not beaten stays darker
    const def = getHeroDef(lookOf(p, id));
    const show = showOf(id, def);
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
      if (g > 0.6 && !later) {
        insidePod(ctx, pod, pod, () => {
          ctx.globalAlpha *= ((g - 0.6) / 0.4) * (open ? 1 : 0.8);
          powerShow(ctx, show.move, x, feetY - rig * 0.52, rig * 0.5, show.tint, nowMs() - this.chosenAtMs, this.reduceFlashing);
          if (i === this.chosen && !this.reduceFlashing) drawWake(ctx, pod, pod, show.tint, (nowMs() - this.wakeAtMs - WAKE_AT_MS) / MOTION.shineMs);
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
    if (!open && (championEntry(id) || comesLater(id))) return this.drawSilhouette(ctx, id, i, { x, feetY, rig });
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

  // A champion not beaten yet: only its dark shape, so the first look at it is the fight.
  drawSilhouette(ctx, id, i, { x, feetY, rig }) {
    ctx.save();
    const def = getHeroDef(lookOf(this.progress, id));
    const kept = stillHeight(def, this.grow[i] > 0.5);
    const k = ((rig / HERO_RIG_HEIGHT_UNITS) * 3) / kept;
    ctx.translate(x, feetY);
    ctx.scale(k, k);
    ctx.globalAlpha *= mix(...LOCKED_ALPHA, this.grow[i]);
    drawShade(ctx, def, 0, 0, kept, { dark: comesLater(id) });
    ctx.restore();
  }

  // The name and one line: how strong the hero is, or the level that opens it.
  drawPlate(ctx, id, i, pod, open) {
    const g = this.grow[i];
    const x = pod.x + pod.width / 2;
    const y = pod.y + pod.height - pod.base;
    const big = g > 0.5;
    this.kitLabel(ctx, nameOf(id), x, y + (big ? 15 : 12), { size: big ? TYPE.t1 : TYPE.t2, role: big ? "display" : "caps", align: "center", color: open ? COLORS.text : COLORS.mutedOn, kind: "chip", owner: pod, fit: pod.width - 8 });
    const champ = championEntry(id);
    const row = open
      ? this.marks.has(itemKey("hero", id)) ? [{ text: WORDS.NEW }] : [{ glyph: flash, r: 5 }, { text: String(heroLevel(stepsOf(this.progress, id))) }]
      : [{ text: comesLater(id) ? (LIGHTS_OUT ? laterTag(id, { champion: Boolean(champ) }) : WORDS.HALL.later) : champ ? WORDS.HALL.island(champ.island) : WORDS.LEVEL(this.levelOf(id)) }];
    this.kitLine(ctx, row, x, y + (big ? 32 : 26), { align: "center", color: open ? COLORS.accent : COLORS.text, kind: "chip", owner: pod });
    // The dot of night lights stays until their switch was seen, on the page of this hero.
    const lights = itemKey("night", id);
    this.marks.draw(ctx, this.px, this.marks.has(lights) ? lights : itemKey("hero", id), pod.x + pod.width - DOT.in, y + DOT.down, this.now, this.reduceFlashing);
  }

  levelOf(id) {
    return (championEntry(id) ?? this.roster.find((c) => c.id === id)).earn.value ?? 0;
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
    if (comesLater(id)) return this.drawMystery(ctx, x, y, r); // what it can do comes with it
    powerGlyph(ctx, glyphOf(id), x, y, r * 0.62, open ? COLORS.impact : COLORS.mutedOn);
    if (!open) lockBadge(ctx, x + r * 0.95, y + r * 0.6, 9 * (1 - g));
  }

  // In place of the sign of a power: whoever comes later keeps it a secret.
  drawMystery(ctx, x, y, r) {
    this.kitLabel(ctx, "?", x, y + 1, { size: Math.max(TYPE.t1, r), role: "display", align: "center", color: COLORS.mutedOn });
  }

  // The medal wing: the shelf in its glass, and under it the strip with PLAY and the coins the medals gave.
  drawShelf(ctx) {
    const { box, progress: p } = this;
    const shelf = this.shelfBox;
    glass(ctx, shelf, { stroke: COLORS.lineStrong, radius: RADII.panel });
    paintMedalShelf(this, ctx, rect(shelf.x + SHELF_PAD, shelf.y + SHELF_PAD / 2, shelf.width - SHELF_PAD * 2, shelf.height - SHELF_PAD), p);
    glass(ctx, box.strip, { stroke: COLORS.lineStrong, radius: RADII.panel });
    const o = { owner: box.strip };
    const won = MEDALS.filter((m) => p.medals.includes(m.id));
    const coins = won.reduce((sum, m) => sum + m.coins, 0);
    this.kitLabel(ctx, WORDS.HALL.medals, box.strip.x + 20, box.text.ys[0], { ...o, size: TYPE.d2, role: "display" });
    this.kitLabel(ctx, won.length ? WORDS.HALL.medalsWon(won.length, coins) : WORDS.HALL.noMedals, box.strip.x + 20, box.text.ys[1], { ...o, fit: box.play.x - box.strip.x - 40 });
    this.primary(ctx, this.byId.get("play"), WORDS.KEYS.play, { sub: playLine(p, p.equipped.hero) });
  }

  drawStrip(ctx) {
    const { box, progress: p } = this;
    const id = this.hero;
    const c = (key) => this.byId.get(key);
    const open = this.isOpen(id);
    const champ = championEntry(id);
    const power = champ ? championPower(id) : powerOf(id);
    const steps = stepsOf(p, id);
    const later = comesLater(id);
    glass(ctx, box.strip, { stroke: COLORS.lineStrong, radius: RADII.panel });
    const { x, y, r } = box.sign;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = later ? COLORS.surface3 : podColor(id);
    ctx.fill();
    ctx.strokeStyle = later ? COLORS.lineStrong : COLORS.text;
    ctx.lineWidth = 2;
    ctx.stroke();
    if (later) {
      this.drawMystery(ctx, x, y, r);
      this.kitLabel(ctx, nameOf(id), box.text.x, y - 13, { owner: box.strip, size: TYPE.d2, role: "display" });
      this.kitLabel(ctx, LIGHTS_OUT ? laterLine(id, { champion: Boolean(champ) }) : WORDS.HALL.laterLine, box.text.x, y + 13, { owner: box.strip, color: COLORS.mutedOn, fit: box.side.x - box.text.x - 12 });
      this.kitLine(ctx, [{ glyph: "lock" }, { text: WORDS.HALL.comesLater }], box.side.x + box.side.width / 2, y, { align: "center", owner: box.strip });
      this.primary(ctx, c("play"), WORDS.KEYS.play, { sub: playLine(p, p.equipped.hero) });
      return;
    }
    powerGlyph(ctx, glyphOf(id), x, y, r * 0.64, COLORS.impact);
    if (!open) lockBadge(ctx, x + r * 0.78, y + r * 0.7, 11);
    const o = { owner: box.strip };
    this.kitLabel(ctx, power.name, box.text.x, box.text.ys[0], { ...o, size: TYPE.d2, role: "display" });
    this.kitLabel(ctx, power.line, box.text.x, box.text.ys[1], o);
    if (this.notSaved) this.kitLabel(ctx, WORDS.NOT_SAVED, box.text.x, box.text.ys[2], o);
    else if (champ && !open) this.kitLabel(ctx, `${champ.kind} · ${power.gain.label} ${power.gain.steps[0]}${power.gain.unit}`, box.text.x, box.text.ys[2], { ...o, color: COLORS.muted });
    else {
      const family = LIGHTS_OUT && familyOf(id) ? [familyOf(id).name] : []; // LIGHTS OUT!: the hero's family first
      this.kitLabel(ctx, [...family, ...["power", "charge"].map((u) => `${gainSays(id, u)} ${gainText(id, u, steps[u])}`)].join(" · "), box.text.x, box.text.ys[2], { ...o, color: COLORS.muted, fit: box.side.x - box.text.x - 12 });
    }

    const s = box.side;
    if (open && !this.canWear) { // a champion beaten, that the save cannot hold in use yet (T-399)
      this.kitLabel(ctx, WORDS.HALL.beaten, s.x + s.width / 2, s.y + 18, { align: "center", size: TYPE.t1, role: "display", color: COLORS.accent, owner: box.strip });
      this.kitLabel(ctx, WORDS.HALL.soon, s.x + s.width / 2, s.y + 40, { align: "center", color: COLORS.muted, owner: box.strip });
      this.primary(ctx, c("play"), WORDS.KEYS.play, { sub: playLine(p, p.equipped.hero) });
      return;
    }
    if (open) {
      if (c("forms")) this.secondary(ctx, c("forms"), WORDS.KEYS.forms);
      this.secondary(ctx, c("upgrade"), WORDS.KEYS.upgrade);
      this.primary(ctx, c("play"), WORDS.KEYS.play, { sub: playLine(p, this.notSaved ? p.equipped.hero : id) });
      return;
    }
    const level = this.levelOf(id);
    this.kitLine(ctx, [{ glyph: "lock" }, { text: champ ? WORDS.HALL.beatIsland(champ.island) : WORDS.HALL.beatLevel(level) }], s.x + s.width / 2, s.y + 14, { align: "center", owner: box.strip });
    this.progressBar(ctx, rect(s.x, s.y + 28, s.width, 8), p.levels.length / level);
    this.kitLabel(ctx, `${p.levels.length} / ${level}`, s.x + s.width / 2, s.y + 51, { align: "center", color: COLORS.muted, owner: box.strip });
    this.primary(ctx, c("play"), WORDS.KEYS.play, { sub: playLine(p, p.equipped.hero) });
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

// The name on a pod: the hero's, or the champion's ("SIR CRATER").
const nameOf = (id) => championEntry(id)?.name.toUpperCase() ?? itemName("hero", id);

// The sign of a power: a champion's is the sign of the family power it is built on (championPowers.js `move`).
const glyphOf = (id) => championPower(id)?.move ?? id;

// What the pod shows of its power: the move and its colour.
function showOf(id, def) {
  const power = championPower(id);
  return power ? { move: power.move, tint: power.tint } : { move: id, tint: def.colors.tint };
}
