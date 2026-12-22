// Draws one lantern card (DDC 7.7): a lantern window, 3 : 4, with an arched top and a flat base. The front is the
// creature in its win pose with its name; the detail side has the bio or the rule. What a card is and when it is earned
// comes from src/hero/lantern/cards.js. The pictures are stills from the hero layer, kept in one small cache.
import { cardFinish, cardHints, cardProgress } from "../hero/lantern/cards.js";
import { buildLantern } from "../hero/lantern/buildLantern.js";
import { glowUpOfCard, wearsGlowUp } from "../hero/lantern/glowups.js";
import { RULES } from "../hero/lantern/rules.js";
import { ROSTER, kindled } from "../hero/roster.js";
import { HERO_RIG_HEIGHT_UNITS, STILL_BOX, getHeroDef, heroLayer, heroLookId } from "../scenes/versus/versusHeroLayer.js";
import { CARD_COLORS, COLORS, KIN, TYPE, displayFont, textFont, trackingPx, withAlpha } from "../theme/tokens.js";
import { bar, label, rect } from "./uiKit.js";

export const GRID_CARD_W = 88; // 88 x 117 in the Lantern Book
export const DETAIL_CARD_W = 264; // 264 x 352, the opened card; 225 x 300 is the smallest that holds every text
export const FACE_W = 72; // under this width a card is the picture only: no text of 11 px fits
const BIG_W = 160; // from this width the name is TYPE.t1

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

// ---------- props (D-19) ----------
// One small thing per id in CARD_PROPS, in the part format of creatures.js: it gets the same toon look and outline.
// Feet at 0, about one unit wide. Only token colours.
const PROP_COLORS = {
  brass: CARD_COLORS.frame, gold: CARD_COLORS.edge, steel: COLORS.structure, dark: COLORS.dim, pale: COLORS.text,
  amber: KIN.wick, peach: KIN.oil, rose: KIN.paper, lemon: KIN.filament, light: KIN.filament,
};
const Q = Math.PI / 2;
const part = (prim, d, p, c, r, sc) => ({ role: "body", prim, d, p, c, r, sc });
const wheels = (xs, z) => xs.map((x) => part("cyl", [0.15, 0.15, 0.12, 14], [x, 0.15, z], "dark", [Q, 0, 0]));

export const PROPS = Object.freeze({
  cup: [ // a trophy cup that holds light
    part("cyl", [0.26, 0.32, 0.14, 18], [0, 0.07, 0], "brass"),
    part("cyl", [0.07, 0.12, 0.3, 12], [0, 0.28, 0], "brass"),
    part("cyl", [0.42, 0.17, 0.52, 20], [0, 0.68, 0], "gold"),
    part("torus", [0.17, 0.045, 6, 16], [-0.43, 0.72, 0], "brass"),
    part("torus", [0.17, 0.045, 6, 16], [0.43, 0.72, 0], "brass"),
    part("sphere", [0.36], [0, 0.96, 0], "light", undefined, [1, 0.72, 1]),
  ],
  lamp: [ // a desk lamp that is on
    part("cyl", [0.28, 0.32, 0.1, 18], [0, 0.05, 0], "steel"),
    part("cyl", [0.045, 0.045, 0.72, 8], [0, 0.42, 0], "steel"),
    part("sphere", [0.2], [0, 0.74, 0], "light"),
    part("cyl", [0.2, 0.46, 0.4, 20], [0, 0.98, 0], "brass"),
  ],
  cap: [
    part("cyl", [0.54, 0.54, 0.07, 22], [0, 0.04, 0], "peach"),
    part("cyl", [0.31, 0.35, 0.56, 20], [0, 0.34, 0], "peach"),
    part("cyl", [0.365, 0.37, 0.13, 20], [0, 0.15, 0], "dark"),
  ],
  paint: [ // an open bucket with a run of paint
    part("cyl", [0.4, 0.34, 0.66, 20], [0, 0.33, 0], "steel"),
    part("cyl", [0.43, 0.43, 0.08, 20], [0, 0.66, 0], "pale"),
    part("sphere", [0.38], [0, 0.69, 0], "rose", undefined, [1, 0.28, 1]),
    part("capsule", [0.07, 0.26], [0.04, 0.52, 0.4], "rose"),
    part("capsule", [0.06, 0.1], [0.2, 0.6, 0.37], "rose"),
    part("torus", [0.4, 0.025, 6, 20, Math.PI], [0, 0.68, 0], "dark"),
  ],
  crate: [
    part("box", [0.72, 0.74, 0.72], [0, 0.4, 0], "peach"),
    ...[0.08, 0.72].map((y) => part("box", [0.82, 0.14, 0.82], [0, y, 0], "brass")),
    part("box", [0.1, 0.72, 0.04], [0, 0.4, 0.37], "brass", [0, 0, 0.84]),
  ],
  bell: [
    part("torus", [0.11, 0.04, 6, 16], [0, 1.02, 0], "steel"),
    part("sphere", [0.27], [0, 0.72, 0], "gold"),
    part("cyl", [0.27, 0.42, 0.48, 20], [0, 0.48, 0], "gold"),
    part("cyl", [0.5, 0.5, 0.09, 22], [0, 0.23, 0], "brass"),
    part("sphere", [0.11], [0, 0.12, 0], "dark"),
  ],
  mug: [
    part("cyl", [0.36, 0.33, 0.72, 20], [-0.08, 0.36, 0], "pale"),
    part("cyl", [0.37, 0.37, 0.1, 20], [-0.08, 0.4, 0], "peach"),
    part("torus", [0.19, 0.055, 6, 16], [0.34, 0.38, 0], "pale"),
  ],
  chair: [ // an office chair on wheels
    ...[0, Math.PI / 3, (2 * Math.PI) / 3].map((a) => part("box", [0.74, 0.06, 0.09], [0, 0.12, 0], "dark", [0, a, 0])),
    ...[-0.34, 0, 0.34].map((x) => part("sphere", [0.07], [x, 0.06, x ? 0 : 0.32], "dark")),
    part("cyl", [0.05, 0.05, 0.34, 8], [0, 0.3, 0], "steel"),
    part("rbox", [0.68, 0.15, 0.6, 0.06], [0, 0.5, 0], "peach"),
    part("box", [0.08, 0.34, 0.08], [-0.34, 0.68, 0], "steel"),
    part("rbox", [0.14, 0.58, 0.56, 0.06], [-0.36, 0.96, 0], "peach", [0, 0, 0.12]),
  ],
  forklift: [
    part("rbox", [0.62, 0.36, 0.5, 0.06], [-0.16, 0.36, 0], "amber"),
    part("box", [0.2, 0.2, 0.46], [-0.36, 0.6, 0], "amber"),
    ...[-0.42, 0.1].map((x) => part("box", [0.05, 0.56, 0.05], [x, 0.8, 0.2], "dark")),
    part("box", [0.62, 0.06, 0.5], [-0.16, 1.08, 0], "dark"),
    part("box", [0.08, 1.02, 0.4], [0.24, 0.58, 0], "steel"),
    part("box", [0.3, 0.06, 0.4], [0.42, 0.2, 0], "steel"),
    ...wheels([-0.36, 0.06], 0.24),
  ],
  chicken: [ // a rubber chicken that stands up straight
    ...[-0.1, 0.1].map((x) => part("cyl", [0.03, 0.03, 0.26, 6], [x, 0.14, 0], "amber")),
    ...[-0.07, 0.13].map((x) => part("box", [0.17, 0.05, 0.12], [x, 0.03, 0.03], "amber")),
    part("sphere", [0.31], [0, 0.46, 0], "lemon", undefined, [1, 0.95, 0.85]),
    part("cyl", [0.11, 0.18, 0.4, 12], [0.06, 0.82, 0], "lemon", [0, 0, -0.1]),
    part("sphere", [0.17], [0.09, 1.04, 0], "lemon"),
    part("cone", [0.075, 0.22, 10], [0.33, 1.02, 0], "amber", [0, 0, -Q]),
    ...[[0, 1.2], [0.1, 1.24], [0.19, 1.19]].map(([x, y]) => part("sphere", [0.065], [x, y, 0], "rose")),
    part("sphere", [0.035], [0.16, 1.09, 0.15], "dark"),
    part("cone", [0.13, 0.3, 10], [-0.34, 0.58, 0], "lemon", [0, 0, 0.9]),
  ],
  cuckoo: [ // a clock house with its bird out
    part("box", [0.66, 0.62, 0.36], [0, 0.46, 0], "peach"),
    ...[-1, 1].map((s) => part("box", [0.58, 0.1, 0.48], [s * 0.2, 0.9, 0], "brass", [0, 0, s * -0.7])),
    part("cyl", [0.2, 0.2, 0.06, 20], [0, 0.4, 0.2], "pale", [Q, 0, 0]),
    part("box", [0.03, 0.15, 0.03], [0, 0.46, 0.25], "dark"),
    part("box", [0.11, 0.03, 0.03], [0.05, 0.4, 0.25], "dark"),
    part("sphere", [0.12], [0.02, 0.8, 0.32], "lemon"),
    part("cone", [0.045, 0.12, 8], [0.17, 0.8, 0.34], "amber", [0, 0, -Q]),
    ...[-0.14, 0.14].map((x) => part("capsule", [0.05, 0.1], [x, 0.11, 0.1], "brass")),
  ],
  clock: [ // a round clock whose hands hang down
    part("cyl", [0.5, 0.5, 0.16, 26], [0, 0.6, 0], "pale", [Q, 0, 0]),
    part("torus", [0.5, 0.06, 8, 28], [0, 0.6, 0.02], "brass"),
    part("box", [0.05, 0.32, 0.04], [0.06, 0.46, 0.12], "dark", [0, 0, 0.35]),
    part("box", [0.05, 0.24, 0.04], [-0.06, 0.5, 0.12], "dark", [0, 0, -0.5]),
    part("sphere", [0.05], [0, 0.6, 0.12], "dark"),
    ...[[0, 1], [0.4, 0.6], [0, 0.2], [-0.4, 0.6]].map(([x, y]) => part("box", [0.05, 0.05, 0.03], [x, y, 0.1], "steel")),
    ...[-0.28, 0.28].map((x) => part("capsule", [0.06, 0.12], [x, 0.12, 0], "brass", [0, 0, x])),
  ],
});

const propDefs = new Map(Object.entries(PROPS).map(([id, parts]) => [id, {
  id: `prop-${id}`, colors: PROP_COLORS, groups: { body: { hull: true } }, parts: parts.map((p, i) => ({ id: String(i), ...p })),
}]));

// The prop in the light or in the dark, as `heroLayer.snapshot` shows a creature in its "win" and "unlit" poses. The
// outline is neutral: the red one belongs to the player's creature.
export function buildProp(id, lit) {
  const rig = buildLantern(propDefs.get(id));
  rig.materials.hull.color.set(lit ? COLORS.muted : COLORS.dim);
  if (lit) rig.materials.body.emissiveIntensity = 0.1;
  else for (const m of rig.materials.owned) if (m !== rig.materials.hull) m.color.set(COLORS.dim).multiplyScalar(0.25);
  return rig;
}

// ---------- stills ----------
const STILL_UNITS = { creature: STILL_BOX.w, prop: 3.9, h: STILL_BOX.h }; // what a still shows
// The room a picture needs, in units: the win of every creature, live or still, then stays inside the gold edge, under the
// arch too (tests/menuLayout.test.js measures it).
const ROOM = { creature: { w: 1.8, h: 3 }, prop: { w: 2.8, h: 3.1 } };
const PROP_AT = [1.25, 0.1, -1.2]; // beside and behind the creature, so a little higher
const PROP_SHIFT = 0.53; // the middle of creature and prop together

export class StillCache {
  constructor({ count = 24, bytes = 24 * 1024 * 1024 } = {}) {
    this.limit = { count, bytes };
    this.map = new Map(); // key -> bitmap, the last used at the end
    this.bytes = 0;
    this.failed = false;
  }

  // `make` gives an ImageBitmap, or null without WebGL (then nothing is kept). An error in it must not stop the game
  // loop: it is logged, and no new still is made until the next clear().
  get(key, make) {
    const kept = this.map.get(key);
    if (kept) {
      this.map.delete(key);
      this.map.set(key, kept);
      return kept;
    }
    if (this.failed) return null;
    let still;
    try {
      still = make();
    } catch (error) {
      this.failed = true;
      console.error("[lanternCard] a still failed; cards show no new picture until the scene is left.", error);
    }
    if (!still) return null;
    this.map.set(key, still);
    this.bytes += still.width * still.height * 4;
    while (this.map.size > 1 && (this.map.size > this.limit.count || this.bytes > this.limit.bytes)) this.#drop(this.map.keys().next().value);
    return still;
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
}

// A scene that draws cards calls `cardStills.clear()` in its onExit.
export const cardStills = new StillCache();

function snapshot(look, prop, lit, w, h, glowUp) {
  const def = getHeroDef(look);
  const pose = lit ? "win" : "unlit";
  if (!prop || !heroLayer.isAvailable()) return heroLayer.snapshot(def, pose, w, h, { glowUp });
  // The hero layer draws its whole scene, so a prop that stands in it for this call is in the picture too. It stands
  // above the top edge of the live view (y is up from 0), so the live picture does not show it.
  const rig = buildProp(prop, lit);
  rig.root.position.set(...PROP_AT);
  rig.setRimPx(RULES.rimPx * Math.max(1, heroLayer.size.dpr), h / STILL_UNITS.h);
  heroLayer.scene.add(rig.root);
  try {
    return heroLayer.snapshot(def, pose, w, h, { glowUp });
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

const kinOf = (card) => ROSTER.find((c) => c.id === card.creature).kin;
const familyOf = (card) => kinOf(card).toUpperCase();
const isMet = (state, card, lit) => !lit && card.kind === "creature" && state.met.includes(card.creature);
const tintOf = (card) => KIN[kinOf(card)];

// The rows on the base plate, top to bottom. `bar` marks the row that draws the progress bar.
const GROUP_GAP = 6;
// family: false leaves the FAMILY word off the front (a book shelf that names the family already).
function cardRows(ctx, card, state, { width, detail = false, lit = isCardLit(state, card), family = true }) {
  if (width < FACE_W) return [];
  const inner = width - 18; // clear of the gold edge
  const title = row(card.title, width >= BIG_W ? TYPE.t1 : TYPE.t2, lit ? COLORS.text : COLORS.muted, { display: true });
  const small = (text, color = COLORS.muted) => row(text, TYPE.min, color);
  const creature = card.kind === "creature";
  const met = isMet(state, card, lit);

  if (!detail) {
    const rows = wrap(ctx, title, inner);
    if (creature && met) rows.push(small("MET", tintOf(card)));
    else if (creature && family) rows.push(small(familyOf(card)));
    return rows;
  }

  // The detail side: groups of rows with a gap between them.
  const head = wrap(ctx, title, inner);
  if (creature) head.push(small(`${familyOf(card)} FAMILY`));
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
// text keeps its contrast. picture: false draws the glass empty (a scene that makes its stills over several frames).
// family: false leaves the FAMILY word off the front.
export function drawCard(ctx, card, state, r, { px, turn = 0, open = false, live = false, lit = isCardLit(state, card), nowMs = 0, reduceFlashing = false, dim = 1, picture = true, family = true }) {
  const detail = turn >= 0.5;
  const rows = cardRows(ctx, card, state, { width: r.width, detail, lit, family });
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
  if (card.ready && picture && !(live && detail)) drawStill(ctx, card, state, box, cx, lit, px, dim);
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

// The still a card shows in its box: what it shows, its size, and its cache key. A glow-up card shows its creature in
// the glow-up look (DDC 7.9). A card without a creature shows the player's own, in the look the player wears.
function stillOf(card, state, box, lit, px) {
  const { hero, hat, palette } = state.equipped;
  const look = card.creature ?? heroLookId(hero, hat, palette);
  const glowUp = card.creature ? glowUpOfCard(card.id) !== null : wearsGlowUp(state, hero);
  const w = (card.prop ? STILL_UNITS.prop : STILL_UNITS.creature) * box.unit;
  const h = STILL_UNITS.h * box.unit;
  const pw = Math.round(w * px);
  const ph = Math.round(h * px);
  return { key: `${look} ${card.prop} ${lit} ${glowUp} ${pw}x${ph}`, look, glowUp, w, h, pw, ph };
}

// The cache key of the still that `drawCard` with these options draws: one key for the card and for a scene that counts
// the stills it makes in a frame (the Lantern Book).
export function stillKey(ctx, card, state, r, { px, turn = 0, lit = isCardLit(state, card), family = true }) {
  const detail = turn >= 0.5;
  const rows = cardRows(ctx, card, state, { width: r.width, detail, lit, family });
  return stillOf(card, state, cardBox(card, r, rows, { detail, lit }), lit, px).key;
}

function drawStill(ctx, card, state, box, cx, lit, px, dim) {
  const { key, look, glowUp, w, h, pw, ph } = stillOf(card, state, box, lit, px);
  const still = cardStills.get(key, () => snapshot(look, card.prop, lit, pw, ph, glowUp));
  if (!still) return;
  const alpha = ctx.globalAlpha;
  ctx.globalAlpha = alpha * dim;
  ctx.drawImage(still, cx - w / 2 - (card.prop ? PROP_SHIFT * box.unit : 0), box.floor - h, w, h);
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
  return { heroId: card.creature, x: r.x + r.width / 2, feetY: box.floor - 0.1 * box.unit, rig: HERO_RIG_HEIGHT_UNITS * box.unit };
}
