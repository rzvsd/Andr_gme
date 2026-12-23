import { FREE, dressWorld, equip, isUnlocked, itemKey, loadProgress, roadStep, saveProgress, switchGlowUp, worldOf } from "../config/progress.js";
import { playPayload } from "../config/levels.js";
import { dragThing, footOf, thingAt, turnToSee } from "../hero/dots/builder.js";
import { SIZES, THINGS } from "../hero/dots/things.js";
import { CHAMPION_EVERY, COLOURS, DESIGNS, GROWS_MAX, addThing, championsBeaten, growsOf, growsUsed, removeThing, sizeThing } from "../hero/dots/world.js";
import { cardProgress, makeCards } from "../hero/lantern/cards.js";
import { glowUpCard, glowUpOpen, wearsGlowUp } from "../hero/lantern/glowups.js";
import { ROSTER } from "../hero/roster.js";
import { HERO_RIG_HEIGHT_UNITS, getHeroDef, heroLookId, lookOf } from "./versus/versusHeroLayer.js";
import { BACK_RECT, ScreenBase, glass, panel, rect } from "../ui/uiKit.js";
import { LEDGE } from "../ui/menuWorld.js";
import { StillCache } from "../ui/lanternCard.js";
import { itemName } from "../ui/itemNames.js";
import { drawItem } from "../ui/itemPicture.js";
import { COLORS, GRID, HIT, RADII, TYPE, colX, span } from "../theme/tokens.js";

// Heroes: pick a hero and build its world (hero/dots/world.js): toys, a colour and a design. A locked hero shows its own
// earn rule, a locked toy or colour the stars it needs on the Star Road, a locked design the champion that gives it.
// Nothing here is sold. The hero on the left is the real one: a drag turns it round, and on TOYS a toy on it can be
// dragged to another place. NIGHT LIGHTS (DDC 7.9) are for the hero in use, after 10 wins with it.
// Every tile is a picture (harness/design/menu-flow.md), and PLAY starts a match with the hero in use.

export const FIGHTER = Object.freeze({ x: 206, feetY: 316, rig: 180 }); // the same on Home; rig: the size of its light
// The rig height of a hero there (the kit maps it to the hit box, 1.9 units). A world with tall toys makes the hero
// smaller, so its top always stays under the band.
const RIG_MAX = 220;
export const rigFor = (def) => Math.min(RIG_MAX, ((FIGHTER.feetY - GRID.bandBottom) * HERO_RIG_HEIGHT_UNITS) / def.top);
const STAGE = rect(20, 84, 306, 238); // a finger here turns the hero or moves a toy
const TABS = Object.freeze([["hero", "HEROES"], ["thing", "TOYS"], ["palette", "COLOURS"], ["design", "DESIGNS"]]);
const ITEMS_X = 338;
// Inside a tile, from its top: the bottom of the picture, the name and the state line. height: of the whole picture.
const TILE = Object.freeze({ hero: { bottom: 64, height: 84 }, thing: { bottom: 62, height: 62 }, name: 76, state: 92 });
const LINES = Object.freeze({ name: 340, rule: 362, count: 380 }); // under the stage
const LOCKED_ALPHA = 0.45; // the picture of a locked item; a locked hero is a dark shape
const TURN_PER_PX = 0.013; // radians
const TAP_PX = 6;

// A hero without a def cannot be drawn yet, so it is not listed.
export function itemsOf(kind, roster = ROSTER) {
  if (kind === "hero") return roster.filter((c) => c.ready).map((c) => c.id);
  if (kind === "thing") return THINGS.map((t) => t.id);
  if (kind === "palette") return Object.keys(COLOURS);
  return DESIGNS.map((_, id) => id);
}

// The items of a tab: two rows, four or five in each.
export function buildLockerLayout(kind, items = itemsOf(kind)) {
  const gap = HIT.touchGap;
  const cols = items.length > 8 ? 5 : 4;
  const width = GRID.right - ITEMS_X;
  const w = (width - gap * (cols - 1)) / cols;
  const lineY = GRID.bottom - HIT.primary;
  const h = (lineY - GRID.row - GRID.top - gap) / 2;
  const tabW = (width - gap * (TABS.length - 1)) / TABS.length;
  const size = 58;
  return {
    back: BACK_RECT,
    book: rect(170, GRID.bandTop, 144, HIT.touch), // the Star Book, next to BACK: away from the tabs, so it does not read as one more tab
    tabs: TABS.map(([id], i) => ({ id, rect: rect(ITEMS_X + i * (tabW + gap), GRID.bandTop, tabW, HIT.touch) })),
    items: items.map((id, i) => ({ id, rect: rect(ITEMS_X + (i % cols) * (w + gap), GRID.top + Math.floor(i / cols) * (h + gap), w, h) })),
    glow: rect(ITEMS_X, lineY, 592 - ITEMS_X - gap, HIT.primary),
    small: rect(ITEMS_X, lineY, size, HIT.primary),
    big: rect(ITEMS_X + size + gap, lineY, size, HIT.primary),
    off: rect(ITEMS_X + (size + gap) * 2, lineY, 592 - ITEMS_X - gap - (size + gap) * 2, HIT.primary),
    play: rect(592, lineY, 248, HIT.primary), // the columns of PLAY on Home
  };
}

export class LockerScene extends ScreenBase {
  constructor(roster = ROSTER) {
    super();
    this.roster = roster;
    this.cards = new Map(makeCards(roster).filter((c) => c.kind === "creature").map((c) => [c.creature, c]));
    this.tab = "hero";
    this.preview = null; // a locked item that was tapped: how it looks, and what it needs
    this.frame = 0; // counts the turns of the tile pictures
    this.peek = false; // the night lights of a hero that has not opened them yet
    this.toy = null; // the toy the three buttons are for
    this.asked = false; // a tap on + without growth left: what gives more
    this.trimTo = null; // the look the next frame trims to, after a tap on the switch
    this.notSaved = false;
    this.turn = 0;
    this.stills = new StillCache({ count: 40 }); // one picture per tile: at most 9 on a tab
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

  // payload: { tab } when BACK from the Star Book returns here, so the screen opens as it was left.
  onEnter(game, transition) {
    this.enterBase(game);
    this.progress = loadProgress();
    this.notSaved = false;
    this.turn = 0;
    this.drag = null;
    this.rig = null;
    const { tab } = transition?.payload ?? {};
    this.setTab(TABS.some(([id]) => id === tab) ? tab : "hero");
    globalThis.window?.addEventListener("keydown", this.onKeyDown); // no window in the node tests
  }

  onExit() {
    globalThis.window?.removeEventListener("keydown", this.onKeyDown);
    this.dropDrag();
    this.stills.clear();
    // Everything unlocked has now been seen: the dot on the plate on Home goes away. A hero can be open by its rule
    // before the save lists it, so the open hero tiles count too.
    const p = loadProgress();
    const open = itemsOf("hero", this.roster).filter((id) => isUnlocked(p, "hero", id));
    p.seen = [...new Set([...p.unlocked, ...open.map((id) => itemKey("hero", id))])];
    saveProgress(p);
    this.exitBase();
  }

  layout() {
    const box = buildLockerLayout(this.tab, itemsOf(this.tab, this.roster));
    this.box = box;
    this.controls = [
      { id: "back", touch: box.back, onPress: (g) => g?.switchScene?.("menu") },
      { id: "book", touch: box.book, onPress: (g) => g?.switchScene?.("book", { back: { scene: "locker", payload: { tab: this.tab } } }) },
      ...box.tabs.map((t) => ({ id: `tab:${t.id}`, touch: t.rect, onPress: () => this.setTab(t.id) })),
      ...box.items.map((it) => ({ id: `item:${it.id}`, touch: it.rect, itemId: it.id, onPress: () => this.pick(it.id) })),
      ...(this.tab === "thing" ? [
        { id: "small", touch: box.small, onPress: () => this.grow(-1) },
        { id: "big", touch: box.big, onPress: () => this.grow(1) },
        { id: "off", touch: box.off, onPress: () => this.takeOff() },
      ] : [{ id: "glow", touch: box.glow, onPress: () => this.pressGlow() }]),
      { id: "play", kind: "primary", touch: box.play, onPress: (g) => this.startMatch(g) },
    ];
    this.byId = new Map(this.controls.map((c) => [c.id, c]));
  }

  // A match with the hero in use, also while a locked one is shown: PLAY names it.
  startMatch(game) {
    game?.switchScene?.("versus", playPayload(this.progress));
  }

  get hero() {
    return this.progress.equipped.hero;
  }

  get world() {
    return worldOf(this.progress, this.hero);
  }

  setTab(tab) {
    this.tab = tab;
    this.turnTo = null;
    this.clearLines();
    this.toy = this.world.things.at(-1)?.id ?? null;
    this.layout();
  }

  clearLines() {
    this.preview = null;
    this.peek = false;
    this.asked = false;
  }

  pick(id) {
    const kind = this.tab;
    this.clearLines();
    if (!isUnlocked(this.progress, kind, id)) {
      this.preview = id;
      return;
    }
    if (kind === "hero") {
      this.progress = saveProgress(equip(this.progress, "hero", id));
      this.notSaved = loadProgress().equipped.hero !== id;
    } else if (kind === "thing") {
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

  // The switch is for the hero in use, so it is not there while another hero is previewed.
  glowShown() {
    return !(this.tab === "hero" && this.preview);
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
    if (tab === "hero") return lookOf(this.progress, preview);
    return heroLookId(hero, tab === "thing" ? sizeThing(addThing(world, preview), preview, 2) : { ...world, [tab === "palette" ? "colour" : "design"]: preview });
  }

  render(ctx, _alpha, game) {
    const p = this.progress;
    const box = this.box;
    const c = (id) => this.byId.get(id);
    this.px = this.transform.scale * (Number(game?.dpr) || 1);
    // One tile a frame may make a new picture, so a new tab does not stop the game loop. The tiles take turns: one that
    // still waits for its shape does not hold up the others.
    this.frame = (this.frame + 1) % box.items.length;
    this.turnOf = box.items[this.frame].id;
    this.beginScreen(ctx, { stage: LEDGE });

    this.backButton(ctx, c("back"));
    this.iconPill(ctx, c("book"), "STAR BOOK", cardGlyph);
    for (const [id, name] of TABS) this.chip(ctx, c(`tab:${id}`), name, { selected: this.tab === id });
    this.drawStage(ctx);
    for (const it of box.items) this.drawItem(ctx, c(`item:${it.id}`), it.id);
    if (this.tab === "thing") this.drawToyButtons(ctx);
    else this.drawGlowSwitch(ctx, c("glow"));
    this.primary(ctx, c("play"), "PLAY", { sub: `AS ${itemName("hero", this.hero)}` });
    this.endBox(ctx);

    // The night lights and their trim moment (DDC 7.9). A previewed hero shows its plain look.
    const trim = this.trimTo ?? undefined;
    const poke = this.poked;
    this.trimTo = null;
    this.poked = false;
    const other = this.tab === "hero" && this.preview !== null;
    this.renderHeroes(game, this.rig ?? rigFor(getHeroDef(this.look())), [{
      slot: "locker-p1", heroId: this.look(), x: FIGHTER.x, feetY: FIGHTER.feetY, facing: 1, rim: COLORS.text, dim: this.preview !== null || this.peek ? 0.55 : 1,
      glowUp: !other && (this.peek || wearsGlowUp(p, this.hero)), trim, turn: this.turn, poke, arm: null,
    }]);
  }

  // Left: the light, the name of what stands in it, and its rule when it is not open yet.
  drawStage(ctx) {
    const p = this.progress;
    const { colors } = getHeroDef(this.look());
    this.stageLight(ctx, { ...FIGHTER, heroColor: colors.body, tint: colors.tint });
    const line = (text, y, opts) => this.kitLabel(ctx, text, FIGHTER.x, y, { align: "center", ...opts });
    const peekCard = this.peek ? glowUpCard(this.hero) : null;
    const toy = this.tab === "thing" ? this.placed : null;
    const open = this.preview === null;
    line(!open ? itemName(this.tab, this.preview) : peekCard ? peekCard.title : toy ? itemName("thing", toy.id) : itemName("hero", this.hero), LINES.name, { size: TYPE.d2, role: "display" });
    if (!open) {
      const [rule, count] = this.ruleOf(this.tab, this.preview);
      line(rule, LINES.rule);
      if (count) line(count, LINES.count, { color: COLORS.muted });
    } else if (peekCard) line(peekCard.rule, LINES.rule);
    else if (this.notSaved) line("NOT SAVED ON THIS PHONE", LINES.rule);
    else if (this.tab === "thing") {
      line(`GROWN ${growsUsed(this.world)} / ${growsOf(p)}`, LINES.rule, { color: this.asked ? COLORS.text : COLORS.muted });
      if (this.asked && growsOf(p) < GROWS_MAX) line(`LEVEL ${(championsBeaten(p) + 1) * CHAMPION_EVERY} GIVES 1 MORE`, LINES.count);
    } else line(winsWith(p, this.hero), LINES.rule, { color: COLORS.muted });
  }

  // What opens a locked item, and how far that is.
  ruleOf(kind, id) {
    const p = this.progress;
    if (kind === "hero") {
      const card = this.cards.get(id);
      return [card.rule, card.target > 1 ? this.countOf(card) : ""];
    }
    if (kind === "design") {
      const level = DESIGNS[id].champions * CHAMPION_EVERY;
      return [`BEAT LEVEL ${level}`, `${Math.min(p.levels.length, level)} / ${level}`];
    }
    const { stars } = roadStep({ kind, id });
    return [`REACH ${stars} STARS`, `${p.stars} / ${stars}`];
  }

  wears(kind, id) {
    if (kind === "hero") return this.hero === id;
    if (kind === "thing") return this.world.things.some((t) => t.id === id);
    return this.world[kind === "palette" ? "colour" : "design"] === id;
  }

  // A tile: the picture, the name and one state line (ON, NEW, the wins, or the lock with what it needs).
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
      const won = kind === "hero" ? winsWith(p, id) : "";
      if (!unlocked) state([{ glyph: "lock" }, ...this.price(kind, id)], COLORS.muted);
      else if (on) state([{ text: "ON" }], COLORS.accent);
      else if (fresh) state([{ text: "NEW" }], COLORS.accent);
      else if (won) state([{ text: won }], COLORS.muted);
    });
  }

  // What a locked item needs: how far the rule of a hero is (a rule with one step shows the lock alone), the level of a
  // design, or the stars.
  price(kind, id) {
    if (kind === "design") return [{ text: `LEVEL ${DESIGNS[id].champions * CHAMPION_EVERY}` }];
    if (kind !== "hero") return [{ text: String(roadStep({ kind, id }).stars) }, { glyph: "star" }];
    const card = this.cards.get(id);
    return card.target > 1 ? [{ text: this.countOf(card) }] : [];
  }

  // The picture of a tile, inside its edge. Until it is made, and without WebGL, a disc in the body colour.
  drawPicture(ctx, r, id, unlocked) {
    const kind = this.tab;
    const unlit = kind === "hero" && !unlocked;
    const at = kind === "thing" ? TILE.thing : TILE.hero;
    const x = r.x + r.width / 2;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(r.x + 1, r.y + 1, r.width - 2, TILE.hero.bottom + 3, [RADII.control - 1, RADII.control - 1, 0, 0]);
    ctx.clip();
    if (!unlocked && !unlit) ctx.globalAlpha *= LOCKED_ALPHA;
    const drawn = drawItem(ctx, {
      stills: this.stills, progress: this.progress, kind, id, x, bottom: r.y + at.bottom, height: at.height, px: this.px, unlit,
      glowUp: !unlit && wearsGlowUp(this.progress, kind === "hero" ? id : this.hero), ready: () => this.turnOf === id,
    });
    if (!drawn) {
      if (unlit) ctx.globalAlpha *= LOCKED_ALPHA;
      disc(ctx, x, r.y + at.bottom - 22, 14, kind === "palette" ? COLOURS[id].pal?.[0] ?? getHeroDef(this.hero).colors.body : getHeroDef(kind === "hero" ? id : this.hero).colors.body);
    }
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
    ctl.disabled = !this.glowShown();
    if (ctl.disabled) return;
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

// A small card: the arched window of the Star Book.
function cardGlyph(ctx, cx, cy, color) {
  ctx.beginPath();
  ctx.moveTo(cx - 6, cy + 9);
  ctx.lineTo(cx - 6, cy - 2);
  ctx.arc(cx, cy - 2, 6, Math.PI, 0);
  ctx.lineTo(cx + 6, cy + 9);
  ctx.closePath();
  ctx.moveTo(cx - 6, cy + 4);
  ctx.lineTo(cx + 6, cy + 4);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();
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
