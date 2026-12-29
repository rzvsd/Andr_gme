// Draws one card of the Star Book (DDC 7.7): a window, 3 : 4, with an arched top and a flat base, lit in the colour of its
// hero or of its shelf. The front is the hero in its win pose with its name; the detail side has the bio or the rule. A
// card that is not won yet shows the same picture as a shape of light in one colour. What a card is and when it is earned
// comes from src/hero/lantern/cards.js. The pictures are stills from the hero layer, kept in one small cache.
import { cardFinish, cardHints, cardProgress, cardRule } from "../hero/lantern/cards.js";
import { EMPTY_WORLD, addThing, sizeThing } from "../hero/dots/world.js";
import { glowUpOfCard, wearsGlowUp } from "../hero/lantern/glowups.js";
import { RULES } from "../hero/lantern/rules.js";
import { kindled } from "../hero/roster.js";
import { baseOf } from "../hero/dots/lightsout/index.js";
import { HERO_RIG_HEIGHT_UNITS, STILL_BOX, bodyOf, getHeroDef, heroLayer, heroLookId, lookOf } from "../scenes/versus/versusHeroLayer.js";
import { loadMesh, meshOf, readyMesh } from "../hero/dots/load.js";
import { rootTurn, yawOf } from "../hero/dots/motion.js";
import { CARD_COLORS, COLORS, LOBBY, MOTION, RADII, ROAD_LOOK, TINTS, TROPHY, TYPE, displayFont, fontPx, textFont, trackingPx, withAlpha } from "../theme/tokens.js";
import { buildProp } from "./cardProps.js";
import { POD_COLORS } from "./hallWorld.js";
import { put, sprite, vertical } from "./sprites.js";
import { busy, whenMenusEnd } from "./placeCache.js";
import { drawRobot, robotHead } from "./robotRanks.js";
import { bar, label, panel, rect, star } from "./uiKit.js";

export const GRID_CARD_W = 104; // 104 x 139 on a shelf of the Star Book
export const DETAIL_CARD_W = 264; // 264 x 352, the opened card; 225 x 300 is the smallest that holds every text
export const FACE_W = 96; // under this width a card is the picture only: no word of 12 real px fits
const BIG_W = 160; // from this width the card is the large one

const clockMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

export const cardRect = (x, y, width) => rect(x, y, width, (width * 4) / 3);

export function cardPath(ctx, r, inset = 0) {
  const radius = r.width / 2 - inset;
  ctx.beginPath();
  ctx.moveTo(r.x + inset, r.y + r.height - inset);
  ctx.lineTo(r.x + inset, r.y + r.width / 2);
  ctx.arc(r.x + r.width / 2, r.y + r.width / 2, radius, Math.PI, 0);
  ctx.lineTo(r.x + r.width - inset, r.y + r.height - inset);
  ctx.closePath();
}

// A creature card is the creature's unlock, so it is lit as soon as the creature is. A creature without a def cannot be
// drawn and has no bio yet, so its card waits.
export const isCardLit = (state, card) =>
  card.ready && (state.cards.includes(card.id) || (card.kind === "creature" && kindled(state).includes(card.creature)));

// The colours of a card: `deep` and the light `tint` over it. A hero has the light of its pod in the hero hall; the other
// cards have the colour of their shelf (LanternBookScene.js). A card "AT NIGHT" has the night in its window.
export const SHELF_LOOK = Object.freeze({
  moment: { deep: TROPHY.goldDeep, tint: TROPHY.gold },
  road: { deep: ROAD_LOOK.glassLit[1], tint: ROAD_LOOK.glassLit[0] },
  daily: { deep: TROPHY.sunDeep, tint: TROPHY.sun },
  secret: { deep: TROPHY.gemDeep, tint: TROPHY.gem },
});
const isNight = (card) => glowUpOfCard(card.id) !== null;
const lookOfCard = (card) => (card.creature ? { deep: POD_COLORS[card.creature], tint: TINTS[card.creature] } : SHELF_LOOK[card.kind]);

// ---------- stills ----------
const STILL_UNITS = { creature: STILL_BOX.w, prop: 4.8, h: STILL_BOX.h }; // what a still shows
// The room a picture needs, in units: the win of every creature, live or still, then stays inside the gold edge, under the
// arch too (tests/starCard.test.js measures it).
const ROOM = { creature: { w: 2.5, h: 3 }, prop: { w: 3.6, h: 3.1 } };
const PROP_AT = [1.6, 0.1, -1.2]; // beside and behind the creature, so a little higher
const PROP_SHIFT = 0.62; // the middle of creature and prop together

export class StillCache {
  constructor({ count = 24, bytes = 24 * 1024 * 1024 } = {}) {
    this.limit = { count, bytes };
    this.map = new Map(); // key -> bitmap, the last used at the end
    this.bytes = 0;
    this.failed = false;
    this.made = 0; // the stills made so far
  }

  // `make` gives an ImageBitmap, or null without WebGL (then nothing is kept). An error in it must not stop the game
  // loop: it is logged, and no new still is made until the next clear() or again().
  // While a place travels (Game.travel) no still is made: a still stops the picture for a moment. The caller shows
  // its stand-in for those frames.
  get(key, make) {
    const kept = this.map.get(key);
    if (kept) {
      this.map.delete(key);
      this.map.set(key, kept);
      return kept;
    }
    if (this.failed || busy.travel) return null;
    let still;
    try {
      still = make();
    } catch (error) {
      this.failed = true;
      console.error("[lanternCard] a still failed; cards show no new picture until the scene is left.", error);
    }
    if (!still) return null;
    this.made += 1;
    this.map.set(key, still);
    this.bytes += still.width * still.height * 4;
    while (this.map.size > 1 && (this.map.size > this.limit.count || this.bytes > this.limit.bytes)) this.#drop(this.map.keys().next().value);
    return still;
  }

  has(key) {
    return this.map.has(key);
  }

  #drop(key) {
    const still = this.map.get(key);
    this.map.delete(key);
    this.bytes -= still.width * still.height * 4;
    still.close();
  }

  clear() {
    for (const key of [...this.map.keys()]) this.#drop(key);
    this.failed = false;
  }

  // A scene is left: the stills stay, and a still that failed may be tried again.
  again() {
    this.failed = false;
  }
}
// The stills of the cards, and the stills of the menu places (heroes in their pods, the tiles of the workshop, the
// hero on the level map). Both live across scenes, so a place that is entered again makes none; they are given back
// when a match starts and when the size of the screen changes.
export const cardStills = new StillCache();
// 240 hold the tiles of all heroes on the hero page beside the row of the hall; on a large screen the bytes end it first.
export const menuStills = new StillCache({ count: 240 });
const cardWaits = new Map(); // the stills of cards that are missing or coming up (fadeInStill)
whenMenusEnd(() => {
  cardStills.clear();
  menuStills.clear();
  cardWaits.clear();
  shades.clear();
  backs.clear();
});

// ---------- what stands in for a still ----------
// The shape of the hero in its own light colour, from its mesh as it stands in a menu, without its toys. It is painted
// once per hero in 2D, so it is there before the graphics process has the shaders of the hero, and it may be drawn while
// a place travels. It is never black: a black shape says "not yours" (the hero that waits in the bubble).
const SHADE_PX = 160; // height of the picture
const SHADE_ALPHA = 0.35;
const DARK_ALPHA = 0.85; // of the black shape of a hero that comes later
const shades = new Map(); // hero id -> canvas, "<id>|dark" for a hero that comes later
function shadeOf(def, dark) {
  const { member } = def;
  const key = dark ? `${member.id}|dark` : member.id;
  if (shades.has(key)) return shades.get(key);
  if (typeof document === "undefined") return null;
  const mesh = readyMesh(meshOf(member), "big");
  if (!mesh) loadMesh(meshOf(member), "big"); // for a later frame
  if (!mesh) return null;
  const unit = SHADE_PX / STILL_BOX.h;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(STILL_BOX.w * unit);
  canvas.height = SHADE_PX;
  const c = canvas.getContext("2d", { willReadFrequently: true }); // painted by the CPU: thousands of small triangles
  const yaw = yawOf(member, true);
  const k = member.size * unit;
  const { pos, idx } = mesh;
  const at = new Float32Array((pos.length / 3) * 2);
  for (let i = 0; i < pos.length / 3; i += 1) {
    const [x, y] = rootTurn([pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], 0, 0, yaw);
    at[i * 2] = canvas.width / 2 + x * k;
    at[i * 2 + 1] = SHADE_PX - STILL_BOX.floor * unit - y * k;
  }
  c.beginPath();
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, d] = [idx[i] * 2, idx[i + 1] * 2, idx[i + 2] * 2];
    // Only the side that faces the player: with the back in the same path the two would cancel out.
    if ((at[b] - at[a]) * (at[d + 1] - at[a + 1]) - (at[d] - at[a]) * (at[b + 1] - at[a + 1]) >= 0) continue;
    c.moveTo(at[a], at[a + 1]);
    c.lineTo(at[b], at[b + 1]);
    c.lineTo(at[d], at[d + 1]);
  }
  if (!dark) c.fillStyle = TINTS[baseOf(member.id)];
  c.fill();
  if (!dark) c.strokeStyle = TINTS[baseOf(member.id)]; // closes the hairlines between the triangles
  c.lineWidth = 1;
  c.stroke();
  shades.set(key, canvas);
  return canvas;
}

// Draws the shape in the place of a still of the hero: x is its middle, bottom its feet, height of the whole picture.
// dark: a black shape, for a hero nobody has met yet. False when it is not loaded yet.
export function drawShade(ctx, def, x, bottom, height, { dark = false } = {}) {
  const shade = shadeOf(def, dark);
  if (!shade) return false;
  const width = (height * STILL_BOX.w) / STILL_BOX.h;
  const alpha = ctx.globalAlpha;
  ctx.globalAlpha = alpha * (dark ? DARK_ALPHA : SHADE_ALPHA);
  ctx.drawImage(shade, x - width / 2, bottom - height + (STILL_BOX.floor * height) / STILL_BOX.h, width, height);
  ctx.globalAlpha = alpha;
  return true;
}

// Draws still(); it says whether the picture was there. While it is not, shade() stands in, and the picture then comes
// up over it in MOTION.heroInMs. waits: a Map of the caller, key -> null while missing, then the ms of the first frame.
export function fadeInStill(ctx, waits, key, now, shade, still) {
  if (!waits.has(key)) {
    if (still()) return;
    waits.set(key, null);
    shade();
    return;
  }
  const from = waits.get(key);
  const t = from === null ? 0 : Math.min(1, (now - from) / MOTION.heroInMs);
  const alpha = ctx.globalAlpha;
  if (t < 1) {
    ctx.globalAlpha = alpha * (1 - t * t); // the still covers it before it is gone
    shade();
  }
  ctx.globalAlpha = alpha * t;
  const drawn = still();
  ctx.globalAlpha = alpha;
  if (!drawn) {
    waits.set(key, null);
    if (t > 0) shade();
  } else if (from === null) waits.set(key, now);
  else if (t >= 1) waits.delete(key);
}

// colours: null for a card that is won; else the picture is a shape of light in these (inOneColour).
function snapshot(look, prop, colours, w, h, glowUp) {
  const def = getHeroDef(look);
  const pose = colours ? "idle" : "win";
  const take = () => {
    const still = heroLayer.snapshot(def, pose, w, h, { glowUp, rim: COLORS.text });
    return still && colours ? inOneColour(still, colours) : still;
  };
  if (!prop || !heroLayer.isAvailable()) return take();
  if (!heroLayer.isBuilt("prop", () => buildProp(prop, 1))) return null;
  // The hero layer draws its whole scene, so a prop that stands in it for this call is in the picture too. It stands
  // above the top edge of the live view (y is up from 0), so the live picture does not show it.
  const rig = buildProp(prop, (RULES.rimPx * Math.max(1, heroLayer.size.dpr) * STILL_UNITS.h) / h);
  rig.root.position.set(...PROP_AT);
  heroLayer.scene.add(rig.root);
  try {
    return take();
  } finally {
    rig.dispose();
  }
}

// The still in one colour: its light and shade stay, its own colours go.
const SHAPE_LIFT = 0.28;
const SHAPE_ALPHA = 0.72; // of the shape, so the window shines through it
function inOneColour(still, [deep, tint]) {
  if (typeof OffscreenCanvas === "undefined") return still;
  const { width, height } = still;
  const canvas = new OffscreenCanvas(width, height);
  const c = canvas.getContext("2d");
  c.drawImage(still, 0, 0);
  c.globalCompositeOperation = "color";
  c.fillStyle = deep;
  c.fillRect(0, 0, width, height);
  c.globalCompositeOperation = "screen"; // and nothing of it stays dark
  c.globalAlpha = SHAPE_LIFT;
  c.fillStyle = tint;
  c.fillRect(0, 0, width, height);
  c.globalCompositeOperation = "destination-in";
  c.globalAlpha = SHAPE_ALPHA;
  c.drawImage(still, 0, 0);
  still.close();
  return canvas.transferToImageBitmap();
}

// ---------- text ----------
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
// "2026-12-12" -> "12 DEC"
const dateWords = (key) => `${Number(key.slice(8))} ${MONTHS[Number(key.slice(5, 7)) - 1]}`;

// The words of a card stand in the design box, so they turn and grow with it. Their size is the one the kit gives the
// same token at this scale of the screen (fontPx), in whole design px and never under it: 12 real px at 800x360 too.
const SMALLEST = 1 / TYPE.kMax; // the scale of 800x360: what a caller gets that names none
const sizeOf = (token, scale) => Math.ceil(fontPx(token, scale) / scale - 0.01);
const row = (text, size, color, { display = false, caps = true, weight = 600 } = {}) => ({ text, size, color, display, caps, weight, h: size + 3 });

function widthOf(ctx, text, { size, display, caps, weight }) {
  ctx.font = display ? displayFont(size) : textFont(size, weight);
  ctx.letterSpacing = caps ? `${trackingPx(size)}px` : "0px";
  const { width } = ctx.measureText(text);
  ctx.letterSpacing = "0px";
  return width;
}

// Breaks a row between words into as many rows as it needs, with no short word alone at the end.
function wrap(ctx, r, width) {
  const lines = [[]];
  for (const word of r.text.split(" ")) {
    const line = lines.at(-1);
    if (line.length && widthOf(ctx, [...line, word].join(" "), r) > width) lines.push([word]);
    else line.push(word);
  }
  const [a, b] = lines.slice(-2);
  const length = (words) => words.join(" ").length;
  while (b && length([a.at(-1), ...b]) <= length(a.slice(0, -1))) b.unshift(a.pop());
  return lines.map((words) => ({ ...r, text: words.join(" ") }));
}

const kindOf = (card) => getHeroDef(card.creature).kind; // "PLANET", "COMET"
// A line that does not fit goes closer together, without its letter spacing.
const fitted = (ctx, r, width) => (widthOf(ctx, r.text, r) <= width ? r : { ...r, caps: false });

// The rows on the base plate, top to bottom. `bar` marks the row that draws the progress bar.
const GROUP_GAP = 6;
function cardRows(ctx, card, state, { width, scale = SMALLEST, detail = false, lit = isCardLit(state, card) }) {
  if (width < FACE_W) return [];
  const big = width >= BIG_W;
  const inner = width - 2 * edgeOf(width) - 6;
  const creature = card.kind === "creature";
  const title = row(card.title, sizeOf(big || creature ? TYPE.t1 : TYPE.t2, scale), lit ? COLORS.text : COLORS.mutedOn, { display: true });
  const small = (text, color = COLORS.mutedOn) => row(text, sizeOf(TYPE.t2, scale), color);
  const head = wrap(ctx, title, inner).map((r) => fitted(ctx, r, inner));
  if (creature && big) head.push(fitted(ctx, small(kindOf(card)), inner)); // on a shelf there is room for the name only
  if (!detail) return head;

  // The detail side: groups of rows with a gap between them.
  const groups = [head];
  if (!lit) {
    const words = cardRule(state, card);
    const rule = small(`HOW: ${words}`, COLORS.text);
    const how = widthOf(ctx, rule.text, rule) <= inner ? [rule] : [small("HOW:"), ...wrap(ctx, small(words, COLORS.text), inner)];
    if (card.target > 1) {
      const { count, target } = cardProgress(state, card);
      how.push({ ...small(`${count} / ${target}`, COLORS.text), bar: count / target, h: 26 });
    }
    groups.push(how, ...cardHints(state, card).map((hint) => wrap(ctx, small(hint), inner)));
    if (creature && state.met.includes(card.creature)) groups.push([small("SEEN IN A MATCH", TINTS[card.creature])]);
  } else {
    if (creature && card.ready) groups.push(getHeroDef(card.creature).bio.flatMap((line) => wrap(ctx, row(line, sizeOf(TYPE.t2, scale), COLORS.text, { caps: false, weight: TYPE.bodyWeight }), inner)));
    else head.push(...wrap(ctx, small(cardRule(state, card)), inner));
    const facts = [];
    const finish = cardFinish(state, card);
    if (finish !== "plain") facts.push(finish.toUpperCase());
    if (creature) {
      const wins = state.heroWins[card.creature] ?? 0;
      facts.push(`${wins} ${wins === 1 ? "WIN" : "WINS"}`);
    }
    if (state.cardDates[card.id]) facts.push(dateWords(state.cardDates[card.id]));
    const line = () => small(facts.join(" · "), CARD_COLORS.frame);
    while (facts.length > 1 && widthOf(ctx, line().text, line()) > inner) facts.shift(); // the edge of the card says GOLD too
    if (facts.length) groups.push([line()]);
  }
  return groups.flatMap((rows, i) => rows.map((x, j) => (i > 0 && j === 0 ? { ...x, gap: GROUP_GAP } : x)));
}

// ---------- the parts of a card ----------
// The frame, and the gold line inside it on a GOLD or GLOW card. edgeOf: how far all of it reaches in from the outline;
// a picture stays inside.
const frameOf = (width) => (width >= BIG_W ? 6 : width >= FACE_W ? 4 : 3);
export const edgeOf = (width) => frameOf(width) + 2;
const TAG_DOWN = 3; // the tag with the count of a card that is not won yet hangs this far over its plate
const UNDER_TAG = 4; // and the words of the plate have their room from here on

// Where the plate starts, and the box the picture stands in (its floor is the feet line of the hero).
function cardBox(card, r, rows, { detail, lit, scale = SMALLEST }) {
  const big = r.width >= BIG_W;
  const edge = edgeOf(r.width);
  const base = rows.length ? edge + (big ? 8 : 2) : edge; // a face stands on its frame
  // On the front every plate has the room of two rows, so the heroes of a shelf stand at one height.
  const text = rows.reduce((h, x) => h + x.h + (x.gap ?? 0), 0);
  const line = sizeOf(TYPE.t2, scale) + 3;
  const tag = !detail && !lit && rows.length ? line + 2 : 0; // a front that is not won yet keeps the room of its count
  const plateY = r.y + r.height - base - (!rows.length ? 0 : detail ? text + 4 : Math.max(text, line * 2) + (tag ? UNDER_TAG + 1 : 2));
  const floor = plateY - (tag ? tag - TAG_DOWN + 2 : 3);
  const room = card.prop ? ROOM.prop : ROOM.creature;
  const unit = Math.min((floor - r.y - edge) / room.h, (r.width - 2 * edge - 4) / room.w); // 2 px of rim a side
  const top = plateY + (tag ? UNDER_TAG : 0);
  return { plateY, textY: top + (r.y + r.height - edge - top - text) / 2, floor, unit, tag };
}

function lightOf(c, x, y, r, colors) {
  const g = c.createRadialGradient(x, y, 1, x, y, r);
  colors.forEach((color, i) => g?.addColorStop(i / (colors.length - 1), color));
  return g;
}

// What stands still behind the picture and the words: the window in its light, the plate, the frame.
function paintBack(c, card, r, { plateY }, { lit, finish, plate }) {
  const { deep: own, tint } = lookOfCard(card);
  const deep = isNight(card) ? LOBBY.paint.nightTop : own;
  const cx = r.x + r.width / 2;
  const foot = r.y + r.height;
  c.save();
  cardPath(c, r, 1);
  c.fillStyle = deep;
  c.fill();
  c.clip();
  const sill = plate ? plateY : foot; // the lower end of the window
  c.fillStyle = vertical(c, r.y, sill, lit ? CARD_COLORS.evening : CARD_COLORS.eveningOff);
  c.fillRect(r.x, r.y, r.width, sill - r.y);
  c.fillStyle = lightOf(c, cx, r.y + (sill - r.y) * 0.6, r.width * 0.62, [withAlpha(tint, lit ? 0.6 : 0.2), withAlpha(tint, lit ? 0.2 : 0.07), withAlpha(tint, 0)]);
  c.fillRect(r.x, r.y, r.width, sill - r.y);
  if (isNight(card)) for (const [sx, sy, k] of NIGHT) star(c, r.x + r.width * sx, r.y + r.width * sy, r.width * k, lit ? CARD_COLORS.star : CARD_COLORS.starOff);
  if (plate) {
    for (const color of [deep, lit ? CARD_COLORS.plate : CARD_COLORS.plateOff]) { // the same light, dark enough for the words
      c.fillStyle = color;
      c.fillRect(r.x, plateY, r.width, foot - plateY);
    }
    c.fillStyle = withAlpha(tint, lit ? 0.9 : 0.35);
    c.fillRect(r.x, plateY, r.width, 1.4);
  }
  c.restore();
  const w = frameOf(r.width);
  c.lineWidth = w;
  c.strokeStyle = lit ? CARD_COLORS.frame : CARD_COLORS.frameOff;
  cardPath(c, r, w / 2);
  c.stroke();
  if (finish !== "plain") {
    c.lineWidth = 2;
    c.strokeStyle = CARD_COLORS.edge;
    cardPath(c, r, w + 1);
    c.stroke();
  }
}
const NIGHT = [[0.3, 0.26, 0.035], [0.5, 0.15, 0.05], [0.72, 0.28, 0.03]]; // stars in the window of a card "AT NIGHT", of the width

// The backs of the small cards are painted once and kept while the menus are open; the large one is painted live.
const backs = new Map();
function drawBack(ctx, card, r, box, px, look) {
  const key = `${card.kind}:${card.creature}:${isNight(card)}:${look.lit}:${look.finish}:${r.width}:${Math.round(box.plateY - r.y)}`;
  const back = r.width < BIG_W ? sprite(backs, key, px, r.width, r.height, 1, (c) => paintBack(c, card, { ...r, x: 0, y: 0 }, { plateY: box.plateY - r.y }, look)) : null;
  if (back) put(ctx, back, r.x, r.y);
  else paintBack(ctx, card, r, box, look);
}

// ---------- the card ----------
// Draws `card` for the save `state` in the rect `r` (from cardRect, in the units of ctx).
// px: device px per unit of ctx, `transform.scale * game.dpr`. It sizes the stills, so leave a press or turn scale out.
// scale: `transform.scale`, for the size of the words. turn: 0 is the front, 1 the detail side; a scene runs it over
// MOTION.revealMs. open: the one large card, the only one whose GLOW edge moves. live: a rig from `cardRig` is drawn over
// the glass, so the still is left out. lit: for the moment a card lights up; the default is what the save says. dim: 0..1,
// the alpha of the picture only; the text keeps its contrast. picture: false draws the stand-in (a scene that makes its
// stills over several frames).
export function drawCard(ctx, card, state, r, { px, scale = SMALLEST, turn = 0, open = false, live = false, lit = isCardLit(state, card), nowMs = 0, reduceFlashing = false, dim = 1, picture = true }) {
  const detail = turn >= 0.5;
  const rows = cardRows(ctx, card, state, { width: r.width, scale, detail, lit });
  const box = cardBox(card, r, rows, { detail, lit, scale });
  const cx = r.x + r.width / 2;
  const finish = lit ? cardFinish(state, card) : "plain";

  ctx.save();
  if (turn > 0 && turn < 1) {
    ctx.translate(cx, 0);
    ctx.scale(Math.max(0.01, Math.abs(Math.cos(turn * Math.PI))), 1);
    ctx.translate(-cx, 0);
  }
  if (open && finish === "glow") glowLight(ctx, r, reduceFlashing ? 0 : nowMs);
  drawBack(ctx, card, r, box, px, { lit, finish, plate: rows.length > 0 });
  if (card.robot) drawRank(ctx, card, r, box, cx, lit, px, dim);
  else if (card.ready && !(live && detail)) drawStill(ctx, card, state, box, cx, lit, px, dim, picture);
  if (box.tag && card.target > 1) drawTag(ctx, cardProgress(state, card), cx, box, { scale, look: lookOfCard(card) });
  let y = box.textY;
  for (const line of rows) {
    y += line.gap ?? 0;
    label(ctx, line.text, cx, y + (line.bar === undefined ? line.h / 2 + 1 : 9), { ...line, align: "center" });
    if (line.bar !== undefined) bar(ctx, rect(r.x + r.width * 0.2, y + 18, r.width * 0.6, 5), line.bar, lookOfCard(card).tint);
    y += line.h;
  }
  ctx.restore();
}

// How far a card is: its count on a tag over the edge of the plate, which fills up with the colour of the card.
function drawTag(ctx, { count, target }, cx, { plateY, tag }, { scale, look }) {
  const words = row(`${count} / ${target}`, sizeOf(TYPE.t2, scale), COLORS.text);
  const width = Math.max(58, widthOf(ctx, words.text, words) + 14);
  const r = rect(cx - width / 2, plateY + TAG_DOWN - tag, width, tag);
  panel(ctx, r, { fill: COLORS.dialog, stroke: null, radius: RADII.bar });
  if (count) panel(ctx, { ...r, width: Math.max(RADII.bar * 2, (width * count) / target) }, { fill: withAlpha(look.deep, 0.5), stroke: null, radius: RADII.bar });
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.width, r.height, RADII.bar);
  ctx.strokeStyle = withAlpha(look.tint, 0.6);
  ctx.lineWidth = 1;
  ctx.stroke();
  label(ctx, words.text, cx, r.y + tag / 2 + 0.5, { ...words, align: "center" });
}

// The robot of a rank, painted: it needs no still.
const ROBOT = Object.freeze({ head: 0.29, foot: 1.05, wash: 0.55 }); // the radius of its head, of the height of the window; its middle over the floor, of the radius
function drawRank(ctx, card, r, { floor }, cx, lit, px, dim) {
  const size = Math.round((floor - r.y) * ROBOT.head);
  ctx.save();
  ctx.globalAlpha *= lit ? dim : dim * SHAPE_ALPHA;
  drawRobot(ctx, robotHead(backs, px, card.robot, size, lit ? null : withAlpha(lookOfCard(card).tint, ROBOT.wash)), cx, floor - size * ROBOT.foot);
  ctx.restore();
}

// The hero in use with the toys and the colour a road card gives.
const giftLook = (state, { things, colour }) =>
  heroLookId(bodyOf(state), things.reduce((world, id) => sizeThing(addThing(world, id), id, 2), { ...EMPTY_WORLD, colour }));

// The still a card shows in its box: what it shows, its size, and its cache key. A card "AT NIGHT" shows its hero with
// its night lights on (DDC 7.9). A card without a hero shows the player's own, in its world, and a family card one of that
// family: the player's own when it is of it, else the first. tint: the one colour of a card that is not won yet.
function stillOf(card, state, box, lit, px) {
  const own = state.equipped.hero;
  const hero = !card.heroes || card.heroes.includes(own) ? own : card.heroes[0];
  const look = card.look ? giftLook(state, card.look) : lookOf(state, card.creature ?? hero);
  const glowUp = lit && (card.creature ? isNight(card) : wearsGlowUp(state, hero)); // the lights would be spots on a shape
  const { deep, tint } = lookOfCard(card);
  const colours = lit ? null : [deep, tint];
  const w = (card.prop ? STILL_UNITS.prop : STILL_UNITS.creature) * box.unit;
  const h = STILL_UNITS.h * box.unit;
  const pw = Math.round(w * px);
  const ph = Math.round(h * px);
  return { key: `${look} ${card.prop} ${colours} ${glowUp} ${pw}x${ph}`, look, glowUp, colours, w, h, pw, ph };
}

// The cache key of the still that `drawCard` with these options draws: one key for the card and for a scene that counts
// the stills it makes in a frame (the Star Book). Null for a card that needs none.
export function stillKey(ctx, card, state, r, { px, scale = SMALLEST, turn = 0, lit = isCardLit(state, card) }) {
  if (card.robot) return null;
  const detail = turn >= 0.5;
  const rows = cardRows(ctx, card, state, { width: r.width, scale, detail, lit });
  return stillOf(card, state, cardBox(card, r, rows, { detail, lit, scale }), lit, px).key;
}

function drawStill(ctx, card, state, box, cx, lit, px, dim, picture) {
  const { key, look, glowUp, colours, w, h, pw, ph } = stillOf(card, state, box, lit, px);
  const x = cx - (card.prop ? PROP_SHIFT * box.unit : 0);
  const alpha = ctx.globalAlpha;
  ctx.globalAlpha = alpha * dim;
  const shade = () => drawShade(ctx, getHeroDef(look), x, box.floor - (STILL_BOX.floor * h) / STILL_BOX.h, h);
  fadeInStill(ctx, cardWaits, key, clockMs(), shade, () => {
    const still = picture ? cardStills.get(key, () => snapshot(look, card.prop, colours, pw, ph, glowUp)) : null;
    if (still) ctx.drawImage(still, x - w / 2, box.floor - h, w, h);
    return Boolean(still);
  });
  ctx.globalAlpha = alpha;
}

// A soft light round the outside of an opened GLOW card, brighter on one side. The bright side goes round in 4 s and
// rests with reduceFlashing (DDC 4.4). The strokes lie over each other, so the light fades out; all together they change by
// 0.15 or less at any point (CARD_COLORS.glowLow and glowHigh are one stroke).
export const GLOW_WIDTHS = Object.freeze([24, 22, 20, 18, 16, 14, 12, 10, 8, 6, 4]);
function glowLight(ctx, r, nowMs) {
  const a = ((nowMs % MOTION.glowTurnMs) / MOTION.glowTurnMs) * Math.PI * 2 - Math.PI / 4;
  const cx = r.x + r.width / 2;
  const cy = r.y + r.height / 2;
  const dx = Math.cos(a) * r.height * 0.6;
  const dy = Math.sin(a) * r.height * 0.6;
  const g = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
  g.addColorStop(0, CARD_COLORS.glowLow);
  g.addColorStop(1, CARD_COLORS.glowHigh);
  ctx.strokeStyle = g;
  ctx.lineJoin = "round";
  cardPath(ctx, r);
  for (const width of GLOW_WIDTHS) {
    ctx.lineWidth = width;
    ctx.stroke();
  }
  ctx.lineJoin = "miter";
}

// Where the live creature of an opened lit creature card stands on its detail side, for ScreenBase.renderHeroes:
// { heroId, x, feetY, rig }. Null for every other card: those keep their still. It does not turn with the card, so draw it
// (and pass `live`) only when the turn is done.
export function cardRig(ctx, card, state, r, { scale = SMALLEST } = {}) {
  if (card.kind !== "creature" || !card.ready || !isCardLit(state, card)) return null;
  const rows = cardRows(ctx, card, state, { width: r.width, scale, detail: true, lit: true });
  const box = cardBox(card, r, rows, { detail: true, lit: true, scale });
  return { heroId: lookOf(state, card.creature), x: r.x + r.width / 2, feetY: box.floor - 0.1 * box.unit, rig: HERO_RIG_HEIGHT_UNITS * box.unit };
}
