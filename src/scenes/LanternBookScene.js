import { equip, isUnlocked, loadProgress, saveProgress } from "../config/progress.js";
import { makeCards } from "../hero/lantern/cards.js";
import { ROSTER } from "../hero/roster.js";
import { DETAIL_CARD_W, GRID_CARD_W, cardRect, cardRig, cardStills, drawCard, isCardLit } from "../ui/lanternCard.js";
import { ScreenBase, label, rect } from "../ui/uiKit.js";
import { CARD_COLORS, COLORS, DESIGN_BOX, HIT, KIN, MOTION, TYPE, withAlpha } from "../theme/tokens.js";
import { heroLookId } from "./versus/versusHeroLayer.js";
import { chevron } from "./LockerScene.js";

// The Lantern Book (DDC 7.10): every card, lit or not, on shelves. CREATURES has one shelf per family (kin) in the order
// of DDC 7.3, MOMENTS one shelf per kind of the other cards. The shelves scroll up and down, each shelf sideways with a
// snap per card. A tap opens the card large; a tap on it turns it; USE puts a lit creature in use. There is no primary
// control here (DDC D-20). Opens from the Locker and from the small cards of the Result screen.

const TOP = 76; // under the top bar
const BOTTOM = DESIGN_BOX.height - 22; // the last tap point, over the gesture bar
const DRAW_TOP = 70; // the shelves are drawn from here to the bottom edge
const COLUMN_X = 40; // the label column is 120 px wide
const CARDS_X = 160;
const VIEW = rect(CARDS_X, TOP, DESIGN_BOX.width - 40 - CARDS_X, BOTTOM - TOP); // where a card takes a tap
const CARD_H = (GRID_CARD_W * 4) / 3;
const PITCH_X = GRID_CARD_W + 12;
const PITCH_Y = 130; // a card and the shelf edge under it
const SHOWN = 7; // whole cards on a shelf at a snap point
const DRAG_PX = 8; // a finger that moves this far scrolls and taps nothing
const SNAP_RATE = 3000 / MOTION.fadeMs; // per second: a shelf is about 95% of the way to its snap point in one fade
const OFF_STAGE_X = -400; // the live creature is made here while its card turns
// A picture is a still from the hero layer. At most this many different ones on the screen at once (the still cache
// keeps 24), and at most one new one a frame, so a new page does not stop the game loop.
const MAX_STILLS = 24;
const NEW_STILLS = 1;

const SHELF_KINDS = Object.freeze([["moment", "MOMENTS"], ["road", "ROAD"], ["daily", "DAILY"], ["secret", "SECRETS"]]);
export const BOOK_TABS = Object.freeze([["creatures", "CREATURES"], ["moments", "MOMENTS"]]);

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const maxScrollX = (count) => Math.max(0, (count - SHOWN) * PITCH_X);
const maxScrollY = (shelves) => Math.max(0, shelves * PITCH_Y - (PITCH_Y - CARD_H) - (BOTTOM - TOP));

function overlap(a, b) {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  const w = Math.min(a.x + a.width, b.x + b.width) - x;
  const h = Math.min(a.y + a.height, b.y + b.height) - y;
  return w > 0 && h > 0 ? rect(x, y, w, h) : null;
}

// counts: the number of cards on each shelf. A card that shows takes a tap only on the part in the view, and only when
// that part is 48 px or more each way (`hit` is null then).
export function buildBookLayout(counts = [], scrollY = 0, scrollX = []) {
  const detail = cardRect((DESIGN_BOX.width - DETAIL_CARD_W) / 2, (DESIGN_BOX.height - (DETAIL_CARD_W * 4) / 3) / 2, DETAIL_CARD_W);
  return {
    back: rect(48, 16, 96, 48),
    title: { x: CARDS_X, y: 40 }, // after BACK, in line with the cards; centred it would touch the tabs
    tabs: BOOK_TABS.map(([id], i) => ({ id, rect: rect(603 + i * 128, 16, 120, 48) })),
    view: VIEW,
    shelves: counts.map((count, i) => {
      const y = TOP + i * PITCH_Y - scrollY;
      const sx = scrollX[i] ?? 0;
      const cards = [];
      if (y < DESIGN_BOX.height && y + CARD_H > DRAW_TOP) {
        for (let j = Math.max(0, Math.floor((sx - GRID_CARD_W) / PITCH_X) + 1); j < count; j += 1) {
          const r = cardRect(CARDS_X + j * PITCH_X - sx, y, GRID_CARD_W);
          if (r.x >= VIEW.x + VIEW.width) break;
          const seen = overlap(r, VIEW);
          cards.push({ index: j, rect: r, hit: seen && seen.width >= HIT.min && seen.height >= HIT.min ? seen : null });
        }
      }
      return { y, cards, left: sx > 0, right: sx < maxScrollX(count) };
    }),
    detail,
    use: rect(detail.x + detail.width + 24, detail.y + detail.height - 48, 140, 48),
  };
}

export class LanternBookScene extends ScreenBase {
  constructor(roster = ROSTER) {
    super();
    // A creature without a def cannot be drawn: its cards are left out.
    const cards = makeCards(roster).filter((c) => c.ready);
    const kinOf = new Map(roster.map((c) => [c.id, c.kin]));
    this.cards = cards;
    this.shelfLists = {
      creatures: Object.keys(KIN)
        .map((kin) => ({ name: kin.toUpperCase(), kin, cards: cards.filter((c) => c.kind === "creature" && kinOf.get(c.creature) === kin) }))
        .filter((s) => s.cards.length),
      moments: SHELF_KINDS.map(([kind, name]) => ({ name, kin: null, cards: cards.filter((c) => c.kind === kind) })).filter((s) => s.cards.length),
    };
  }

  // payload: { card: id, back: { scene, payload } }. With a card the book opens at it, with the card open.
  onEnter(game, transition) {
    this.enterBase(game);
    const payload = transition?.payload ?? {};
    this.back = payload.back ?? { scene: "menu" };
    this.progress = loadProgress();
    this.notSaved = false;
    this.t = 0;
    this.drag = null;
    this.made = new Set(); // the pictures drawn so far, the last used at the end, as the still cache keeps them
    const card = this.cards.find((c) => c.id === payload.card);
    this.setTab(card && card.kind !== "creature" ? "moments" : "creatures");
    if (card) {
      this.showCard(card);
      this.openCard(card);
    }
  }

  onExit() {
    cardStills.clear();
    this.exitBase();
  }

  get shelves() {
    return this.shelfLists[this.tab];
  }

  setTab(tab) {
    this.tab = tab;
    this.scrollY = 0;
    this.scrollX = this.shelves.map(() => 0);
    this.snapX = this.shelves.map(() => 0);
    this.opened = null;
    this.layout();
  }

  layout() {
    const box = buildBookLayout(this.shelves.map((s) => s.cards.length), this.scrollY, this.scrollX);
    this.box = box;
    this.controls = [
      { id: "back", rect: box.back, onPress: (g) => this.goBack(g) },
      ...box.tabs.map((t) => ({ id: `tab:${t.id}`, rect: t.rect, disabled: Boolean(this.opened), onPress: () => this.setTab(t.id) })),
    ];
    if (this.opened) {
      this.controls.push(
        ...(this.usable() ? [{ id: "use", rect: box.use, onPress: () => this.use() }] : []),
        { id: "open", rect: box.detail, onPress: () => this.turnCard() },
        { id: "close", rect: rect(0, 0, DESIGN_BOX.width, DESIGN_BOX.height), onPress: () => this.closeCard() }, // any other point
      );
      return;
    }
    box.shelves.forEach((s, i) => {
      for (const c of s.cards) {
        const card = this.shelves[i].cards[c.index];
        if (c.hit) this.controls.push({ id: `card:${card.id}`, rect: c.hit, onPress: () => this.openCard(card) });
      }
    });
  }

  // BACK closes an open card first, then goes where the book came from.
  goBack(game) {
    if (this.opened) this.closeCard();
    else game?.switchScene?.(this.back.scene, this.back.payload);
  }

  // Scrolls so the shelf of `card` is at the top and the card is on the screen.
  showCard(card) {
    const i = this.shelves.findIndex((s) => s.cards.includes(card));
    const j = this.shelves[i].cards.indexOf(card);
    this.scrollY = Math.min(i * PITCH_Y, maxScrollY(this.shelves.length));
    this.scrollX[i] = this.snapX[i] = Math.min(Math.max(0, j - (SHOWN - 1) / 2) * PITCH_X, maxScrollX(this.shelves[i].cards.length));
    this.layout();
  }

  // The card opens on its front and turns to its detail side in MOTION.revealMs (with reduceFlashing at once).
  openCard(card) {
    this.opened = { card, turn: 0, to: 1 };
    this.notSaved = false;
    this.layout();
  }

  turnCard() {
    this.opened.to = 1 - this.opened.to;
  }

  closeCard() {
    this.opened = null;
    this.layout();
  }

  usable() {
    const card = this.opened?.card;
    return Boolean(card && card.kind === "creature" && isUnlocked(this.progress, "hero", card.creature));
  }

  use() {
    const id = this.opened.card.creature;
    this.progress = saveProgress(equip(this.progress, "hero", id));
    this.notSaved = loadProgress().equipped.hero !== id;
  }

  // Scrolling --------------------------------------------------------------
  handlePointerDown(pointer) {
    const p = this.toDesign(pointer);
    const i = this.opened || p.y < TOP || p.y > BOTTOM ? -1 : Math.floor((p.y - TOP + this.scrollY) / PITCH_Y);
    const shelf = i >= 0 && i < this.shelves.length ? i : null;
    // A drag that starts on the top bar or the gesture bar scrolls nothing: it only cancels the press.
    const outside = p.y < TOP || p.y > BOTTOM;
    this.drag = { id: pointer.id, x: p.x, y: p.y, axis: null, outside, shelf, sx: shelf === null ? 0 : this.scrollX[shelf], sy: this.scrollY };
    return super.handlePointerDown(pointer);
  }

  handlePointerMove(pointer) {
    const d = this.drag;
    if (!d || d.id !== pointer.id || this.opened) return true;
    const p = this.toDesign(pointer);
    const dx = p.x - d.x;
    const dy = p.y - d.y;
    if (!d.axis && Math.hypot(dx, dy) >= DRAG_PX) {
      d.axis = d.outside ? "none" : Math.abs(dx) > Math.abs(dy) && d.shelf !== null ? "x" : "y";
      this.pressed.delete(pointer.id);
    }
    if (d.axis === "x") this.scrollX[d.shelf] = clamp(d.sx - dx, 0, maxScrollX(this.shelves[d.shelf].cards.length));
    if (d.axis === "y") this.scrollY = clamp(d.sy - dy, 0, maxScrollY(this.shelves.length));
    if (d.axis === "x" || d.axis === "y") this.layout();
    return true;
  }

  handlePointerUp(pointer, game) {
    const d = this.drag?.id === pointer.id ? this.drag : null;
    if (d) this.drag = null;
    if (d?.axis === "x") this.snapX[d.shelf] = clamp(Math.round(this.scrollX[d.shelf] / PITCH_X) * PITCH_X, 0, maxScrollX(this.shelves[d.shelf].cards.length));
    if (d?.axis) return true;
    return super.handlePointerUp(pointer, game);
  }

  handlePointerCancel(pointer) {
    if (this.drag?.id === pointer.id) this.drag = null;
    return super.handlePointerCancel(pointer);
  }

  update(dt) {
    const s = Math.max(0, Number(dt) || 0);
    this.tickPress(s);
    this.t += s;
    const o = this.opened;
    if (o && this.reduceFlashing) o.turn = o.to; // no turn: the side changes at once, as on the Result
    else if (o) o.turn = clamp(o.turn + Math.sign(o.to - o.turn) * ((s * 1000) / MOTION.revealMs), Math.min(o.turn, o.to), Math.max(o.turn, o.to));
    let moved = false;
    this.scrollX.forEach((x, i) => {
      if (x === this.snapX[i] || this.drag?.shelf === i) return;
      const k = Math.min(1, s * SNAP_RATE);
      this.scrollX[i] = Math.abs(this.snapX[i] - x) < 0.5 ? this.snapX[i] : x + (this.snapX[i] - x) * k;
      moved = true;
    });
    if (moved) this.layout();
  }

  // Pictures ---------------------------------------------------------------
  // True when this card gets its picture this frame. Every other card draws its glass empty for now (see MAX_STILLS).
  picture(card, width, lit) {
    const key = `${card.creature ?? this.look} ${card.prop} ${lit} ${Math.round(width * this.px)}`;
    if (this.frameKeys.has(key)) return true;
    if (this.frameKeys.size >= MAX_STILLS) return false;
    if (!this.made.has(key)) {
      if (this.fresh <= 0) return false;
      this.fresh -= 1;
    }
    this.made.delete(key);
    this.made.add(key);
    if (this.made.size > MAX_STILLS) this.made.delete(this.made.values().next().value);
    this.frameKeys.add(key);
    return true;
  }

  // A card with no picture yet is drawn as a card whose creature has no def: the same card with its glass empty.
  drawOne(ctx, card, r, opts = {}) {
    const lit = isCardLit(this.progress, card);
    const pictured = !opts.live && this.picture(card, r.width, lit);
    if (pictured) this.quads += 1;
    drawCard(ctx, pictured || opts.live ? card : { ...card, ready: false }, this.progress, r, { px: this.px, lit, nowMs: this.t * 1000, reduceFlashing: this.reduceFlashing, ...opts });
  }

  // Drawing ----------------------------------------------------------------
  render(ctx, _alpha, game) {
    const p = this.progress;
    const box = this.box;
    const c = (id) => this.controls.find((x) => x.id === id);
    const e = p.equipped;
    this.px = this.transform.scale * (Number(game?.dpr) || 1);
    this.look = heroLookId(e.hero, e.hat, e.palette);
    this.frameKeys = new Set();
    this.fresh = NEW_STILLS;
    this.quads = 0; // pictures drawn this frame: one per card that shows one (the draw readout)
    const o = this.opened;
    const rig = o && o.turn === 1 ? cardRig(ctx, o.card, p, box.detail) : null; // the live creature takes the place of the still
    if (o && !rig) this.picture(o.card, box.detail.width, isCardLit(p, o.card)); // the open card is first in line for a picture
    this.beginBox(ctx);

    // An open card covers the title and the tabs (which take no tap then): they are not drawn under it.
    if (!o) {
      const lit = this.cards.filter((card) => isCardLit(p, card)).length;
      label(ctx, `LANTERN BOOK ${lit} / ${this.cards.length}`, box.title.x, box.title.y, { size: TYPE.d2, display: true });
      for (const t of box.tabs) {
        const ctl = c(`tab:${t.id}`);
        ctl.highlight = this.tab === t.id;
        this.button(ctx, ctl, BOOK_TABS.find(([id]) => id === t.id)[1]);
      }
    }
    this.button(ctx, c("back"), "BACK");
    this.drawShelves(ctx);

    if (o) {
      ctx.fillStyle = withAlpha(COLORS.bg, 0.88);
      ctx.fillRect(0, 0, DESIGN_BOX.width, DESIGN_BOX.height);
      this.button(ctx, c("back"), "BACK");
      this.drawOne(ctx, o.card, box.detail, { turn: o.turn, open: true, live: Boolean(rig) });
      const use = c("use");
      if (use) {
        const on = e.hero === o.card.creature;
        use.highlight = on;
        this.button(ctx, use, on ? "ON" : "USE");
        if (this.notSaved) label(ctx, "NOT SAVED ON THIS PHONE", use.rect.x, use.rect.y - 16, { size: TYPE.min });
      }
    }
    this.endBox(ctx);

    // One live rig at most: the open creature card. It is made off the stage while the card turns to its detail side.
    const live = rig ?? (o && o.to === 1 ? cardRig(ctx, o.card, p, box.detail) : null); // null for a card that is not a lit creature
    this.renderHeroes(game, live?.rig ?? 1, live ? [{ slot: "book-card", heroId: live.heroId, x: rig ? live.x : OFF_STAGE_X, feetY: live.feetY, facing: 1, win: Boolean(rig) }] : []);
  }

  drawShelves(ctx) {
    const { box } = this;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, DRAW_TOP, DESIGN_BOX.width, DESIGN_BOX.height - DRAW_TOP);
    ctx.clip();
    box.shelves.forEach((s, i) => {
      if (!s.cards.length) return;
      const shelf = this.shelves[i];
      const tint = shelf.kin ? KIN[shelf.kin] : CARD_COLORS.frame;
      const lit = shelf.cards.filter((card) => isCardLit(this.progress, card)).length;
      if (shelf.kin) shelfSign(ctx, shelf.kin, COLUMN_X + 10, s.y + 16, tint);
      label(ctx, shelf.name, COLUMN_X, s.y + (shelf.kin ? 44 : 16), { size: TYPE.t2 });
      label(ctx, `${lit} / ${shelf.cards.length}`, COLUMN_X, s.y + (shelf.kin ? 62 : 34), { size: TYPE.min, color: COLORS.muted });
      ctx.fillStyle = withAlpha(tint, 0.3); // the shelf edge
      ctx.fillRect(COLUMN_X, s.y + CARD_H + 5, VIEW.x + VIEW.width - COLUMN_X, 2);
      if (s.left) chevron(ctx, CARDS_X - 10, s.y + CARD_H / 2, -1);
      if (s.right) chevron(ctx, VIEW.x + VIEW.width + 7, s.y + CARD_H / 2, 1);

      ctx.save();
      ctx.beginPath();
      ctx.rect(CARDS_X, DRAW_TOP, VIEW.width, DESIGN_BOX.height - DRAW_TOP);
      ctx.clip();
      for (const it of s.cards) {
        const card = shelf.cards[it.index];
        const ctl = this.controls.find((x) => x.id === `card:${card.id}`);
        if (ctl) this.withPress(ctx, { id: ctl.id, rect: it.rect }, () => this.drawOne(ctx, card, it.rect));
        else this.drawOne(ctx, card, it.rect);
      }
      ctx.restore();
    });
    ctx.restore();
  }
}

// The sign of a family on its shelf edge (DDC 7.3), in its tint, about 16 px. Never on a card.
function shelfSign(ctx, kin, x, y, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  ctx.beginPath();
  const dot = (cx, cy, r) => {
    ctx.moveTo(cx + r, cy);
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
  };
  if (kin === "wick") { // a wick with its flame
    ctx.moveTo(0, 8);
    ctx.lineTo(0, 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.quadraticCurveTo(5, -1, 0, 1);
    ctx.quadraticCurveTo(-5, -1, 0, -8);
    ctx.fill();
  } else if (kin === "filament") { // a coil
    for (let i = 0; i < 3; i += 1) {
      ctx.moveTo(-2 + i * 5, 0);
      ctx.ellipse(-5 + i * 5, 0, 3, 7, 0, 0, Math.PI * 2);
    }
    ctx.stroke();
  } else if (kin === "oil") { // a drop
    ctx.moveTo(0, -8);
    ctx.quadraticCurveTo(7, 2, 0, 8);
    ctx.quadraticCurveTo(-7, 2, 0, -8);
    ctx.fill();
  } else if (kin === "strike") { // a spark
    for (const [a, l] of [[0, 8], [Math.PI / 2, 8], [Math.PI / 4, 5], [-Math.PI / 4, 5]]) {
      ctx.moveTo(-Math.cos(a) * l, -Math.sin(a) * l);
      ctx.lineTo(Math.cos(a) * l, Math.sin(a) * l);
    }
    ctx.stroke();
  } else if (kin === "moss") { // a sprig
    ctx.moveTo(0, 8);
    ctx.quadraticCurveTo(-1, 0, 2, -8);
    ctx.moveTo(-0.5, 2);
    ctx.quadraticCurveTo(-7, 1, -6, -4);
    ctx.moveTo(0.5, -2);
    ctx.quadraticCurveTo(7, -3, 6, -7);
    ctx.stroke();
  } else if (kin === "glowbug") { // a dot trail
    dot(-6, 5, 1.2);
    dot(-1, 1, 1.8);
    dot(5, -4, 2.8);
    ctx.fill();
  } else if (kin === "spore") { // three dots
    dot(0, -5, 2.4);
    dot(-5, 4, 2.4);
    dot(5, 4, 2.4);
    ctx.fill();
  } else if (kin === "paper") { // a fold
    ctx.moveTo(-8, 6);
    ctx.lineTo(-3, -6);
    ctx.lineTo(1, 6);
    ctx.lineTo(5, -6);
    ctx.lineTo(8, 2);
    ctx.stroke();
  } else if (kin === "prism") { // a cut gem
    ctx.moveTo(-8, -3);
    ctx.lineTo(-4, -7);
    ctx.lineTo(4, -7);
    ctx.lineTo(8, -3);
    ctx.lineTo(0, 8);
    ctx.closePath();
    ctx.moveTo(-8, -3);
    ctx.lineTo(8, -3);
    ctx.stroke();
  }
  ctx.restore();
}
