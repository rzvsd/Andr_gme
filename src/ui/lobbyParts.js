// The parts of the lobby (harness/design/lobby.md 3 and 4): where each one stands, how it is painted, and the two
// clocks of its behaviour (the cold start and the idle director). A part that stands still is painted once into a
// small picture (sprite) at the pixels of the screen and drawn as an image, so a frame at rest builds no gradient and
// no path. The scene (scenes/MenuScene.js) owns the controls, the save and the hero; nothing here reads the save.

import { SECTIONS } from "../core/nav.js";
import { roadProgress } from "../config/progress.js";
import { yawOf } from "../hero/dots/motion.js";
import { HERO_RIG_HEIGHT_UNITS } from "../scenes/versus/versusHeroLayer.js";
import { BRAND, COLORS, EASE, LOBBY, MOTION } from "../theme/tokens.js";
import { buildFrame } from "./frame.js";
import { ROOF } from "./menuWorld.js";
import { Flights, Timeline, stagger } from "./motion.js";
import { coinGlyph, powerGlyph } from "./powerGlyphs.js";
import { checkGlyph, gearGlyph, lockGlyph, rect, star } from "./uiKit.js";

const TAU = Math.PI * 2;
const P = LOBBY.paint;

// ---------- where things stand (design px) ----------
export const HERO_TOP = 24; // no look of a hero reaches higher
export const EDGE_TOP = 4; // no hop and no stretch reaches higher
export const RIG_MAX = 264;
export const RAIL = Object.freeze({ x: 48, y: 96, pitch: 74, box: 64, r: 26, discY: 25, wordY: 58, dot: 5, picture: 1.22 });
export const TODAY = Object.freeze({ window: { x: 38, y: 36, r: 25 }, textX: 76, titleY: 25, lineY: 48, light: { right: 24, y: 25, pitch: 15, r: 4.5 } });
export const BUBBLE = Object.freeze({ picture: { x: 31, y: 30, r: 21 }, textX: 62, pad: 14, firstY: 20, secondY: 41, tail: { from: 26, to: 58, tipX: 4, drop: 16 } });
export const KEY = Object.freeze({ mainY: -11, subY: 21, coin: 7 });
export const BAR = Object.freeze({ star: 8, coin: 9, ring: 17, gear: 1.5, roadY: 16, roadH: 3 });
export const NAME = Object.freeze({ nameY: 22, subY: 45, sign: 6, shade: { w: 250, h: 74 } });

// The rig of a look on the roof: as big as the lobby shows a hero, smaller for a look that is taller, so its highest
// toy stays under HERO_TOP.
export function lobbyRig(def) {
  return Math.min(RIG_MAX, ((ROOF.y - HERO_TOP) * HERO_RIG_HEIGHT_UNITS) / def.top);
}

// How much of its own jump a hero may show on the roof, so its highest toy stays on the screen. JUMPS: how high the acts
// of hero/dots/motion.js go, in units of the body. A jump gets HOP_SHARE of the room over the hero and at least
// MOTION.hopPx; the rest is for the stretch of the body. at: seconds since the act began.
// It returns { hop: the share of the jump that shows, tall: the most the body may stretch }.
const HOP_SHARE = 0.7;
const SPRING_OVER = 3; // px: a spring goes a little past the stretch it may have
const JUMPS = Object.freeze({ win: 0.62, bounce: 0.24, spin: 0.18 });
const TWIRL_S = 0.8; // seconds into a win: the second jump is a small bounce
const roofRoom = (def, rig) => ROOF.y - EDGE_TOP - (def.top * rig) / HERO_RIG_HEIGHT_UNITS; // px over its highest toy
export const dropOf = (def, rig) => Math.min(MOTION.dropPx, Math.max(MOTION.hopPx, roofRoom(def, rig))); // the cold start: it drops from there
export function jumpRoom(def, rig, act, at = 0) {
  const unit = rig / HERO_RIG_HEIGHT_UNITS;
  const room = roofRoom(def, rig);
  const jump = (JUMPS[act] ?? 0) * def.member.size * unit;
  const hop = jump ? Math.min(1, Math.max(MOTION.hopPx, room * HOP_SHARE) / jump) * (act === "win" && at > TWIRL_S ? 0.5 : 1) : 1;
  return { hop, tall: 1 + Math.max(0, room - jump * hop - SPRING_OVER) / (def.member.top * def.member.size * unit) };
}

// Design-box geometry of the lobby. Pure, so tests can check the touch rules.
export function buildLobbyLayout() {
  const frame = buildFrame({ scene: "menu" });
  return {
    frame,
    wordmark: frame.wordmark,
    stars: frame.stars.rect,
    coins: frame.coins.rect,
    gear: frame.tool.rect,
    hero: { x: ROOF.x, feetY: ROOF.y },
    poke: rect(176, 64, 248, 248),
    bubble: rect(452, 100, 152, 60),
    today: rect(576, 200, 264, 72),
    play: rect(576, 284, 264, 100),
    name: rect(196, 328, 208, 56),
    rail: SECTIONS.map((s, i) => {
      const touch = rect(RAIL.x, RAIL.y + RAIL.pitch * i, RAIL.box, RAIL.box);
      const disc = { x: touch.x + RAIL.box / 2, y: touch.y + RAIL.discY, r: RAIL.r };
      return { ...s, touch, disc, visual: rect(disc.x - disc.r, disc.y - disc.r, disc.r * 2, disc.r * 2), wordAt: { x: disc.x, y: touch.y + RAIL.wordY } };
    }),
  };
}

// Where the two eyes of a hero are on the roof, as the rig will show them: [{ x, y, rx, ry }] in design px.
export function eyeSpots(def, rig, turn = 0) {
  const m = def.member;
  const unit = (rig / HERO_RIG_HEIGHT_UNITS) * m.size;
  const a = yawOf(m, true) + turn;
  const [ex, ey, ez] = m.eyes.at;
  return [-1, 1].map((side) => ({
    x: ROOF.x + unit * (side * ex * Math.cos(a) + ez * Math.sin(a)),
    y: ROOF.y - unit * ey,
    rx: unit * m.eyes.size[0] * Math.max(0.5, Math.cos(a) * (side < 0 ? 1 : 0.9)),
    ry: unit * m.eyes.size[1],
  }));
}

// ---------- sprites ----------
// A part painted once. w, h: its box in design px; pad: room round the box for a shade or a thing that breaks its
// edge; paint(c, px) draws with the box at 0,0 and may return false (not ready: nothing is kept, null comes back).
export function sprite(cache, key, px, w, h, pad, paint) {
  const id = `${key}@${px}`;
  const kept = cache.get(id);
  if (kept) return kept;
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil((w + pad * 2) * px));
  canvas.height = Math.max(1, Math.ceil((h + pad * 2) * px));
  const c = canvas.getContext("2d");
  if (!c) return null;
  c.scale(px, px);
  c.translate(pad, pad);
  if (paint(c, px) === false) return null;
  const made = { canvas, pad, w, h, px };
  cache.set(id, made);
  return made;
}

// Draws a sprite with its box at x, y, on whole pixels of the screen while nothing scales it, so a hairline stays one
// pixel wide.
export function put(ctx, s, x, y) {
  if (!s) return;
  let left = x - s.pad;
  let top = y - s.pad;
  let w = s.w + s.pad * 2;
  let h = s.h + s.pad * 2;
  const m = ctx.getTransform?.();
  if (m && m.a > 0 && m.d > 0 && !m.b && !m.c) {
    left = (Math.round(m.a * left + m.e) - m.e) / m.a;
    top = (Math.round(m.d * top + m.f) - m.f) / m.d;
    if (Math.abs(m.a - s.px) < 1e-6 && Math.abs(m.d - s.px) < 1e-6) {
      w = s.canvas.width / m.a;
      h = s.canvas.height / m.d;
    }
  }
  ctx.drawImage(s.canvas, left, top, w, h);
}

// ---------- paint helpers ----------
function stops(g, list) {
  list.forEach((c, i) => g?.addColorStop(Array.isArray(c) ? c[0] : i / (list.length - 1), Array.isArray(c) ? c[1] : c));
  return g;
}
const vertical = (c, y0, y1, list) => stops(c.createLinearGradient(0, y0, 0, y1), list);
const radial = (c, x, y, r, list) => stops(c.createRadialGradient(x, y, 0, x, y, r), list);

function oval(c, x, y, rx, ry, fill) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fillStyle = fill;
  c.fill();
}

function soft(c, px) {
  c.shadowColor = LOBBY.shade;
  c.shadowBlur = LOBBY.soft.blur * px;
  c.shadowOffsetY = LOBBY.soft.drop * px;
}

// Dark glass over the painted world: a soft shade under it, light on its upper part, a hairline and a lit upper rim.
// path(c) traces its outline; h: its height.
function glassOn(c, px, path, h, { fill = COLORS.glass, edge = LOBBY.edge } = {}) {
  c.save();
  soft(c, px);
  path(c);
  c.fillStyle = fill;
  c.fill();
  c.restore();
  c.save();
  path(c);
  c.clip();
  c.fillStyle = vertical(c, 0, h * 0.6, [LOBBY.sheen, LOBBY.sheenOff]);
  c.fill();
  c.restore();
  c.lineWidth = 1;
  path(c);
  c.strokeStyle = edge;
  c.stroke();
  path(c);
  c.strokeStyle = vertical(c, 0, h * 0.45, [LOBBY.rim, LOBBY.rimOff]);
  c.stroke();
}

// A round window with a picture in it: dark behind, a hairline round it.
function windowOn(c, x, y, r, draw) {
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fillStyle = COLORS.dialog;
  c.fill();
  c.clip();
  c.fillStyle = radial(c, x, y - r * 0.2, r * 1.1, [LOBBY.track, LOBBY.sheenOff]); // a little light, so an empty window is no hole
  c.fillRect(x - r, y - r, r * 2, r * 2);
  const drawn = draw(c);
  c.restore();
  c.beginPath();
  c.arc(x, y, r - 0.5, 0, TAU);
  c.lineWidth = 1.5;
  c.strokeStyle = COLORS.lineStrong;
  c.stroke();
  return drawn;
}

// ---------- the four pictures of the rail, each round 0,0 on a disc of RAIL.r ----------
// MAP: a small island in its sea, with a flag on the hill.
function islandPicture(c) {
  oval(c, 0, 10, 20, 7.5, vertical(c, 3, 18, [P.sea, P.seaDeep]));
  c.strokeStyle = P.foam;
  c.lineWidth = 1.2;
  c.lineCap = "round";
  for (const [x, y, w] of [[-13, 13, 6], [9, 14.5, 5]]) {
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + w / 2, y - 1.6, x + w, y);
    c.stroke();
  }
  oval(c, 0, 7.5, 15, 5, P.sand);
  c.beginPath();
  c.moveTo(-12.5, 6.5);
  c.bezierCurveTo(-12.5, -6, -3, -12, 1.5, -2.5);
  c.bezierCurveTo(4, -7.5, 12.5, -6, 12.5, 6.5);
  c.bezierCurveTo(8, 9.5, -8, 9.5, -12.5, 6.5);
  c.closePath();
  c.fillStyle = vertical(c, -10, 8, [P.landTop, P.land]);
  c.fill();
  c.strokeStyle = P.pole;
  c.lineWidth = 1.8;
  c.beginPath();
  c.moveTo(-4, -6);
  c.lineTo(-4, -25);
  c.stroke();
  c.beginPath();
  c.moveTo(-4, -25.5);
  c.lineTo(8.5, -21);
  c.lineTo(-4, -16.5);
  c.closePath();
  c.fillStyle = P.flag;
  c.fill();
}

function eyeOn(c, x, y, r) {
  oval(c, x, y, r, r * 1.2, P.eye);
  oval(c, x + r * 0.28, y + r * 0.1, r * 0.56, r * 0.62, P.ink);
  oval(c, x + r * 0.08, y - r * 0.3, r * 0.2, r * 0.2, P.eye);
}

// HEROES: the hero in use, in its own colour, with a friend behind it.
function heroesPicture(c, body) {
  oval(c, 9.5, -6.5, 10, 10, vertical(c, -16, 4, [P.friend, P.friendDeep]));
  eyeOn(c, 7.5, -8.5, 2.1);
  eyeOn(c, 13.5, -8.5, 2.1);
  oval(c, -3.5, 4.5, 15, 14, body);
  c.save();
  c.beginPath();
  c.ellipse(-3.5, 4.5, 15, 14, 0, 0, TAU);
  c.clip();
  c.fillStyle = radial(c, -9, -4, 16, [LOBBY.gloss, LOBBY.glossOff]);
  c.fillRect(-20, -12, 34, 32);
  c.fillStyle = vertical(c, 8, 20, [LOBBY.shadeOff, LOBBY.shade]);
  c.fillRect(-20, 8, 34, 12);
  c.restore();
  eyeOn(c, -8, 2, 3.4);
  eyeOn(c, 1.5, 2, 3.4);
  c.beginPath();
  c.arc(-3.2, 8.5, 3.4, TAU * 0.08, TAU * 0.42);
  c.strokeStyle = P.ink;
  c.lineWidth = 1.4;
  c.lineCap = "round";
  c.stroke();
}

// ROAD: a road that winds up to a star.
function roadPicture(c) {
  c.beginPath();
  c.moveTo(-15, 19);
  c.bezierCurveTo(-13, 9, 6, 13, 4, 6);
  c.bezierCurveTo(3, 1, -5, 1, -5.5, -5);
  c.lineTo(1.5, -5);
  c.bezierCurveTo(2, -1, 14, -1, 15, 6);
  c.bezierCurveTo(16, 16, 2, 12, 2, 19);
  c.closePath();
  c.fillStyle = vertical(c, -5, 19, [P.roadDeep, P.road]);
  c.fill();
  c.beginPath();
  c.moveTo(-6.5, 18.5);
  c.bezierCurveTo(-5, 10.5, 11, 12, 9.5, 6);
  c.bezierCurveTo(8.5, 0, -2, 1, -2, -4.5);
  c.setLineDash([3, 3.2]);
  c.strokeStyle = P.roadLine;
  c.lineWidth = 1.3;
  c.stroke();
  c.setLineDash([]);
  star(c, -2, -12, 9.5, COLORS.accentDeep);
  star(c, -2, -13.2, 9.2, COLORS.accent);
}

// The arched window of a card of the Star Book, w wide and 4 : 3 tall, standing on 0,0.
function archOn(c, w, h, inset) {
  const r = w / 2 - inset;
  c.beginPath();
  c.moveTo(-r, -inset);
  c.lineTo(-r, -h + w / 2);
  c.arc(0, -h + w / 2, r, Math.PI, 0);
  c.lineTo(r, -inset);
  c.closePath();
}

// BOOK: two cards of the Star Book, a star in the window of the first.
function bookPicture(c) {
  c.save();
  c.translate(5, 15);
  c.rotate(0.24);
  archOn(c, 22, 29, 0);
  c.fillStyle = P.cardDeep;
  c.fill();
  c.restore();
  c.save();
  c.translate(-3.5, 16);
  c.rotate(-0.14);
  archOn(c, 24, 32, 0);
  c.fillStyle = P.card;
  c.fill();
  archOn(c, 24, 32, 3);
  c.fillStyle = vertical(c, -30, -3, [P.nightTop, P.night]);
  c.fill();
  star(c, 0, -16.5, 6.5, P.gold);
  oval(c, -5, -8, 0.9, 0.9, P.eye);
  oval(c, 5.5, -11, 0.7, 0.7, P.eye);
  c.restore();
}

const PICTURES = Object.freeze({ map: islandPicture, heroes: heroesPicture, road: roadPicture, book: bookPicture });

// A disc of the rail, and the picture that lies on it (the veil of a press goes between them, so the picture keeps its
// colours). The picture may break the edge. body: the colour of the hero in use.
export function railGlass(cache, px) {
  const d = RAIL.r * 2;
  return sprite(cache, "disc", px, d, d, 14, (c) => glassOn(c, px, (k) => {
    k.beginPath();
    k.arc(RAIL.r, RAIL.r, RAIL.r, 0, TAU);
  }, d, { fill: LOBBY.disc, edge: LOBBY.discEdge }));
}
export function railPicture(cache, px, id, body) {
  const d = RAIL.r * 2;
  return sprite(cache, `disc:${id}:${id === "heroes" ? body : ""}`, px, d, d, 14, (c) => {
    c.translate(RAIL.r, RAIL.r + 1);
    c.scale(RAIL.picture, RAIL.picture);
    PICTURES[id](c, body);
  });
}

// The mint dot of a disc with something new behind it.
export function newDot(cache, px) {
  const r = RAIL.dot;
  return sprite(cache, "dot", px, r * 2, r * 2, 3, (c) => {
    oval(c, r, r, r + 2, r + 2, COLORS.bg);
    oval(c, r, r, r, r, COLORS.accent);
  });
}
export const dotSpot = (disc) => ({ x: disc.x + disc.r * 0.72 - RAIL.dot, y: disc.y - disc.r * 0.72 - RAIL.dot });

// ---------- PLAY ----------
// The base of the key with its light under it; it stands still.
export function keyBase(cache, px, w, h) {
  const pad = LOBBY.glow * 1.6;
  return sprite(cache, `key:base:${w}x${h}`, px, w, h, pad, (c) => {
    c.save();
    c.shadowColor = COLORS.accentGlow;
    c.shadowBlur = LOBBY.glow * px;
    c.shadowOffsetY = LOBBY.soft.drop * px;
    c.beginPath();
    c.roundRect(0, 0, w, h, LOBBY.radius.key);
    c.fillStyle = COLORS.accentDeep;
    c.fill();
    c.restore();
    c.beginPath();
    c.roundRect(0, 0, w, h, LOBBY.radius.key);
    c.fillStyle = vertical(c, h - LOBBY.keyBase * 2.5, h, [COLORS.accentDeep, LOBBY.keyFoot]);
    c.fill();
  });
}

// The face of the key: light from above, a gloss on its upper half, and it turns away at its lower edge.
export function keyFace(cache, px, w, h) {
  const r = LOBBY.radius.key;
  const fh = h - LOBBY.keyBase;
  return sprite(cache, `key:face:${w}x${h}`, px, w, fh, 0, (c) => {
    c.beginPath();
    c.roundRect(0, 0, w, fh, r);
    c.fillStyle = vertical(c, 0, fh, [COLORS.accentTop, [0.45, COLORS.accent], COLORS.accent]);
    c.fill();
    c.save();
    c.clip();
    c.fillStyle = vertical(c, fh * 0.6, fh, [LOBBY.keyShadeOff, LOBBY.keyShade]);
    c.fillRect(0, fh * 0.6, w, fh * 0.4);
    c.restore();
    const inset = 4;
    c.beginPath();
    c.roundRect(inset, inset, w - inset * 2, fh * 0.44, [r - inset, r - inset, r * 0.7, r * 0.7]);
    c.fillStyle = vertical(c, inset, inset + fh * 0.44, [LOBBY.gloss, LOBBY.glossOff]);
    c.fill();
    c.beginPath();
    c.roundRect(0.75, 0.75, w - 1.5, fh - 1.5, r - 0.75);
    c.lineWidth = 1.5;
    c.strokeStyle = vertical(c, 0, fh * 0.5, [LOBBY.rim, LOBBY.rimOff]);
    c.stroke();
  });
}

// One band of light crosses the face. t: 0..1. A moving part: drawn live while it runs.
export function shineBand(ctx, r, t) {
  if (!(t > 0 && t < 1)) return;
  const fh = r.height - LOBBY.keyBase;
  const x = r.x - 70 + (r.width + 140) * EASE.inOutCubic(t);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.width, fh, LOBBY.radius.key);
  ctx.clip();
  ctx.globalAlpha *= LOBBY.shine;
  ctx.fillStyle = COLORS.impact;
  ctx.beginPath();
  ctx.moveTo(x, r.y);
  ctx.lineTo(x + 34, r.y);
  ctx.lineTo(x - 2, r.y + fh);
  ctx.lineTo(x - 36, r.y + fh);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ---------- the TODAY card ----------
// picture: the map of the Daily Duel (a canvas), dim while there is nothing to play: it is locked, or lost.
export function todayCard(cache, px, w, h, map, picture, dim) {
  return sprite(cache, `today:${map}:${dim}:${w}x${h}`, px, w, h, LOBBY.soft.blur * 1.6, (c) => {
    glassOn(c, px, (k) => {
      k.beginPath();
      k.roundRect(0, 0, w, h, LOBBY.radius.card);
    }, h);
    const { x, y, r } = TODAY.window;
    windowOn(c, x, y, r, (k) => {
      if (!picture) return;
      if (dim) k.globalAlpha = LOBBY.dim;
      k.drawImage(picture, x - r, y - r, r * 2, r * 2);
    });
  });
}

// A goal light: lit when the goal is done.
export function goalLight(cache, px, lit) {
  const r = TODAY.light.r;
  return sprite(cache, `light:${lit}`, px, r * 2, r * 2, 6, (c) => {
    if (lit) {
      c.shadowColor = COLORS.accentGlow;
      c.shadowBlur = r * px;
      oval(c, r, r, r, r, COLORS.accent);
      c.shadowBlur = 0;
      oval(c, r - 1.2, r - 1.4, 1.3, 1.3, COLORS.accentTop);
    } else {
      oval(c, r, r, r, r, LOBBY.track);
      c.beginPath();
      c.arc(r, r, r - 0.5, 0, TAU);
      c.lineWidth = 1;
      c.strokeStyle = LOBBY.edge;
      c.stroke();
    }
  });
}

// ---------- the bubble ----------
// The outline of the bubble with its tail, which points down and left to the head of the hero.
function bubblePath(c, w, h) {
  const r = LOBBY.radius.bubble;
  const t = BUBBLE.tail;
  c.beginPath();
  c.moveTo(r, 0);
  c.lineTo(w - r, 0);
  c.arcTo(w, 0, w, r, r);
  c.lineTo(w, h - r);
  c.arcTo(w, h, w - r, h, r);
  c.lineTo(t.to, h);
  c.quadraticCurveTo(t.from + 6, h + 4, t.tipX, h + t.drop);
  c.quadraticCurveTo(t.from - 10, h + 5, t.from - 8, h - 2.5);
  c.arcTo(0, h, 0, h - r, r);
  c.lineTo(0, r);
  c.arcTo(0, 0, r, 0, r);
  c.closePath();
}
export const bubbleTip = (r) => ({ x: r.x + BUBBLE.tail.tipX, y: r.y + r.height + BUBBLE.tail.drop });

export function bubbleGlass(cache, px, w, h) {
  return sprite(cache, `bubble:${w}x${h}`, px, w, h, LOBBY.soft.blur * 1.6, (c) => {
    glassOn(c, px, (k) => bubblePath(k, w, h), h);
    const { x, y, r } = BUBBLE.picture;
    windowOn(c, x, y, r, () => true);
  });
}

export const OF_LOOK = new Set(["hero", "palette", "design", "upgrade"]); // a picture of these shows a look and changes with it
// What the bubble shows, in its round window: the picture of nextThing(). unlit: the dark shape of a hero that is not
// opened yet; glowUp: with its night lights. draw: { item(c, kind, id, x, y, r, { unlit, glowUp }) -> false while the
// still is not made, map(id, size) -> a canvas, look: the look id of the hero in use, colors: { power, ... } }. Null
// until its still is made.
export function bubblePicture(cache, px, { kind, id, unlit = false, glowUp = false }, draw) {
  const r = BUBBLE.picture.r - 1.5;
  return sprite(cache, `thing:${kind}:${id}:${unlit}:${glowUp}:${OF_LOOK.has(kind) ? draw.look : ""}`, px, r * 2, r * 2, 0, (c) => {
    c.beginPath();
    c.arc(r, r, r, 0, TAU);
    c.clip();
    if (kind === "map") {
      const image = draw.map(id, r * 2);
      if (image) c.drawImage(image, 0, 0, r * 2, r * 2);
      return true;
    }
    if (kind === "upgrade") {
      oval(c, r, r, r, r, draw.colors[id] ?? draw.colors.power);
      c.fillStyle = radial(c, r * 0.6, r * 0.5, r * 1.2, [LOBBY.gloss, LOBBY.glossOff]);
      c.fillRect(0, 0, r * 2, r * 2);
      powerGlyph(c, id, r, r, r * 0.58, COLORS.impact);
      return true;
    }
    if (kind === "goal") {
      checkGlyph(c, r, r, r * 0.62, COLORS.accent, true);
      return true;
    }
    c.translate(r, r);
    if (kind === "card") {
      c.scale(0.8, 0.8);
      c.translate(0, -1);
      return bookPicture(c);
    }
    return draw.item(c, kind, id, 0, 0, r, { unlit, glowUp });
  });
}

// ---------- the top bar ----------
export function starGlyph(cache, px, r = BAR.star) {
  return sprite(cache, `star:${r}`, px, r * 2, r * 2, 2, (c) => star(c, r, r, r, COLORS.accent));
}

export function gear(cache, px) {
  const s = 14 * BAR.gear;
  return sprite(cache, "gear", px, s * 2, s * 2, 0, (c) => {
    c.translate(s, s);
    c.scale(BAR.gear, BAR.gear);
    gearGlyph(c, 0, 0, COLORS.text);
  });
}

export function lock(cache, px) {
  return sprite(cache, "lock", px, 14, 16, 0, (c) => lockGlyph(c, 7, 9, COLORS.muted));
}

// The road bar under the stars: its track, and the whole of its fill, of which the scene shows a part.
export function roadBar(cache, px, w, full) {
  return sprite(cache, `bar:${w}:${full}`, px, w, BAR.roadH, 0, (c) => {
    c.beginPath();
    c.roundRect(0, 0, w, BAR.roadH, LOBBY.radius.bar);
    c.fillStyle = full ? COLORS.accent : LOBBY.track;
    c.fill();
  });
}

// A ring whose picture is not there yet.
export function emptyRing(cache, px) {
  const r = BAR.ring;
  return sprite(cache, "gift", px, r * 2, r * 2, 2, (c) => windowOn(c, r, r, r, () => true));
}

// The next gift of the Star Road in a ring. draw as in bubblePicture. Null until its still is made.
export function giftRing(cache, px, next, draw) {
  const r = BAR.ring;
  return sprite(cache, `gift:${next.kind}:${next.id}:${OF_LOOK.has(next.kind) ? draw.look : ""}`, px, r * 2, r * 2, 2, (c) => windowOn(c, r, r, r, (k) => {
    if (next.kind === "map") {
      const image = draw.map(next.id, r * 2);
      if (image) k.drawImage(image, 0, 0, r * 2, r * 2);
      return true;
    }
    return draw.item(k, next.kind, next.id, r, r, r);
  }));
}

// ---------- after a match ----------
// The reward show (lobby.md 4), planned once and then read from time. All times are ms after the first frame of the lobby,
// and all of it ends inside MOTION.showMs. The stars won fly one by one to their count, more than LOBBY.fly.stars of
// them in equal shares; the count and the road bar rise with each landing. A gift the road reaches fills the bar, its
// ring pops, and later the next gift takes its place. The coins follow, a few for the whole sum, and their count runs up.
// from, to: { stars, coins }, before the matches and of the save. goals: how many goals were finished. save: whose gifts
// the road reads (roadProgress).
export const TURN_MS = MOTION.sheetOutMs + MOTION.popMs; // the bubble turns to another thing
export function rewardPlan(from, to, goals = 0, save = null) {
  const { fly } = LOBBY;
  const start = MOTION.revealMs;
  const won = Math.max(0, to.stars - from.stars);
  const paid = Math.max(0, to.coins - from.coins);
  const n = Math.min(fly.stars, won);
  const gap = Math.min(MOTION.flyGapMs, n > 1 ? MOTION.flyRoomMs / (n - 1) : 0);
  const stars = Array.from({ length: n }, (_, i) => {
    const atMs = start + stagger(i, gap);
    return { atMs, endMs: atMs + MOTION.flyMs, count: from.stars + Math.round((won * (i + 1)) / n) };
  });
  const coinsFrom = n ? stars[n - 1].atMs + MOTION.flyGapMs * 2 : start;
  const coins = Array.from({ length: Math.min(fly.coins, Math.ceil(paid / 10)) }, (_, i) => {
    const atMs = coinsFrom + stagger(i, MOTION.coinGapMs);
    return { atMs, endMs: atMs + MOTION.flyMs };
  });
  const first = roadProgress(from.stars, save);
  const hit = first.next ? stars.find((f) => f.count >= first.next.stars) : null;
  const giftMs = hit ? hit.endMs + MOTION.pressMs : null; // the bar is full then
  const swapMs = hit ? Math.min(giftMs + MOTION.giftHoldMs, MOTION.showMs - MOTION.baseMs) : null;
  const goalMs = Array.from({ length: goals }, (_, i) => start + stagger(i, MOTION.staggerMs * 3));
  const starEnd = n ? stars[n - 1].endMs + MOTION.bumpMs : start;
  const coinEnd = coins.length ? coins.at(-1).endMs + MOTION.bumpMs : start;
  const turnMs = giftMs ?? Math.min(Math.max(starEnd, coinEnd), MOTION.showMs - TURN_MS); // the bubble says the next thing from here on
  const endMs = Math.max(starEnd, coinEnd, turnMs + TURN_MS, hit ? swapMs + MOTION.baseMs : 0, ...goalMs.map((at) => at + MOTION.popMs));
  return { from: { stars: from.stars, coins: from.coins }, to: { stars: to.stars, coins: to.coins }, save, stars, coins, first: hit ? first : null, giftMs, swapMs, goalMs, turnMs, starEnd, endMs };
}

// What the lobby shows `ms` after its first frame. It returns { stars, coins, starBump, coinBump, road (the step the bar
// shows: roadProgress), ring (the scale of its ring), burst (0..1: the light that leaves the ring), next (0..1: the step
// after it takes over), turn (ms since the bubble turns, under 0 before it), over }.
const hump = (ms, long) => (ms > 0 && ms < long ? Math.sin((Math.PI * ms) / long) : 0);
const part = (ms, long) => Math.min(1, Math.max(0, ms / long));
export function rewardShow(plan, ms) {
  const { from, to, save, stars, coins, first, giftMs, swapMs } = plan;
  const bump = (list) => 1 + (MOTION.bumpScale - 1) * list.reduce((top, f) => Math.max(top, hump(ms - f.endMs, MOTION.bumpMs)), 0);
  let count = Math.min(from.stars, to.stars);
  let filled = count; // the bar follows each landing
  for (const f of stars) {
    if (ms >= f.endMs) filled += (f.count - count) * EASE.outQuad(part(ms - f.endMs, MOTION.pressMs));
    if (ms >= f.endMs) count = f.count;
  }
  if (!stars.length) count = filled = to.stars;
  const run = coins.length ? EASE.outQuad(part(ms - coins[0].endMs, coins.at(-1).endMs - coins[0].endMs + MOTION.bumpMs)) : 1;
  const road = first ? { ...first, fraction: Math.min(1, (filled - first.from) / (first.to - first.from)) } : roadProgress(filled, save);
  return {
    stars: count,
    coins: coins.length ? Math.round(from.coins + (to.coins - from.coins) * run) : to.coins,
    starBump: bump(stars), coinBump: bump(coins), road,
    ring: first ? 1 + (MOTION.giftPop - 1) * hump(ms - giftMs, MOTION.popMs) : 1,
    burst: first ? part(ms - giftMs, MOTION.slowMs) : 0,
    next: first ? part(ms - swapMs, MOTION.baseMs) : 0,
    turn: ms - plan.turnMs,
    over: ms >= plan.endMs,
  };
}

// The clock of a visit: ms since its first drawn frame. A frame that comes late moves it by MOTION.pressMs at most, so a
// stop of the picture makes a show wait and never eats it (as Game.renderTravel does for a travel).
export class VisitClock {
  constructor() {
    this.restart();
  }

  restart() {
    this.ms = 0;
    this.stepMs = 0; // of the last frame
    this.lastMs = null;
  }

  tick(now) {
    this.stepMs = this.lastMs === null ? 0 : Math.min(MOTION.pressMs, Math.max(0, now - this.lastMs));
    this.lastMs = now;
    this.ms += this.stepMs;
    return this.ms;
  }
}

// The save as it was when the first match since the last show began: coins spent in a place before it are not counted,
// and a rematch, or a match from another place on the way, goes on from the first match. The page that pays the match (the
// map after a level, else Home, whichever way it is reached) takes it, so it is paid once.
export const beforeMatch = {
  save: null,
  bus: null,
  // bus: game.eventBus. load: reads the save.
  watch(bus, load) {
    if (typeof bus?.on !== "function" || this.bus === bus) return;
    this.bus = bus;
    this.save = null;
    bus.on("scene:switch", (e) => {
      if (this.bus === bus && e?.to === "versus" && e.from !== "game_over" && e.from !== "versus") this.save ??= load();
    });
  },
  take() {
    const { save } = this;
    this.save = null;
    return save;
  },
};

// The reward show of a page with the stars and the coins in its bar. Null when nothing was won since `before`.
// before, to: saves. today: the day of the goals.
export function planReward(before, to, today) {
  if (!before) return null;
  const was = before.goals.day === today ? before.goals.done : [];
  const goals = to.goals.ids.filter((id) => to.goals.done.includes(id) && !was.includes(id));
  if (!goals.length && to.stars <= before.stars && to.coins <= before.coins) return null;
  return new RewardRun(rewardPlan(before, to, goals.length, to), goals);
}

const TRAIL = Object.freeze([[2, 56], [1, 28], [0, 0]]); // a flying star and what follows it: how pale, and ms behind it
class RewardRun {
  constructor(plan, goals) {
    this.plan = plan;
    this.goals = goals; // the ids of the goals that were finished
    this.flights = null;
    this.tickMs = -Infinity;
    this.paid = false;
    this.rang = false;
  }

  // What the bar counts `ms` after the first frame (VisitClock).
  show(ms) {
    return rewardShow(this.plan, ms);
  }

  // The stars and the coins on their way: from a point to the glyphs of their counts, starAt and coinAt. cue(name): a
  // soft tick for each star that is down, two notes for the coins; a gift rings.
  draw(ctx, ms, { parts, px, from, starAt, coinAt, cue }) {
    const { plan } = this;
    if (!this.flights) {
      const { fly } = LOBBY;
      this.flights = new Flights();
      const add = (kind, to) => (f, i) => {
        const side = i % 2 ? 1 : -1;
        const lift = kind === "star" ? fly.lift + (side * fly.fan * (1 + (i % 3))) / 2 : fly.coinLift;
        this.flights.add({ from, to, atMs: f.atMs, lift, ease: EASE.toss, data: { kind, side } });
      };
      plan.stars.forEach(add("star", starAt));
      plan.coins.forEach(add("coin", coinAt));
    }
    for (const [back, behind] of TRAIL) {
      for (const f of this.flights.read(ms - behind)) drawFlyer(ctx, flyPicture(parts, px, f.data.kind), f, back);
    }
    for (const { data } of this.flights.landed(ms)) {
      if (data.kind === "coin") {
        if (!this.paid) cue("coin");
        this.paid = true;
      } else if (ms - this.tickMs >= MOTION.tickGapMs) {
        this.tickMs = ms;
        cue("click");
      }
    }
    if (plan.giftMs != null && !this.rang && ms >= plan.giftMs) {
      this.rang = true;
      cue("power_ready");
    }
  }
}

// One star or coin on its way: painted at its largest, drawn smaller as it nears its count.
export function flyPicture(cache, px, kind) {
  const { fly } = LOBBY;
  const r = fly[kind];
  return sprite(cache, `fly:${kind}`, px, r * 2, r * 2, fly.glow * 1.6, (c) => {
    c.shadowColor = kind === "star" ? COLORS.accentGlow : COLORS.coin;
    c.shadowBlur = fly.glow * px;
    if (kind === "star") star(c, r, r, r, COLORS.accent);
    else oval(c, r, r, r * 0.96, r * 0.96, COLORS.coin);
    c.shadowBlur = 0;
    if (kind === "star") star(c, r, r * 0.94, r * 0.62, COLORS.accentTop);
    else coinGlyph(c, r, r, r);
  });
}
// f: { x, y, t, data: { kind, side } } of Flights.read. back: 0 the thing itself, else a paler, smaller one behind it.
export function drawFlyer(ctx, picture, f, back = 0) {
  if (!picture) return;
  const { fly } = LOBBY;
  const { kind, side } = f.data;
  const small = BAR[kind] / fly[kind]; // it lands at the size of the glyph of its count
  const k = Math.min(1, f.t / 0.16) * (1 - (1 - small) * f.t) * (1 - 0.22 * back);
  if (!(k > 0)) return;
  ctx.save();
  ctx.globalAlpha *= back ? 0.36 / back : 1;
  ctx.translate(f.x, f.y);
  if (kind === "star") ctx.rotate(fly.turn * side * (1 - f.t));
  ctx.scale(k, k);
  put(ctx, picture, -picture.w / 2, -picture.h / 2);
  ctx.restore();
}

// The light that leaves a ring once: a circle that grows and fades. t: 0..1.
export function ringBurst(ctx, x, y, t) {
  if (!(t > 0 && t < 1)) return;
  ctx.save();
  ctx.globalAlpha *= 1 - t;
  ctx.beginPath();
  ctx.arc(x, y, BAR.ring * (1 + EASE.outQuad(t)), 0, TAU);
  ctx.lineWidth = 3 * (1 - t) + 0.5;
  ctx.strokeStyle = COLORS.accent;
  ctx.stroke();
  ctx.restore();
}

// How long the hop after a win may go on: it ends inside MOTION.showMs of the first frame, also when the rig came a
// little late. s: the state of its motion; seconds: since the first frame.
const HOP = Object.freeze({ up: 0.1, down: 0.64, again: 0.95, end: 1.5, act: 1.6 }); // of the win in hero/dots/motion.js
export function winInTime(s, seconds) {
  if (s.act !== "win") return;
  const last = MOTION.showMs / 1000;
  if (s.at < HOP.up) s.at = Math.min(HOP.up, Math.max(s.at, seconds)); // the wait before the first jump
  else if (s.at > HOP.down && s.at < HOP.again && seconds + HOP.end - s.at > last) s.at = HOP.act; // no time for the second
  else if (s.at > HOP.end + 0.02 && seconds >= last - 0.05) s.at = HOP.act;
}

// The largest still of a look that some menu place has made (ui/itemPicture.js names them), or null.
export function stillOfLook(stills, look) {
  let best = null;
  for (const [key, still] of stills.map) if (key.startsWith(`look|${look}|false|`) && still.height > (best?.height ?? 0)) best = still;
  return best;
}

// ---------- the name under the feet ----------
// A soft dark behind the name, so it reads on any roof.
export function nameShade(cache, px) {
  const { w, h } = NAME.shade;
  return sprite(cache, "name:shade", px, w, h, 0, (c) => {
    c.translate(w / 2, h / 2);
    c.scale(1, h / w);
    c.fillStyle = radial(c, 0, 0, w / 2, [LOBBY.shade, [0.55, LOBBY.shade], LOBBY.shadeOff]);
    c.fillRect(-w / 2, -w / 2, w, w);
  });
}

// The sign of the superpower of a hero, small, beside its level.
export function powerSign(cache, px) {
  const r = NAME.sign;
  return sprite(cache, "sign:power", px, r * 2, r * 2, 2, (c) => powerGlyph(c, "power", r, r, r * 1.2, COLORS.coin));
}

export function coin(cache, px, r, paint) {
  return sprite(cache, `coin:${r}`, px, r * 2, r * 2, 2, (c) => paint(c, r, r, r));
}

// ---------- the cold start ----------
// Two eyes in the dark, where the face of the hero will be. open: 0..1 (a blink closes them for a moment).
export function brandEyes(ctx, spots, color, open, alpha) {
  if (!(alpha > 0) || !(open > 0)) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  for (const e of spots) {
    ctx.beginPath();
    ctx.ellipse(e.x, e.y, e.rx, Math.max(0.6, e.ry * open), 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

// The clock of the cold start (lobby.md 4), about MOTION.brandMs long, and one shine after it. snap() ends it.
export function brandTimeline(rail = SECTIONS.length) {
  const cues = {
    eyes: { atMs: BRAND.eyesAtMs, ms: MOTION.heroInMs, ease: EASE.outQuad },
    word: { atMs: BRAND.wordAtMs, ms: MOTION.baseMs, ease: EASE.outQuart },
    blink: { atMs: BRAND.blinkAtMs, ms: MOTION.blinkMs },
    lights: { atMs: BRAND.lightsAtMs, ms: MOTION.lightsMs, ease: EASE.outQuad },
    shut: { atMs: BRAND.heroAtMs - MOTION.tapInMs, ms: MOTION.tapInMs }, // the eyes in the dark shut, then the hero comes with its own
    hero: { atMs: BRAND.heroAtMs, ms: MOTION.dropMs },
    slot: { atMs: BRAND.slotAtMs, ms: MOTION.baseMs, ease: EASE.inOutCubic },
    away: { atMs: BRAND.nameAtMs - MOTION.fadeMs, ms: MOTION.fadeMs, ease: EASE.inCubic }, // the large word goes when the hero lands on it
    bar: { atMs: BRAND.railAtMs, ms: MOTION.baseMs, ease: EASE.outQuad },
    name: { atMs: BRAND.nameAtMs, ms: MOTION.baseMs, ease: EASE.outQuad },
    card: { atMs: BRAND.cardAtMs, ms: MOTION.popMs, ease: EASE.outQuart },
    bubble: { atMs: BRAND.bubbleAtMs, ms: MOTION.popMs, ease: EASE.settle },
    play: { atMs: BRAND.playAtMs, ms: MOTION.popMs, ease: EASE.settle },
    shine: { atMs: BRAND.playAtMs + MOTION.popMs, ms: MOTION.shineMs },
  };
  for (let i = 0; i < rail; i += 1) cues[`rail${i}`] = { atMs: BRAND.railAtMs + stagger(i, MOTION.staggerMs), ms: MOTION.popMs, ease: EASE.settle };
  return new Timeline(cues);
}

// ---------- the idle director ----------
// One actor has a turn at a time (lobby.md 4). restMs: how long the lobby has rested (since the last touch, or the end
// of an arrival). Every MOTION.idleTurnMs a turn begins: PLAY shines about every MOTION.shineEveryMs, and between two
// shines one of the others acts. Nobody acts in the first turn (a touch pauses the director), with REDUCE FLASHING, or
// after MOTION.idleQuietMs. It returns { actor, turn, ms } with ms since the turn began, or null.
export const IDLE_OTHERS = Object.freeze(["look:bubble", "quirk", "look:play", "breath"]);
export const IDLE_MS = Object.freeze({ shine: MOTION.shineMs, "look:bubble": MOTION.glanceMs, "look:play": MOTION.glanceMs, breath: MOTION.breathMs, quirk: MOTION.glanceMs });
export function idleTurn(restMs, { calm = false, bubble = true } = {}) {
  if (calm || !(restMs >= MOTION.idleTurnMs) || restMs >= MOTION.idleQuietMs) return null;
  const turn = Math.floor(restMs / MOTION.idleTurnMs);
  const every = Math.max(1, Math.ceil(MOTION.shineEveryMs / MOTION.idleTurnMs));
  const others = bubble ? IDLE_OTHERS : IDLE_OTHERS.filter((a) => a !== "look:bubble" && a !== "breath");
  const shines = Math.floor((turn - 1) / every) + 1; // shines up to this turn
  const actor = (turn - 1) % every === 0 || !others.length ? "shine" : others[Math.max(0, turn - 1 - shines) % others.length];
  const ms = restMs - turn * MOTION.idleTurnMs;
  return ms < IDLE_MS[actor] ? { actor, turn, ms } : null;
}
