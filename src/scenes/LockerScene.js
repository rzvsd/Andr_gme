import { FREE, ROAD, equip, isUnlocked, itemKey, loadProgress, roadStep, saveProgress, switchGlowUp } from "../config/progress.js";
import { HATS, PALETTES } from "../hero/cosmetics.js";
import { cardProgress, makeCards } from "../hero/lantern/cards.js";
import { glowUpCard, glowUpOpen, wearGlowUp, wearsGlowUp } from "../hero/lantern/glowups.js";
import { ROSTER } from "../hero/roster.js";
import { getHeroDef, heroLayer, heroLookId } from "./versus/versusHeroLayer.js";
import { ScreenBase, label, lockGlyph, panel, rect, star } from "../ui/uiKit.js";
import { itemName } from "../ui/itemNames.js";
import { COLORS, textFont, trackingPx, withAlpha } from "../theme/tokens.js";

// Locker: pick a creature, a cap and a colour (DDC 8.3). A locked creature shows its own earn rule, a locked cap or
// colour the stars it needs on the Star Road. Nothing here is sold. The GLOW-UP switch (DDC 7.9) puts the creature in
// use in its glow-up look after 10 wins with it; before that a tap shows the look and its rule.

const FIGHTER = { x: 176, feetY: 300, rig: 170 };
const TABS = Object.freeze(["hero", "hat", "palette"]);
const TAB_NAMES = Object.freeze({ hero: "HEROES", hat: "CAPS", palette: "COLOURS" });
const COLS = 4;
const PAGE_SIZE = COLS * 3;

// The ring around the colour in use. The paints are as bright as the accent (about 1 : 1), so a dark gap sits between
// them: it keeps 3 : 1 or more to every paint and to the accent line (DDC 6.8).
export const PAINT_RING = Object.freeze({ gap: COLORS.bg, line: COLORS.accent });

// A creature without a def cannot be drawn or worn yet, so it is not listed.
export function itemsOf(kind, roster = ROSTER) {
  if (kind === "hero") return roster.filter((c) => c.ready).map((c) => c.id);
  if (kind === "hat") return ["default", ...Object.keys(HATS)];
  return ["default", ...Object.keys(PALETTES)];
}

// One page of a tab. `pager` is null when the tab fits on one page.
export function buildLockerLayout(kind, page = 0, items = itemsOf(kind)) {
  const w = 112;
  const h = 64;
  const gap = 8;
  const x0 = 372;
  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  return {
    pages,
    back: rect(48, 16, 96, 48),
    done: rect(683, 331, 160, 56),
    tabs: TABS.map((t, i) => ({ id: t, rect: rect(372 + i * 162, 16, 154, 48) })),
    items: items.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
      .map((id, i) => ({ id, rect: rect(x0 + (i % COLS) * (w + gap), 84 + Math.floor(i / COLS) * (h + gap), w, h) })),
    pager: pages > 1 ? { prev: rect(x0, 335, 48, 48), next: rect(x0 + 104, 335, 48, 48) } : null,
    glow: rect(x0 + 160, 335, 143, 48), // between the pager and DONE, 8 px from each
    book: rect(204, 16, 160, 48), // the Lantern Book, beside the HEROES tab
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
  }

  onExit() {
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
      { id: "back", rect: box.back, onPress: (g) => g?.switchScene?.("menu") },
      { id: "done", rect: box.done, kind: "primary", onPress: (g) => g?.switchScene?.("menu") },
      ...box.tabs.map((t) => ({ id: `tab:${t.id}`, rect: t.rect, onPress: () => this.setTab(t.id) })),
      ...box.items.map((it) => ({ id: `item:${it.id}`, rect: it.rect, itemId: it.id, onPress: () => this.pick(it.id) })),
      { id: "glow", rect: box.glow, onPress: () => this.pressGlow() },
      { id: "book", rect: box.book, onPress: (g) => g?.switchScene?.("book", { back: { scene: "locker", payload: { tab: this.tab, page: this.page } } }) },
      ...(box.pager ? [
        { id: "prev", rect: box.pager.prev, onPress: () => this.turnPage(-1) },
        { id: "next", rect: box.pager.next, onPress: () => this.turnPage(1) },
      ] : []),
    ];
  }

  // A tab opens on the page of the item in use.
  setTab(tab) {
    this.tab = tab;
    this.page = Math.max(0, Math.floor(itemsOf(tab, this.roster).indexOf(this.progress.equipped[tab]) / PAGE_SIZE));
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
    const c = (id) => this.controls.find((x) => x.id === id);
    this.beginBox(ctx);

    this.button(ctx, c("back"), "BACK");
    this.button(ctx, c("book"), "LANTERN BOOK");
    for (const t of box.tabs) {
      const ctl = c(`tab:${t.id}`);
      ctl.highlight = this.tab === t.id;
      this.button(ctx, ctl, TAB_NAMES[t.id]);
    }

    const peekCard = this.peek ? glowUpCard(p.equipped.hero) : null;
    this.spotlight(ctx, FIGHTER.x, FIGHTER.feetY, FIGHTER.rig, this.preview || peekCard ? COLORS.dim : COLORS.structure);
    const lookName = this.preview ? itemName(this.tab, this.preview) : peekCard ? peekCard.title : itemName("hero", p.equipped.hero);
    label(ctx, lookName, FIGHTER.x, FIGHTER.feetY + 16, { size: 16, display: true, align: "center" });
    if (peekCard) {
      label(ctx, `LIGHT IT UP: ${peekCard.rule}`, FIGHTER.x, FIGHTER.feetY + 40, { size: 11, color: COLORS.muted, align: "center" });
    } else if (this.notSaved && !this.preview) {
      label(ctx, "NOT SAVED ON THIS PHONE", FIGHTER.x, FIGHTER.feetY + 40, { size: 11, color: COLORS.text, align: "center" });
    }
    if (this.preview) {
      const card = this.tab === "hero" ? this.cards.get(this.preview) : null;
      const rule = card ? `LIGHT IT UP: ${card.rule}` : `UNLOCKS AT ${roadStep({ kind: this.tab, id: this.preview }).stars} STARS · YOU HAVE ${p.stars}`;
      label(ctx, rule, FIGHTER.x, FIGHTER.feetY + 40, { size: 11, color: COLORS.muted, align: "center" });
      if (card?.target > 1) label(ctx, this.countOf(card), FIGHTER.x, FIGHTER.feetY + 60, { size: 11, color: COLORS.text, align: "center" });
    }

    for (const it of box.items) {
      const ctl = c(`item:${it.id}`);
      const kind = this.tab;
      const unlocked = isUnlocked(p, kind, it.id);
      const equipped = p.equipped[kind] === it.id;
      const fresh = unlocked && !(FREE[kind] ?? []).includes(it.id) && !(p.seen ?? []).includes(itemKey(kind, it.id));
      this.withPress(ctx, ctl, () => {
        const r = it.rect;
        panel(ctx, r, {
          fill: equipped ? withAlpha(COLORS.accent, 0.12) : this.preview === it.id ? COLORS.surface2 : COLORS.surface,
          stroke: equipped ? COLORS.accent : this.preview === it.id ? COLORS.structure : COLORS.line,
          width: equipped ? 2 : 1,
          radius: 12,
        });
        const cx = r.x + r.width / 2;
        const name = { size: 11, color: unlocked ? COLORS.text : COLORS.muted };
        const state = { size: 11, color: COLORS.accent, align: "center" };
        if (kind === "palette") {
          this.paintSwatch(ctx, r.x + 28, r.y + 23, it.id, equipped);
          label(ctx, itemName(kind, it.id), cx, r.y + 51, { ...name, align: "center" });
          if (!unlocked) this.starPrice(ctx, r.x + 74, r.y + 23, it);
          else if (equipped || fresh) label(ctx, equipped ? "ON" : "NEW", r.x + 74, r.y + 23, state);
          return;
        }
        if (kind === "hero") {
          disc(ctx, r.x + 18, r.y + 22, 7, unlocked ? getHeroDef(it.id).colors.tint : withAlpha(getHeroDef(it.id).colors.tint, 0.3));
          label(ctx, itemName(kind, it.id), r.x + 32, r.y + 23, name);
          if (!unlocked) this.creatureLock(ctx, cx, r.y + 45, this.cards.get(it.id));
          else if (fresh && !equipped) label(ctx, "NEW", cx, r.y + 45, state);
          else {
            const wins = p.heroWins[it.id] ?? 0;
            const text = `${wins} ${wins === 1 ? "WIN" : "WINS"}`;
            label(ctx, equipped ? `ON · ${text}` : text, cx, r.y + 45, equipped ? state : { ...state, color: COLORS.muted });
          }
          return;
        }
        label(ctx, itemName(kind, it.id), cx, r.y + 23, { ...name, align: "center" });
        if (!unlocked) this.starPrice(ctx, cx, r.y + 45, it);
        else if (equipped || fresh) label(ctx, equipped ? "ON" : "NEW", cx, r.y + 45, state);
      });
    }
    if (box.pager) {
      for (const [id, dir] of [["prev", -1], ["next", 1]]) this.roundIcon(ctx, c(id), (x, y) => chevron(ctx, x, y, dir));
      label(ctx, `${this.page + 1} / ${box.pages}`, (box.pager.prev.x + box.pager.next.x + 48) / 2, 360, { size: 12, color: COLORS.muted, align: "center" });
    }

    this.drawGlowSwitch(ctx, c("glow"));
    this.button(ctx, c("done"), "DONE", "", "primary");
    this.endBox(ctx);
    const heroId = this.look();
    this.dressHero(heroId);
    this.renderHeroes(game, FIGHTER.rig, [{ slot: "locker-p1", heroId, x: FIGHTER.x, feetY: FIGHTER.feetY, facing: 1, dim: this.preview || this.peek ? 0.55 : 1 }]);
  }

  // GLOW-UP with ON or OFF once it is open; before that the lock and the wins so far.
  drawGlowSwitch(ctx, ctl) {
    ctl.disabled = !this.glowShown();
    if (ctl.disabled) return;
    const p = this.progress;
    const hero = p.equipped.hero;
    const open = glowUpOpen(p, hero);
    const on = wearsGlowUp(p, hero);
    ctl.highlight = on;
    ctl.subColor = on ? COLORS.accent : COLORS.muted;
    // a locked switch keeps the second row empty for the lock line (the sub text sits at y + 34)
    this.button(ctx, ctl, "GLOW-UP", open ? (on ? "ON" : "OFF") : " ");
    if (!open) this.withPress(ctx, ctl, () => lockLine(ctx, ctl.rect.x + ctl.rect.width / 2, ctl.rect.y + 34, this.countOf(glowUpCard(hero))));
  }

  // The hero layer draws the look id; the glow-up and its trim moment go on the layer's actor here, before it draws.
  // A rig that fails to build leaves the fighter out, as the layer's own draw does.
  dressHero(heroId) {
    const trimTo = this.trimTo;
    this.trimTo = null;
    if (!heroLayer.isAvailable()) return;
    try {
      const actor = heroLayer.getActor("locker-p1", heroId);
      if (trimTo !== null) actor.motion.trim(trimTo);
      const other = this.tab === "hero" && this.preview; // a previewed creature shows its plain look
      wearGlowUp(actor, !other && (this.peek || wearsGlowUp(this.progress, this.progress.equipped.hero)));
    } catch (err) {
      console.warn("Locker: the glow-up look was not put on", err);
    }
  }

  countOf(card) {
    const { count, target } = cardProgress(this.progress, card);
    return `${count} / ${target}`;
  }

  // The lock line of a creature tile: how far its earn rule is. A rule with one step shows the lock alone.
  creatureLock(ctx, cx, cy, card) {
    if (card.target > 1) lockLine(ctx, cx, cy, this.countOf(card));
    else lockGlyph(ctx, cx, cy + 1, COLORS.dim);
  }

  // The lock line of a cap or a colour: the stars it needs.
  starPrice(ctx, cx, cy, it) {
    lockLine(ctx, cx, cy, String(roadStep({ kind: this.tab, id: it.id }).stars), true);
  }

  // "default" is the creature's own body colour.
  paintSwatch(ctx, cx, cy, id, equipped) {
    if (equipped) {
      disc(ctx, cx, cy, 17, PAINT_RING.line);
      disc(ctx, cx, cy, 15, PAINT_RING.gap);
    }
    disc(ctx, cx, cy, 12, id === "default" ? getHeroDef(this.progress.equipped.hero).colors.body : PALETTES[id].body);
  }
}

// Lock, text and an optional star, centred on cx as one group with the same gap between the parts.
function lockLine(ctx, cx, cy, text, withStar = false) {
  const icon = 10; // width of the lock and of the star
  const gap = 6;
  const tracking = trackingPx(11);
  ctx.font = textFont(11, 600);
  ctx.letterSpacing = `${tracking}px`;
  const w = ctx.measureText(text).width - tracking; // the space after the last letter is empty
  const x = cx - (icon + gap + w + (withStar ? gap + icon : 0)) / 2;
  lockGlyph(ctx, x + icon / 2, cy + 1, COLORS.dim);
  label(ctx, text, x + icon + gap, cy, { size: 11, color: COLORS.muted });
  if (withStar) star(ctx, x + icon + gap + w + gap + icon / 2, cy, icon / 2, COLORS.muted);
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
