import { nextMatch } from "../config/levels.js";
import { seeLeaves } from "../config/marks.js";
import { buyUpgrade, dayKey, dressWorld, equip, isUnlocked, itemKey, loadProgress, progressSaved, roadStep, saveProgress, switchGlowUp, worldOf } from "../config/progress.js";
import { armInUse, armLevel, armOpensAt, buyArm, chooseArm, ownedArms } from "../config/armoury.js";
import { KEPT_ARMS, armDamage, armName, armPrice } from "../config/armPower.js";
import { bonusHearts } from "../config/heroStrength.js";
import { EVENT_DUELS, daysUntil, eventOf, weekKey } from "../config/weeklyEvent.js";
import { UPGRADES, firstSteps, gainSays, gainText, heroLevel, isFull, nextToUpgrade, powerOf, priceOf, stepsOf } from "../config/powers.js";
import { dragThing, footOf, thingAt, turnToSee } from "../hero/dots/builder.js";
import { WIN_MS } from "../hero/dots/motion.js";
import { SIZES, THINGS } from "../hero/dots/things.js";
import { CHAMPION_EVERY, COLOURS, DESIGNS, GROWS_MAX, addThing, championsBeaten, growsOf, growsUsed, removeThing, sizeThing } from "../hero/dots/world.js";
import { cardProgress } from "../hero/lantern/cards.js";
import { glowUpCard, glowUpOpen, wearsGlowUp } from "../hero/lantern/glowups.js";
import { ROSTER, championEntry, heroOrder, ownedChampions } from "../hero/roster.js";
import { HERO_RIG_HEIGHT_UNITS, bodyOf, getHeroDef, heroLookId, lookOf } from "./versus/versusHeroLayer.js";
import { tabRects } from "../ui/frame.js";
import { tween } from "../ui/motion.js";
import { TileMarks } from "../ui/tileMarks.js";
import { ScreenBase, glass, panel, rect, registerPlace, registerWarm, rightArrowGlyph, star } from "../ui/uiKit.js";
import { TABLE, drawTurntable, paintWorkshop } from "../ui/workshopWorld.js";
import { podColor } from "../ui/hallWorld.js";
import { UPGRADE_COLORS, coinGlyph, powerGlyph } from "../ui/powerGlyphs.js";
import { powerShow } from "../ui/powerShow.js";
import { playLine } from "./HallScene.js";
import { drawShade, fadeInStill, menuStills } from "../ui/lanternCard.js";
import { NEXT_GAP_MS, WARM_GAP_MS } from "../ui/placeCache.js";
import { itemName } from "../ui/itemNames.js";
import * as WORDS from "../ui/words.js";
import { drawArm, drawItem } from "../ui/itemPicture.js";
import { LIGHTS_OUT } from "../config/edition.js";
import { glimGone, glimLook, glimStage } from "../story/glim.js";
import { RELICS, hasRelic, nextSlot, relicSlots, relicsWorn, tapRelic } from "../story/relics.js";
import { relicGlyph } from "../ui/relicGlyphs.js";
import { RELIC_WORDS } from "../ui/storyWords.js";
import { drawGlim, drawGlimSays, glimFloat } from "../ui/glim.js";
import { GLIM_LINES } from "../ui/glimWords.js";
import { GLIM_SHOP, GLIM_TIME } from "../theme/storyTokens.js";
import { COLORS, EASE, GRID, HIT, MOTION, RADII, SPACE, TYPE } from "../theme/tokens.js";

// The hero page (harness/design/hero-hall.md): a hero on a turntable, the one in use or the one its opener names. What is
// done with it, and PLAY, puts it in use; a look alone does not. The weapon beside PLAY on UPGRADES opens the weapons the
// player keeps (config/armoury.js): a second view of that tab, "arms", the same for every hero. UPGRADES makes it stronger, paid with the
// coins of played matches (config/powers.js). TOYS, COLOURS and DESIGNS build its world (hero/dots/world.js) and never
// change play. A locked toy or colour shows the stars it needs on the Star Road, a locked design the champion that gives
// it. Nothing here is sold for money. A drag turns the hero round, and on TOYS a toy on it can be dragged to another
// place. NIGHT LIGHTS (DDC 7.9) open after 10 wins with the hero. The arrows beside the name put the next open hero in
// use; the way on from a full hero only looks at the next one. The bar is the one of every page (ScreenBase): BACK to
// the hall, the four tabs, the coins and HOME.

export const FIGHTER = Object.freeze({ x: TABLE.x, feetY: TABLE.y + 5 });
// The rig height of a hero there (the kit maps it to the hit box, 1.9 units). A world with tall toys makes the hero
// smaller, so its top always stays under the band.
const RIG_MAX = 220;
export const rigFor = (def, feetY = FIGHTER.feetY) => Math.min(RIG_MAX, ((feetY - GRID.bandBottom) * HERO_RIG_HEIGHT_UNITS) / def.top);
const STAGE = rect(20, 84, 306, 236); // a finger here turns the hero or moves a toy
const TABS = Object.freeze(["upgrades", "thing", "palette", "design"].map((id) => [id, WORDS.TABS[id]]));
const ARMS = "arms"; // the view of the weapons: not a tab of the bar, UPGRADES stays lit
const RELIC = "relics"; // LIGHTS OUT!: the view of the relics (story/relics.js), beside the one of the weapons
const VIEWS = Object.freeze([ARMS, RELIC]);
const ITEMS_X = 338;
// Inside a tile, from its top: the bottom of the picture, the name and the state line. height: of the whole picture.
const TILE = Object.freeze({ look: { bottom: 64, height: 84 }, thing: { bottom: 62, height: 62 }, name: 76, state: 92, dot: 10 }); // dot: the mint dot of a new thing, from the top right corner
const SLIDES = rect(ITEMS_X - HIT.touchGap, GRID.bandBottom + HIT.touchGap, GRID.right - ITEMS_X + HIT.touchGap * 2, GRID.bottom - HIT.primary - HIT.touchGap / 2 - GRID.bandBottom - HIT.touchGap); // the tiles, down to the line of PLAY
const MORE = Object.freeze({ x: 28, bottom: { hero: 55, thing: 53 }, height: { hero: 66, thing: 48 }, textX: 62, full: 21, goes: 43 }); // inside the way on: its picture, its two lines
const LINES = Object.freeze({ name: 346, rule: 366, count: 382 }); // under the stage
const HOP = 0.16; // every jump here, of a whole one: the hero fills the stage, and the bar stands over its head
const TALL = 1.02; // and the most it stretches. It squashes as softly as everywhere
const CHEER_RIG = 0.95; // and it stands a little smaller while it cheers, so what is on its head stays under the words of the bar
const ARMED_RIG = 0.84; // with a weapon in its hand, which stays off the tiles
const LOCKED_ALPHA = 0.45; // the picture of a locked item
const POINT_MS = Object.freeze({ stay: 900, fade: 320 }); // how long the tile of a gift stays lit after its ticket led here

const TURN_PER_PX = 0.013; // radians
// The pips of the first steps of an upgrade; past them they close up, to make room for the steps after them ("+12").
const CARD_PAD = 14; // the padding inside an upgrade card
const PIP = Object.freeze({ first: { gap: 33, width: 28 }, past: { gap: 24, width: 19 } });

const TAP_PX = 6;
const NO_CTX = Object.freeze({ drawImage() {} }); // a still made ahead is drawn nowhere

const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

export function itemsOf(kind) {
  if (kind === "upgrades") return UPGRADES.map((u) => u.id);
  if (kind === ARMS) return [...KEPT_ARMS].sort((a, b) => (a === "base" ? 0 : armOpensAt(a)) - (b === "base" ? 0 : armOpensAt(b)));
  if (kind === RELIC) return RELICS.map((r) => r.id);
  if (kind === "thing") return THINGS.map((t) => t.id);
  if (kind === "palette") return Object.keys(COLOURS);
  return DESIGNS.map((_, id) => id);
}

// The items of a tab: two rows, four or five in each; the four upgrades are two and two.
export function buildWorkshopLayout(kind, items = itemsOf(kind)) {
  const gap = HIT.touchGap;
  const cols = kind === "upgrades" ? 2 : kind === RELIC ? 3 : items.length > 8 ? 5 : 4;
  const width = GRID.right - ITEMS_X;
  const w = (width - gap * (cols - 1)) / cols;
  const lineY = GRID.bottom - HIT.primary;
  const h = (lineY - GRID.row - GRID.top - gap) / 2;
  const size = 58;
  return {
    prev: rect(GRID.left, GRID.bottom - HIT.touch, HIT.touch, HIT.touch), // the hero before this one, and the one after
    next: rect(TABLE.x * 2 - GRID.left - HIT.touch, GRID.bottom - HIT.touch, HIT.touch, HIT.touch),
    more: rect(ITEMS_X, lineY, 592 - ITEMS_X - gap, HIT.primary), // where more coins come from, or the way on from a full hero
    tabs: tabRects(TABS).map((r, i) => ({ id: TABS[i][0], rect: r })), // of the bar
    items: items.map((id, i) => ({ id, rect: rect(ITEMS_X + (i % cols) * (w + gap), GRID.top + Math.floor(i / cols) * (h + gap), w, h) })),
    arms: rect(ITEMS_X, lineY, 592 - ITEMS_X - gap, HIT.primary), // the weapon in use, on UPGRADES
    armsSmall: rect(ITEMS_X, lineY, HIT.primary, HIT.primary), // the same beside the way on
    moreSmall: rect(ITEMS_X + HIT.primary + gap, lineY, 592 - ITEMS_X - gap * 2 - HIT.primary, HIT.primary),
    // After the nine weapons: the way back to the upgrades.
    back: rect(ITEMS_X + (cols - 1) * (w + gap), GRID.top + h + gap, w, h),
    glow: rect(ITEMS_X, lineY, 592 - ITEMS_X - gap, HIT.primary),
    small: rect(ITEMS_X, lineY, size, HIT.primary),
    big: rect(ITEMS_X + size + gap, lineY, size, HIT.primary),
    off: rect(ITEMS_X + (size + gap) * 2, lineY, 592 - ITEMS_X - gap - (size + gap) * 2, HIT.primary),
    play: rect(592, lineY, 248, HIT.primary), // the columns of PLAY on Home
  };
}

// The still of a tile. False while it is not made.
function tileStill(ctx, { stills, progress, px }, kind, id, { x, bottom, ready }) {
  const { height } = kind === "thing" ? TILE.thing : TILE.look;
  return drawItem(ctx, { stills, progress, kind, id, x, bottom, height, px, glowUp: wearsGlowUp(progress, progress.equipped.hero), ready });
}
const AHEAD = Object.freeze({ x: 0, bottom: 0 });

registerPlace("workshop", paintWorkshop, 5);
// The tiles of the hero in use are made ahead too while the lobby rests, after the places one tap away: first the toys,
// which are the same for every hero.
registerWarm((view) => TABS.slice(1).flatMap(([kind], n) => itemsOf(kind).map((id, i) => ({
  key: `workshop:${kind}:${id}`,
  rank: 7.5 + n / 10 + i / 1000,
  work() {
    const { made } = menuStills;
    const drawn = tileStill(NO_CTX, { stills: menuStills, progress: loadProgress(), px: view.scale * view.dpr }, kind, id, AHEAD);
    return !drawn ? "wait" : menuStills.made > made ? "done" : "none";
  },
}))));

export class WorkshopScene extends ScreenBase {
  sceneName = "workshop";

  constructor(roster = ROSTER) {
    super();
    this.roster = roster;
    this.tab = "upgrades";
    this.preview = null; // a locked item that was tapped: how it looks, and what it needs
    this.marks = new TileMarks(); // the toys, colours, designs and night lights that are new
    this.lines = { tab: null, now: new Map(), was: new Map(), going: [] }; // the lines under the stage (drawLines)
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

  // payload: { hero, tab, item }: the page of that hero, when it is open, at that tab, pointing at that item (the ticket
  // of a gift). Without a hero: the one in use. notSaved: the phone did not keep that item on the hero.
  onEnter(game, transition) {
    const { hero, tab, item, notSaved = false } = transition?.payload ?? {};
    this.enterBase(game, transition);
    // The page reads the save as if its hero was in use. Only store() writes that.
    this.progress = equip(loadProgress(), "hero", hero ?? loadProgress().equipped.hero);
    this.notSaved = notSaved;
    this.turn = 0;
    this.drag = null;
    this.rig = null;
    this.waits.clear();
    this.bought = null; // { atMs, id }: the last upgrade, for its moment
    this.poor = null; // the upgrade that costs more than there is
    this.said = { line: GLIM_LINES.workshop, atMs: null }; // what Glim says, from the first frame that stands
    this.marks.open(this.progress);
    this.lines = { tab: null, now: new Map(), was: new Map(), going: [] };
    this.left = null; // { tab, controls, atMs }: the tab before this one, for the first moment of a slide
    this.pointed = null; // { id, atMs }: the item a ticket led to; atMs: null until the page stands
    this.setTab(tab === ARMS || (tab === RELIC && this.hasRelics) || TABS.some(([id]) => id === tab) ? tab : "upgrades");
    if (this.tab === tab) this.pointAt(item);
    globalThis.window?.addEventListener("keydown", this.onKeyDown); // no window in the node tests
  }

  onExit() {
    globalThis.window?.removeEventListener("keydown", this.onKeyDown);
    this.dropDrag();
    this.stills.again();
    this.exitBase();
  }

  // Points at an item of the open tab. A locked one shows on the stage with what it needs, as after a tap. The tile of
  // one that is the player's stays lit for a moment, and a toy that stands on the hero is the one the buttons are for.
  pointAt(id) {
    if (this.tab === "upgrades" || VIEWS.includes(this.tab) || !itemsOf(this.tab).includes(id)) return;
    if (!isUnlocked(this.progress, this.tab, id)) this.preview = id;
    else this.pointed = { id, atMs: null };
    if (this.tab === "thing" && this.wears("thing", id)) this.toy = id;
  }

  // How lit the tile of that item is, 1 to 0.
  pointLight(id, now) {
    const p = this.pointed;
    if (p?.id !== id) return 0;
    if (p.atMs === null && !this.game?.travelling) p.atMs = now;
    return p.atMs === null ? 1 : 1 - tween(now, p.atMs + POINT_MS.stay, POINT_MS.fade, EASE.outQuad);
  }

  // A new thing has been seen when its own tile, or its switch, stood on the screen long enough: its dot goes away. A tab
  // that was not shown keeps its dots, and a locked tile its mark. The hall marks the heroes, the free duel the maps, the
  // book its cards.
  seeTiles(now) {
    const keys = this.tab === "upgrades" || VIEWS.includes(this.tab) ? [] : this.box.items.map((it) => itemKey(this.tab, it.id));
    if (this.byId.has("glow")) keys.push(itemKey("night", this.hero));
    const seen = this.marks.look(keys, now, this.game?.travelling);
    if (!seen.length) return;
    saveProgress(seeLeaves(loadProgress(), seen));
    this.progress = seeLeaves(this.progress, seen); // not the stored save: a finger may be moving a toy
  }

  layout() {
    const box = buildWorkshopLayout(this.tab);
    this.box = box;
    this.controls = [
      // Under a tap on a tab the tiles slide; the bar, the hero and PLAY stand still, and what is beside PLAY fades.
      ...this.frameControls({ tabs: this.tabs, active: this.tab, change: (id) => this.changeTab(id), payload: (id) => ({ ...this.payload, hero: undefined, tab: id, item: undefined }), region: SLIDES }),
      { id: "prev", touch: box.prev, onPress: () => this.nextHero(-1) },
      { id: "next", touch: box.next, onPress: () => this.nextHero(1) },
      // An upgrade has a voice of its own (buy), so its tap makes no click.
      ...box.items.map((it) => ({ id: `item:${it.id}`, touch: it.rect, itemId: it.id, sound: this.tab === "upgrades" || VIEWS.includes(this.tab) ? "none" : undefined, onPress: () => this.pick(it.id) })),
      ...(this.tab === "thing" ? [
        { id: "small", touch: box.small, onPress: () => this.grow(-1) },
        { id: "big", touch: box.big, onPress: () => this.grow(1) },
        { id: "off", touch: box.off, onPress: () => this.takeOff() },
      ] : this.tab === ARMS ? [
        { id: "armsBack", touch: box.back, onPress: () => this.changeTab("upgrades") },
        { id: "armBuy", touch: box.arms, sound: "none", onPress: () => this.buyWeapon() },
      ] : this.tab === RELIC ? [{ id: "relicsBack", touch: box.arms, onPress: () => this.changeTab("upgrades") }]
        : this.tab === "upgrades" ? this.weaponAndWayOn(box) : [{ id: "glow", touch: box.glow, onPress: () => this.pressGlow() }]),
      { id: "play", kind: "primary", touch: box.play, onPress: (g) => this.startMatch(g) },
    ];
    this.byId = new Map(this.controls.map((c) => [c.id, c]));
  }

  // From the first relic on, the way to them stands beside the weapon.
  get hasRelics() {
    return LIGHTS_OUT && relicSlots(this.progress) > 0;
  }

  // The weapon in use leads to all the weapons; it makes room for the way on from a full hero.
  weaponAndWayOn(box) {
    const more = this.hasRelics ? [{ id: RELIC, touch: box.moreSmall, onPress: () => this.changeTab(RELIC) }] : this.wayOn(box.moreSmall);
    return [{ id: ARMS, touch: more.length ? box.armsSmall : box.arms, onPress: () => this.changeTab(ARMS) }, ...more];
  }

  // From a hero with every upgrade: to the next one that has some left, or to its toys when all are full.
  wayOn(touch) {
    if (!isFull(stepsOf(this.progress, this.hero))) return [];
    const next = nextToUpgrade(this.progress, this.open);
    return [{ id: "more", touch, next, onPress: (g) => (next ? this.lookAt(next) : this.byId.get("tab:thing").onPress(g)) }];
  }

  // The next level with the hero on the turntable. When storage refuses that hero the first tap only says so, as in the
  // hall; the next one goes on with the hero the phone keeps.
  startMatch(game) {
    if (loadProgress().equipped.hero === this.hero || this.store((p) => p)) this.go(game, "versus", nextMatch());
  }

  // The heroes the player has, as they stand in the hall: the family, then the champions beaten (T-399).
  get open() {
    return [...heroOrder(this.roster, this.progress).filter((id) => isUnlocked(this.progress, "hero", id)), ...ownedChampions(this.progress)];
  }

  get hero() {
    return this.progress.equipped.hero;
  }

  get world() {
    return worldOf(this.progress, this.hero);
  }

  // The open hero before or after this one, round and round.
  nextHero(step) {
    const { open } = this;
    this.show(open[(open.indexOf(this.hero) + step + open.length) % open.length]);
  }

  // That hero comes onto the turntable for a look, as from the bubble of Home: the hero in use stays in use.
  lookAt(id) {
    this.dropDrag();
    this.progress = equip(loadProgress(), "hero", id);
    this.notSaved = false;
    this.rig = null;
    this.setTab(this.wantTab ?? this.tab);
  }

  // That hero comes onto the turntable, and in use. A toy that another finger moves stays on its own hero.
  show(id) {
    this.dropDrag();
    this.clearLines();
    this.store((p) => equip(p, "hero", id));
  }

  // Saves `change` of the save as it is now (another tab may have played a match since this page opened) with the hero on
  // the turntable in use, and shows what the phone keeps: a match starts with that. After a refused save all stays as it
  // was, under NOT SAVED. True when it is stored.
  store(change) {
    const { hero } = this;
    saveProgress(change(equip(loadProgress(), "hero", hero)));
    this.notSaved = !progressSaved();
    this.progress = loadProgress();
    if (this.hero !== hero) {
      this.rig = null;
      this.setTab(this.wantTab ?? this.tab);
    }
    return !this.notSaved;
  }

  // One tap buys the next step. Without the coins the card says how many are missing.
  buy(id) {
    const { hero } = this;
    const now = this.progress = equip(loadProgress(), "hero", hero); // the coins of this moment
    if (buyUpgrade(now, hero, id) === now) {
      this.poor = priceOf(stepsOf(now, hero), id, hero) === null ? null : id;
      this.sound(this.poor ? "pod_locked" : "click"); // too dear, or at its top
      return;
    }
    if (!this.store((p) => buyUpgrade(p, hero, id))) return this.sound("pod_locked");
    this.layout(); // with its last step the way on comes up
    this.bought = { id, atMs: nowMs() };
    this.guardTap(); // coins do not come back: the second tap of a double tap buys nothing
    this.sound("upgrade");
  }

  // The next level of the weapon in use, bought as an upgrade is.
  buyWeapon() {
    const { hero } = this;
    const now = this.progress = equip(loadProgress(), "hero", hero);
    const id = armInUse(now);
    if (buyArm(now, id) === now) {
      this.poor = armPrice(armLevel(now, id)) === null ? null : id;
      this.sound(this.poor ? "pod_locked" : "click");
      return;
    }
    this.clearLines();
    if (!this.store((p) => buyArm(p, id))) return this.sound("pod_locked");
    this.bought = { id, atMs: nowMs() };
    this.guardTap();
    this.sound("upgrade");
  }

  // A touch on Glim. While sparks of a bought step are on their way to him he owns up to them.
  touchGlim() {
    const now = nowMs();
    const hungry = this.bought && now - this.bought.atMs < GLIM_SHOP.glimMs + GLIM_SHOP.gapMs * GLIM_SHOP.count;
    this.said = { line: hungry ? GLIM_LINES.keeps : GLIM_LINES.workshop, atMs: now };
    this.sound("click");
    return true;
  }

  // The hero is glad about an upgrade.
  cheers(now, ms = MOTION.cheerMs) {
    return Boolean(this.bought) && now - this.bought.atMs < ms;
  }

  changeTab(tab) {
    this.dropDrag(); // the travel takes no input: the lift of a finger that rests on the hero could be lost
    // Without the travel of the game the page is a cut (goPage): nothing fades.
    this.left = typeof this.game?.travel === "function" ? { tab: this.tab, controls: this.byId, toy: this.shownToy, atMs: nowMs() } : null;
    this.setTab(tab);
  }

  // The iris of PLAY closes on the hero on the turntable.
  heroSpot() {
    const def = getHeroDef(this.look());
    return this.chestAt(def, FIGHTER.x, FIGHTER.feetY, this.rig ?? rigFor(def));
  }

  // A champion has its upgrades only: its look is its own, with no toys, colours, designs or night lights (T-399).
  get tabs() {
    return championEntry(this.hero) ? TABS.slice(0, 1) : TABS;
  }

  setTab(tab) {
    this.wantTab = tab; // a family hero after a champion comes back on this tab
    this.tab = championEntry(this.hero) && !VIEWS.includes(tab) ? "upgrades" : tab;
    this.pointed = null;
    this.aheadSoon();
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
    this.pointed = null;
    if (kind === "upgrades") {
      this.buy(id);
      return;
    }
    if (kind === RELIC) {
      const open = hasRelic(this.progress, id);
      this.sound(open ? "click" : "pod_locked");
      if (open) this.store((p) => tapRelic(p, id));
      return;
    }
    if (kind === ARMS) {
      const open = ownedArms(this.progress).includes(id);
      this.sound(open ? "click" : "pod_locked");
      if (open) this.store((p) => chooseArm(p, id));
      return;
    }
    if (!isUnlocked(this.progress, kind, id)) {
      this.preview = id;
      return;
    }
    if (kind === "thing") {
      const { toy } = this;
      this.toy = id;
      this.dress(addThing(this.world, id));
      if (!this.placed) this.toy = toy; // it was not stored
      this.turnTo = this.placed && turnToSee(getHeroDef(bodyOf(this.progress)).member, this.placed, this.turn);
    } else this.dress({ ...this.world, [kind === "palette" ? "colour" : "design"]: id });
  }

  // Puts a world on the hero. save: false while a finger still moves a toy.
  dress(world, save = true) {
    const { hero } = this;
    if (save) {
      this.aheadSoon();
      this.store((p) => dressWorld(p, hero, world));
    } else this.progress = dressWorld(this.progress, hero, world);
  }

  // The toy the buttons are for, as it stands on the planet.
  get placed() {
    return this.world.things.find((t) => t.id === this.toy) ?? null;
  }

  // The toy whose buttons show. None while the stage shows a locked toy: they would change another one.
  get shownToy() {
    return this.preview === null ? this.placed : null;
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
    if (!this.placed) this.toy = this.world.things.at(-1)?.id ?? null;
  }

  // The switch shows the hero as it is, so it ends the preview of a colour or a design: one look and one rule at a time.
  pressGlow() {
    const { hero } = this;
    const { peek } = this;
    this.clearLines();
    if (!glowUpOpen(this.progress, hero)) {
      this.peek = !peek; // show how it looks, and its rule
      return;
    }
    const on = !wearsGlowUp(this.progress, hero);
    const key = itemKey("night", hero);
    if (!this.store((p) => seeLeaves(switchGlowUp(p, hero, on), [key]))) return;
    this.marks.fresh.delete(key); // used: from now on it says ON or OFF, and no more NEW
    this.trimTo = on;
    this.aheadSoon();
  }

  // ---------- a finger on the hero ----------
  // Design px -> rig units from the feet of the hero.
  toRig(p) {
    const unit = this.rig / HERO_RIG_HEIGHT_UNITS;
    return [(p.x - FIGHTER.x) / unit, (FIGHTER.feetY - p.y) / unit];
  }

  handlePointerDown(pointer) {
    const p = this.toDesign(pointer);
    if (LIGHTS_OUT && !this.drag && Math.hypot(p.x - GLIM_SHOP.x, p.y - GLIM_SHOP.y) <= GLIM_SHOP.touch && !glimGone(this.progress)) return this.touchGlim();
    const on = p.x >= STAGE.x && p.x <= STAGE.x + STAGE.width && p.y >= STAGE.y && p.y <= STAGE.y + STAGE.height;
    if (!on || this.drag || !this.rig) return super.handlePointerDown(pointer);
    this.clearLines();
    this.drag = { id: pointer.id, x: p.x, y: p.y, turn: this.turn, toy: null, moved: false, quiet: Boolean(pointer.echo) };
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
      this.dress(dragThing(getHeroDef(bodyOf(this.progress)).member, this.world, d.toy, this.turn, x + d.dx, y + d.dy), false);
    } else this.turn = d.turn + (p.x - d.x) * TURN_PER_PX;
    return true;
  }

  handlePointerUp(pointer, game) {
    const d = this.drag;
    if (d?.id !== pointer.id) return super.handlePointerUp(pointer, game);
    this.dropDrag();
    if (!d.moved && !d.quiet) this.poked = true; // it wobbles under the finger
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
    const to = rigFor(getHeroDef(this.look())) * (this.cheers(nowMs(), WIN_MS) ? CHEER_RIG : 1) * (this.tab === ARMS ? ARMED_RIG : 1);
    this.rig = this.rig === null ? to : this.rig + (to - this.rig) * (1 - Math.exp(-dt * 9));
  }

  // ---------- drawing ----------
  // What stands on the stage: the hero, or how a locked item would look.
  look() {
    const { preview, tab, world, hero } = this;
    if (preview === null) return lookOf(this.progress);
    return heroLookId(bodyOf(this.progress, hero), tab === "thing" ? sizeThing(addThing(world, preview), preview, 2) : { ...world, [tab === "palette" ? "colour" : "design"]: preview });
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
    this.seeTiles(now);
    this.drawFrame(ctx, { show: this.coinsShow(now) });
    this.drawStage(ctx, now);
    for (const it of box.items) {
      if (this.tab === RELIC) this.drawRelic(ctx, c(`item:${it.id}`), it.id);
      else if (this.tab === ARMS) this.drawWeapon(ctx, c(`item:${it.id}`), it.id);
      else if (this.tab === "upgrades") this.drawUpgrade(ctx, c(`item:${it.id}`), it.id, now);
      else this.drawItem(ctx, c(`item:${it.id}`), it.id, now);
    }
    if (this.tab === ARMS) this.tile(ctx, c("armsBack"), (r) => {
      const cx = r.x + r.width / 2;
      chevron(ctx, cx, r.y + 38, -1);
      this.kitLabel(ctx, WORDS.KEYS.upgrades, cx, r.y + TILE.name, { align: "center", kind: "chip", owner: r, fit: r.width - 8 });
    });
    this.drawLine(ctx, now);
    this.primary(ctx, c("play"), WORDS.KEYS.play, { sub: playLine(p, this.hero) });
    if (LIGHTS_OUT) this.drawGlimAtWork(ctx, now);
    this.endBox(ctx);

    // The night lights and their trim moment (DDC 7.9).
    const trim = this.trimTo ?? undefined;
    const poke = this.poked || this.pokeNow;
    this.trimTo = null;
    this.poked = this.pokeNow = false;
    this.renderHeroes(game, this.rig ?? rigFor(getHeroDef(this.look())), [{
      slot: "workshop", heroId: this.look(), x: FIGHTER.x, feetY: FIGHTER.feetY, facing: 1, rim: COLORS.text, dim: this.preview !== null || this.peek ? 0.55 : 1,
      glowUp: this.peek || wearsGlowUp(p, this.hero), trim, turn: this.turn, poke, arm: this.tab === ARMS ? armInUse(p) : null, hop: HOP, tall: TALL, win: this.cheers(now) ? this.bought.atMs : false,
    }]);
    this.stillsAhead(now);
  }

  // LIGHTS OUT! The Workshop is Glim's (story plan, "Getting stronger"): he floats by the turntable, and the Light of a
  // bought step flies from its key to the hero. A few sparks go to him; nobody in the game says why.
  drawGlimAtWork(ctx, now) {
    const G = GLIM_SHOP;
    const quiet = this.reduceFlashing;
    const at = quiet ? G : glimFloat(G.x, G.y, now, this.cheers(now) ? "cheer" : "happy");
    ctx.save();
    if (this.bought && !quiet) {
      const key = this.byId.get(`item:${this.bought.id}`)?.touch ?? this.byId.get("armBuy")?.touch;
      const chest = [FIGHTER.x, FIGHTER.feetY - (this.rig ?? RIG_MAX) * 0.45];
      for (let i = 0; key && i < G.count; i += 1) {
        const mine = i % G.every === G.every - 1;
        const t = (now - this.bought.atMs - i * G.gapMs) / (mine ? G.glimMs : G.heroMs);
        if (t <= 0 || t >= 1) continue;
        const k = mine ? EASE.inOutCubic(t) : t * t;
        const [tx, ty] = mine ? [at.x, at.y] : chest;
        const [fx, fy] = [key.x + key.width - 60 + (i % 3) * 14, key.y + key.height - 26];
        const lift = Math.sin(Math.PI * k) * (mine ? 34 + i * 3 : 60 - i * 6);
        ctx.globalAlpha = Math.min(1, t * 6, (1 - t) * 6);
        coinGlyph(ctx, fx + (tx - fx) * k, fy + (ty - fy) * k - lift, G.spark * (mine ? 0.8 : 1));
      }
      ctx.globalAlpha = 1;
    }
    drawGlim(ctx, at.x, at.y, { mood: this.cheers(now) ? "cheer" : "happy", t: now, r: G.r, stage: glimStage(this.progress), look: glimLook(this.progress), reduce: quiet });
    const { said } = this;
    if (said.atMs === null && !this.game?.travelling) said.atMs = now;
    const since = said.atMs === null ? 0 : now - said.atMs;
    const alpha = quiet ? Number(since < G.sayMs) : Math.max(0, Math.min(1, since / GLIM_TIME.inMs, (G.sayMs - since) / GLIM_TIME.outMs));
    drawGlimSays(this, ctx, at.x - G.r * 2, G.sayY, glimGone(this.progress) ? "" : said.line, { side: -1, width: 226, alpha });
    ctx.restore();
  }

  // The tab or the hero is another: the pictures of the other tabs may be missing. They show the hero as it is now.
  aheadSoon() {
    this.aheadMs = nowMs() + WARM_GAP_MS;
  }

  // While the page rests, the stills of the tiles of the other tabs are made, one at a time, so a tab opens with its
  // pictures. When all are there it stops until aheadSoon(); one that could not be made now is asked for again.
  stillsAhead(now) {
    if (this.game?.travelling || this.drag || this.pending || now < this.aheadMs) return;
    this.aheadMs = now + NEXT_GAP_MS;
    const { made } = this.stills;
    let all = true;
    for (const [kind] of TABS.slice(1)) {
      for (const id of kind === this.tab ? [] : itemsOf(kind)) {
        if (!this.still(NO_CTX, kind, id, AHEAD)) all = false;
        if (this.stills.made > made) return;
      }
    }
    if (all) this.aheadMs = Infinity;
  }

  // Left: the turntable, the name of what stands on it, and the rule of a thing that is not open yet.
  drawStage(ctx, now) {
    const p = this.progress;
    const { hero } = this;
    const { colors } = getHeroDef(this.look());
    drawTurntable(ctx, this.turn, podColor(hero));
    // The superpower plays behind the hero on UPGRADES. It comes and goes while the tiles slide.
    const slid = tween(now, this.left?.atMs ?? 0, MOTION.slideMs, EASE.outQuad);
    const power = this.tab === "upgrades" ? slid : this.left?.tab === "upgrades" ? 1 - slid : 0;
    if (power > 0) {
      const rig = this.rig ?? RIG_MAX;
      ctx.save();
      ctx.beginPath(); // it stays under the top bar
      ctx.rect(0, GRID.bandBottom, ITEMS_X, GRID.bottom - GRID.bandBottom);
      ctx.clip();
      ctx.globalAlpha *= power;
      powerShow(ctx, hero, FIGHTER.x, FIGHTER.feetY - rig * 0.48, rig * 0.48, colors.tint, now, this.reduceFlashing, GRID.bandBottom);
      ctx.restore();
    }
    if (this.bought && !LIGHTS_OUT) this.drawCheer(ctx, now - this.bought.atMs);
    for (const [id, dir] of [["prev", -1], ["next", 1]]) this.tile(ctx, this.byId.get(id), (r) => chevron(ctx, r.x + r.width / 2, r.y + r.height / 2, dir));
    this.startLines();
    const line = (text, y, opts) => this.stageLine(ctx, y, text, now, () => this.kitLabel(ctx, text, FIGHTER.x, y, { align: "center", fit: this.lineRoom, ...opts }));
    const peekCard = this.peek ? glowUpCard(hero) : null;
    const toy = this.tab === "thing" && !this.notSaved ? this.placed : null; // NOT SAVED is not said of a toy that is
    const open = this.preview === null;
    line(!open ? itemName(this.tab, this.preview) : peekCard ? peekCard.title : toy ? itemName("thing", toy.id) : itemName("hero", hero), LINES.name, { size: open && !peekCard && !toy ? TYPE.d2 : TYPE.t1, role: "display" });
    if (!open) {
      const [rule, count] = this.ruleOf(this.tab, this.preview);
      line(rule, LINES.rule);
      line(count, LINES.count);
    } else if (peekCard) {
      const [first, rest] = this.twoLines(ctx, peekCard.rule);
      line(first, LINES.rule);
      line(rest, LINES.count);
    }
    else if (this.notSaved) { // two lines: the arrows stand left and right of them
      line(WORDS.HERO_PAGE.notSaved[0], LINES.rule);
      line(WORDS.HERO_PAGE.notSaved[1], LINES.count);
    } else if (this.tab === "thing") {
      if (toy) line(WORDS.HERO_PAGE.bigger(growsUsed(this.world), growsOf(p)), LINES.rule); // without a toy nothing grows (drawToyButtons)
      if (this.asked && growsOf(p) < GROWS_MAX) line(WORDS.HERO_PAGE.oneMore((championsBeaten(p) + 1) * CHAMPION_EVERY), LINES.count);
    } else if (this.tab === RELIC) {
      const slots = relicSlots(p), next = nextSlot(p);
      line(WORDS.HERO_PAGE.relicsOn(relicsWorn(p).length, slots), LINES.rule);
      if (next) line(WORDS.HERO_PAGE.nextSlot(next), LINES.count);
    } else if (this.tab === ARMS) {
      line(armName(armInUse(p)), LINES.rule);
      line(WORDS.LEVEL(armLevel(p, armInUse(p))), LINES.count);
    } else if (this.tab === "upgrades") {
      line(powerOf(hero).name, LINES.rule);
      const level = WORDS.LEVEL(heroLevel(stepsOf(p, hero))); // the upgrades never end, so neither does the level
      this.stageLine(ctx, LINES.count, level, now, () => this.kitLine(ctx, [{ glyph: flash, r: 5, color: COLORS.coin }, { text: level }], FIGHTER.x, LINES.count, { align: "center" }));
    } else line(winsWith(p, hero), LINES.rule);
    this.endLines(ctx, now);
  }

  // Between the arrows, for the lines under the stage: clear of both on the smallest screen too.
  get lineRoom() {
    const { prev, next } = this.box;
    return next.x - prev.x - prev.width - HIT.touchGap * 2;
  }

  // A rule in one line, or in two about as long when it would run over the arrows beside it.
  twoLines(ctx, text) {
    if (this.measureLabel(ctx, text) <= this.lineRoom) return [text, ""];
    const words = text.split(" ");
    const cuts = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")]);
    const longest = (cut) => Math.max(cut[0].length, cut[1].length);
    return cuts.reduce((best, cut) => (longest(cut) < longest(best) ? cut : best));
  }

  // The lines under the stage, each frame: startLines(), stageLine() for each, endLines(). Under a tap on a tab a line
  // that is new or worded differently fades in with the slide, and one that has no line after it fades out.
  startLines() {
    const { lines } = this;
    lines.turned = lines.tab !== null && lines.tab !== this.tab; // this is the first frame of another tab
    lines.tab = this.tab;
    [lines.was, lines.now] = [lines.now, new Map()];
    if (lines.turned) lines.going = [];
  }

  stageLine(ctx, y, text, now, paint) {
    if (!text) return;
    const { was, turned } = this.lines;
    const before = was.get(y);
    const atMs = before?.text === text ? before.atMs : turned ? now : 0;
    this.lines.now.set(y, { text, atMs, paint });
    this.paintLine(ctx, tween(now, atMs, MOTION.slideMs, EASE.outQuad), paint);
  }

  endLines(ctx, now) {
    const { lines } = this;
    if (lines.turned) for (const [y, { paint }] of lines.was) if (!lines.now.has(y)) lines.going.push({ y, atMs: now, paint });
    lines.going = lines.going.filter((g) => now - g.atMs < MOTION.slideMs && !lines.now.has(g.y));
    for (const g of lines.going) this.paintLine(ctx, 1 - tween(now, g.atMs, MOTION.slideMs, EASE.outQuad), g.paint);
  }

  paintLine(ctx, alpha, paint) {
    ctx.save();
    ctx.globalAlpha *= alpha;
    paint();
    ctx.restore();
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
    const price = priceOf(steps, id, this.hero);
    const color = id === "power" ? podColor(this.hero) : UPGRADE_COLORS[id];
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
      // Its number now, and after the next step. SPEED has none before the first one.
      const none = id === "speed" && steps[id] === 0;
      // Far up the numbers grow digits: when the line would pass the padding, the word before them goes ("+13.2% > +13.7%").
      const bonus = { bonus: bonusHearts(p, this.hero) }; // a later hero's and the designs' hearts (config/heroStrength.js)
      const gain = gainText(this.hero, id, steps[id], bonus);
      const next = price === null ? "" : gainText(this.hero, id, steps[id] + 1, bonus);
      const room = r.x + r.width - CARD_PAD - x;
      const wide = (text) => this.measureLabel(ctx, text) + (next ? 25 + this.measureLabel(ctx, next) : 0);
      const said = none ? gainSays(this.hero, id) : wide(`${gainSays(this.hero, id)} ${gain}`) <= room ? `${gainSays(this.hero, id)} ${gain}` : gain;
      let at = x + this.kitLabel(ctx, said, x, r.y + 43, { ...o, color: price === null ? COLORS.text : COLORS.mutedOn, fit: next ? Infinity : room });
      if (price !== null) {
        if (!none) rightArrowGlyph(ctx, at + 14, r.y + 43, COLORS.mutedOn);
        at += none ? 6 : 25;
        this.kitLabel(ctx, next, at, r.y + 43, { ...o, color: COLORS.accent, fit: r.x + r.width - CARD_PAD - at });
      }
      // The first steps as pips; past them (the upgrades never end) the pips stay full and the step number stands beside.
      const pips = firstSteps(id);
      const past = steps[id] - pips;
      const pip = past > 0 ? PIP.past : PIP.first;
      for (let i = 0; i < pips; i += 1) {
        const on = i < steps[id];
        panel(ctx, rect(r.x + 14 + i * pip.gap, r.y + r.height - 27, pip.width, 10), { fill: on ? color : COLORS.surface3, stroke: on ? COLORS.text : COLORS.line, radius: RADII.bar });
      }
      if (past > 0) this.kitLabel(ctx, `+${past}`, r.x + 16 + pips * pip.gap, r.y + r.height - 22, { ...o, size: TYPE.t2, color: COLORS.accent });
      const text = this.poor === id ? WORDS.HERO_PAGE.more(price - p.coins) : String(price);
      const size = this.poor === id ? TYPE.t2 : TYPE.t1;
      const tw = this.measureLabel(ctx, text, { size }) + 24;
      const bw = Math.max(94, tw + 20);
      const b = rect(r.x + r.width - 10 - bw, r.y + r.height - 43, bw, 34);
      const cy = b.y + b.height / 2;
      if (price === null) {
        this.kitLine(ctx, [{ glyph: "check", r: 7, color: COLORS.accent }, { text: WORDS.HERO_PAGE.full, color: COLORS.accent }], b.x + b.width, cy, { ...o, align: "right" });
        return;
      }
      // A price that can be paid is lit, and not filled: the one filled key of the page is PLAY.
      panel(ctx, b, { fill: can ? COLORS.accentSoft : COLORS.surface2, stroke: can ? COLORS.accent : COLORS.lineStrong, radius: b.height / 2, width: can ? 2 : 1 });
      coinGlyph(ctx, b.x + (b.width - tw) / 2 + 8, cy, 8.5);
      this.kitLabel(ctx, text, b.x + (b.width - tw) / 2 + 24, cy, { ...o, size, color: can ? COLORS.text : COLORS.mutedOn });
    });
  }

  // The weapon in use, on UPGRADES: its picture, name and level. small: the picture and the level only.
  drawWeaponWay(ctx, ctl, small) {
    const p = this.progress;
    const id = armInUse(p);
    const level = armLevel(p, id);
    this.tile(ctx, ctl, (r) => {
      const o = { kind: "chip", owner: r };
      const cy = r.y + r.height / 2;
      if (small) {
        drawArm(ctx, { stills: this.stills, id, x: r.x + r.width / 2, y: cy - 8, height: 32, px: this.px });
        this.kitLabel(ctx, WORDS.LEVEL(level), r.x + r.width / 2, r.y + r.height - 13, { ...o, align: "center", color: COLORS.mutedOn, fit: r.width - 8 });
        return;
      }
      drawArm(ctx, { stills: this.stills, id, x: r.x + 44, y: cy, height: 46, px: this.px });
      this.kitLabel(ctx, WORDS.HERO_PAGE.weapon(level), r.x + 88, cy - 11, { ...o, color: COLORS.mutedOn, fit: r.width - 120 });
      this.kitLabel(ctx, armName(id), r.x + 88, cy + 11, { ...o, size: TYPE.t1, role: "display", fit: r.width - 120 });
      chevron(ctx, r.x + r.width - 18, cy, 1);
    });
  }

  // One weapon: its picture, its name, and its level, or the level of the ladder that brings it.
  drawWeapon(ctx, ctl, id) {
    const p = this.progress;
    const open = ownedArms(p).includes(id);
    const on = open && armInUse(p) === id;
    this.kitPress(ctx, ctl, (r, st) => {
      glass(ctx, r);
      panel(ctx, r, { fill: on ? COLORS.accentSoft : "transparent", stroke: on ? COLORS.accent : COLORS.line, radius: RADII.control, width: on ? 2 : 1 });
      this.highlight(ctx, r, st.pressed);
      const cx = r.x + r.width / 2;
      const o = { align: "center", kind: "chip", owner: r, fit: r.width - 8 };
      ctx.save();
      if (!open) ctx.globalAlpha *= LOCKED_ALPHA;
      drawArm(ctx, { stills: this.stills, id, x: cx, y: r.y + 36, height: 54, px: this.px, ready: () => this.turnOf === id });
      ctx.restore();
      this.kitLabel(ctx, armName(id), cx, r.y + TILE.name, { ...o, color: open ? COLORS.text : COLORS.muted });
      if (open) this.kitLabel(ctx, WORDS.LEVEL(armLevel(p, id)), cx, r.y + TILE.state, { ...o, color: on ? COLORS.accent : COLORS.mutedOn });
      else this.kitLine(ctx, [{ glyph: "lock" }, { text: WORDS.LEVEL(armOpensAt(id)) }], cx, r.y + TILE.state, { align: "center", color: COLORS.muted, kind: "chip", owner: r });
    });
  }

  // The way to the relics, on UPGRADES: the ones worn, and an empty ring for a slot that is free.
  drawRelicsWay(ctx, ctl) {
    const p = this.progress;
    const worn = relicsWorn(p);
    this.tile(ctx, ctl, (r) => {
      const cy = r.y + r.height / 2;
      this.kitLabel(ctx, WORDS.HERO_PAGE.relics, r.x + 16, cy - 14, { kind: "chip", owner: r, color: COLORS.mutedOn });
      for (let i = 0; i < relicSlots(p); i += 1) {
        const x = r.x + 28 + i * 32;
        if (relicGlyph(ctx, worn[i], x, cy + 10, 12)) continue;
        ctx.beginPath();
        ctx.arc(x, cy + 10, 10, 0, Math.PI * 2);
        ctx.strokeStyle = COLORS.lineStrong;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      chevron(ctx, r.x + r.width - 18, cy, 1);
    });
  }

  // One relic: its sign, its name, what it does, and ON, OFF or what it waits for.
  drawRelic(ctx, ctl, id) {
    const p = this.progress;
    const open = hasRelic(p, id);
    const on = relicsWorn(p).includes(id);
    const { level, built } = RELICS.find((r) => r.id === id);
    this.kitPress(ctx, ctl, (r, st) => {
      glass(ctx, r);
      panel(ctx, r, { fill: on ? COLORS.accentSoft : "transparent", stroke: on ? COLORS.accent : COLORS.line, radius: RADII.control, width: on ? 2 : 1 });
      this.highlight(ctx, r, st.pressed);
      const cx = r.x + r.width / 2;
      const o = { align: "center", kind: "chip", owner: r, fit: r.width - 12 };
      ctx.save();
      if (!open) ctx.globalAlpha *= LOCKED_ALPHA;
      relicGlyph(ctx, id, cx, r.y + 24, 15);
      ctx.restore();
      this.kitLabel(ctx, RELIC_WORDS[id].name, cx, r.y + 52, { ...o, color: open ? COLORS.text : COLORS.muted });
      this.kitLabel(ctx, RELIC_WORDS[id].does, cx, r.y + 69, { ...o, color: open ? COLORS.mutedOn : COLORS.muted });
      if (open) this.kitLabel(ctx, on ? WORDS.ON : WORDS.OFF, cx, r.y + 86, { ...o, color: on ? COLORS.accent : COLORS.mutedOn });
      else this.kitLine(ctx, [{ glyph: "lock" }, { text: built || p.levels.length < level ? WORDS.LEVEL(level) : WORDS.HALL.soon }], cx, r.y + 86, { align: "center", color: COLORS.muted, kind: "chip", owner: r });
    });
  }

  // From the relics back to the upgrades.
  drawRelicsBack(ctx, ctl) {
    this.tile(ctx, ctl, (r) => {
      const cy = r.y + r.height / 2;
      chevron(ctx, r.x + 20, cy, -1);
      this.kitLabel(ctx, WORDS.KEYS.upgrades, r.x + 40, cy, { size: TYPE.t1, role: "display", kind: "chip", owner: r, fit: r.width - 56 });
    });
  }

  // The next level of the weapon in use: the hearts a hit takes, now and then, and the price.
  drawWeaponBuy(ctx, ctl) {
    const p = this.progress;
    const id = armInUse(p);
    const level = armLevel(p, id);
    const price = armPrice(level);
    const can = price !== null && price <= p.coins;
    this.tile(ctx, ctl, (r) => {
      if (can) panel(ctx, r, { fill: COLORS.accentSoft, stroke: COLORS.accent, radius: RADII.control, width: 2 });
      const o = { kind: "chip", owner: r };
      const [x, y, end] = [r.x + CARD_PAD, r.y + 40, r.x + r.width - CARD_PAD];
      this.kitLabel(ctx, WORDS.HERO_PAGE.hit, x, r.y + 18, { ...o, color: COLORS.mutedOn, fit: r.width - CARD_PAD * 2 });
      const now = String(armDamage(level));
      const at = x + this.kitLabel(ctx, now, x, y, { ...o, size: TYPE.t1 });
      if (price === null) return;
      rightArrowGlyph(ctx, at + 14, y, COLORS.mutedOn);
      this.kitLabel(ctx, String(armDamage(level + 1)), at + 26, y, { ...o, size: TYPE.t1, color: COLORS.accent });
      const text = this.poor === id ? WORDS.HERO_PAGE.more(price - p.coins) : String(price);
      const w = this.measureLabel(ctx, text, { size: TYPE.t1 });
      coinGlyph(ctx, end - w - 15, y, 8.5);
      this.kitLabel(ctx, text, end - w, y, { ...o, size: TYPE.t1, color: can ? COLORS.text : COLORS.mutedOn });
    });
  }

  // The way on from a full hero (wayOn), with a picture of what it leads to.
  drawMore(ctx, ctl) {
    this.tile(ctx, ctl, (r) => {
      const { next } = ctl;
      const [kind, id] = next ? ["hero", next] : ["thing", THINGS[0].id];
      drawItem(ctx, { stills: this.stills, progress: this.progress, px: this.px, kind, id, x: r.x + MORE.x, bottom: r.y + MORE.bottom[kind], height: MORE.height[kind], glowUp: Boolean(next) && wearsGlowUp(this.progress, next) });
      this.kitLabel(ctx, next ? WORDS.KEYS.upgrade : WORDS.HERO_PAGE.allStrong, r.x + MORE.textX, r.y + MORE.full, { color: COLORS.mutedOn, kind: "chip", owner: r, fit: r.width - MORE.textX - SPACE.s3 });
      this.kitLabel(ctx, next ? itemName("hero", next) : WORDS.KEYS.dressUp, r.x + MORE.textX, r.y + MORE.goes, { size: TYPE.t1, kind: "chip", owner: r, fit: r.width - MORE.textX - SPACE.s3 });
    });
  }

  // The count in the bar answers when coins are spent.
  coinsShow(now) {
    const t = this.bought ? tween(now, this.bought.atMs, MOTION.bumpMs) : 1;
    return t >= 1 || this.reduceFlashing ? null : { coinBump: 1 + (MOTION.bumpScale - 1) * Math.sin(Math.PI * t) };
  }

  // What opens a locked item, and how far that is.
  ruleOf(kind, id) {
    const p = this.progress;
    if (kind === "design") {
      const level = DESIGNS[id].champions * CHAMPION_EVERY;
      return [WORDS.HERO_PAGE.beatLevel(level), `${Math.min(p.levels.length, level)} / ${level}`];
    }
    const step = roadStep({ kind, id });
    if (!step) return this.eventRule(id);
    const { stars } = step;
    return [WORDS.HERO_PAGE.getStars(stars), `${p.stars} / ${stars}`];
  }

  // A colour of the weekly event: how far the player is while it is the reward of this week, else when it comes back.
  eventRule(id) {
    const today = dayKey();
    const days = daysUntil(id, today);
    return days ? [WORDS.HERO_PAGE.eventColour, WORDS.EVENT.back(days)] : [WORDS.EVENT.winEvent, WORDS.EVENT.wins(eventOf(this.progress, weekKey(today)).wins, EVENT_DUELS)];
  }

  wears(kind, id) {
    if (kind === "thing") return this.world.things.some((t) => t.id === id);
    return this.world[kind === "palette" ? "colour" : "design"] === id;
  }

  // A tile: the picture, the name and one state line (ON, NEW, or the lock with what it needs).
  drawItem(ctx, ctl, id, now) {
    const p = this.progress;
    const kind = this.tab;
    const unlocked = isUnlocked(p, kind, id);
    const on = this.wears(kind, id);
    const chosen = kind === "thing" ? on && this.toy === id : on;
    const key = itemKey(kind, id);
    const lit = this.pointLight(id, now);
    this.kitPress(ctx, ctl, (r, st) => {
      glass(ctx, r);
      panel(ctx, r, { fill: chosen ? COLORS.accentSoft : "transparent", stroke: chosen ? COLORS.accent : this.preview === id ? COLORS.text : COLORS.line, radius: RADII.control, width: chosen ? 2 : 1 });
      this.highlight(ctx, r, Math.max(st.pressed, lit));
      if (lit > 0) {
        ctx.save();
        ctx.globalAlpha *= lit;
        ctx.beginPath();
        ctx.roundRect(r.x, r.y, r.width, r.height, RADII.control);
        ctx.strokeStyle = COLORS.text;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
      const cx = r.x + r.width / 2;
      this.drawPicture(ctx, r, id, unlocked);
      this.kitLabel(ctx, itemName(kind, id), cx, r.y + TILE.name, { color: unlocked ? COLORS.text : COLORS.muted, align: "center", kind: "chip", owner: r, fit: r.width - 8 });
      const state = (segs, color) => this.kitLine(ctx, segs, cx, r.y + TILE.state, { align: "center", color, kind: "chip", owner: r });
      if (!unlocked) state([{ glyph: "lock" }, ...this.price(kind, id)], COLORS.muted);
      else if (on) state([{ text: WORDS.ON }], COLORS.accent);
      else if (this.marks.has(key)) state([{ text: WORDS.NEW }], COLORS.accent);
      this.marks.draw(ctx, this.px, key, r.x + r.width - TILE.dot, r.y + TILE.dot, now, this.reduceFlashing);
    });
  }

  // What a locked item needs: the level of a design, the event, or the stars.
  price(kind, id) {
    if (kind === "design") return [{ text: WORDS.LEVEL(DESIGNS[id].champions * CHAMPION_EVERY) }];
    const step = roadStep({ kind, id });
    return step ? [{ text: String(step.stars) }, { glyph: "star" }] : [{ text: WORDS.KEYS.event }];
  }

  still(ctx, kind, id, at) {
    return tileStill(ctx, this, kind, id, at);
  }

  // The picture of a tile, inside its edge. Until it is made its shape in the light of the hero, or a disc for a toy.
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
      if (kind === "thing" || !drawShade(ctx, getHeroDef(bodyOf(this.progress, this.hero)), x, bottom, at.height)) disc(ctx, x, bottom - 22, 14, COLORS.dialog);
    }, () => this.still(ctx, kind, id, { x, bottom, ready: () => this.turnOf === id }));
    ctx.restore();
  }

  // What stands beside PLAY: the hint or the way on, the three buttons of a toy, or the switch. After a tap on a tab the
  // old one fades out and the new one in; between COLOURS and DESIGNS it is the same switch and stands still.
  drawLine(ctx, now) {
    const kind = (tab) => (["upgrades", "thing", ...VIEWS].includes(tab) ? tab : "glow");
    const paint = (tab, controls, toy, alpha) => {
      if (alpha <= 0) return;
      ctx.save();
      ctx.globalAlpha *= alpha;
      const more = controls.get("more");
      if (more) this.drawMore(ctx, more);
      const relics = controls.get(RELIC);
      if (relics) this.drawRelicsWay(ctx, relics);
      if (kind(tab) === "upgrades") this.drawWeaponWay(ctx, controls.get(ARMS), Boolean(more ?? relics));
      else if (kind(tab) === RELIC) this.drawRelicsBack(ctx, controls.get("relicsBack"));
      else if (kind(tab) === ARMS) this.drawWeaponBuy(ctx, controls.get("armBuy"));
      else if (kind(tab) === "thing") this.drawToyButtons(ctx, controls, toy);
      else this.drawGlowSwitch(ctx, controls.get("glow"), now);
      ctx.restore();
    };
    const { left } = this;
    const k = left && kind(left.tab) !== kind(this.tab) ? tween(now, left.atMs, MOTION.slideMs, EASE.outQuad) : 1;
    if (k < 1) paint(left.tab, left.controls, left.toy, 1 - k);
    paint(this.tab, this.byId, this.shownToy, k);
  }

  // Smaller, bigger and off for toy `t`, the one with the accent line. While the hero wears none, what to do first.
  drawToyButtons(ctx, controls, t) {
    const { x, y, width, height } = this.box.more;
    if (!this.world.things.length && this.preview === null) this.kitLabel(ctx, WORDS.HERO_PAGE.toyFirst, x + width / 2, y + height / 2, { align: "center" });
    for (const [id, on] of [["small", t?.size > 1], ["big", t && t.size < SIZES.length], ["off", t]]) {
      const ctl = controls.get(id);
      ctl.disabled = !t;
      if (!t) continue;
      this.tile(ctx, ctl, (r) => {
        const [cx, cy] = [r.x + r.width / 2, r.y + r.height / 2];
        if (id === "off") this.kitLabel(ctx, WORDS.KEYS.takeOff, cx, cy, { align: "center", kind: "chip", owner: r });
        else sign(ctx, cx, cy, id === "big", on ? COLORS.text : COLORS.dim);
      });
    }
  }

  // NIGHT LIGHTS with ON or OFF once they are open, or NEW with its dot, as on a tile; before that the lock and the wins so
  // far.
  drawGlowSwitch(ctx, ctl, now) {
    const p = this.progress;
    const open = glowUpOpen(p, this.hero);
    const on = wearsGlowUp(p, this.hero);
    const key = itemKey("night", this.hero);
    const fresh = !on && this.marks.has(key);
    this.tile(ctx, ctl, (r) => {
      if (on) panel(ctx, r, { fill: COLORS.accentSoft, stroke: COLORS.accent, radius: RADII.control, width: 2 });
      const cx = r.x + r.width / 2;
      const cy = r.y + r.height / 2;
      this.kitLabel(ctx, WORDS.KEYS.nightLights, cx, cy - 10, { align: "center", kind: "chip", owner: r });
      const segs = open ? [{ text: on ? WORDS.ON : fresh ? WORDS.NEW : WORDS.OFF }] : [{ glyph: "lock" }, { text: WORDS.HERO_PAGE.winsOf(this.countOf(glowUpCard(this.hero))) }];
      this.kitLine(ctx, segs, cx, cy + 10, { align: "center", color: on || fresh ? COLORS.accent : COLORS.muted, kind: "chip", owner: r });
      this.marks.draw(ctx, this.px, key, r.x + r.width - TILE.dot, r.y + TILE.dot, now, this.reduceFlashing);
    });
  }

  countOf(card) {
    const { count, target } = cardProgress(this.progress, card);
    return `${count} / ${target}`;
  }
}

const winsWith = (p, id) => {
  const n = p.heroWins[id] ?? 0;
  return n ? WORDS.HERO_PAGE.wins(n) : "";
};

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
