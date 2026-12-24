// Draws one lantern card (DDC 7.7): a lantern window, 3 : 4, with an arched top and a flat base. The front is the
// creature in its win pose with its name; the detail side has the bio or the rule. What a card is and when it is earned
// comes from src/hero/lantern/cards.js. The pictures are stills from the hero layer, kept in one small cache.
import { cardFinish, cardHints, cardProgress } from "../hero/lantern/cards.js";
import { EMPTY_WORLD, addThing, sizeThing } from "../hero/dots/world.js";
import { glowUpOfCard, wearsGlowUp } from "../hero/lantern/glowups.js";
import { RULES } from "../hero/lantern/rules.js";
import { kindled } from "../hero/roster.js";
import { HERO_RIG_HEIGHT_UNITS, STILL_BOX, getHeroDef, heroLayer, heroLookId, lookOf } from "../scenes/versus/versusHeroLayer.js";
import { readyMesh } from "../hero/dots/load.js";
import { rootTurn, yawOf } from "../hero/dots/motion.js";
import { CARD_COLORS, COLORS, MOTION, TINTS, TYPE, displayFont, textFont, trackingPx, withAlpha } from "../theme/tokens.js";
import { buildProp } from "./cardProps.js";
import { busy, whenMenusEnd } from "./placeCache.js";
import { bar, label, rect } from "./uiKit.js";

export const GRID_CARD_W = 88; // 88 x 117 in the Lantern Book
export const DETAIL_CARD_W = 264; // 264 x 352, the opened card; 225 x 300 is the smallest that holds every text
export const FACE_W = 72; // under this width a card is the picture only: no text of 11 px fits
const BIG_W = 160; // from this width the name is TYPE.t1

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
});

// ---------- what stands in for a still ----------
// A dark silhouette of the hero, from its mesh as it stands in a menu, without its toys. It is painted once per hero in
// 2D, so it is there before the graphics process has the shaders of the hero, and it may be drawn while a place travels.
const SHADE_PX = 160; // height of the picture
const shades = new Map(); // hero id -> canvas
function shadeOf(def) {
  const { member } = def;
  if (shades.has(member.id)) return shades.get(member.id);
  const mesh = readyMesh(member.id, "big");
  if (!mesh || typeof document === "undefined") return null;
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
  c.fillStyle = COLORS.dialog;
  c.fill();
  c.strokeStyle = COLORS.dialog; // closes the hairlines between the triangles
  c.lineWidth = 1;
  c.stroke();
  shades.set(member.id, canvas);
  return canvas;
}

// Draws the silhouette in the place of a still of the hero: x is its middle, bottom its feet, height of the whole
// picture. False when the shape is not loaded yet.
export function drawShade(ctx, def, x, bottom, height) {
  const shade = shadeOf(def);
  if (!shade) return false;
  const width = (height * STILL_BOX.w) / STILL_BOX.h;
  ctx.drawImage(shade, x - width / 2, bottom - height + (STILL_BOX.floor * height) / STILL_BOX.h, width, height);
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

function snapshot(look, prop, lit, w, h, glowUp) {
  const def = getHeroDef(look);
  const pose = lit ? "win" : "unlit";
  if (!prop || !heroLayer.isAvailable()) return heroLayer.snapshot(def, pose, w, h, { glowUp, rim: COLORS.text });
  if (!heroLayer.isBuilt("prop", () => buildProp(prop, true, 1))) return null;
  // The hero layer draws its whole scene, so a prop that stands in it for this call is in the picture too. It stands
  // above the top edge of the live view (y is up from 0), so the live picture does not show it.
  const rig = buildProp(prop, lit, (RULES.rimPx * Math.max(1, heroLayer.size.dpr) * STILL_UNITS.h) / h);
  rig.root.position.set(...PROP_AT);
  heroLayer.scene.add(rig.root);
  try {
    return heroLayer.snapshot(def, pose, w, h, { glowUp, rim: COLORS.text });
  } finally {
    rig.dispose();
  }
}

// ---------- text ----------
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
// "2026-12-12" -> "12 DEC"
const dateWords = (key) => `${Number(key.slice(8))} ${MONTHS[Number(key.slice(5, 7)) - 1]}`;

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

const isMet = (state, card, lit) => !lit && card.kind === "creature" && state.met.includes(card.creature);
const tintOf = (card) => TINTS[card.creature];

// The rows on the base plate, top to bottom. `bar` marks the row that draws the progress bar.
const GROUP_GAP = 6;
function cardRows(ctx, card, state, { width, detail = false, lit = isCardLit(state, card) }) {
  if (width < FACE_W) return [];
  const inner = width - 18; // clear of the gold edge
  const title = row(card.title, width >= BIG_W ? TYPE.t1 : TYPE.t2, lit ? COLORS.text : COLORS.muted, { display: true });
  const small = (text, color = COLORS.muted) => row(text, TYPE.min, color);
  const creature = card.kind === "creature";
  const met = isMet(state, card, lit);

  if (!detail) {
    const rows = wrap(ctx, title, inner);
    if (creature && met) rows.push(small("MET", tintOf(card)));
    else if (creature) rows.push(fitted(ctx, small(kindOf(card)), inner));
    return rows;
  }

  // The detail side: groups of rows with a gap between them.
  const head = wrap(ctx, title, inner);
  if (creature) head.push(fitted(ctx, small(kindOf(card)), inner));
  if (met) head.push(small("MET", tintOf(card)));
  const groups = [head];
  if (!lit) {
    const rule = small(`LIGHT IT UP: ${card.rule}`, COLORS.text);
    const how = widthOf(ctx, rule.text, rule) <= inner ? [rule] : [small("LIGHT IT UP:", COLORS.text), ...wrap(ctx, small(card.rule, COLORS.text), inner)];
    if (card.target > 1) {
      const { count, target } = cardProgress(state, card);
      how.push({ ...small(`${count} / ${target}`, COLORS.text), bar: count / target, h: 24 });
    }
    groups.push(how, ...cardHints(state, card).map((hint) => wrap(ctx, small(hint), inner)));
  } else {
    if (creature && card.ready) groups.push(getHeroDef(card.creature).bio.flatMap((line) => wrap(ctx, row(line, TYPE.t2, COLORS.text, { caps: false, weight: 500 }), inner)));
    else head.push(...wrap(ctx, small(card.rule), inner));
    const facts = [];
    const finish = cardFinish(state, card);
    if (finish !== "plain") facts.push(finish.toUpperCase());
    if (creature) {
      const wins = state.heroWins[card.creature] ?? 0;
      facts.push(`${wins} ${wins === 1 ? "WIN" : "WINS"}`);
    }
    if (state.cardDates[card.id]) facts.push(dateWords(state.cardDates[card.id]));
    if (facts.length) groups.push([small(facts.join(" · "), CARD_COLORS.frame)]);
  }
  return groups.flatMap((rows, i) => rows.map((x, j) => (i > 0 && j === 0 ? { ...x, gap: GROUP_GAP } : x)));
}

// Where the plate starts, and the box the picture stands in (its floor is the creature's feet line).
function cardBox(card, r, rows, { detail, lit }) {
  const base = rows.length ? (r.width >= BIG_W ? 18 : 10) : 5; // a face stands on the gold edge
  // On the front every plate has the room of two rows, so the creatures of a shelf stand at one height.
  const text = rows.reduce((h, x) => h + x.h + (x.gap ?? 0), 0);
  const twoRows = rows.length ? rows[0].h * 2 : 0;
  const plateY = r.y + r.height - base - (detail ? text : Math.max(text, twoRows));
  const floor = plateY - (!detail && !lit && rows.length ? 19 : 3); // an unlit front keeps the room of its count
  const room = card.prop ? ROOM.prop : ROOM.creature;
  const unit = Math.min((floor - r.y - 2) / room.h, (r.width - 14) / room.w); // 5 px of edge and 2 px of rim a side
  return { plateY, textY: plateY + (r.y + r.height - plateY - text) / 2 - 1, floor, unit };
}

// ---------- the card ----------
// Draws `card` for the save `state` in the rect `r` (from cardRect, in the units of ctx).
// px: device px per unit of ctx, `transform.scale * game.dpr`. It sizes the stills, so leave a press or turn scale out.
// turn: 0 is the front, 1 the detail side; a scene runs it over MOTION.revealMs. open: the one large card, the only one
// whose GLOW edge moves. live: a rig from `cardRig` is drawn over the glass, so the still is left out.
// lit: for the moment a card lights up; the default is what the save says. dim: 0..1, the alpha of the picture only; the
// text keeps its contrast. picture: false draws a silhouette (a scene that makes its stills over several frames).
export function drawCard(ctx, card, state, r, { px, turn = 0, open = false, live = false, lit = isCardLit(state, card), nowMs = 0, reduceFlashing = false, dim = 1, picture = true }) {
  const detail = turn >= 0.5;
  const rows = cardRows(ctx, card, state, { width: r.width, detail, lit });
  const counted = !detail && !lit && card.target > 1 && rows.length > 0;
  const box = cardBox(card, r, rows, { detail, lit });
  const cx = r.x + r.width / 2;
  const finish = lit ? cardFinish(state, card) : "plain";

  ctx.save();
  if (turn > 0 && turn < 1) {
    ctx.translate(cx, 0);
    ctx.scale(Math.max(0.01, Math.abs(Math.cos(turn * Math.PI))), 1);
    ctx.translate(-cx, 0);
  }
  if (open && finish === "glow") glowLight(ctx, r, reduceFlashing ? 0 : nowMs);

  // glass: opaque and neutral, with a little light behind a lit creature and the tint behind a met one
  ctx.save();
  cardPath(ctx, r);
  ctx.fillStyle = COLORS.bg;
  ctx.fill();
  ctx.fillStyle = COLORS.surface2;
  ctx.fill();
  ctx.clip();
  const met = isMet(state, card, lit);
  if (lit || met) {
    const cy = r.y + (box.plateY - r.y) * 0.6;
    const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, r.width * 0.6);
    const color = met ? tintOf(card) : COLORS.structure;
    g.addColorStop(0, withAlpha(color, met ? 0.08 : 0.3));
    g.addColorStop(1, withAlpha(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(r.x, r.y, r.width, r.height);
  }
  if (card.ready && !(live && detail)) drawStill(ctx, card, state, box, cx, lit, px, dim, picture);
  if (rows.length) {
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(r.x, box.plateY, r.width, r.y + r.height - box.plateY);
    ctx.fillStyle = COLORS.surface2;
    ctx.fillRect(r.x, box.plateY, r.width, r.y + r.height - box.plateY);
    ctx.fillStyle = withAlpha(CARD_COLORS.frame, 0.5);
    ctx.fillRect(r.x, box.plateY, r.width, 1);
  }
  ctx.restore();

  if (counted) {
    const { count, target } = cardProgress(state, card);
    label(ctx, `${count} / ${target}`, cx, box.plateY - 12, { size: TYPE.min, align: "center" });
    bar(ctx, rect(r.x + 10, box.plateY - 5, r.width - 20, 3), count / target, CARD_COLORS.frame);
  }
  let y = box.textY;
  for (const line of rows) {
    y += line.gap ?? 0;
    const textY = y + (line.bar === undefined ? line.h / 2 + 1 : 8);
    label(ctx, line.text, cx, textY, { ...line, align: "center" });
    if (line.bar !== undefined) bar(ctx, rect(r.x + r.width * 0.2, y + 16, r.width * 0.6, 4), line.bar, CARD_COLORS.frame);
    y += line.h;
  }

  ctx.lineWidth = 2;
  ctx.strokeStyle = CARD_COLORS.frame;
  cardPath(ctx, r, 1);
  ctx.stroke();
  if (finish !== "plain") {
    ctx.strokeStyle = CARD_COLORS.edge;
    cardPath(ctx, r, 4);
    ctx.stroke();
  }
  ctx.restore();
}

// The hero in use with the toys and the colour a road card gives.
const giftLook = (state, { things, colour }) =>
  heroLookId(state.equipped.hero, things.reduce((world, id) => sizeThing(addThing(world, id), id, 2), { ...EMPTY_WORLD, colour }));

// The still a card shows in its box: what it shows, its size, and its cache key. A card "AT NIGHT" shows its hero with
// its night lights on (DDC 7.9). A card without a hero shows the player's own, in its world.
function stillOf(card, state, box, lit, px) {
  const { hero } = state.equipped;
  const look = card.look ? giftLook(state, card.look) : lookOf(state, card.creature ?? hero);
  const glowUp = card.creature ? glowUpOfCard(card.id) !== null : wearsGlowUp(state, hero);
  const w = (card.prop ? STILL_UNITS.prop : STILL_UNITS.creature) * box.unit;
  const h = STILL_UNITS.h * box.unit;
  const pw = Math.round(w * px);
  const ph = Math.round(h * px);
  return { key: `${look} ${card.prop} ${lit} ${glowUp} ${pw}x${ph}`, look, glowUp, w, h, pw, ph };
}

// The cache key of the still that `drawCard` with these options draws: one key for the card and for a scene that counts
// the stills it makes in a frame (the Lantern Book).
export function stillKey(ctx, card, state, r, { px, turn = 0, lit = isCardLit(state, card) }) {
  const detail = turn >= 0.5;
  const rows = cardRows(ctx, card, state, { width: r.width, detail, lit });
  return stillOf(card, state, cardBox(card, r, rows, { detail, lit }), lit, px).key;
}

function drawStill(ctx, card, state, box, cx, lit, px, dim, picture) {
  const { key, look, glowUp, w, h, pw, ph } = stillOf(card, state, box, lit, px);
  const x = cx - (card.prop ? PROP_SHIFT * box.unit : 0);
  const alpha = ctx.globalAlpha;
  ctx.globalAlpha = alpha * dim;
  const shade = () => drawShade(ctx, getHeroDef(look), x, box.floor - (STILL_BOX.floor * h) / STILL_BOX.h, h);
  fadeInStill(ctx, cardWaits, key, clockMs(), shade, () => {
    const still = picture ? cardStills.get(key, () => snapshot(look, card.prop, lit, pw, ph, glowUp)) : null;
    if (still) ctx.drawImage(still, x - w / 2, box.floor - h, w, h);
    return Boolean(still);
  });
  ctx.globalAlpha = alpha;
}

// A soft light round the outside of an opened GLOW card, brighter on one side. The bright side goes round in 4 s and
// rests with reduceFlashing (DDC 4.4). The strokes lie over each other, so the light fades out; `low` and `high` are the
// alpha of one stroke, and all together change by 0.15 or less at any point.
export const GLOW_LIGHT = Object.freeze({ periodMs: 4000, widths: Object.freeze([24, 22, 20, 18, 16, 14, 12, 10, 8, 6, 4]), low: 0.03, high: 0.047 });
function glowLight(ctx, r, nowMs) {
  const a = ((nowMs % GLOW_LIGHT.periodMs) / GLOW_LIGHT.periodMs) * Math.PI * 2 - Math.PI / 4;
  const cx = r.x + r.width / 2;
  const cy = r.y + r.height / 2;
  const dx = Math.cos(a) * r.height * 0.6;
  const dy = Math.sin(a) * r.height * 0.6;
  const g = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
  g.addColorStop(0, withAlpha(CARD_COLORS.edge, GLOW_LIGHT.low));
  g.addColorStop(1, withAlpha(CARD_COLORS.edge, GLOW_LIGHT.high));
  ctx.strokeStyle = g;
  ctx.lineJoin = "round";
  cardPath(ctx, r);
  for (const width of GLOW_LIGHT.widths) {
    ctx.lineWidth = width;
    ctx.stroke();
  }
  ctx.lineJoin = "miter";
}

// Where the live creature of an opened lit creature card stands on its detail side, for ScreenBase.renderHeroes:
// { heroId, x, feetY, rig }. Null for every other card: those keep their still. It does not turn with the card, so draw it
// (and pass `live`) only when the turn is done.
export function cardRig(ctx, card, state, r) {
  if (card.kind !== "creature" || !card.ready || !isCardLit(state, card)) return null;
  const rows = cardRows(ctx, card, state, { width: r.width, detail: true, lit: true });
  const box = cardBox(card, r, rows, { detail: true, lit: true });
  return { heroId: lookOf(state, card.creature), x: r.x + r.width / 2, feetY: box.floor - 0.1 * box.unit, rig: HERO_RIG_HEIGHT_UNITS * box.unit };
}
