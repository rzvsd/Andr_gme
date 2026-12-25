import { seeLeaves } from "../config/marks.js";
import { equip, isUnlocked, loadProgress, saveProgress } from "../config/progress.js";
import { SECTIONS, tabsOf } from "../core/nav.js";
import { makeCards } from "../hero/lantern/cards.js";
import { ROSTER } from "../hero/roster.js";
import { crown, paintBook, shelfBay } from "../ui/bookWorld.js";
import { DETAIL_CARD_W, GRID_CARD_W, SHELF_LOOK, cardPath, cardRect, cardRig, cardStills, drawCard, isCardLit, menuStills, stillKey } from "../ui/lanternCard.js";
import { put } from "../ui/sprites.js";
import { RECORD_HEROES, buildRecordsLayout, drawRecords, heroPicture, recordsOf, trophy } from "../ui/recordsPage.js";
import { CATCH_PX, DRAG_PX, glideAt, pulled, runOn, speedOf, track } from "../ui/softScroll.js";
import { TileMarks } from "../ui/tileMarks.js";
import { ScreenBase, panel, rect, registerPlace, registerRehearsal, registerWarm, star } from "../ui/uiKit.js";
import { BOOK_LOOK, CARD_COLORS, COLORS, DESIGN_BOX, EASE, GRID, HIT, LOBBY, MOTION, TINTS, TROPHY, TYPE } from "../theme/tokens.js";
import { chevron } from "./WorkshopScene.js";

// The Star Book (DDC 7.10, where it is the Lantern Book): every card, won or not, in a bookcase (ui/bookWorld.js). HEROES has
// one shelf per family (kin), its heroes first and then the same heroes at night; TROPHIES one per kind of the other cards.
// The shelves scroll up and down, each one sideways with a snap per card (ui/softScroll.js). A tap opens the card large; a tap on it turns it; USE
// puts a lit creature in use. The third tab, RECORDS, shows what the player has done (ui/recordsPage.js). There is no
// primary control here (DDC D-20). Opens from the lobby, the hero hall and the small cards of the Result screen.

const TOP = 88; // under the top bar
const BOTTOM = DESIGN_BOX.height - 22; // the last tap point, over the gesture bar
const DRAW_TOP = 83; // the shelves are drawn from here, the foot of the board under the bar, to the bottom edge
const COLUMN_X = GRID.left;
const SHOWN = 6; // whole cards on a shelf at a snap point
const GAP_X = 11; // between two cards
const PITCH_X = GRID_CARD_W + GAP_X;
const CARDS_X = GRID.right - SHOWN * PITCH_X + GAP_X; // the last one ends where the main key of a page does
const LABEL_W = CARDS_X - COLUMN_X; // the label column, the same on both tabs
const VIEW = rect(CARDS_X, TOP, GRID.right - CARDS_X, BOTTOM - TOP); // where a card takes a tap
const CARD_H = (GRID_CARD_W * 4) / 3;
const PITCH_Y = 152; // a card and the board it stands on
const PAGE = "page"; // the shelves together, which scroll up and down; a number is one shelf, which scrolls sideways
const LEAP = 5; // cards: a tap on the arrow of a shelf
const OFF_STAGE_X = -400; // the live creature is made here while its card turns
// A picture is a still from the hero layer. At most this many different ones on the screen at once (the still cache
// keeps 24), and at most one new one a frame, so a new page does not stop the game loop.
const MAX_STILLS = 24;
const NEW_STILLS = 1;

const FAMILIES = Object.freeze([["rocky", TINTS.dot], ["shiny", TINTS.nova]]);
const SHELF_KINDS = Object.freeze([["moment", "MATCHES"], ["road", "ROAD"], ["daily", "DAILY"], ["secret", "SECRETS"]]);
const RECORDS = "records"; // the tab without cards
const BOOK = SECTIONS.find((s) => s.id === "book").word;
const RING = 4; // the ring of the keyboard round a card (kitPress)
const DOT_AT = GRID_CARD_W * 0.86; // the mint dot of a new card, on the shoulder of its arch: from its left edge
const DOT_DOWN = GRID_CARD_W * 0.14;
const ARROW_OUT = 11; // the arrows of a shelf stand this far beside its cards, level with its counts: the name of the shelf is wider
const SOFT_IN = 14; // a card that slides off its shelf goes soft over the gap beside the shelf, and over this much of the shelf at most
const SIGN = Object.freeze({ y: 28, tall: 34, nameY: 62, countY: 82, nightY: 101, wide: LABEL_W - 8 }); // the names of a shelf, from its top
const NEWS_X = COLUMN_X + LABEL_W - 26; // the arrow to a new card on a shelf over or under the screen, beside the names of the shelves
const NEWS_IN = Object.freeze({ over: 14, under: 20 }); // from the edges of the view: clear of the boards
const HINT_DOWN = 18; // the dot under the arrow of a shelf, when a new card lies on that side
const CLOSE_AREA = rect(-DESIGN_BOX.width, -DESIGN_BOX.height, DESIGN_BOX.width * 3, DESIGN_BOX.height * 3); // a tap beside the open card
const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

const cardKey = (card) => `card:${card.id}`;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const maxScrollX = (count) => Math.max(0, (count - SHOWN) * PITCH_X);
const maxScrollY = (rows) => Math.max(0, rows * PITCH_Y - (PITCH_Y - CARD_H) - (BOTTOM - TOP));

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
    view: VIEW,
    shelves: counts.map((count, i) => {
      const y = TOP + i * PITCH_Y - scrollY;
      const sx = scrollX[i] ?? 0;
      const cards = [];
      if (y < DESIGN_BOX.height && y + CARD_H > DRAW_TOP) {
        for (let j = Math.max(0, Math.floor(sx / PITCH_X)); j < count; j += 1) { // also what still shows in the gap beside the shelf (drawSoft)
          const r = cardRect(VIEW.x + j * PITCH_X - sx, y, GRID_CARD_W);
          if (r.x >= VIEW.x + VIEW.width + GAP_X) break;
          const seen = overlap(r, VIEW);
          cards.push({ index: j, rect: r, hit: seen && seen.width >= HIT.min && seen.height >= HIT.min ? seen : null });
        }
      }
      return { y, cards, left: sx > 0, right: sx < maxScrollX(count) };
    }),
    detail,
    use: rect(detail.x + detail.width + 24, detail.y + detail.height - HIT.primary, 160, HIT.primary),
  };
}

// The book is drawn once ahead while the lobby rests, and the stills of the cards it opens with are made: the shelves
// of HEROES that show, as far as they show, then the heroes of RECORDS.
registerPlace("book", paintBook, 5.4);
registerRehearsal("book", 5.5);
let books = null; // what the shelves hold, read from the scene once
let aside = null; // a small canvas: it measures the text of a card, and the card is drawn there
registerWarm((view) => {
  books ??= new LanternBookScene().shelfLists.creatures;
  const box = buildBookLayout(books.map((s) => s.cards.length));
  const nothing = { drawImage() {} };
  const heroes = RECORD_HEROES.map((id, i) => ({
    key: `book:record:${id}`,
    rank: 8 + i / 100,
    work() {
      const made = menuStills.made;
      const progress = loadProgress();
      if (!isUnlocked(progress, "hero", id)) return "none"; // it stands there as a shape
      const drawn = heroPicture(nothing, id, { stills: menuStills, progress, px: view.scale * view.dpr });
      return !drawn ? "wait" : menuStills.made > made ? "done" : "none";
    },
  }));
  return box.shelves.flatMap((s, i) => s.cards.map((it) => ({
    key: `book:still:${books[i].cards[it.index].id}`,
    rank: 6 + i + it.index / 100,
    work() {
      aside ??= document.createElement("canvas").getContext("2d");
      const progress = loadProgress();
      const card = books[i].cards[it.index];
      const look = { px: view.scale * view.dpr, scale: view.scale };
      const key = stillKey(aside, card, progress, it.rect, look);
      if (cardStills.has(key)) return "none";
      drawCard(aside, card, progress, it.rect, look);
      return cardStills.has(key) ? "done" : "wait";
    },
  }))).concat(heroes);
});

export class LanternBookScene extends ScreenBase {
  sceneName = "book";

  constructor(roster = ROSTER) {
    super();
    // A creature without a def cannot be drawn: its cards are left out.
    const cards = makeCards(roster).filter((c) => c.ready);
    const kinOf = new Map(roster.map((c) => [c.id, c.kin]));
    this.cards = cards;
    const ofHero = [...cards.filter((c) => c.kind === "creature"), ...cards.filter((c) => c.kind !== "creature" && c.creature)]; // the heroes, then the same heroes at night
    this.shelfLists = {
      creatures: FAMILIES
        .map(([kin, tint]) => ({ name: kin.toUpperCase(), kind: kin, tint, cards: ofHero.filter((c) => kinOf.get(c.creature) === kin) }))
        .filter((s) => s.cards.length),
      moments: SHELF_KINDS.map(([kind, name]) => ({ name, kind, tint: SHELF_LOOK[kind].tint, cards: cards.filter((c) => c.kind === kind && !c.creature) })).filter((s) => s.cards.length),
      [RECORDS]: [], // no shelf and no card
    };
    this.recordsBox = buildRecordsLayout();
    this.marks = new TileMarks(); // the cards that are new
    this.onKeyDown = (event) => {
      if (event.repeat && !event.code.startsWith("Arrow")) return;
      if (event.code === "Tab") this.moveFocus(event.shiftKey ? -1 : 1);
      else if (event.code.startsWith("Arrow")) this.stepCard(...{ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.code]);
      else if (event.code === "Enter" || event.code === "Space") this.pressFocused(this.game);
      else return;
      event.preventDefault?.();
    };
  }

  // payload: { card: id, tab: id, back: { scene, payload } }. With a card the book opens at it, with the card open;
  // else at the tab. BACK goes to `back` (core/nav.js backTarget), else to the lobby.
  onEnter(game, transition) {
    this.enterBase(game, transition);
    this.setUp(transition?.payload);
    globalThis.window?.addEventListener("keydown", this.onKeyDown);
  }

  setUp(payload = {}) {
    this.progress = loadProgress();
    this.marks.open(this.progress);
    this.notSaved = false;
    this.t = 0;
    this.glides = new Map(); // what runs on after a finger: PAGE or a shelf -> { from, to, tau, atMs }
    this.records = recordsOf(this.progress);
    this.recordWaits = new Map(); // the pictures of RECORDS that are missing or coming up (fadeInStill)
    this.made = new Set(); // the pictures drawn so far, the last used at the end, as the still cache keeps them
    const card = this.cards.find((c) => c.id === payload.card);
    this.setTab(card ? (card.creature ? "creatures" : "moments") : tabsOf("book").some((t) => t.id === payload.tab) ? payload.tab : "creatures");
    if (card) {
      this.showCard(card);
      this.openCard(card, true);
    }
  }

  onExit() {
    globalThis.window?.removeEventListener("keydown", this.onKeyDown);
    cardStills.again();
    menuStills.again();
    this.exitBase();
  }

  // A new card has been seen when it stood on the screen long enough: the open one, else those on the shelves that show
  // enough of themselves to be tapped. The others keep their dot: a card under the edge, on another tab, in a scroll.
  seeCards(now) {
    const moves = this.game?.travelling || this.drag?.moved || this.glides.size > 0;
    const cards = this.opened ? [this.opened.card] : this.box.shelves.flatMap((s, i) => s.cards.filter((c) => c.hit).map((c) => this.shelves[i].cards[c.index]));
    const seen = this.marks.look(cards.map(cardKey), now, moves);
    if (!seen.length) return;
    saveProgress(seeLeaves(loadProgress(), seen));
    this.progress = seeLeaves(this.progress, seen);
  }

  get shelves() {
    return this.shelfLists[this.tab];
  }

  setTab(tab) {
    this.tab = tab;
    this.scrollY = 0;
    this.scrollX = this.shelves.map(() => 0);
    this.dropFingers();
    this.glides.clear();
    this.recordsAt = null; // the ms of the first frame of RECORDS: its parts come up from then on
    // A new card on a shelf under the edge: the page opens there, so the dot of the tab leads to it.
    this.now = nowMs();
    const news = this.shelves.findIndex((s) => s.cards.some((card) => this.marks.alpha(cardKey(card), this.now) > 0));
    if (news > 1) this.scrollY = Math.min(news * PITCH_Y, this.maxOf(PAGE));
    this.setOpened(null);
  }

  // The open card, or null. While one is open the bar takes no touch, but for BACK. It closes the card and says so with
  // the name of the book; a card the book was opened with came from the caller, and BACK leads there.
  setOpened(opened) {
    if (this.opened || opened) this.guardTap(); // the second tap of a double tap neither closes the card nor opens another
    this.opened = opened;
    this.leaving = null;
    this.barControls = this.frameControls({ active: this.tab, change: (id) => this.setTab(id), back: opened && !opened.there ? BOOK : "", disabled: Boolean(opened) });
    const back = this.barControls.find((c) => c.id === "back");
    if (back) back.disabled = false;
    this.layout();
  }

  layout() {
    const box = buildBookLayout(this.shelves.map((s) => s.cards.length), this.scrollY, this.scrollX);
    this.box = box;
    this.controls = [...this.barControls];
    if (this.opened) {
      this.controls.push(
        ...(this.usable() ? [{ id: "use", touch: box.use, onPress: () => this.use() }] : []),
        { id: "open", touch: box.detail, onPress: () => this.turnCard() },
        { id: "close", touch: CLOSE_AREA, sound: "back", noKey: true, onPress: () => this.closeCard() }, // any other point
      );
      return;
    }
    box.shelves.forEach((s, i) => {
      for (const c of s.cards) {
        const card = this.shelves[i].cards[c.index];
        if (c.hit) this.controls.push({ id: `card:${card.id}`, touch: c.hit, visual: c.rect, sound: "pod_open", onPress: () => this.openCard(card) });
      }
    });
  }

  goBack(game) {
    if (!this.opened || this.opened.there) return super.goBack(game);
    this.closeCard();
    return true;
  }

  // Scrolls so the shelf of `card` is at the top and the card is on the screen.
  showCard(card) {
    const i = this.shelves.findIndex((s) => s.cards.includes(card));
    const j = this.shelves[i].cards.indexOf(card);
    this.scrollY = Math.min(i * PITCH_Y, maxScrollY(this.shelves.length));
    this.scrollX[i] = Math.min(Math.max(0, j - Math.floor((SHOWN - 1) / 2)) * PITCH_X, maxScrollX(this.shelves[i].cards.length));
    this.layout();
  }

  // The card comes from its place on the shelf in MOTION.sheetInMs, opens on its front and turns to its detail side in
  // MOTION.revealMs (with reduceFlashing at once). there: it is open when the book is entered.
  openCard(card, there = false) {
    const i = this.shelves.findIndex((s) => s.cards.includes(card));
    const from = this.box.shelves[i]?.cards.find((c) => this.shelves[i].cards[c.index] === card)?.rect ?? null;
    this.notSaved = false;
    this.setOpened({ card, there, turn: 0, to: 1, from, shown: there || !from ? 1 : 0 });
  }

  turnCard() {
    this.opened.to = 1 - this.opened.to;
  }

  // The shelves take the touch again at once; the card and the dark behind it fade in MOTION.sheetOutMs.
  closeCard() {
    const { card, turn } = this.opened;
    this.setOpened(null);
    this.focusId &&= cardKey(card);
    if (!this.reduceFlashing) this.leaving = { card, turn, shown: 1 };
  }

  usable() {
    const card = this.opened?.card;
    return Boolean(card && card.kind === "creature" && isUnlocked(this.progress, "hero", card.creature));
  }

  use() {
    const id = this.opened.card.creature;
    saveProgress(equip(loadProgress(), "hero", id)); // read again: a match may have been played in another tab
    this.progress = loadProgress(); // what the phone keeps: ON only shows for a hero that is stored
    this.notSaved = this.progress.equipped.hero !== id;
    const { back } = this.payload ?? {};
    if (!this.notSaved && back?.scene === "hall") this.payload = { ...this.payload, back: { ...back, payload: { ...back.payload, hero: id } } }; // the hall shows it in front
  }

  // Scrolling --------------------------------------------------------------
  // `what` scrolls: PAGE or the number of a shelf.
  placeOf(what) {
    return what === PAGE ? this.scrollY : this.scrollX[what];
  }

  maxOf(what) {
    return what === PAGE ? maxScrollY(this.shelves.length) : maxScrollX(this.shelves[what].cards.length);
  }

  put(what, at) {
    if (what === PAGE) this.scrollY = at;
    else this.scrollX[what] = at;
  }

  // It runs on with `speed` (px per ms) and comes to rest, a shelf on a whole card. With REDUCE FLASHING at once.
  letGo(what, speed = 0) {
    this.glideTo(what, runOn(this.placeOf(what), speed, this.maxOf(what), what === PAGE ? 0 : PITCH_X));
  }

  glideTo(what, glide) {
    this.glides.delete(what);
    if (glide.to === this.placeOf(what)) return;
    if (!this.reduceFlashing) return void this.glides.set(what, { ...glide, atMs: this.t * 1000 });
    this.put(what, glide.to);
    this.layout();
  }

  // The arrow of a shelf: some cards further, from where it is or from where it still runs to.
  leap(shelf, dir, cards = LEAP) {
    const from = this.placeOf(shelf);
    const to = clamp((this.glides.get(shelf)?.to ?? from) + dir * cards * PITCH_X, 0, this.maxOf(shelf));
    this.glideTo(shelf, { from, to, tau: MOTION.pressMs });
  }

  // The arrow keys go from card to card, and the shelf and the page follow.
  stepCard(dx, dy) {
    const all = this.shelves;
    if (!all.length || this.opened) return;
    const on = all.findIndex((s) => s.cards.some((c) => cardKey(c) === this.focusId));
    const i = on < 0 ? clamp(Math.ceil(this.scrollY / PITCH_Y), 0, all.length - 1) : clamp(on + dy, 0, all.length - 1);
    const j = on < 0 ? Math.ceil(this.scrollX[i] / PITCH_X) : clamp(all[on].cards.findIndex((c) => cardKey(c) === this.focusId) + dx, 0, all[i].cards.length - 1);
    this.focusId = cardKey(all[i].cards[j]);
    for (const [what, lo, hi] of [[i, (j - SHOWN + 1) * PITCH_X, j * PITCH_X], [PAGE, i * PITCH_Y + CARD_H - (BOTTOM - TOP), i * PITCH_Y]]) {
      const goal = this.glides.get(what)?.to ?? this.placeOf(what);
      this.glideTo(what, { from: this.placeOf(what), to: clamp(clamp(goal, lo, hi), 0, this.maxOf(what)), tau: MOTION.pressMs });
    }
  }

  toShelf(shelf) {
    this.glideTo(PAGE, { from: this.scrollY, to: clamp(shelf * PITCH_Y, 0, this.maxOf(PAGE)), tau: MOTION.pressMs });
  }

  // What an arrow at this point does, or null: the one to a new card over or under the screen, else the one beside
  // `shelf`, in the strip left or right of the cards up to the edge of the screen. They are no controls of the hit list,
  // because they lie in the strip of the back gesture.
  arrowAt(p, shelf) {
    const news = p.x < VIEW.x ? this.newsEdges().find((e) => Math.abs(p.y - e.y) < HIT.touch / 2) : null;
    if (news) return () => this.toShelf(news.shelf);
    const s = this.box.shelves[shelf];
    if (!s || p.y > s.y + CARD_H) return null;
    if (p.x < VIEW.x) return s.left ? () => this.leap(shelf, -1) : null;
    return p.x > VIEW.x + VIEW.width && s.right ? () => this.leap(shelf, 1) : null;
  }

  handlePointerDown(pointer) {
    if (this.recordsAt !== null && !pointer.echo) this.recordsAt = Number.NEGATIVE_INFINITY; // a tap ends the entrance
    const p = this.toDesign(pointer);
    const i = this.opened || p.y < TOP || p.y > BOTTOM ? -1 : Math.floor((p.y - TOP + this.scrollY) / PITCH_Y);
    const shelf = i >= 0 && i < this.shelves.length ? i : null;
    // A drag that starts on the top bar or the gesture bar scrolls nothing: it only cancels the press.
    const outside = p.y < TOP || p.y > BOTTOM;
    if (this.drag?.moved) { // a second finger takes nothing from one that drags
      this.fingerDown(pointer, { x: p.x, y: p.y, ms: nowMs(), axis: null, outside, shelf });
      return super.handlePointerDown(pointer);
    }
    for (const d of this.fingers.values()) this.letCaught(d);
    // A touch stops what runs under it. Far from its rest it is caught, and the touch taps nothing. A tap on an arrow
    // stops nothing: it adds to the way that is left.
    const held = outside || this.opened || this.arrowAt(p, shelf) ? [] : [PAGE, shelf].filter((what) => this.glides.has(what));
    const caught = held.some((what) => Math.abs(this.glides.get(what).to - this.placeOf(what)) > CATCH_PX);
    if (caught) for (const what of held) this.glides.delete(what);
    const d = this.fingerDown(pointer, { x: p.x, y: p.y, ms: nowMs(), axis: null, outside, shelf, caught });
    d.quiet ||= caught;
    return caught ? true : super.handlePointerDown(pointer);
  }

  handlePointerMove(pointer) {
    const d = this.fingerMoves(pointer);
    if (!d || this.opened) return true;
    const p = this.toDesign(pointer);
    const dx = p.x - d.x;
    const dy = p.y - d.y;
    if (!d.axis && Math.hypot(dx, dy) >= DRAG_PX) {
      d.axis = d.outside || !this.shelves.length ? "none" : Math.abs(dx) > Math.abs(dy) && d.shelf !== null ? "x" : "y";
      if (d.axis === "none") { // it scrolls nothing and taps nothing, and it is in nobody's way
        d.quiet = true;
        super.handlePointerCancel(pointer);
      } else {
        this.cancelPresses();
        for (const f of this.fingers.values()) this.letCaught(f);
        const what = d.axis === "x" ? d.shelf : PAGE;
        this.glides.delete(what);
        const trail = track([], d[d.axis], d.ms);
        Object.assign(d, { moved: true, what, trail, at: this.placeOf(what), x: p.x, y: p.y }); // it starts under the finger, without a jump
      }
    }
    if (!d.moved) return true;
    track(d.trail, p[d.axis], nowMs());
    this.put(d.what, pulled(d.at + d[d.axis] - p[d.axis], this.maxOf(d.what)));
    this.layout();
    return true;
  }

  handlePointerUp(pointer, game) {
    const d = this.fingerUp(pointer);
    if (!d) return super.handlePointerUp(pointer, game);
    if (d.moved) this.letGo(d.what, speedOf(d.trail, nowMs()));
    else this.letCaught(d);
    if (d.quiet) return true;
    const p = this.toDesign(pointer);
    const arrow = this.opened || d.outside ? null : this.arrowAt(p, d.shelf);
    if (arrow) {
      arrow();
      game?.eventBus?.emit("ui_click", { source: "shelf-arrow", sound: "click" });
      return true;
    }
    return super.handlePointerUp(pointer, game);
  }

  handlePointerCancel(pointer) {
    const d = this.fingerUp(pointer);
    if (d?.moved) this.letGo(d.what);
    else if (d) this.letCaught(d);
    return super.handlePointerCancel(pointer);
  }

  // Where a new card lies on a shelf over or under the screen: { shelf, dir, y }, at most one each way.
  newsEdges() {
    const news = this.shelves.map((s, i) => i).filter((i) => this.shelves[i].cards.some((card) => this.marks.alpha(cardKey(card), this.now) > 0));
    const over = news.filter((i) => this.box.shelves[i].y + CARD_H - TOP < HIT.min).at(-1);
    const under = news.find((i) => BOTTOM - this.box.shelves[i].y < HIT.min);
    return [
      ...(over === undefined ? [] : [{ shelf: over, dir: -1, y: TOP + NEWS_IN.over }]),
      ...(under === undefined ? [] : [{ shelf: under, dir: 1, y: BOTTOM - NEWS_IN.under }]),
    ];
  }

  // A finger that only stopped what ran: it comes to rest where it is.
  letCaught(d) {
    if (!d.caught) return;
    d.caught = false;
    this.letGo(PAGE);
    if (d.shelf !== null) this.letGo(d.shelf);
  }

  update(dt) {
    const s = Math.max(0, Number(dt) || 0);
    this.tickPress(s);
    this.t += s;
    const o = this.opened;
    if (o && this.reduceFlashing) o.turn = o.to; // no turn: the side changes at once, as on the Result
    else if (o) o.turn = clamp(o.turn + Math.sign(o.to - o.turn) * ((s * 1000) / MOTION.revealMs), Math.min(o.turn, o.to), Math.max(o.turn, o.to));
    if (o) o.shown = this.reduceFlashing ? 1 : Math.min(1, o.shown + (s * 1000) / MOTION.sheetInMs);
    if (this.leaving) {
      this.leaving.shown -= (s * 1000) / MOTION.sheetOutMs;
      if (this.leaving.shown <= 0) this.leaving = null;
    }
    if (!this.glides.size) return;
    for (const [what, g] of this.glides) {
      const at = glideAt(g, this.t * 1000 - g.atMs);
      this.put(what, at);
      if (at === g.to) this.glides.delete(what);
    }
    this.layout();
  }

  // Pictures ---------------------------------------------------------------
  // True when the still with this key (lanternCard.js `stillKey`) is drawn this frame. Every other card draws
  // a silhouette for now (see MAX_STILLS).
  picture(key) {
    if (this.frameKeys.has(key)) return true;
    if (this.frameKeys.size >= MAX_STILLS) return false;
    if (!this.made.has(key) && !cardStills.has(key)) {
      if (this.fresh <= 0) return false;
      this.fresh -= 1;
    }
    this.made.delete(key);
    this.made.add(key);
    if (this.made.size > MAX_STILLS) this.made.delete(this.made.values().next().value);
    this.frameKeys.add(key);
    return true;
  }

  // A card with no picture yet is the same card with a silhouette.
  drawOne(ctx, card, r, opts = {}) {
    const look = { px: this.px, scale: this.transform.scale, lit: isCardLit(this.progress, card), nowMs: this.t * 1000, reduceFlashing: this.reduceFlashing, ...opts };
    const key = stillKey(ctx, card, this.progress, r, look);
    const pictured = !opts.live && key !== null && this.picture(key);
    if (pictured) this.quads += 1;
    drawCard(ctx, card, this.progress, r, { ...look, picture: pictured || Boolean(opts.live) });
  }

  // Drawing ----------------------------------------------------------------
  render(ctx, _alpha, game) {
    const p = this.progress;
    const box = this.box;
    const c = (id) => this.controls.find((x) => x.id === id);
    const e = p.equipped;
    this.px = this.transform.scale * (Number(game?.dpr) || 1);
    this.frameKeys = new Set();
    this.fresh = NEW_STILLS;
    this.quads = 0; // pictures drawn this frame: one per card that shows one (the draw readout)
    const o = this.opened;
    const { scale } = this.transform;
    const rig = o && o.turn === 1 ? cardRig(ctx, o.card, p, box.detail, { scale }) : null; // the live creature takes the place of the still
    const first = o && !rig ? stillKey(ctx, o.card, p, box.detail, { px: this.px, scale, turn: o.turn }) : null;
    if (first) this.picture(first); // the open card is first in line for a picture
    this.beginPlace(ctx, "book", paintBook);
    this.now = nowMs();
    this.seeCards(this.now);

    // The shelves scroll away behind the board under the bar; the trophies stand in front of its shade.
    if (this.tab !== RECORDS) this.drawShelves(ctx);
    put(ctx, crown(this.cache, this.px, this.width / scale), -this.transform.offsetX / scale, GRID.bandBottom);
    // An open card covers the bar (which takes no tap then); it goes dark with the shelves and is not drawn under the card.
    // After the board: the ring of the keyboard round a control of the bar reaches over it.
    if (!o || o.shown < 1) this.drawFrame(ctx);
    if (this.tab === RECORDS) this.drawRecords(ctx);
    if (this.leaving) this.drawLeaving(ctx);

    if (o) {
      const k = EASE.outQuint(o.shown);
      this.darken(ctx, k);
      this.drawFrame(ctx, { backOnly: true });
      this.drawFlying(ctx, o, box.detail, k, () => this.drawOne(ctx, o.card, box.detail, { turn: o.turn, open: true, live: Boolean(rig) }));
      const use = c("use");
      if (use && k > 0) {
        ctx.save();
        ctx.globalAlpha *= k;
        panel(ctx, box.use, { fill: COLORS.bg, stroke: null }); // the shelves do not show through the button
        if (e.hero === o.card.creature) this.chip(ctx, use, "ON", { selected: true });
        else this.secondary(ctx, use, "USE");
        if (this.notSaved) {
          const words = "NOT SAVED ON THIS PHONE";
          const ground = rect(box.use.x - 8, box.use.y - 30, this.measureLabel(ctx, words) + 16, 24); // the shelves do not show through the words
          panel(ctx, ground, { fill: COLORS.bg, stroke: null });
          this.kitLabel(ctx, words, box.use.x, box.use.y - 18, { owner: ground });
        }
        ctx.restore();
      }
    }
    this.endBox(ctx);

    // One live rig at most: the open creature card. It is made off the stage while the card turns to its detail side.
    const live = rig ?? (o && o.to === 1 ? cardRig(ctx, o.card, p, box.detail, { scale }) : null); // null for a card that is not a lit creature
    this.renderHeroes(game, live?.rig ?? 1, live ? [{ slot: "book-card", heroId: live.heroId, x: rig ? live.x : OFF_STAGE_X, feetY: live.feetY, facing: 1, rim: COLORS.text, win: Boolean(rig) }] : []);
  }

  // The dark behind an open card, over the whole view.
  darken(ctx, k) {
    const { scale, offsetX, offsetY } = this.transform;
    ctx.save();
    ctx.globalAlpha *= clamp(k, 0, 1);
    ctx.fillStyle = BOOK_LOOK.behind;
    ctx.fillRect(-offsetX / scale, -offsetY / scale, this.width / scale, this.height / scale);
    ctx.restore();
  }

  // The large card on its way from its place on the shelf: k 0 is there, 1 is open. It answers a press as every control.
  drawFlying(ctx, { from }, to, k, paint) {
    this.kitPress(ctx, this.findControl("open"), () => {
      if (from && k < 1) {
        const size = (from.width + (to.width - from.width) * k) / to.width;
        ctx.translate(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k);
        ctx.scale(size, size);
        ctx.translate(-to.x, -to.y);
      }
      paint();
    });
  }

  // A closed card fades where it was. No still is made for it.
  drawLeaving(ctx) {
    const { card, turn, shown } = this.leaving;
    const r = this.box.detail;
    this.darken(ctx, shown);
    ctx.save();
    ctx.globalAlpha *= Math.max(0, shown);
    const look = { px: this.px, scale: this.transform.scale, turn };
    const made = cardStills.has(stillKey(ctx, card, this.progress, r, look));
    drawCard(ctx, card, this.progress, r, { ...look, live: !made, reduceFlashing: true });
    ctx.restore();
  }

  drawRecords(ctx) {
    const now = nowMs();
    this.recordsAt ??= now;
    let left = NEW_STILLS;
    drawRecords(this, ctx, this.recordsBox, this.records, {
      progress: this.progress, cache: this.cache, px: this.px, now, at: this.recordsAt, calm: this.reduceFlashing || Boolean(this.game?.rehearsal),
      stills: menuStills, waits: this.recordWaits, fresh: () => !this.game?.rehearsal && (left -= 1) >= 0,
    });
  }

  // The bookcase, as far as it shows: it goes on over the first shelf and under the last one.
  drawCase(ctx) {
    const { scale, offsetX, offsetY } = this.transform;
    const bay = shelfBay(this.cache, this.px, this.width / scale, PITCH_Y, CARD_H);
    const end = (this.height - offsetY) / scale;
    for (let y = TOP - this.scrollY - PITCH_Y * Math.ceil((TOP - this.scrollY - DRAW_TOP) / PITCH_Y); y < end; y += PITCH_Y) put(ctx, bay, -offsetX / scale, y);
  }

  // The sign and the name of a shelf, and how many of its cards the player has. The heroes are counted as in the hero
  // hall; a moon counts the same heroes at night.
  drawSign(ctx, shelf, top) {
    const x = COLUMN_X;
    const y = top + SIGN.y;
    if (shelf.kind === "road") star(ctx, x + SIGN.tall / 2, y, SIGN.tall / 2, TROPHY.gold);
    else if (TROPHY_OF[shelf.kind]) put(ctx, trophy(this.cache, this.px, TROPHY_OF[shelf.kind], SIGN.tall, true), x, y - SIGN.tall / 2);
    else familySign(ctx, shelf.kind, x + SIGN.tall / 2, y, shelf.tint);
    this.kitLabel(ctx, shelf.name, x, top + SIGN.nameY, { size: TYPE.t1, role: "display", fit: SIGN.wide });
    const count = (cards) => `${cards.filter((card) => isCardLit(this.progress, card)).length} / ${cards.length}`;
    const heroes = shelf.cards.filter((card) => card.kind === "creature");
    this.kitLabel(ctx, count(heroes.length ? heroes : shelf.cards), x, top + SIGN.countY);
    if (heroes.length) this.kitLine(ctx, [{ glyph: moonGlyph, r: 5, color: CARD_COLORS.edge }, { text: count(shelf.cards.filter((card) => card.kind !== "creature")) }], x, top + SIGN.nightY);
  }

  // A card on its shelf: its press, its veil and the dot of a new one.
  drawOnShelf(ctx, card, r) {
    const paint = (_r, st) => {
      this.drawOne(ctx, card, r);
      if (st?.pressed > 0) {
        ctx.save(); // the veil in the shape of the card
        ctx.globalAlpha *= st.pressed;
        cardPath(ctx, r);
        ctx.fillStyle = COLORS.surface3;
        ctx.fill();
        ctx.restore();
      }
      this.marks.draw(ctx, this.px, cardKey(card), r.x + DOT_AT, r.y + DOT_DOWN, this.now, this.reduceFlashing);
    };
    const ctl = this.controls.find((x) => x.id === `card:${card.id}`);
    if (ctl) this.kitPress(ctx, ctl, paint);
    else paint();
  }

  // Draws what stands in r on a shelf. A card that slides off the shelf goes soft at the edge: it is gone at the end of
  // the gap beside the shelf, so nothing of the next card shows at rest, and the further it is out the wider the soft edge.
  // It is painted on a small canvas of its own, because the wall behind it is there already.
  drawSoft(ctx, r, paint) {
    const [left, right] = [VIEW.x - r.x, r.x + r.width - VIEW.x - VIEW.width];
    const out = Math.max(left, right);
    if (out <= 0 || typeof document === "undefined") return void paint(ctx);
    const [w, h] = [r.width + RING * 2, r.height + RING * 2];
    const layer = (this.softLayer ??= document.createElement("canvas"));
    const c = layer.getContext("2d");
    const [wide, tall] = [w, h].map((n) => Math.ceil(n * this.px));
    if (layer.width !== wide || layer.height !== tall) Object.assign(layer, { width: wide, height: tall });
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, wide, tall);
    c.setTransform(this.px, 0, 0, this.px, (RING - r.x) * this.px, (RING - r.y) * this.px);
    paint(c);
    const soft = Math.min(SOFT_IN, out);
    const [from, to] = left > right ? [VIEW.x - GAP_X, VIEW.x + soft] : [VIEW.x + VIEW.width + GAP_X, VIEW.x + VIEW.width - soft];
    const edge = c.createLinearGradient(from, 0, to, 0);
    edge.addColorStop(0, LOBBY.glossOff);
    edge.addColorStop(1, COLORS.impact);
    c.globalCompositeOperation = "destination-in";
    c.fillStyle = edge;
    c.fillRect(r.x - RING, r.y - RING, w, h);
    c.globalCompositeOperation = "source-over";
    ctx.drawImage(layer, r.x - RING, r.y - RING, wide / this.px, tall / this.px);
  }

  drawShelves(ctx) {
    const { box } = this;
    const { scale, offsetX } = this.transform;
    const edges = this.newsEdges();
    ctx.save();
    ctx.beginPath();
    ctx.rect(-offsetX / scale, DRAW_TOP, this.width / scale, this.height / scale); // the whole view, which may be wider than the design box
    ctx.clip();
    this.drawCase(ctx);
    box.shelves.forEach((s, i) => {
      if (!s.cards.length) return;
      const shelf = this.shelves[i];
      this.drawSign(ctx, shelf, s.y);
      const shown = s.cards.filter((it) => it.hit).map((it) => it.index);
      for (const [on, x, dir, away] of [
        [s.left, VIEW.x - ARROW_OUT, -1, shelf.cards.slice(0, Math.min(...shown))],
        [s.right, VIEW.x + VIEW.width + ARROW_OUT, 1, shelf.cards.slice(Math.max(...shown) + 1)],
      ]) {
        if (!on || (dir < 0 && edges.some((e) => Math.abs(e.y - s.y - SIGN.countY) < HIT.touch / 2))) continue; // the arrow to a new card stands there
        chevron(ctx, x, s.y + SIGN.countY, dir);
        const fresh = shown.length && away.find((card) => this.marks.alpha(cardKey(card), this.now) > 0);
        if (fresh) this.marks.draw(ctx, this.px, cardKey(fresh), x, s.y + SIGN.countY + HINT_DOWN, this.now, this.reduceFlashing);
      }

      for (const it of s.cards) this.drawSoft(ctx, it.rect, (c) => this.drawOnShelf(c, shelf.cards[it.index], it.rect));
    });
    for (const { shelf, dir, y } of edges) {
      const card = this.shelves[shelf].cards.find((c) => this.marks.alpha(cardKey(c), this.now) > 0);
      ctx.save();
      ctx.translate(NEWS_X, y);
      ctx.rotate(Math.PI / 2);
      chevron(ctx, 0, 0, dir);
      ctx.restore();
      this.marks.draw(ctx, this.px, cardKey(card), NEWS_X + 16, y - 6, this.now, this.reduceFlashing);
    }
    ctx.restore();
  }
}

const TROPHY_OF = Object.freeze({ moment: "cup", daily: "daily", secret: "secrets" }); // the trophy of RECORDS that stands for a shelf

function moonGlyph(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, Math.PI * 0.35, Math.PI * 1.65);
  ctx.arc(x + r * 0.62, y, r * 0.86, Math.PI * 1.5, Math.PI * 0.5, true);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

// The sign of a family at its shelf (DDC 7.3), in its tint, about 16 px. Never on a card.
function familySign(ctx, kin, x, y, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.7, 1.7);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  ctx.beginPath();
  if (kin === "rocky") { // a round world with three craters
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    for (const [cx, cy, r] of [[-2.5, -2, 2], [3, 1.5, 1.6], [-1, 4, 1.1]]) {
      ctx.moveTo(cx + r, cy);
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
    }
    ctx.fill();
  } else { // "shiny": a light with its rays
    ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      ctx.moveTo(Math.cos(a) * 5.4, Math.sin(a) * 5.4);
      ctx.lineTo(Math.cos(a) * 8.2, Math.sin(a) * 8.2);
    }
    ctx.stroke();
  }
  ctx.restore();
}
