import { seeLeaves } from "../config/marks.js";
import { FREE, buyUpgrade, dressWorld, equip, isUnlocked, itemKey, loadProgress, roadStep, saveProgress, switchGlowUp, worldOf } from "../config/progress.js";
import { playPayload } from "../config/levels.js";
import { HERO_LEVEL_MAX, POWERS, UPGRADES, gainText, heroLevel, priceOf, stepsMax, stepsOf } from "../config/powers.js";
import { dragThing, footOf, thingAt, turnToSee } from "../hero/dots/builder.js";
import { SIZES, THINGS } from "../hero/dots/things.js";
import { CHAMPION_EVERY, COLOURS, DESIGNS, GROWS_MAX, addThing, championsBeaten, growsOf, growsUsed, removeThing, sizeThing } from "../hero/dots/world.js";
import { cardProgress } from "../hero/lantern/cards.js";
import { glowUpCard, glowUpOpen, wearsGlowUp } from "../hero/lantern/glowups.js";
import { ROSTER } from "../hero/roster.js";
import { HERO_RIG_HEIGHT_UNITS, getHeroDef, heroLookId, lookOf } from "./versus/versusHeroLayer.js";
import { BACK_RECT, ScreenBase, glass, panel, rect, registerPlace, rightArrowGlyph, star } from "../ui/uiKit.js";
import { TABLE, drawTurntable, paintWorkshop } from "../ui/workshopWorld.js";
import { POD_COLORS } from "../ui/hallWorld.js";
import { UPGRADE_COLORS, coinGlyph, powerGlyph } from "../ui/powerGlyphs.js";
import { powerShow } from "../ui/powerShow.js";
import { hallHeroes } from "./HallScene.js";
import { drawShade, fadeInStill, menuStills } from "../ui/lanternCard.js";
import { NEXT_GAP_MS, WARM_GAP_MS } from "../ui/placeCache.js";
import { itemName } from "../ui/itemNames.js";
import { drawItem } from "../ui/itemPicture.js";
import { COLORS, EASE, GRID, HIT, MOTION, RADII, TYPE } from "../theme/tokens.js";

// The workshop (harness/design/hero-hall.md): the hero in use on a turntable. UPGRADES makes it stronger, paid with the
// coins of played matches (config/powers.js). TOYS, COLOURS and DESIGNS build its world (hero/dots/world.js) and never
// change play. A locked toy or colour shows the stars it needs on the Star Road, a locked design the champion that gives
// it. Nothing here is sold for money. A drag turns the hero round, and on TOYS a toy on it can be dragged to another
// place. NIGHT LIGHTS (DDC 7.9) are for the hero in use, after 10 wins with it. The arrows beside the name go to the next
// open hero; HEROES opens the hall.

export const FIGHTER = Object.freeze({ x: TABLE.x, feetY: TABLE.y + 5 });
// The rig height of a hero there (the kit maps it to the hit box, 1.9 units). A world with tall toys makes the hero
// smaller, so its top always stays under the band.
const RIG_MAX = 220;
export const rigFor = (def, feetY = FIGHTER.feetY) => Math.min(RIG_MAX, ((feetY - GRID.bandBottom) * HERO_RIG_HEIGHT_UNITS) / def.top);
const STAGE = rect(20, 84, 306, 236); // a finger here turns the hero or moves a toy
const TABS = Object.freeze([["upgrades", "UPGRADES"], ["thing", "TOYS"], ["palette", "COLOURS"], ["design", "DESIGNS"]]);
const ITEMS_X = 338;
// Inside a tile, from its top: the bottom of the picture, the name and the state line. height: of the whole picture.
const TILE = Object.freeze({ look: { bottom: 64, height: 84 }, thing: { bottom: 62, height: 62 }, name: 76, state: 92 });
const LINES = Object.freeze({ name: 346, rule: 366, count: 382 }); // under the stage
const LOCKED_ALPHA = 0.45; // the picture of a locked item

const TURN_PER_PX = 0.013; // radians

const TAP_PX = 6;
const NO_CTX = Object.freeze({ drawImage() {} }); // a still made ahead is drawn nowhere

const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

export function itemsOf(kind) {
  if (kind === "upgrades") return UPGRADES.map((u) => u.id);
  if (kind === "thing") return THINGS.map((t) => t.id);
  if (kind === "palette") return Object.keys(COLOURS);
  return DESIGNS.map((_, id) => id);
}

// The items of a tab: two rows, four or five in each; the four upgrades are two and two.
export function buildWorkshopLayout(kind, items = itemsOf(kind)) {
  const gap = HIT.touchGap;
  const cols = kind === "upgrades" ? 2 : items.length > 8 ? 5 : 4;
  const width = GRID.right - ITEMS_X;
  const w = (width - gap * (cols - 1)) / cols;
  const lineY = GRID.bottom - HIT.primary;
  const h = (lineY - GRID.row - GRID.top - gap) / 2;
  const tabW = (width - gap * (TABS.length - 1)) / TABS.length;
  const size = 58;
  return {
    back: BACK_RECT,
    heroes: rect(170, GRID.bandTop, 144, HIT.touch), // the hall, next to BACK: away from the tabs, so it does not read as one more tab
    prev: rect(GRID.left, GRID.bottom - HIT.touch, HIT.touch, HIT.touch), // the hero before this one, and the one after
    next: rect(TABLE.x * 2 - GRID.left - HIT.touch, GRID.bottom - HIT.touch, HIT.touch, HIT.touch),
    coins: rect(ITEMS_X, lineY, 592 - ITEMS_X - gap, HIT.primary),
    tabs: TABS.map(([id], i) => ({ id, rect: rect(ITEMS_X + i * (tabW + gap), GRID.bandTop, tabW, HIT.touch) })),
    items: items.map((id, i) => ({ id, rect: rect(ITEMS_X + (i % cols) * (w + gap), GRID.top + Math.floor(i / cols) * (h + gap), w, h) })),
    glow: rect(ITEMS_X, lineY, 592 - ITEMS_X - gap, HIT.primary),
    small: rect(ITEMS_X, lineY, size, HIT.primary),
    big: rect(ITEMS_X + size + gap, lineY, size, HIT.primary),
    off: rect(ITEMS_X + (size + gap) * 2, lineY, 592 - ITEMS_X - gap - (size + gap) * 2, HIT.primary),
    play: rect(592, lineY, 248, HIT.primary), // the columns of PLAY on Home
  };
}

registerPlace("workshop", paintWorkshop, 5);

export class WorkshopScene extends ScreenBase {
  sceneName = "workshop";

  constructor(roster = ROSTER) {
    super();
    this.roster = roster;
    this.tab = "upgrades";
    this.preview = null; // a locked item that was tapped: how it looks, and what it needs
    this.frame = 0; // counts the turns of the tile pictures
    this.peek = false; // the night lights of a hero that has not opened them yet
    this.toy = null; // the toy the three buttons are for
    this.asked = false; // a tap on + without growth left: what gives more
    this.trimTo = null; // the look the next frame trims to, after a tap on the switch
    this.notSaved = false;
    this.turn = 0;
    this.stills = menuStills; // one picture per tile, kept across visits
    this.waits = new Map(); // the stills that are missing or coming up (fadeInStill)
    // Keyboard, as on Home and Settings: Tab and the arrows move the kit focus, Enter and Space press it.
    this.onKeyDown = (event) => {
      if (event.repeat) return;
      if (event.code === "Tab" || event.code.startsWith("Arrow")) {
        const back = (event.code === "Tab" && event.shiftKey) || event.code === "ArrowLeft" || event.code === "ArrowUp";
        this.moveFocus(back ? -1 : 1);
        event.preventDefault?.();
      } else if (event.code === "Enter" || event.code === "Space") {
        this.pressFocused(this.game);
        event.preventDefault?.();
      }
    };
  }

  // payload: { tab } opens the workshop at that tab.
  onEnter(game, transition) {
    this.enterBase(game, transition);
    this.progress = loadProgress();
    this.notSaved = false;
    this.turn = 0;
    this.drag = null;
    this.rig = null;
    this.waits.clear();
    this.bought = null; // { atMs, id }: the last upgrade, for its moment
    this.poor = null; // the upgrade that costs more than there is
    const { tab } = transition?.payload ?? {};
    this.setTab(TABS.some(([id]) => id === tab) ? tab : "upgrades");
    globalThis.window?.addEventListener("keydown", this.onKeyDown); // no window in the node tests
  }

  onExit() {
    globalThis.window?.removeEventListener("keydown", this.onKeyDown);
    this.dropDrag();
    this.stills.again();
    // The things of the tabs that stood long enough (lookAt) have been seen: their dots go away. A tab that was not
    // opened keeps its dots. The hall marks the heroes, the free duel the maps, the book its cards.
    const p = loadProgress();
    const seen = seeLeaves(p, [...this.looked].filter((tab) => tab !== "upgrades").flatMap((tab) => itemsOf(tab).map((id) => itemKey(tab, id))));
    if (seen !== p) saveProgress(seen);
    this.exitBase();
  }

  layout() {
    const box = buildWorkshopLayout(this.tab);
    this.box = box;
    this.controls = [
      { id: "back", touch: box.back, onPress: (g) => this.goBack(g) }, // one level up: the hall
      { id: "heroes", touch: box.heroes, sound: "back", onPress: (g) => this.go(g, "hall") },
      { id: "prev", touch: box.prev, onPress: () => this.nextHero(-1) },
      { id: "next", touch: box.next, onPress: () => this.nextHero(1) },
      ...box.tabs.map((t) => ({ id: `tab:${t.id}`, touch: t.rect, onPress: (g) => this.openTab(g, t.id) })),
      // An upgrade has a voice of its own (buy), so its tap makes no click.
      ...box.items.map((it) => ({ id: `item:${it.id}`, touch: it.rect, itemId: it.id, sound: this.tab === "upgrades" ? "none" : undefined, onPress: () => this.pick(it.id) })),
      ...(this.tab === "thing" ? [
        { id: "small", touch: box.small, onPress: () => this.grow(-1) },
        { id: "big", touch: box.big, onPress: () => this.grow(1) },
        { id: "off", touch: box.off, onPress: () => this.takeOff() },
      ] : this.tab === "upgrades" ? [] : [{ id: "glow", touch: box.glow, onPress: () => this.pressGlow() }]),
      { id: "play", kind: "primary", touch: box.play, onPress: (g) => this.startMatch(g) },
    ];
    this.byId = new Map(this.controls.map((c) => [c.id, c]));
  }

  // A match with the hero in use.
  startMatch(game) {
    this.go(game, "versus", playPayload(this.progress));
  }

  get hero() {
    return this.progress.equipped.hero;
  }

  get world() {
    return worldOf(this.progress, this.hero);
  }

  // The open hero before or after this one, round and round.
  nextHero(step) {
    const open = hallHeroes(this.roster).filter((id) => isUnlocked(this.progress, "hero", id));
    const id = open[(open.indexOf(this.hero) + step + open.length) % open.length];
    this.progress = saveProgress(equip(this.progress, "hero", id));
    this.notSaved = loadProgress().equipped.hero !== id;
    this.rig = null;
    this.setTab(this.tab);
  }

  // One tap buys the next step. Without the coins the card says how many are missing.
  buy(id) {
    const before = this.progress;
    this.progress = buyUpgrade(before, this.hero, id);
    if (this.progress === before) {
      this.poor = priceOf(stepsOf(before, this.hero), id) === null ? null : id;
      this.sound(this.poor ? "pod_locked" : "click"); // too dear, or at its top
      return;
    }
    saveProgress(this.progress);
    this.notSaved = loadProgress().coins !== this.progress.coins;
    this.bought = { id, atMs: nowMs() };
    this.sound("upgrade");
  }

  // A tap on a tab: the tiles slide, the hero and PLAY stand still. The tab lights up in the frame the page changes in.
  openTab(game, tab) {
    if (tab === this.tab) return this.setTab(tab);
    const at = (id) => TABS.findIndex(([t]) => t === id);
    const { play } = this.box;
    const region = rect(ITEMS_X - HIT.touchGap, GRID.bandBottom + HIT.touchGap, GRID.right - ITEMS_X + HIT.touchGap * 2, GRID.bottom - GRID.bandBottom + HIT.touchGap);
    return this.goPage(game, { ...this.payload, tab }, () => this.setTab(tab), { region, spare: rect(play.x - HIT.touchGap / 2, play.y - HIT.touchGap / 2, play.width, play.height), dir: at(tab) > at(this.tab) ? 1 : -1 });
  }

  // The iris of PLAY closes on the hero on the turntable.
  heroSpot() {
    const def = getHeroDef(this.look());
    return this.chestAt(def, FIGHTER.x, FIGHTER.feetY, this.rig ?? rigFor(def));
  }

  setTab(tab) {
    this.tab = tab;
    this.aheadMs = nowMs() + WARM_GAP_MS;
    this.bought = null;
    this.turnTo = null;
    this.clearLines();
    this.toy = this.world.things.at(-1)?.id ?? null;
    this.layout();
  }

  clearLines() {
    this.preview = null;
    this.peek = false;
    this.asked = false;
    this.poor = null;
  }

  pick(id) {
    const kind = this.tab;
    this.clearLines();
    if (kind === "upgrades") {
      this.buy(id);
      return;
    }
    if (!isUnlocked(this.progress, kind, id)) {
      this.preview = id;
      return;
    }
    if (kind === "thing") {
      this.toy = id;
      this.dress(addThing(this.world, id));
      this.turnTo = this.placed && turnToSee(getHeroDef(this.hero).member, this.placed, this.turn);
    } else this.dress({ ...this.world, [kind === "palette" ? "colour" : "design"]: id });
  }

  // Puts a world on the hero in use. save: false while a finger still moves a toy.
  dress(world, save = true) {
    this.progress = dressWorld(this.progress, this.hero, world);
    if (!save) return;
    saveProgress(this.progress);
    this.notSaved = loadProgress().worlds[this.hero] !== this.progress.worlds[this.hero];
  }

  // The toy the buttons are for, as it stands on the planet.
  get placed() {
    return this.world.things.find((t) => t.id === this.toy) ?? null;
  }

  grow(step) {
    const t = this.placed;
    this.clearLines();
    if (!t || t.size + step < 1 || t.size + step > SIZES.length) return;
    if (step > 0 && growsUsed(this.world) >= growsOf(this.progress)) this.asked = true;
    else this.dress(sizeThing(this.world, t.id, t.size + step));
  }

  takeOff() {
    this.clearLines();
    if (!this.placed) return;
    this.dress(removeThing(this.world, this.toy));
    this.toy = this.world.things.at(-1)?.id ?? null;
  }

  // The switch shows the hero in use, so it ends the preview of a colour or a design: one look and one rule at a time.
  pressGlow() {
    const { hero } = this;
    const { peek } = this;
    this.clearLines();
    if (!glowUpOpen(this.progress, hero)) {
      this.peek = !peek; // show how it looks, and its rule
      return;
    }
    const on = !wearsGlowUp(this.progress, hero);
    this.progress = saveProgress(switchGlowUp(this.progress, hero, on));
    this.notSaved = wearsGlowUp(loadProgress(), hero) !== on;
    this.trimTo = on;
  }

  // ---------- a finger on the hero ----------
  // Design px -> rig units from the feet of the hero.
  toRig(p) {
    const unit = this.rig / HERO_RIG_HEIGHT_UNITS;
    return [(p.x - FIGHTER.x) / unit, (FIGHTER.feetY - p.y) / unit];
  }

  handlePointerDown(pointer) {
    const p = this.toDesign(pointer);
    const on = p.x >= STAGE.x && p.x <= STAGE.x + STAGE.width && p.y >= STAGE.y && p.y <= STAGE.y + STAGE.height;
    if (!on || this.drag || !this.rig) return super.handlePointerDown(pointer);
    this.clearLines();
    this.drag = { id: pointer.id, x: p.x, y: p.y, turn: this.turn, toy: null, moved: false };
    if (this.tab === "thing") {
      const { member } = getHeroDef(this.hero);
      const [x, y] = this.toRig(p);
      const toy = thingAt(member, this.world, this.turn, x, y);
      if (toy) {
        const foot = footOf(member, this.world.things.find((t) => t.id === toy), this.turn);
        Object.assign(this.drag, { toy, dx: foot[0] - x, dy: foot[1] - y });
        this.toy = toy;
      }
    }
    return true;
  }

  handlePointerMove(pointer) {
    const d = this.drag;
    if (d?.id !== pointer.id) return super.handlePointerMove(pointer);
    const p = this.toDesign(pointer);
    d.moved ||= Math.hypot(p.x - d.x, p.y - d.y) > TAP_PX;
    if (!d.moved) return true;
    if (d.toy) {
      const [x, y] = this.toRig(p);
      this.dress(dragThing(getHeroDef(this.hero).member, this.world, d.toy, this.turn, x + d.dx, y + d.dy), false);
    } else this.turn = d.turn + (p.x - d.x) * TURN_PER_PX;
    return true;
  }

  handlePointerUp(pointer, game) {
    const d = this.drag;
    if (d?.id !== pointer.id) return super.handlePointerUp(pointer, game);
    this.dropDrag();
    if (!d.moved) this.poked = true; // it wobbles under the finger
    return true;
  }

  handlePointerCancel(pointer) {
    if (this.drag?.id !== pointer.id) return super.handlePointerCancel(pointer);
    this.dropDrag();
    return true;
  }

  // The finger is gone, or the screen: a toy stays where it was moved to.
  dropDrag() {
    const d = this.drag;
    this.drag = null;
    if (d?.toy && d.moved) this.dress(this.world);
  }

  update(dt) {
    this.tickPress(dt);
    if (this.drag) this.turnTo = null;
    if (typeof this.turnTo === "number") this.turn += (this.turnTo - this.turn) * (1 - Math.exp(-dt * 8));
    // On TOYS the hero stays as it was turned, so a toy can go on its back; else it turns to the player again.
    if (this.tab !== "thing" && this.drag === null && this.turn) {
      this.turn = Math.atan2(Math.sin(this.turn), Math.cos(this.turn)) * Math.exp(-dt * 7);
      if (Math.abs(this.turn) < 0.01) this.turn = 0;
    }
    // A taller world makes the hero step back.
    const to = rigFor(getHeroDef(this.look()));
    this.rig = this.rig === null ? to : this.rig + (to - this.rig) * (1 - Math.exp(-dt * 9));
  }

  // ---------- drawing ----------
  // What stands on the stage: the hero in use, or how a locked item would look.
  look() {
    const { preview, tab, world, hero } = this;
    if (preview === null) return lookOf(this.progress);
    return heroLookId(hero, tab === "thing" ? sizeThing(addThing(world, preview), preview, 2) : { ...world, [tab === "palette" ? "colour" : "design"]: preview });
  }

  render(ctx, _alpha, game) {
    const p = this.progress;
    const box = this.box;
    const c = (id) => this.byId.get(id);
    const now = nowMs();
    this.px = this.transform.scale * (Number(game?.dpr) || 1);
    // One tile a frame may make a new picture, so a new tab does not stop the game loop. The tiles take turns: one that
    // still waits for its shape does not hold up the others.
    this.frame = (this.frame + 1) % box.items.length;
    this.turnOf = box.items[this.frame].id;
    this.beginPlace(ctx, "workshop", paintWorkshop);
    this.lookAt(this.tab);

    this.backButton(ctx, c("back"));
    this.iconPill(ctx, c("heroes"), "HEROES", podGlyph);
    for (const [id, name] of TABS) this.chip(ctx, c(`tab:${id}`), name, { selected: this.tab === id });
    this.drawStage(ctx, now);
    for (const it of box.items) {
      if (this.tab === "upgrades") this.drawUpgrade(ctx, c(`item:${it.id}`), it.id, now);
      else this.drawItem(ctx, c(`item:${it.id}`), it.id);
    }
    if (this.tab === "upgrades") this.drawCoins(ctx, box.coins);
    else if (this.tab === "thing") this.drawToyButtons(ctx);
    else this.drawGlowSwitch(ctx, c("glow"));
    this.primary(ctx, c("play"), "PLAY", { sub: `AS ${itemName("hero", this.hero)}` });
    this.endBox(ctx);

    // The night lights and their trim moment (DDC 7.9).
    const trim = this.trimTo ?? undefined;
    const poke = this.poked || this.pokeNow;
    this.trimTo = null;
    this.poked = this.pokeNow = false;
    this.renderHeroes(game, this.rig ?? rigFor(getHeroDef(this.look())), [{
      slot: "workshop", heroId: this.look(), x: FIGHTER.x, feetY: FIGHTER.feetY, facing: 1, rim: COLORS.text, dim: this.preview !== null || this.peek ? 0.55 : 1,
      glowUp: this.peek || wearsGlowUp(p, this.hero), trim, turn: this.turn, poke, arm: null, win: Boolean(this.bought) && now - this.bought.atMs < MOTION.cheerMs,
    }]);
    this.stillsAhead(now);
  }

  // While the page rests, the stills of the tiles of the other tabs are made, one at a time, so a tab opens with its
  // pictures.
  stillsAhead(now) {
    if (this.game?.travelling || this.drag || this.pending || now < this.aheadMs) return;
    this.aheadMs = now + NEXT_GAP_MS;
    const { made } = this.stills;
    for (const [kind] of TABS.slice(1)) {
      for (const id of kind === this.tab ? [] : itemsOf(kind)) {
        this.still(NO_CTX, kind, id, { x: 0, bottom: 0 });
        if (this.stills.made > made) return;
      }
    }
    this.aheadMs = Infinity; // all are there, or none can be made now: the next tab asks again
  }

  // Left: the turntable, the name of what stands on it, and the rule of a thing that is not open yet.
  drawStage(ctx, now) {
    const p = this.progress;
    const { hero } = this;
    const { colors } = getHeroDef(this.look());
    drawTurntable(ctx, this.turn, POD_COLORS[hero]);
    if (this.tab === "upgrades") {
      const rig = this.rig ?? RIG_MAX;
      powerShow(ctx, hero, FIGHTER.x, FIGHTER.feetY - rig * 0.48, rig * 0.48, colors.tint, now, this.reduceFlashing);
    }
    if (this.bought) this.drawCheer(ctx, now - this.bought.atMs);
    for (const [id, dir] of [["prev", -1], ["next", 1]]) this.tile(ctx, this.byId.get(id), (r) => chevron(ctx, r.x + r.width / 2, r.y + r.height / 2, dir));
    const line = (text, y, opts) => this.kitLabel(ctx, text, FIGHTER.x, y, { align: "center", ...opts });
    const peekCard = this.peek ? glowUpCard(hero) : null;
    const toy = this.tab === "thing" ? this.placed : null;
    const open = this.preview === null;
    line(!open ? itemName(this.tab, this.preview) : peekCard ? peekCard.title : toy ? itemName("thing", toy.id) : itemName("hero", hero), LINES.name, { size: open && !peekCard && !toy ? TYPE.d2 : TYPE.t1, role: "display" });
    if (!open) {
      const [rule, count] = this.ruleOf(this.tab, this.preview);
      line(rule, LINES.rule);
      line(count, LINES.count);
    } else if (peekCard) line(peekCard.rule, LINES.rule);
    else if (this.notSaved) line("NOT SAVED ON THIS PHONE", LINES.rule);
    else if (this.tab === "thing") {
      line(`GROWN ${growsUsed(this.world)} / ${growsOf(p)}`, LINES.rule);
      if (this.asked && growsOf(p) < GROWS_MAX) line(`LEVEL ${(championsBeaten(p) + 1) * CHAMPION_EVERY}: 1 MORE`, LINES.count);
    } else if (this.tab === "upgrades") {
      line(POWERS[hero].name, LINES.rule);
      this.kitLine(ctx, [{ glyph: flash, r: 5, color: COLORS.coin }, { text: `${heroLevel(stepsOf(p, hero))} / ${HERO_LEVEL_MAX}` }], FIGHTER.x, LINES.count, { align: "center" });
    } else line(winsWith(p, hero), LINES.rule);
  }

  // Sparks fly up from the turntable after an upgrade.
  drawCheer(ctx, ms) {
    const t = ms / MOTION.cheerMs;
    if (t >= 1 || this.reduceFlashing) return;
    for (let i = 0; i < 18; i += 1) {
      const a = (i / 18) * Math.PI * 2;
      const k = Math.min(1, t * (1 + (i % 3) * 0.2));
      const x = FIGHTER.x + Math.cos(a) * (40 + 95 * EASE.outQuad(k));
      const y = FIGHTER.feetY - 10 + Math.sin(a) * 22 - 170 * k + 90 * k * k;
      star(ctx, x, y, 7 * (1 - k), i % 2 ? COLORS.coin : COLORS.impact);
    }
  }

  // One upgrade: its sign and name, the steps, what the next step gives, and its price.
  drawUpgrade(ctx, ctl, id, now) {
    const p = this.progress;
    const steps = stepsOf(p, this.hero);
    const price = priceOf(steps, id);
    const color = id === "power" ? POD_COLORS[this.hero] : UPGRADE_COLORS[id];
    const can = price !== null && price <= p.coins;
    const flashT = this.bought?.id === id ? Math.min(1, (now - this.bought.atMs) / MOTION.flashMs) : 1;
    this.kitPress(ctx, ctl, (r, st) => {
      glass(ctx, r, { stroke: can ? COLORS.lineStrong : COLORS.line });
      this.highlight(ctx, r, Math.max(st.pressed, 1 - flashT));
      const [sx, sy] = [r.x + 32, r.y + 32];
      ctx.beginPath();
      ctx.arc(sx, sy, 20, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = COLORS.text;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      powerGlyph(ctx, id === "power" ? this.hero : id, sx, sy, 12.5, COLORS.impact);
      const o = { owner: r, kind: "chip" };
      const x = r.x + 62;
      this.kitLabel(ctx, UPGRADES.find((u) => u.id === id).name, x, r.y + 23, { ...o, size: TYPE.t1, role: "display" });
      // What it gives now and after the next step. HEARTS and SPEED give nothing before the first one.
      const unit = id === "hearts" ? " HEART" : "";
      const none = steps[id] === 0 && (id === "hearts" || id === "speed");
      let at = x;
      if (!none) {
        const label = id === "power" ? `${POWERS[this.hero].gain.label} ` : id === "charge" ? "READY IN " : "";
        at += this.kitLabel(ctx, `${label}${gainText(this.hero, id, steps[id])}${unit}`, x, r.y + 43, { ...o, color: price === null ? COLORS.text : COLORS.muted });
        if (price !== null) rightArrowGlyph(ctx, at + 14, r.y + 43, COLORS.muted);
        at += 25;
      }
      if (price !== null) this.kitLabel(ctx, `${gainText(this.hero, id, steps[id] + 1)}${unit}`, at, r.y + 43, { ...o, color: COLORS.accent });
      for (let i = 0; i < stepsMax(id); i += 1) {
        const on = i < steps[id];
        panel(ctx, rect(r.x + 14 + i * 33, r.y + r.height - 27, 28, 10), { fill: on ? color : COLORS.surface3, stroke: on ? COLORS.text : COLORS.line, radius: RADII.bar });
      }
      const b = rect(r.x + r.width - 104, r.y + r.height - 43, 94, 34);
      const cy = b.y + b.height / 2;
      if (price === null) {
        this.kitLine(ctx, [{ glyph: "check", r: 7, color: COLORS.accent }, { text: "FULL", color: COLORS.accent }], b.x + b.width, cy, { ...o, align: "right" });
        return;
      }
      panel(ctx, b, { fill: can ? COLORS.accent : COLORS.surface2, stroke: can ? null : COLORS.lineStrong, radius: b.height / 2 });
      const text = this.poor === id ? `${price - p.coins} MORE` : String(price);
      const tw = this.measureLabel(ctx, text, { size: TYPE.t1 }) + 24;
      coinGlyph(ctx, b.x + (b.width - tw) / 2 + 8, cy, 8.5);
      this.kitLabel(ctx, text, b.x + (b.width - tw) / 2 + 24, cy, { ...o, size: this.poor === id ? TYPE.t2 : TYPE.t1, color: can ? COLORS.accentInk : COLORS.muted });
    });
  }

  // The coins there are, and where more come from.
  drawCoins(ctx, r) {
    glass(ctx, r, { stroke: COLORS.line });
    const cy = r.y + r.height / 2;
    coinGlyph(ctx, r.x + 34, cy, 17);
    this.kitLabel(ctx, String(this.progress.coins), r.x + 62, cy - 9, { size: TYPE.d2, role: "display", owner: r });
    this.kitLabel(ctx, "LEVELS GIVE MORE", r.x + 62, cy + 14, { color: COLORS.muted, owner: r });
  }

  // What opens a locked item, and how far that is.
  ruleOf(kind, id) {
    const p = this.progress;
    if (kind === "design") {
      const level = DESIGNS[id].champions * CHAMPION_EVERY;
      return [`BEAT LEVEL ${level}`, `${Math.min(p.levels.length, level)} / ${level}`];
    }
    const { stars } = roadStep({ kind, id });
    return [`REACH ${stars} STARS`, `${p.stars} / ${stars}`];
  }

  wears(kind, id) {
    if (kind === "thing") return this.world.things.some((t) => t.id === id);
    return this.world[kind === "palette" ? "colour" : "design"] === id;
  }

  // A tile: the picture, the name and one state line (ON, NEW, or the lock with what it needs).
  drawItem(ctx, ctl, id) {
    const p = this.progress;
    const kind = this.tab;
    const unlocked = isUnlocked(p, kind, id);
    const on = this.wears(kind, id);
    const chosen = kind === "thing" ? on && this.toy === id : on;
    const fresh = unlocked && !on && !(FREE[kind] ?? []).includes(id) && !(p.seen ?? []).includes(itemKey(kind, id));
    this.kitPress(ctx, ctl, (r, st) => {
      glass(ctx, r);
      panel(ctx, r, { fill: chosen ? COLORS.accentSoft : "transparent", stroke: chosen ? COLORS.accent : this.preview === id ? COLORS.text : COLORS.line, radius: RADII.control, width: chosen ? 2 : 1 });
      this.highlight(ctx, r, st.pressed);
      const cx = r.x + r.width / 2;
      this.drawPicture(ctx, r, id, unlocked);
      this.kitLabel(ctx, itemName(kind, id), cx, r.y + TILE.name, { color: unlocked ? COLORS.text : COLORS.muted, align: "center", kind: "chip", owner: r });
      const state = (segs, color) => this.kitLine(ctx, segs, cx, r.y + TILE.state, { align: "center", color, kind: "chip", owner: r });
      if (!unlocked) state([{ glyph: "lock" }, ...this.price(kind, id)], COLORS.muted);
      else if (on) state([{ text: "ON" }], COLORS.accent);
      else if (fresh) state([{ text: "NEW" }], COLORS.accent);
    });
  }

  // What a locked item needs: the level of a design, or the stars.
  price(kind, id) {
    if (kind === "design") return [{ text: `LEVEL ${DESIGNS[id].champions * CHAMPION_EVERY}` }];
    return [{ text: String(roadStep({ kind, id }).stars) }, { glyph: "star" }];
  }

  // The still of a tile. False while it is not made.
  still(ctx, kind, id, { x, bottom, ready }) {
    const { height } = kind === "thing" ? TILE.thing : TILE.look;
    return drawItem(ctx, { stills: this.stills, progress: this.progress, kind, id, x, bottom, height, px: this.px, glowUp: wearsGlowUp(this.progress, this.hero), ready });
  }

  // The picture of a tile, inside its edge. Until it is made a dark shape: the hero, or a disc for a toy.
  drawPicture(ctx, r, id, unlocked) {
    const kind = this.tab;
    const at = kind === "thing" ? TILE.thing : TILE.look;
    const x = r.x + r.width / 2;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(r.x + 1, r.y + 1, r.width - 2, TILE.look.bottom + 3, [RADII.control - 1, RADII.control - 1, 0, 0]);
    ctx.clip();
    if (!unlocked) ctx.globalAlpha *= LOCKED_ALPHA;
    const bottom = r.y + at.bottom;
    fadeInStill(ctx, this.waits, `${this.hero}|${kind}|${id}`, nowMs(), () => {
      if (kind === "thing" || !drawShade(ctx, getHeroDef(this.hero), x, bottom, at.height)) disc(ctx, x, bottom - 22, 14, COLORS.dialog);
    }, () => this.still(ctx, kind, id, { x, bottom, ready: () => this.turnOf === id }));
    ctx.restore();
  }

  // Smaller, bigger and off for the toy with the accent line.
  drawToyButtons(ctx) {
    const t = this.placed;
    for (const [id, on] of [["small", t?.size > 1], ["big", t && t.size < SIZES.length], ["off", t]]) {
      const ctl = this.byId.get(id);
      ctl.disabled = !t;
      if (!t) continue;
      this.tile(ctx, ctl, (r) => {
        const [cx, cy] = [r.x + r.width / 2, r.y + r.height / 2];
        if (id === "off") this.kitLabel(ctx, "TAKE OFF", cx, cy, { align: "center", kind: "chip", owner: r });
        else sign(ctx, cx, cy, id === "big", on ? COLORS.text : COLORS.dim);
      });
    }
  }

  // NIGHT LIGHTS with ON or OFF once they are open; before that the lock and the wins so far.
  drawGlowSwitch(ctx, ctl) {
    const p = this.progress;
    const open = glowUpOpen(p, this.hero);
    const on = wearsGlowUp(p, this.hero);
    this.tile(ctx, ctl, (r) => {
      if (on) panel(ctx, r, { fill: COLORS.accentSoft, stroke: COLORS.accent, radius: RADII.control, width: 2 });
      const cx = r.x + r.width / 2;
      const cy = r.y + r.height / 2;
      this.kitLabel(ctx, "NIGHT LIGHTS", cx, cy - 10, { align: "center", kind: "chip", owner: r });
      const segs = open ? [{ text: on ? "ON" : "OFF" }] : [{ glyph: "lock" }, { text: `${this.countOf(glowUpCard(this.hero))} WINS` }];
      this.kitLine(ctx, segs, cx, cy + 10, { align: "center", color: on ? COLORS.accent : COLORS.muted, kind: "chip", owner: r });
    });
  }

  countOf(card) {
    const { count, target } = cardProgress(this.progress, card);
    return `${count} / ${target}`;
  }
}

const winsWith = (p, id) => {
  const n = p.heroWins[id] ?? 0;
  return n ? `${n} ${n === 1 ? "WIN" : "WINS"}` : "";
};

// A glass pod of the hero hall.
function podGlyph(ctx, cx, cy, color) {
  ctx.beginPath();
  ctx.roundRect(cx - 6, cy - 9, 12, 14, [6, 6, 0, 0]);
  ctx.moveTo(cx - 8, cy + 8);
  ctx.lineTo(cx + 8, cy + 8);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();
  disc(ctx, cx, cy, 2.6, color);
}

// How strong a hero is: the flash of POWER.
function flash(ctx, x, y, r, color) {
  powerGlyph(ctx, "power", x, y, r * 1.2, color);
}

function disc(ctx, cx, cy, r, color) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

// A minus, or a plus.
function sign(ctx, cx, cy, plus, color) {
  ctx.beginPath();
  ctx.moveTo(cx - 9, cy);
  ctx.lineTo(cx + 9, cy);
  if (plus) {
    ctx.moveTo(cx, cy - 9);
    ctx.lineTo(cx, cy + 9);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.stroke();
}

// Also the scroll marks of the Star Book.
export function chevron(ctx, cx, cy, dir) {
  ctx.beginPath();
  ctx.moveTo(cx - 4 * dir, cy - 8);
  ctx.lineTo(cx + 4 * dir, cy);
  ctx.lineTo(cx - 4 * dir, cy + 8);
  ctx.strokeStyle = COLORS.text;
  ctx.lineWidth = 2;
  ctx.stroke();
}
