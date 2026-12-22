import { FREE, ROAD, equip, isUnlocked, itemKey, loadProgress, roadStep, saveProgress, switchGlowUp } from "../config/progress.js";
import { HATS, PALETTES } from "../hero/cosmetics.js";
import { cardProgress, makeCards } from "../hero/lantern/cards.js";
import { glowUpCard, glowUpOpen, wearsGlowUp } from "../hero/lantern/glowups.js";
import { ROSTER } from "../hero/roster.js";
import { STILL_BOX, getHeroDef, heroLayer, heroLookId } from "./versus/versusHeroLayer.js";
import { BACK_RECT, ScreenBase, glass, panel, rect } from "../ui/uiKit.js";
import { YAW } from "../hero/lantern/buildLantern.js";
import { LEDGE } from "../ui/menuWorld.js";
import { StillCache } from "../ui/lanternCard.js";
import { itemName } from "../ui/itemNames.js";
import { COLORS, GRID, HIT, RADII, TYPE, colX, span } from "../theme/tokens.js";

// Locker: pick a creature, a cap and a colour (DDC 8.3). A locked creature shows its own earn rule, a locked cap or
// colour the stars it needs on the Star Road. Nothing here is sold. The GLOW-UP switch (DDC 7.9) puts the creature in
// use in its glow-up look after 10 wins with it; before that a tap shows the look and its rule.
// Every tile is a picture (harness/design/menu-flow.md), and PLAY starts a match with the creature in use.

const FIGHTER = { x: 206, feetY: 316, rig: 180 }; // as on Home (MenuScene), so the creature stays where it was
const TABS = Object.freeze(["hero", "hat", "palette"]);
const TAB_NAMES = Object.freeze({ hero: "CREATURES", hat: "CAPS", palette: "COLOURS" });
const COLS = 4;
const PAGE_SIZE = COLS * 2;
// Inside a tile, from its top: the picture's feet, the name and the state line. A cap is small (0.3 units), so on CAPS the
// picture is a close look at it: a still of capH, with the cap in the middle at capY.
const TILE = Object.freeze({ feet: 62, name: 74, state: 90, stillH: 72, swatch: 16, capY: 36, capH: 224 });
const LINES = Object.freeze({ name: 340, rule: 362, count: 380 }); // under the stage
const LOCKED_ALPHA = 0.45; // the picture of a locked cap or colour; a locked creature is a dark shape

// The ring around the colour in use. The paints are as bright as the accent (about 1 : 1), so a dark gap sits between
// them: it keeps 3 : 1 or more to every paint and to the accent line (DDC 6.8).
export const PAINT_RING = Object.freeze({ gap: COLORS.bg, line: COLORS.accent });

// The item in use on a tab. "No cap" (`none`, the old last road step) looks like BARE and is not listed: BARE shows ON.
const worn = (state, kind) => (kind === "hat" && state.equipped.hat === "none" ? "default" : state.equipped[kind]);

// A creature without a def cannot be drawn or worn yet, so it is not listed.
export function itemsOf(kind, roster = ROSTER) {
  if (kind === "hero") return roster.filter((c) => c.ready).map((c) => c.id);
  if (kind === "hat") return ["default", ...Object.keys(HATS)];
  return ["default", ...Object.keys(PALETTES)];
}

// One page of a tab. `pager` is null when the tab fits on one page.
export function buildLockerLayout(kind, page = 0, items = itemsOf(kind)) {
  const gap = HIT.touchGap;
  const x0 = colX(5);
  const w = (GRID.right - x0 - gap * (COLS - 1)) / COLS;
  const lineY = GRID.bottom - HIT.primary;
  const h = (lineY - GRID.row - GRID.top - gap) / 2;
  const tabW = (GRID.right - x0 - gap * 2) / 3;
  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const paged = pages > 1;
  return {
    pages,
    back: BACK_RECT,
    book: rect(172, GRID.bandTop, 192, HIT.touch), // the Lantern Book, next to BACK: away from the tabs, so it does not read as a fourth tab
    tabs: TABS.map((t, i) => ({ id: t, rect: rect(x0 + i * (tabW + gap), GRID.bandTop, tabW, HIT.touch) })),
    items: items.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
      .map((id, i) => ({ id, rect: rect(x0 + (i % COLS) * (w + gap), GRID.top + Math.floor(i / COLS) * (h + gap), w, h) })),
    pager: paged ? { prev: rect(x0, lineY, HIT.touch, HIT.primary), next: rect(x0 + 96, lineY, HIT.touch, HIT.primary) } : null,
    glow: paged ? rect(x0 + 162, lineY, 110, HIT.primary) : rect(x0, lineY, span(3), HIT.primary),
    play: paged ? rect(x0 + 282, lineY, GRID.right - x0 - 282, HIT.primary) : rect(592, lineY, 248, HIT.primary), // the columns of PLAY on Home
  };
}

export class LockerScene extends ScreenBase {
  constructor(roster = ROSTER) {
    super();
    this.roster = roster;
    this.cards = new Map(makeCards(roster).filter((c) => c.kind === "creature").map((c) => [c.creature, c]));
    this.tab = "hero";
    this.page = 0;
    this.preview = null;
    this.peek = false; // the glow-up look of a creature that has not opened it yet
    this.trimTo = null; // the look the next frame trims to, after a tap on the switch
    this.notSaved = false;
    this.stills = new StillCache(); // one picture per tile: at most 8 + 7 + 7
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

  // payload: { tab, page } when BACK from the Lantern Book returns here, so the Locker opens as it was left.
  onEnter(game, transition) {
    this.enterBase(game);
    this.progress = loadProgress();
    this.notSaved = false;
    const { tab, page } = transition?.payload ?? {};
    this.setTab(TABS.includes(tab) ? tab : "hero");
    if (Number.isInteger(page) && page >= 0 && page < this.box.pages && page !== this.page) {
      this.page = page;
      this.layout();
    }
    globalThis.window?.addEventListener("keydown", this.onKeyDown); // no window in the node tests
  }

  onExit() {
    globalThis.window?.removeEventListener("keydown", this.onKeyDown);
    this.stills.clear();
    // Everything unlocked has now been seen: the dot on the Home LOCKER button goes away. A creature can be open by its
    // rule before the save lists it, so the open creature tiles count too.
    const p = loadProgress();
    const open = itemsOf("hero", this.roster).filter((id) => isUnlocked(p, "hero", id));
    p.seen = [...new Set([...p.unlocked, ...open.map((id) => itemKey("hero", id))])];
    saveProgress(p);
    this.exitBase();
  }

  layout() {
    const box = buildLockerLayout(this.tab, this.page, itemsOf(this.tab, this.roster));
    this.box = box;
    this.controls = [
      { id: "back", touch: box.back, onPress: (g) => g?.switchScene?.("menu") },
      { id: "book", touch: box.book, onPress: (g) => g?.switchScene?.("book", { back: { scene: "locker", payload: { tab: this.tab, page: this.page } } }) },
      ...box.tabs.map((t) => ({ id: `tab:${t.id}`, touch: t.rect, onPress: () => this.setTab(t.id) })),
      ...box.items.map((it) => ({ id: `item:${it.id}`, touch: it.rect, itemId: it.id, onPress: () => this.pick(it.id) })),
      ...(box.pager ? [
        { id: "prev", touch: box.pager.prev, onPress: () => this.turnPage(-1) },
        { id: "next", touch: box.pager.next, onPress: () => this.turnPage(1) },
      ] : []),
      { id: "glow", touch: box.glow, onPress: () => this.pressGlow() },
      { id: "play", kind: "primary", touch: box.play, onPress: (g) => this.startMatch(g) },
    ];
    this.byId = new Map(this.controls.map((c) => [c.id, c]));
  }

  // A match with the creature in use, also while a locked one is shown: PLAY names it.
  startMatch(game) {
    const p = this.progress;
    game?.switchScene?.("versus", { daily: false, map: p.equipped.map, botRank: p.botRank });
  }

  // A tab opens on the page of the item in use.
  setTab(tab) {
    this.tab = tab;
    this.page = Math.max(0, Math.floor(itemsOf(tab, this.roster).indexOf(worn(this.progress, tab)) / PAGE_SIZE));
    this.preview = null;
    this.peek = false;
    this.layout();
  }

  // The last page leads to the first one, so both arrows always work.
  turnPage(step) {
    this.page = (this.page + step + this.box.pages) % this.box.pages;
    this.preview = null;
    this.peek = false;
    this.layout();
  }

  pick(id) {
    const kind = this.tab;
    this.peek = false;
    if (!isUnlocked(this.progress, kind, id)) {
      this.preview = id; // show how it looks, and what it costs
      return;
    }
    this.preview = null;
    this.progress = saveProgress(equip(this.progress, kind, id));
    this.notSaved = loadProgress().equipped[kind] !== this.progress.equipped[kind];
  }

  // The switch is for the creature in use. Shown when it has glow-up data and no other creature is previewed.
  glowShown() {
    return Boolean(glowUpCard(this.progress.equipped.hero)) && !(this.tab === "hero" && this.preview);
  }

  // The switch shows the creature in use, so it ends the preview of a cap or a colour: one look and one rule at a time.
  pressGlow() {
    const hero = this.progress.equipped.hero;
    this.preview = null;
    if (!glowUpOpen(this.progress, hero)) {
      this.peek = !this.peek; // show how it looks, and its rule
      return;
    }
    this.peek = false;
    const on = !wearsGlowUp(this.progress, hero);
    this.progress = saveProgress(switchGlowUp(this.progress, hero, on));
    this.notSaved = wearsGlowUp(loadProgress(), hero) !== on;
    this.trimTo = on;
  }

  update(dt) {
    this.tickPress(dt);
  }

  look() {
    const e = this.progress.equipped;
    const look = { hero: e.hero, hat: e.hat, palette: e.palette };
    if (this.preview) look[this.tab] = this.preview;
    return heroLookId(look.hero, look.hat, look.palette);
  }

  render(ctx, _alpha, game) {
    const p = this.progress;
    const box = this.box;
    const c = (id) => this.byId.get(id);
    this.px = this.transform.scale * (Number(game?.dpr) || 1);
    this.fresh = 1; // new pictures this frame: one, so a new tab does not stop the game loop
    this.beginScreen(ctx, { stage: LEDGE });

    this.backButton(ctx, c("back"));
    this.iconPill(ctx, c("book"), "LANTERN BOOK", cardGlyph);
    for (const t of box.tabs) this.chip(ctx, c(`tab:${t.id}`), TAB_NAMES[t.id], { selected: this.tab === t.id });
    this.drawStage(ctx);
    for (const it of box.items) this.drawItem(ctx, c(`item:${it.id}`), it.id);
    if (box.pager) {
      for (const [id, dir] of [["prev", -1], ["next", 1]]) this.tile(ctx, c(id), (r) => chevron(ctx, r.x + r.width / 2, r.y + r.height / 2, dir));
      this.kitLabel(ctx, `${this.page + 1} / ${box.pages}`, (box.pager.prev.x + box.pager.next.x + HIT.touch) / 2, box.play.y + HIT.primary / 2, { color: COLORS.muted, align: "center" });
    }
    this.drawGlowSwitch(ctx, c("glow"));
    this.primary(ctx, c("play"), "PLAY", { sub: `AS ${itemName("hero", p.equipped.hero)}` });
    this.endBox(ctx);

    // The glow-up look and its trim moment (DDC 7.9). A previewed creature shows its plain look.
    const trim = this.trimTo ?? undefined;
    this.trimTo = null;
    const glowUp = !(this.tab === "hero" && this.preview) && (this.peek || wearsGlowUp(p, p.equipped.hero));
    this.renderHeroes(game, FIGHTER.rig, [{
      slot: "locker-p1", heroId: this.look(), x: FIGHTER.x, feetY: FIGHTER.feetY, facing: 1, rim: COLORS.text, dim: this.preview || this.peek ? 0.55 : 1, glowUp, trim,
    }]);
  }

  // Left: the light, the name of what stands in it, and its rule when it is not open yet.
  drawStage(ctx) {
    const p = this.progress;
    this.stageLight(ctx, { ...FIGHTER, heroColor: getHeroDef(this.look()).colors.body, tint: getHeroDef(this.look()).colors.tint });
    const line = (text, y, opts) => this.kitLabel(ctx, text, FIGHTER.x, y, { align: "center", ...opts });
    const peekCard = this.peek ? glowUpCard(p.equipped.hero) : null;
    const name = this.preview ? itemName(this.tab, this.preview) : peekCard ? peekCard.title : itemName("hero", p.equipped.hero);
    line(name, LINES.name, { size: TYPE.d2, role: "display" });
    if (this.preview) {
      const card = this.tab === "hero" ? this.cards.get(this.preview) : null;
      const stars = card ? 0 : roadStep({ kind: this.tab, id: this.preview }).stars;
      line(card ? card.rule : `REACH ${stars} STARS`, LINES.rule);
      if (!card || card.target > 1) line(card ? this.countOf(card) : `${p.stars} / ${stars}`, LINES.count, { color: COLORS.muted });
    } else if (peekCard) line(peekCard.rule, LINES.rule);
    else if (this.notSaved) line("NOT SAVED ON THIS PHONE", LINES.rule);
    else line(winsWith(p, p.equipped.hero), LINES.rule, { color: COLORS.muted });
  }

  // A tile: the picture, the name and one state line (ON, NEW, the wins, or the lock with what it needs).
  drawItem(ctx, ctl, id) {
    const p = this.progress;
    const kind = this.tab;
    const unlocked = isUnlocked(p, kind, id);
    const equipped = worn(p, kind) === id;
    const fresh = unlocked && !equipped && !(FREE[kind] ?? []).includes(id) && !(p.seen ?? []).includes(itemKey(kind, id));
    this.kitPress(ctx, ctl, (r, st) => {
      glass(ctx, r);
      panel(ctx, r, { fill: equipped ? COLORS.accentSoft : "transparent", stroke: equipped ? COLORS.accent : this.preview === id ? COLORS.text : COLORS.line, radius: RADII.control, width: equipped ? 2 : 1 });
      this.highlight(ctx, r, st.pressed);
      const cx = r.x + r.width / 2;
      this.drawPicture(ctx, r, id, unlocked);
      if (kind === "palette") this.paintSwatch(ctx, r.x + TILE.swatch, r.y + TILE.swatch, id, equipped);
      this.kitLabel(ctx, itemName(kind, id), cx, r.y + TILE.name, { color: unlocked ? COLORS.text : COLORS.muted, align: "center", kind: "chip", owner: r });
      const state = (segs, color) => this.kitLine(ctx, segs, cx, r.y + TILE.state, { align: "center", color, kind: "chip", owner: r });
      const won = kind === "hero" ? winsWith(p, id) : "";
      if (!unlocked) state([{ glyph: "lock" }, ...this.price(kind, id)], COLORS.muted);
      else if (equipped) state([{ text: "ON" }], COLORS.accent);
      else if (fresh) state([{ text: "NEW" }], COLORS.accent);
      else if (won) state([{ text: won }], COLORS.muted);
    });
  }

  // What a locked item needs: how far a creature's rule is (a rule with one step shows the lock alone), or the stars.
  price(kind, id) {
    if (kind !== "hero") return [{ text: String(roadStep({ kind, id }).stars) }, { glyph: "star" }];
    const card = this.cards.get(id);
    return card.target > 1 ? [{ text: this.countOf(card) }] : [];
  }

  // The picture of a tile, inside its edge. A still of the creature; on CAPS and COLOURS the creature in use with that item on. Until it is made, and without
  // WebGL, a disc in the body colour.
  drawPicture(ctx, r, id, unlocked) {
    const e = this.progress.equipped;
    const hero = this.tab === "hero" ? id : e.hero;
    const look = this.tab === "hero" ? hero : heroLookId(hero, this.tab === "hat" ? id : e.hat, this.tab === "palette" ? id : e.palette);
    const pose = this.tab === "hero" && !unlocked ? "unlit" : "idle";
    const glowUp = pose === "idle" && wearsGlowUp(this.progress, hero);
    const [capX, capUp] = this.tab === "hat" ? getHeroDef(hero).anchors.cap : [];
    const tall = this.tab === "hat" ? TILE.capH : TILE.stillH;
    const unit = tall / STILL_BOX.h; // design px per rig unit
    const cx = r.x + r.width / 2 - (this.tab === "hat" ? capX * Math.cos(YAW) * unit : 0);
    const feetY = r.y + (this.tab === "hat" ? TILE.capY + capUp * unit : TILE.feet);
    const h = Math.round(tall * this.px);
    const w = Math.round((h * STILL_BOX.w) / STILL_BOX.h);
    const still = this.stills.get(`${look}|${pose}|${glowUp}|${h}`, () => (this.fresh-- > 0 ? heroLayer.snapshot(getHeroDef(look), pose, w, h, { glowUp, rim: COLORS.text }) : null));
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(r.x + 1, r.y + 1, r.width - 2, TILE.feet + 3, [RADII.control - 1, RADII.control - 1, 0, 0]);
    ctx.clip();
    if (!unlocked && pose === "idle") ctx.globalAlpha *= LOCKED_ALPHA;
    if (still) ctx.drawImage(still, cx - w / this.px / 2, feetY - tall + STILL_BOX.floor * unit, w / this.px, tall);
    else {
      if (pose === "unlit") ctx.globalAlpha *= LOCKED_ALPHA;
      disc(ctx, r.x + r.width / 2, r.y + TILE.feet - 22, 14, this.tab === "palette" && id !== "default" ? PALETTES[id].body : getHeroDef(hero).colors.body);
    }
    ctx.restore();
  }

  // GLOW-UP with ON or OFF once it is open; before that the lock and the wins so far.
  drawGlowSwitch(ctx, ctl) {
    ctl.disabled = !this.glowShown();
    if (ctl.disabled) return;
    const p = this.progress;
    const hero = p.equipped.hero;
    const open = glowUpOpen(p, hero);
    const on = wearsGlowUp(p, hero);
    this.tile(ctx, ctl, (r) => {
      if (on) panel(ctx, r, { fill: COLORS.accentSoft, stroke: COLORS.accent, radius: RADII.control, width: 2 });
      const cx = r.x + r.width / 2;
      const cy = r.y + r.height / 2;
      this.kitLabel(ctx, "GLOW-UP", cx, cy - 10, { align: "center", kind: "chip", owner: r });
      const segs = open ? [{ text: on ? "ON" : "OFF" }] : [{ glyph: "lock" }, { text: `${this.countOf(glowUpCard(hero))} WINS` }];
      this.kitLine(ctx, segs, cx, cy + 10, { align: "center", color: on ? COLORS.accent : COLORS.muted, kind: "chip", owner: r });
    });
  }

  countOf(card) {
    const { count, target } = cardProgress(this.progress, card);
    return `${count} / ${target}`;
  }

  // "default" is the creature's own body colour.
  paintSwatch(ctx, cx, cy, id, equipped) {
    if (equipped) {
      disc(ctx, cx, cy, 11, PAINT_RING.line);
      disc(ctx, cx, cy, 9, PAINT_RING.gap);
    }
    disc(ctx, cx, cy, 7, id === "default" ? getHeroDef(this.progress.equipped.hero).colors.body : PALETTES[id].body);
  }
}

const winsWith = (p, id) => {
  const n = p.heroWins[id] ?? 0;
  return n ? `${n} ${n === 1 ? "WIN" : "WINS"}` : "";
};

// A small lantern card: the arched window of the Lantern Book.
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

// Also the scroll marks of the Lantern Book.
export function chevron(ctx, cx, cy, dir) {
  ctx.beginPath();
  ctx.moveTo(cx - 4 * dir, cy - 8);
  ctx.lineTo(cx + 4 * dir, cy);
  ctx.lineTo(cx - 4 * dir, cy + 8);
  ctx.strokeStyle = COLORS.text;
  ctx.lineWidth = 2;
  ctx.stroke();
}

export { ROAD };
