// The parts of the Result page (scenes/GameOverScene.js): what a match gave and in which order it is shown, the clock of a
// gift that opens, and the paint. A gift stands here as on the Star Road: a ball of glass over a pad of light. A new one
// comes wrapped, lands on its pad, shakes and pops open. Nothing here reads the save or a clock: the scene hands both in.

import { GOALS, dressWorld, equip, isUnlocked, nextLevel, roadProgress, worldOf } from "../config/progress.js";
import { KINDS, levelFor } from "../config/levels.js";
import { CHAMPION_EVERY, DESIGNS, addThing } from "../hero/dots/world.js";
import { ROSTER } from "../hero/roster.js";
import { EASE, COLORS, LOBBY, MOTION, ROAD_LOOK as L, TROPHY } from "../theme/tokens.js";
import { KIND_NAMES, itemName } from "./itemNames.js";
import { drawItem } from "./itemPicture.js";
import { sprite } from "./lobbyParts.js";
import { lightPicture, mapPicture } from "./menuWorld.js";
import { star } from "./uiKit.js";

const TAU = Math.PI * 2;
const clamp01 = (k) => Math.min(1, Math.max(0, k));

// ---------- what the match gave ----------
// The rows of the stars. The "PLAY THE DAILY DUEL" goal adds its stars to the DAILY DUEL row, so the Daily does not read
// as paying twice. Every other goal keeps its own row while the rows fit; when they do not, the goal rows fold into one
// "N GOALS" row (at most 3 other rows: WIN or PLAYED, WON 3-0, DAILY DUEL), so the rows always add up to the stars the
// road counts.
export const STAR_ROWS_MAX = 4;
export function starRows(breakdown, max = STAR_ROWS_MAX) {
  const duel = breakdown.find((b) => !b.goal && b.label === "DAILY DUEL");
  const dailyGoal = duel ? breakdown.find((b) => b.goal && b.label === GOALS.daily.label) : null;
  const rows = dailyGoal
    ? breakdown.filter((b) => b !== dailyGoal).map((b) => (b === duel ? { ...b, stars: b.stars + dailyGoal.stars } : b))
    : breakdown;
  const goals = rows.filter((b) => b.goal);
  if (rows.length <= max || goals.length === 0) return rows.slice(0, max);
  const stars = goals.reduce((n, b) => n + b.stars, 0);
  const label = `${goals.length} ${goals.length === 1 ? "GOAL" : "GOALS"}`;
  return [...rows.filter((b) => !b.goal), { label, stars, goal: true }].slice(0, max);
}

// Every row of the panel YOU GOT: { label, stars } | { label, coins } | { label, grows } | { label, rank }. The stars and the
// coins always stand there; a toy that may grow and the rank of the robot come while there is room. ranked: a free duel,
// the only match whose next robot follows the rank. kept: the phone saved the match; else nothing but the rows of the
// stars is shown, and the page says that they are not saved.
export const ROWS_MAX = 5;
export function gotRows(s, { kept = true, ranked = false } = {}) {
  const rows = starRows(s.breakdown).map(({ label, stars }) => ({ label, stars }));
  if (!kept) return rows;
  const coins = s.coins ? s.coins.to - s.coins.from : 0;
  if (coins > 0) rows.push({ label: "COINS", coins });
  if (s.grows > 0) rows.push({ label: "MAKE A TOY BIGGER", grows: s.grows });
  if (ranked && s.rankTo !== s.rankFrom) rows.push({ label: s.rankTo > s.rankFrom ? "ROBOT RANK UP" : "ROBOT RANK DOWN", rank: s.rankTo });
  return rows.slice(0, ROWS_MAX);
}

// The gifts of a match, the one for the large place first. guest: the new hero that steps out of its card.
const LARGE_FIRST = ["hero", "map", "thing", "design", "palette"];
export function giftsOf(unlocked, guest = null) {
  return unlocked
    .filter((u) => !(u.kind === "hero" && u.id === guest))
    .map(({ kind, id }) => ({ kind, id }))
    .sort((a, b) => LARGE_FIRST.indexOf(a.kind) - LARGE_FIRST.indexOf(b.kind));
}

// The places under the hero, SLOTS_MAX at most: { gift } for a gift that has no large place, { cards } for the new cards
// as one stack, and { more, first } for the rest: how many, and the first of them.
export const SLOTS_MAX = 3;
export function slotsOf(gifts, cards) {
  const all = [...gifts.map((gift) => ({ gift })), ...(cards.length ? [{ cards }] : [])];
  if (all.length <= SLOTS_MAX) return all;
  const rest = all.slice(SLOTS_MAX - 1);
  return [...all.slice(0, SLOTS_MAX - 1), { more: rest.length, first: rest[0] }];
}

// Where a gift is used: a hero stands in the hall, a map on the page of the free duel, the rest on its tab of the hero page.
export const wayTo = ({ kind, id }) =>
  kind === "hero" ? { scene: "hall", payload: { hero: id } } : kind === "map" ? { scene: "duel" } : { scene: "workshop", payload: { tab: kind, item: id } };
// The key under the large gift: [word, line under it]. A new hero is there only when an old save has its card already.
export const giftKey = ({ kind, id }) => (kind === "map" ? ["PLAY ON IT", "IN FREE DUEL"] : [kind === "hero" ? `SEE ${itemName(kind, id)}` : "PUT IT ON"]);
// The key does what it says, on the map of the free duel or on the hero in use; then the page of the gift opens.
export function useGift(progress, { kind, id }) {
  if (kind === "map") return equip(progress, "map", id);
  if (kind === "hero") return progress;
  const { hero } = progress.equipped;
  const world = worldOf(progress, hero);
  return dressWorld(progress, hero, kind === "thing" ? addThing(world, id) : { ...world, [kind === "palette" ? "colour" : "design"]: id });
}

// ---------- what comes next ----------
// The gift that a level of the ladder gives next, { level, kind, id }: the next hero, then the next design. Null: all won.
function nextLevelGift(progress) {
  const heroes = ROSTER.filter((c) => c.ready && c.earn.kind === "level").map((c) => ({ level: c.earn.value, kind: "hero", id: c.id })).sort((a, b) => a.level - b.level);
  const designs = DESIGNS.map((d, id) => ({ level: d.champions * CHAMPION_EVERY, kind: "design", id }));
  return [...heroes, ...designs].find((g) => g.level > 0 && !isUnlocked(progress, g.kind, g.id)) ?? null;
}

// What a match without a gift shows: the next gift of the road; road done: the next one of the levels; all won: the next
// level. { kind, id, lines: [how far, what], fraction: how full its ring is, unlit, way }. stars: while they are counted up.
export function nextPrize(progress, stars = progress.stars) {
  const { next, fraction } = roadProgress(stars, progress);
  if (next) {
    const { kind, id } = next;
    const left = next.stars - Math.floor(stars);
    return { kind, id, lines: [`${left} ${left === 1 ? "STAR" : "STARS"} TO GO`, `${KIND_NAMES[kind]} · ${itemName(kind, id)}`], fraction, unlit: false, way: { scene: "road", payload: { tab: "road" } } };
  }
  const n = nextLevel(progress);
  const gift = nextLevelGift(progress);
  if (!gift) return { kind: "level", id: n, lines: [`LEVEL ${n}`, KINDS[levelFor(n).kind]], fraction: 0, unlit: false, way: { scene: "levels", payload: { level: n } } };
  const { level, kind, id } = gift;
  return { kind, id, lines: [`BEAT LEVEL ${level}`, `${KIND_NAMES[kind]} · ${itemName(kind, id)}`], fraction: (n - 1) / level, unlit: kind === "hero", way: { scene: "levels", payload: { level } } };
}

// ---------- the clock of a gift that opens ----------
// Ms from its start: it falls on its pad and gives way, shakes twice, ducks, and pops. Then the gift is there, its words
// follow, and the smaller gifts come one after another.
const LAND_MS = MOTION.dropMs;
const SHAKE_MS = LAND_MS + MOTION.tapOutMs;
const DUCK_MS = SHAKE_MS + MOTION.revealMs;
export const POP_MS = DUCK_MS + MOTION.pressMs;
export const REST_MS = POP_MS + MOTION.revealMs;
export const WORDS_MS = POP_MS + MOTION.fadeMs;
const SLOT_GAP_MS = MOTION.staggerMs * 3;
const SQUASH = Object.freeze({ fall: -0.12, land: 0.3, duck: 0.26, tilt: 0.15, swell: 0.08 }); // shares of its height; tilt: radians
// How a wrapped ball looks `ms` after its start. fall: 1 is out of sight, 0 on the pad. flat: how much it is pressed
// together. tilt: radians. swell: how much larger it is.
export function wrapMoment(ms) {
  const part = (from, to) => clamp01((ms - from) / (to - from));
  const [fall, land, shake, duck] = [part(0, LAND_MS), part(LAND_MS, SHAKE_MS), part(SHAKE_MS, DUCK_MS), part(DUCK_MS, POP_MS)];
  return {
    fall: 1 - fall ** 2,
    flat: SQUASH.fall * Math.sin(Math.PI * fall) + SQUASH.land * Math.sin(TAU * land) * (1 - land) + SQUASH.duck * EASE.outQuad(duck),
    tilt: SQUASH.tilt * Math.sin(TAU * 2 * shake) * Math.sin(Math.PI * shake),
    swell: 1 + SQUASH.swell * shake,
  };
}
// The smaller gifts come one after another. slotStart: when part i starts, after the first. slotAt: how far it has come
// `ms` after the start of the first, 0 to 1 with one swing past it. slotsMs: how long n of them take.
export const slotStart = (i) => i * SLOT_GAP_MS;
export const slotAt = (ms, i) => EASE.settle((ms - slotStart(i)) / MOTION.popMs);
export const slotsMs = (n) => (n ? MOTION.popMs + slotStart(n - 1) : 0);

// ---------- paint ----------
function gradient(g, list) {
  list.forEach((s, i) => (Array.isArray(s) ? g?.addColorStop(s[0], s[1]) : g?.addColorStop(i / (list.length - 1), s)));
  return g;
}
const vertical = (c, y0, y1, list) => gradient(c.createLinearGradient(0, y0, 0, y1), list);
const radial = (c, x, y, r, list) => gradient(c.createRadialGradient(x, y, 0, x, y, r), list);
function oval(c, x, y, rx, ry, fill, turn = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, TAU);
  c.fillStyle = fill;
  c.fill();
}

export const PANEL_INSET = 18; // of the words in the panel
// The dark glass of the panel, as the TODAY card of the lobby: a soft shade under it, a lit upper rim, and a line over
// each y of `lines`.
export function panelGlass(cache, px, w, h, lines) {
  return sprite(cache, `panel:${w}x${h}:${lines.join()}`, px, w, h, LOBBY.soft.blur * 1.6, (c) => {
    const path = () => {
      c.beginPath();
      c.roundRect(0, 0, w, h, LOBBY.radius.card);
    };
    c.save();
    c.shadowColor = LOBBY.shade;
    c.shadowBlur = LOBBY.soft.blur * px;
    c.shadowOffsetY = LOBBY.soft.drop * px;
    path();
    c.fillStyle = COLORS.glass;
    c.fill();
    c.restore();
    path();
    c.fillStyle = vertical(c, 0, h * 0.5, [LOBBY.sheen, LOBBY.sheenOff]);
    c.fill();
    c.fillStyle = LOBBY.edge;
    for (const y of lines) c.fillRect(PANEL_INSET, y, w - PANEL_INSET * 2, 1);
    c.lineWidth = 1;
    path();
    c.strokeStyle = LOBBY.edge;
    c.stroke();
    path();
    c.strokeStyle = vertical(c, 0, h * 0.45, [LOBBY.rim, LOBBY.rimOff]);
    c.stroke();
  });
}

const PAD_DROP = 20; // from the foot of a floating ball to the middle of its pad
export const FLOAT = 12; // a ball that lies on its pad lies this much lower than one that floats
// The pad under a ball and its light, as on the Star Road. The box is the ball. lit: a gift that is the player's, else the
// next one.
export function standOf(cache, px, r, lit) {
  return sprite(cache, `stand:${r}:${lit}`, px, r * 2, r * 2, r * 1.1, (c) => {
    const glow = r * 2.05;
    c.fillStyle = radial(c, r, r, glow, lit ? [L.lamp, [0.45, L.beam], L.lampOff] : [L.halo, [0.55, L.halo], L.haloOff]);
    c.fillRect(r - glow, r - glow, glow * 2, glow * 2);
    const y = r * 2 + PAD_DROP;
    const wide = r * 0.86;
    const look = lit ? L.lit : L.dark;
    c.beginPath(); // the light that carries the ball
    c.moveTo(r - wide * 0.5, r * 1.8);
    c.lineTo(r + wide * 0.5, r * 1.8);
    c.lineTo(r + wide * 0.86, y);
    c.lineTo(r - wide * 0.86, y);
    c.closePath();
    c.fillStyle = vertical(c, r * 1.8, y, lit ? [L.beamOff, L.beam] : [L.beamFarOff, L.beamFar]);
    c.fill();
    oval(c, r, y + 5, wide, 10, look.padSide);
    oval(c, r, y, wide, 10, look.pad);
    oval(c, r, y, wide * 0.72, 6.6, look.shade);
  });
}

// Soft rays behind a gift that is open.
export function raysOf(cache, px, r) {
  const count = 12;
  return sprite(cache, `rays:${r}`, px, r * 2, r * 2, 0, (c) => {
    c.fillStyle = radial(c, r, r, r, [L.beam, [0.35, L.beam], L.beamOff]);
    for (let i = 0; i < count; i += 1) {
      const [a, half] = [(i * TAU) / count, (i % 2 ? 0.3 : 0.5) * (Math.PI / count)];
      c.beginPath();
      c.moveTo(r, r);
      c.arc(r, r, r, a - half, a + half);
      c.closePath();
      c.fill();
    }
  });
}

// A gift that is still wrapped: a ball with a ribbon and a bow.
export function wrappedBall(cache, px, r) {
  return sprite(cache, `wrap:${r}`, px, r * 2, r * 2, r * 0.6, (c) => {
    c.save();
    c.beginPath();
    c.arc(r, r, r, 0, TAU);
    c.clip();
    c.fillStyle = radial(c, r * 0.7, r * 0.55, r * 1.7, [LOBBY.paint.friend, [0.35, LOBBY.paint.friend], LOBBY.paint.friendDeep]);
    c.fillRect(0, 0, r * 2, r * 2);
    const ribbon = (rx, ry, from) => {
      for (const [width, color] of [[0.36, TROPHY.goldDeep], [0.28, TROPHY.gold]]) {
        c.beginPath();
        c.ellipse(r, r, rx, ry, 0, from, from + Math.PI);
        c.lineWidth = r * width;
        c.strokeStyle = color;
        c.stroke();
      }
    };
    ribbon(r * 1.04, r * 0.26, 0); // round its middle
    ribbon(r * 0.24, r * 1.04, -Math.PI / 2); // from its top to its foot
    c.fillStyle = radial(c, r * 0.72, r * 0.6, r * 1.6, [LOBBY.shadeOff, [0.5, LOBBY.shadeOff], LOBBY.shade]); // it is round
    c.fillRect(0, 0, r * 2, r * 2);
    oval(c, r * 0.56, r * 0.42, r * 0.3, r * 0.15, L.gloss, -0.6);
    c.restore();
    for (const s of [-1, 1]) { // the bow
      const loop = (k, color) => {
        c.beginPath();
        c.moveTo(r, r * 0.06);
        c.bezierCurveTo(r + s * r * 0.3 * k, -r * 0.62 * k, r + s * r * 0.86 * k, -r * 0.44 * k, r + s * r * 0.62 * k, r * 0.02);
        c.quadraticCurveTo(r + s * r * 0.34, r * 0.2, r, r * 0.06);
        c.closePath();
        c.fillStyle = color;
        c.fill();
      };
      loop(1, TROPHY.goldDeep);
      loop(0.86, TROPHY.gold);
      oval(c, r + s * r * 0.38, -r * 0.13, r * 0.15, r * 0.08, TROPHY.goldDeep, -s * 0.6);
    }
    oval(c, r, r * 0.02, r * 0.16, r * 0.14, TROPHY.goldLight);
  });
}

// The picture of a gift or of the next one, round r, r and as large as its ball. False when it is not made yet.
// draw: { stills, progress, px, ready }. A level is its number: the scene writes it on the ball.
function drawPicture(c, { kind, id, unlit = false }, r, { stills, progress, px, ready }) {
  if (kind === "level") return true;
  if (kind === "map") {
    const image = mapPicture(id, r * 2, r * 2, px);
    if (image) c.drawImage(image, 0, 0, r * 2, r * 2);
    return true;
  }
  const toy = kind === "thing";
  return drawItem(c, { stills, progress, kind, id, x: r, bottom: r * (toy ? 1.84 : 1.9), height: r * (toy ? 1.75 : 2.5), px, unlit, ready });
}

// A ball of glass with the picture of a gift in it, painted once. item null: the empty ball, with a star, that stands in
// until the still of the picture is made (then this returns null). look: whose colours a colour, a design and a hero show.
// ringed: the scene draws the ring of the next gift round it, so it has no rim of gold.
export function giftBall(cache, px, item, r, { look = "", ringed = false, ...draw } = {}) {
  const key = item ? `${item.kind}:${item.id}:${item.unlit ? "unlit" : ""}:${look}` : "empty";
  return sprite(cache, `ball:${key}:${ringed}:${r}`, px, r * 2, r * 2, 4, (c) => {
    c.save();
    c.beginPath();
    c.arc(r, r, r, 0, TAU);
    c.clip();
    c.fillStyle = radial(c, r * 0.8, r * 0.5, r * 1.6, L.glassLit);
    c.fillRect(0, 0, r * 2, r * 2);
    if (!item) star(c, r, r, r * 0.34, L.rim);
    else if (!drawPicture(c, item, r, { ...draw, px })) return false;
    c.save();
    c.translate(r * 0.62, r * 0.34);
    c.rotate(-0.5);
    oval(c, 0, 0, r * 0.46, r * 0.18, vertical(c, -r * 0.18, r * 0.18, [L.gloss, L.glossOff]));
    c.restore();
    c.restore();
    c.beginPath();
    c.arc(r, r, r - (ringed ? 0 : 0.5), 0, TAU);
    c.lineWidth = ringed ? 2 : Math.max(2, r * 0.065);
    c.strokeStyle = ringed ? L.tag : L.rimLit;
    c.stroke();
    return true;
  });
}

// The sparks of a ball that pops, from its rim outwards. t: 0 to 1.
const SPARKS = 16;
export function drawSparks(ctx, x, y, r, t) {
  if (!(t > 0 && t < 1)) return;
  ctx.save();
  ctx.globalAlpha *= 1 - t ** 2;
  for (let i = 0; i < SPARKS; i += 1) {
    const a = ((i + (i % 3) * 0.22) / SPARKS) * TAU;
    const far = r * (0.7 + (0.75 + 0.3 * (i % 4)) * EASE.outQuart(t));
    const size = r * (i % 2 ? 0.075 : 0.18) * (1 - 0.5 * t);
    const [sx, sy] = [x + Math.cos(a) * far, y + Math.sin(a) * far + r * 0.5 * t * t];
    if (i % 2) oval(ctx, sx, sy, size, size, i % 4 === 1 ? LOBBY.paint.friend : COLORS.impact);
    else star(ctx, sx, sy, size, i % 4 ? COLORS.accentTop : TROPHY.gold);
  }
  ctx.restore();
}

// A soft round light of one colour: behind a hero, and in the card a new hero has left.
export const softLight = (cache, px, r, color, strength) => sprite(cache, `soft:${color}:${r}`, px, r * 2, r * 2, 0, (c) => {
  const image = lightPicture(color, r, px, strength);
  if (image) c.drawImage(image, 0, 0, r * 2, r * 2);
});

// The ring round the ball of the next gift, full to `fraction`.
const RING = 7;
export function giftRing(ctx, x, y, r, fraction) {
  const at = r + RING / 2 + 1;
  ctx.lineWidth = RING;
  ctx.beginPath();
  ctx.arc(x, y, at, 0, TAU);
  ctx.strokeStyle = L.tag;
  ctx.stroke();
  if (!(fraction > 0)) return;
  ctx.beginPath();
  ctx.arc(x, y, at, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, fraction));
  ctx.lineCap = "round";
  ctx.strokeStyle = COLORS.accent;
  ctx.stroke();
  ctx.lineCap = "butt";
}
