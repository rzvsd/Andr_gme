// How the top bar is painted (harness/design/lobby.md 2, "The frame"): the way back, the tabs with their mint line, the
// stars, the coins. Home (scenes/MenuScene.js) and the bar of every other page (ScreenBase.drawFrame in ui/uiKit.js)
// draw their counters with paintStars and paintCoins from here, so a count stands on the same pixels on every page.
// Where a part stands and leads: ui/frame.js. The small painted glyphs: ui/lobbyParts.js. No box, no save, no control.
// kit: the scene (a ScreenBase), for kitLabel and measureLabel. px: device px per design px. parts: a Map for sprites.

import { marks } from "../config/marks.js";
import { roadProgress } from "../config/progress.js";
import { COLORS, EASE, LOBBY, MOTION, TYPE } from "../theme/tokens.js";
import { FRAME } from "./frame.js";
import { BAR, coin, newDot, starGlyph } from "./lobbyParts.js";
import { tween } from "./motion.js";
import { coinGlyph } from "./powerGlyphs.js";
import { put } from "./sprites.js";

const WORD = Object.freeze({ size: TYPE.t1, role: "display" }); // the wordmark of Home, BACK, the tabs, the counts
const SIDE = 4; // of a counter, from the edge of its rect
const GAP = 6; // between a glyph and its count
const VEIL = Object.freeze({ x: 10, y: 4 }); // how far the veil of a press goes past the words, and stays inside the band
export const ARROW = Object.freeze({ half: 7.5, wordX: 25 }); // BACK: half its arrow, and where its word starts

// The sprites of the pages: one set for all, of one screen size. Home keeps its own.
const shared = new Map();
let sharedPx = 0;
export function barParts(px) {
  if (px !== sharedPx) shared.clear();
  sharedPx = px;
  return shared;
}

const mid = (r) => r.y + r.height / 2;

// Paints a part k times its size round x, y: a count or a ring that answers.
export function bumped(ctx, x, y, k = 1, paint) {
  if (k === 1) {
    paint();
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.translate(-x, -y);
  paint();
  ctx.restore();
}

// The rect of a veil round words that stand from x to x + w in the rect r of the bar.
export const veilRect = (r, x, w) => ({ x: x - VEIL.x, y: r.y + VEIL.y, width: w + VEIL.x * 2, height: r.height - VEIL.y * 2 });

// Where the stars stand in r. progress: the save. show: a running count (rewardShow in ui/lobbyParts.js), or null.
// It returns { x, y, width, left, now, end }: now and end are the road (roadProgress) that shows and that of the save.
export function starsPlace(kit, ctx, r, { progress, show = null }) {
  const { stars } = progress;
  const end = roadProgress(stars, progress);
  const now = show?.road ?? end;
  // With the road done nothing stands right of the count: it moves up to the coins, however many there are.
  const width = BAR.star * 2 + GAP + kit.measureLabel(ctx, String(stars), WORD);
  const left = r.x + SIDE;
  const right = Math.min(r.x + r.width - SIDE, coinsPlace(kit, ctx, FRAME.coins, progress.coins).x - BAR.coin - GAP * 2) - width;
  const x = !end.done ? left : now.done ? right : left + (right - left) * (show?.next ? EASE.inOutCubic(show.next) : 0);
  return { x, y: mid(r), width, left, now, end };
}

export function paintStars(kit, ctx, r, place, { parts, px, stars, show = null }) {
  const { x, y } = place;
  put(ctx, starGlyph(parts, px), x, y - BAR.star);
  bumped(ctx, x + BAR.star, y, show?.starBump, () => kit.kitLabel(ctx, String(show?.stars ?? stars), x + BAR.star * 2 + GAP, y, { ...WORD, kind: "stars", owner: r }));
}

// The middle of the coin beside that count: where coins fly to.
export const coinsPlace = (kit, ctx, r, coins) => ({ x: r.x + r.width - SIDE - kit.measureLabel(ctx, String(coins), WORD) - GAP - BAR.coin, y: mid(r) });

export function paintCoins(kit, ctx, r, { parts, px, coins, show = null }) {
  const gold = coin(parts, px, BAR.coin, coinGlyph);
  const right = r.x + r.width - SIDE;
  bumped(ctx, right - BAR.coin * 2, mid(r), show?.coinBump, () => kit.kitLine(ctx, [
    { glyph: (k, gx, gy, gr) => put(k, gold, gx - gr, gy - gr), r: BAR.coin },
    { text: String(show?.coins ?? coins), ...WORD },
  ], right, mid(r), { align: "right", kind: "coins", owner: r }));
}

// ---------- the tabs ----------
// The size all tabs of a bar share: the word size of the bar, or the small one when a word would leave its rect.
export function tabStyle(kit, ctx, tabs) {
  return tabs.some((t) => kit.measureLabel(ctx, t.word, WORD) > t.rect.width - SIDE) ? { size: TYPE.t2, role: "caps" } : WORD;
}
export function backStyle(kit, ctx, back) {
  return kit.measureLabel(ctx, back.word, WORD) > back.rect.width - ARROW.wordX ? { size: TYPE.t2, role: "caps" } : WORD;
}

// The mint line under the lit tab. One for all pages: a slide goes from scene to scene, and the line glides on. A page
// that arrives in any other way starts a new one (resetLine, called by the kit).
let line = null; // { x, w, fromX, fromW, atMs }: where it goes, where it came from
export function resetLine() {
  line = null;
}
// Where the line is at `now` on its way to x, w. at once: with REDUCE FLASHING.
export function lineAt(now, x, w, atOnce = false) {
  if (!line || atOnce) line = { x, w, fromX: x, fromW: w, atMs: now };
  const read = () => {
    const k = tween(now, line.atMs, MOTION.slideMs, EASE.outQuad);
    return { x: line.fromX + (line.x - line.fromX) * k, w: line.fromW + (line.w - line.fromW) * k };
  };
  if (Math.abs(line.x - x) > 0.5 || Math.abs(line.w - w) > 0.5) {
    const at = read();
    line = { x, w, fromX: at.x, fromW: at.w, atMs: now };
  }
  return read();
}
export function paintLine(ctx, r, at) {
  ctx.beginPath();
  ctx.roundRect(at.x, mid(r) + BAR.roadY, at.w, BAR.roadH, LOBBY.radius.bar);
  ctx.fillStyle = COLORS.accent;
  ctx.fill();
}
// How lit a tab is, 0..1: the share of the way to the next tab the line is away from it.
export const litShare = (rect, at) => Math.max(0, 1 - Math.abs(at.x + at.w / 2 - (rect.x + rect.width / 2)) / rect.width);

// The mint dot at the end of a word that starts at x and is w wide.
export function paintDot(ctx, parts, px, r, x, w) {
  const dot = newDot(parts, px);
  if (dot) put(ctx, dot, x + w + 1, mid(r) - 12 - dot.h / 2);
}

// The marks of a save, worked out once per save object.
const known = new WeakMap();
export function marksOf(progress) {
  let m = known.get(progress);
  if (!m) known.set(progress, (m = marks(progress)));
  return m;
}
