// The world of the Star Road (harness/design/lobby.md 8): where everything on it stands, and how it is painted. The
// evening sky with the city under it is one picture of the screen (paintEvening, for ScreenBase.beginPlace). The road is
// wider than the screen: it is painted in tiles, once dark and once lit, and kept with the pictures of the places. What
// stands on it are sprites (ui/lobbyParts.js). A frame copies pictures and builds no path and no gradient of its own.
// Coordinates are design px; x of the road is its own (0 is the left edge of the screen at the start of the road).
// The scene (scenes/RoadScene.js) owns the save, the controls and the heroes. The paint is ROAD_LOOK in tokens.js.

import { ROAD, roadProgress } from "../config/progress.js";
import { COLORS, DESIGN_BOX, LOBBY, ROAD_LOOK as L } from "../theme/tokens.js";
import { put, sprite } from "./sprites.js";
import { placeCache } from "./placeCache.js";
import { kindGlyph } from "./levelGlyphs.js";
import { behindWords } from "./menuWorld.js";
import { checkGlyph, star } from "./uiKit.js";

const TAU = Math.PI * 2;

// ---------- where things stand ----------
export const PITCH = 174; // between two gifts
const START = Object.freeze({ x: 96, y: 240 });
const FIRST_X = 262;
const RISES = Object.freeze([222, 250, 214, 236, 254, 220, 208, 240, 252, 224, 210, 238, 254, 222]); // the road goes up and down
export const STOPS = Object.freeze(ROAD.map((gift, i) => Object.freeze({ ...gift, x: FIRST_X + i * PITCH, y: RISES[i % RISES.length] })));
export const END = Object.freeze({ x: STOPS.at(-1).x + PITCH + 26, y: 242 }); // the big star, or the next hero
export const ROAD_W = END.x + 200;
export const CAMERA_MAX = ROAD_W - DESIGN_BOX.width;

const KNOTS = [START, ...STOPS, END];
export function roadY(x) {
  if (x <= START.x) return START.y;
  if (x >= END.x) return END.y;
  const i = KNOTS.findIndex((k) => k.x > x);
  const [a, b] = [KNOTS[i - 1], KNOTS[i]];
  const t = (x - a.x) / (b.x - a.x);
  return a.y + (b.y - a.y) * t * t * (3 - 2 * t);
}

// Where the player stands: past the last gift that was reached, as far on the way to the next one as the stars are.
// Clear of both gifts, so the hero never stands in front of one.
const CLEAR = Object.freeze({ after: 58, before: 84 });
export function standX(stars) {
  const { next, fraction } = roadProgress(stars);
  const i = next ? ROAD.indexOf(next) : ROAD.length;
  const from = (i ? STOPS[i - 1].x : START.x) + CLEAR.after;
  const to = (next ? STOPS[i].x : END.x) - CLEAR.before;
  return next ? from + (to - from) * fraction : (from + to) / 2;
}
export const cameraFor = (x) => Math.min(CAMERA_MAX, Math.max(0, x - DESIGN_BOX.width / 2));

// A gift over its pad: the glass, the tag under the road, and the rect a finger may hit.
export const BUBBLE = Object.freeze({ r: 31, up: 73, next: 37, nextUp: 79, ring: 4 });
export const TAG = Object.freeze({ y: 18, h: 37, w: 84, first: 11, second: 27 });
export const bubbleAt = (stop, next) => ({ x: stop.x, y: stop.y - (next ? BUBBLE.nextUp : BUBBLE.up), r: next ? BUBBLE.next : BUBBLE.r });
export function stopRect(stop, next) {
  const b = bubbleAt(stop, next);
  const top = b.y - b.r - BUBBLE.ring;
  const half = TAG.w / 2 + 4;
  return { x: stop.x - half, y: top, width: half * 2, height: stop.y + TAG.y + TAG.h - top };
}

// ---------- paint helpers ----------
const seeded = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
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
function glowOn(c, x, y, rx, ry, list) {
  c.save();
  c.translate(x, y);
  c.scale(1, ry / rx);
  c.fillStyle = radial(c, 0, 0, rx, list);
  c.fillRect(-rx, -rx, rx * 2, rx * 2);
  c.restore();
}

// ---------- the evening sky and the city ----------
const HORIZON = 330;
const DARK_Y = 318; // no window is lit under it: the words of the page stand there
export function paintEvening(c, v) {
  c.fillStyle = vertical(c, v.top, HORIZON, L.sky);
  c.fillRect(v.left, v.top, v.width, v.height);
  const rnd = seeded(4211);
  glowOn(c, 250, 120, 420, 90, [L.haze, L.hazeOff]); // a pale band of far stars
  glowOn(c, 640, 90, 380, 70, [L.haze, L.hazeOff]);
  for (let i = 0; i < 150; i += 1) {
    const y = v.top + rnd() ** 1.5 * (250 - v.top);
    const near = rnd() < 0.3;
    const x = v.left + rnd() * v.width;
    const r = near ? 1.1 : 0.7;
    if (!behindWords(x, y, r)) oval(c, x, y, r, r, near ? L.star : L.starFar);
  }
  for (let i = 0; i < 9; i += 1) star4(c, v.left + (i + rnd()) * (v.width / 9), 84 + rnd() * 120, 3.4 + rnd() * 2, L.star);
  glowOn(c, 610, HORIZON, 520, 110, [L.sun, L.sunOff]);
  for (const [x, y, w, h] of [[120, 262, 190, 11], [360, 288, 240, 13], [700, 270, 210, 12], [860, 294, 200, 12], [540, 252, 130, 7]]) glowOn(c, x, y, w, h, [L.cloud, L.cloud, L.cloudOff]);
  houses(c, v, rnd, { base: 318, min: 0, max: 44, color: L.farCity, wide: 44, lit: 0.42, windows: [L.windowFar] });
  houses(c, v, rnd, { base: 352, min: 0, max: 46, color: L.city, wide: 62, lit: 0.5, windows: L.windows });
  c.fillStyle = vertical(c, 300, 356, [L.footOff, L.foot]);
  c.fillRect(v.left, 300, v.width, v.bottom - 300);
}

function star4(c, x, y, r, fill) {
  c.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    const d = i % 2 ? r * 0.24 : r;
    c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}

function houses(c, v, rnd, { base, min, max, color, wide, lit, windows }) {
  for (let x = v.left - 10; x < v.right + 10;) {
    const w = wide * (0.55 + rnd() * 0.8);
    const top = base - min - rnd() * (max - min);
    c.fillStyle = color;
    c.fillRect(x, top, w + 1, v.bottom - top);
    const roof = rnd();
    if (roof < 0.25) { // a pointed roof
      c.beginPath();
      c.moveTo(x, top + 0.5);
      c.lineTo(x + w / 2, top - w * 0.32);
      c.lineTo(x + w, top + 0.5);
      c.closePath();
      c.fill();
    } else if (roof < 0.5) c.fillRect(x + w * 0.4, top - 13, 1.8, 13);
    else if (roof < 0.7) c.fillRect(x + w * 0.2, top - 6, w * 0.35, 6);
    for (let wy = top + 8; wy < DARK_Y; wy += 12) {
      for (let wx = x + 6; wx < x + w - 6; wx += 10) {
        if (rnd() > lit) continue;
        c.fillStyle = windows[Math.floor(rnd() * windows.length)];
        c.fillRect(wx, wy, 4, 5.5);
      }
    }
    x += w + 2;
  }
}

// ---------- the road ----------
const BAND = Object.freeze({ top: 164, height: 132 }); // of the tiles, on the screen
const TILE_W = 520;
const FROM = -60; // the first tile starts here: a wider screen sees a little more
const HALF = 9; // half the width of the road, as it lies
const ROOMY = 0.96; // of the budget of the place cache
const LAMPS = 4; // from gift to gift
const lampXs = [];
for (let x = START.x + 40; x < END.x; x += PITCH / LAMPS) if (!STOPS.some((s) => Math.abs(s.x - x) < 24) && Math.abs(END.x - x) > 40) lampXs.push(x);

function ribbon(c, x0, x1, up, down) {
  c.beginPath();
  for (let x = x0; x <= x1; x += 6) c.lineTo(x, roadY(x) + up);
  for (let x = x1; x >= x0; x -= 6) c.lineTo(x, roadY(x) + down);
  c.closePath();
}

function puff(c, x, y, s) {
  for (const fill of [L.puffShade, L.puff]) {
    const dy = fill === L.puff ? 0 : 5;
    for (const [px, py, r] of [[-30, 2, 13], [-12, -6, 18], [10, -4, 17], [29, 3, 12]]) oval(c, x + px * s, y + (py + dy) * s, r * s, r * 0.82 * s, fill);
  }
}

// The part of the road from x0 to x1.
function paintRoad(c, lit, x0, x1) {
  const K = lit ? L.lit : L.dark;
  const a = Math.max(START.x - 14, x0 - 12);
  const b = Math.min(END.x + 14, x1 + 12);
  const rnd = seeded(97);
  for (let x = START.x; x < END.x; x += 7) { // star dust along the way
    const [dy, r] = [rnd() * 64 - 34, 0.5 + rnd() * 0.9];
    if (x > a && x < b && Math.abs(dy) > 14) oval(c, x, roadY(x) + dy, r, r, lit ? L.lit.edge : L.star);
  }
  ribbon(c, a, b, 0, HALF + 7); // its thick edge
  c.fillStyle = K.side;
  c.fill();
  ribbon(c, a, b, -HALF, HALF);
  c.fillStyle = K.shade;
  c.fill();
  ribbon(c, a, b, -HALF, HALF - 5);
  c.fillStyle = K.top;
  c.fill();
  ribbon(c, a, b, -HALF, -HALF + 1.6);
  c.fillStyle = K.edge;
  c.fill();
  for (let x = START.x + 12; x < END.x; x += 20.5) if (x > a && x < b) star4(c, x, roadY(x) + 0.5, 4, K.mark);
  for (const x of lampXs) {
    if (x < x0 - 30 || x > x1 + 30) continue;
    const y = roadY(x) - HALF + 1;
    c.fillStyle = K.post;
    c.fillRect(x - 1, y - 15, 2, 15);
    if (lit) glowOn(c, x, y - 18, 22, 22, [L.lamp, L.lampOff]);
    oval(c, x, y - 18, 3.6, 3.6, K.globe);
  }
  for (const s of [...STOPS, END]) {
    if (s.x < x0 - 60 || s.x > x1 + 60) continue;
    oval(c, s.x, s.y + 7, 31, 11.5, K.padSide);
    oval(c, s.x, s.y + 1, 31, 11.5, K.pad);
    oval(c, s.x, s.y + 1, 22, 7.5, K.shade);
  }
  if (x0 < START.x + 60) puff(c, START.x - 14, START.y + 8, 1);
  if (x1 > END.x - 60) {
    puff(c, END.x + 34, END.y + 12, 0.8);
    puff(c, END.x - 34, END.y + 14, 0.62);
  }
}

// The tiles of one size of screen: w is a tile in px of the screen, so two tiles meet without a seam.
// dpr, scale: of the screen. It returns { w, px, step (design px of a tile), count }.
export function tilesFor(dpr, scale) {
  const px = dpr * scale;
  const w = Math.round(TILE_W * px);
  return { w, px, step: w / px, count: Math.ceil((ROAD_W - FROM) / (w / px)) };
}
const tileKey = (t, i, lit, dpr) => `road:${lit ? "lit" : "dark"}:${i}@${t.w}/${dpr}`;
function tilePicture(t, i, lit, dpr) {
  const canvas = document.createElement("canvas");
  const k = (t.px * Math.min(L.px, dpr)) / dpr;
  canvas.width = Math.round(t.step * k);
  canvas.height = Math.ceil(BAND.height * k);
  const c = canvas.getContext("2d");
  if (!c) return null;
  c.scale(canvas.width / t.step, canvas.height / BAND.height);
  const x0 = FROM + i * t.step;
  c.translate(-x0, -BAND.top);
  paintRoad(c, lit, x0, x0 + t.step);
  return canvas;
}
const tile = (t, i, lit, dpr) => placeCache.take(tileKey(t, i, lit, dpr), () => tilePicture(t, i, lit, dpr));

// The lit road ends in a short fade, painted in steps over the dark one. litTo is its middle.
const FADE = Object.freeze({ w: 24, steps: 24 });

// What the road needs before it opens: the tiles round the camera first (ui/placeCache.js wantAhead). A tile further on
// is made ahead only while there is room for it: it never pushes the picture of another place out.
export function tilesAhead(dpr, scale, camera, litTo) {
  const t = tilesFor(dpr, scale);
  const out = [];
  for (let i = 0; i < t.count; i += 1) {
    const x0 = FROM + i * t.step;
    const far = Math.max(0, x0 - camera - DESIGN_BOX.width, camera - x0 - t.step);
    for (const lit of [false, true]) {
      if (lit ? x0 >= litTo + FADE.w / 2 : far > 0 && x0 + t.step <= litTo - FADE.w / 2) continue; // it shows only the other one
      const roomy = () => placeCache.bytes < placeCache.limit * ROOMY;
      out.push({ key: tileKey(t, i, lit, dpr), far, build: () => (far === 0 || roomy() ? tilePicture(t, i, lit, dpr) : null) });
    }
  }
  return out.sort((a, b) => a.far - b.far);
}

// Draws the road that shows. camera: the x of the road at the left edge of the design box. litTo: lit up to this x.
export function drawRoad(ctx, { dpr, scale, camera, litTo, left, right }) {
  const m = ctx.getTransform();
  const t = tilesFor(dpr, scale);
  const x0 = Math.round(m.e + m.a * (FROM - camera)); // whole px, once for all tiles
  const top = (Math.round(m.f + m.d * BAND.top) - m.f) / m.d;
  const w = t.w / m.a;
  for (let i = 0; i < t.count; i += 1) {
    const x = (x0 + i * t.w - m.e) / m.a;
    if (x + w < left || x > right) continue;
    const from = FROM + i * t.step;
    const full = litTo - FADE.w / 2 - from; // design px of this tile that are lit in full
    if (full < t.step) {
      const dark = tile(t, i, false, dpr);
      if (dark) ctx.drawImage(dark, x, top, w, BAND.height);
    }
    if (full + FADE.w <= 0) continue;
    const lit = tile(t, i, true, dpr);
    if (!lit) continue;
    // A part of the lit tile, from a to b (design px). Its edges lie on whole px of the screen, so no seam shows.
    const strip = (a, b) => {
      const [p0, p1] = [a, b].map((v) => Math.round((Math.min(t.step, Math.max(0, v)) / t.step) * t.w));
      const k = lit.width / t.w;
      if (p1 > p0) ctx.drawImage(lit, p0 * k, 0, (p1 - p0) * k, lit.height, x + p0 / m.a, top, (p1 - p0) / m.a, BAND.height);
    };
    strip(0, full);
    if (full >= t.step) continue;
    ctx.save();
    const alpha = ctx.globalAlpha;
    for (let s = 0; s < FADE.steps; s += 1) {
      ctx.globalAlpha = alpha * (1 - (s + 0.5) / FADE.steps);
      strip(full + (FADE.w * s) / FADE.steps, full + (FADE.w * (s + 1)) / FADE.steps);
    }
    ctx.restore();
  }
}
export const lampSpots = Object.freeze(lampXs.map((x) => Object.freeze({ x, y: roadY(x) - HALF - 17 })));

// ---------- what stands on it ----------
// The light that carries a gift, and its glass. look: "won", "next" or "far". r: of the glass.
export function bubbleBack(cache, px, look, r) {
  const won = look === "won";
  return sprite(cache, `bubble:${look}:${r}`, px, r * 2, r * 2, 34, (c) => {
    const far = look === "far";
    if (!far) glowOn(c, r, r, r + 30, r + 30, look === "next" ? [L.halo, [0.55, L.halo], L.haloOff] : [L.lamp, L.beam, L.lampOff]);
    c.beginPath(); // the beam from the pad
    c.moveTo(r - 13, r * 2 - 5);
    c.lineTo(r + 13, r * 2 - 5);
    c.lineTo(r + 24, r * 2 + 34);
    c.lineTo(r - 24, r * 2 + 34);
    c.closePath();
    c.fillStyle = vertical(c, r * 2 - 6, r * 2 + 34, far ? [L.beamFar, L.beamFarOff] : [L.beam, L.beamOff]);
    c.fill();
    oval(c, r, r, r, r, radial(c, r * 0.8, r * 0.5, r * 1.6, won || look === "next" ? L.glassLit : L.glass));
  });
}
// The dark behind a number that stands on the glass.
export const numberShade = (cache, px, r) => sprite(cache, `shade:${r}`, px, r * 2, r * 2, 0, (c) => oval(c, r, r, r, r, L.moreShade));
// The light on the glass and its rim, over the picture. The next gift has the track of its ring instead of a rim.
export function bubbleFront(cache, px, look, r) {
  return sprite(cache, `gloss:${look}:${r}`, px, r * 2, r * 2, 10, (c) => {
    c.save();
    c.beginPath();
    c.arc(r, r, r - 1, 0, TAU);
    c.clip();
    c.translate(r * 0.66, r * 0.36);
    c.rotate(-0.5);
    oval(c, 0, 0, r * 0.5, r * 0.22, vertical(c, -r * 0.2, r * 0.22, [L.gloss, L.glossOff]));
    c.restore();
    c.beginPath();
    c.arc(r, r, look === "next" ? r + BUBBLE.ring / 2 : r - 0.5, 0, TAU);
    c.lineWidth = look === "next" ? BUBBLE.ring + 2 : look === "won" ? 3 : 2;
    c.strokeStyle = look === "next" ? L.tag : look === "won" ? L.rimLit : L.rim;
    c.stroke();
    if (look === "won") { // a check on its rim
      const [x, y] = [r * 1.76, r * 1.68];
      oval(c, x, y, 9, 9, COLORS.accentInk);
      oval(c, x, y, 7.6, 7.6, COLORS.accent);
      checkGlyph(c, x, y, 7, COLORS.accentInk, true);
    }
  });
}
// The ring of the next gift, full to `fraction`. Baked at rest (cache), live while it fills (cache null).
function ringOn(c, x, y, r, fraction) {
  if (!(fraction > 0)) return;
  c.beginPath();
  c.arc(x, y, r + BUBBLE.ring / 2, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, fraction));
  c.lineWidth = BUBBLE.ring;
  c.lineCap = "round";
  c.strokeStyle = COLORS.accent;
  c.stroke();
  c.lineCap = "butt";
}
export function drawRing(ctx, cache, px, x, y, r, fraction, live) {
  if (live) ringOn(ctx, x, y, r, fraction);
  else put(ctx, sprite(cache, `ring:${r}:${fraction}`, px, r * 2, r * 2, 8, (c) => ringOn(c, r, r, r, fraction)), x - r, y - r);
}

// A picture cut to the round of the glass (key names its size too). draw(c) draws it round r, r and may say false: not made yet.
export function roundPicture(cache, px, key, r, draw) {
  return sprite(cache, `gift:${key}`, px, r * 2, r * 2, 0, (c) => {
    c.beginPath();
    c.arc(r, r, r - 1.5, 0, TAU);
    c.clip();
    return draw(c, r);
  });
}

export function tagGlass(cache, px, look, w, h) {
  return sprite(cache, `tag:${look}:${w}x${h}`, px, w, h, 1, (c) => {
    c.beginPath();
    c.roundRect(0, 0, w, h, LOBBY.radius.card / 2);
    c.fillStyle = L.tag;
    c.fill();
    c.lineWidth = 1;
    c.strokeStyle = look === "next" ? COLORS.accent : LOBBY.edge;
    c.stroke();
  });
}
// A star of the counts, in the colour of its state.
export const tagStar = (cache, px, r, color) => sprite(cache, `tagstar:${r}:${color}`, px, r * 2, r * 2, 1, (c) => star(c, r, r, r, color));
// The light of a lamp that breathes, and the light that runs ahead when the lamps come on.
export const lampLight = (cache, px, r = 15) => sprite(cache, `lamp:${r}`, px, r * 2, r * 2, 0, (c) => glowOn(c, r, r, r, r, [L.lamp, L.lampOff]));
export const nextHalo = (cache, px, r) => sprite(cache, `halo:${r}`, px, r * 2, r * 2, 0, (c) => glowOn(c, r, r, r, r, [L.haloOff, [0.6, L.halo], L.haloOff]));
export const heroShadow = (cache, px) => sprite(cache, "shadow", px, 52, 12, 0, (c) => glowOn(c, 26, 6, 26, 6, [L.shadow, [0.6, L.shadow], L.shadowOff]));

// The star at the end of the road.
export function endStar(cache, px, lit) {
  const r = 44;
  return sprite(cache, `end:${lit}`, px, r * 2, r * 2, 34, (c) => {
    if (lit) glowOn(c, r, r, r + 32, r + 32, [L.lamp, L.beam, L.lampOff]);
    c.lineJoin = "round";
    const fat = (dy, color) => {
      star(c, r, r + dy, r - 7, color);
      c.strokeStyle = color;
      c.lineWidth = 11;
      c.stroke();
    };
    fat(5, lit ? L.bigStarDeep : L.bigStarOffDeep);
    fat(0, lit ? L.bigStar : L.bigStarOff);
    for (const x of [-8, 8]) oval(c, r + x, r + 1, 3, 4.6, COLORS.accentInk); // it is asleep or awake as a friend
    c.beginPath();
    c.arc(r, r + 7, 5, 0.2, Math.PI - 0.2);
    c.lineWidth = 2.2;
    c.lineCap = "round";
    c.strokeStyle = COLORS.accentInk;
    c.stroke();
  });
}

// A shooting star, from the right top to its head at the left foot of the box.
export const STREAK = Object.freeze({ w: 92, h: 34 });
export const streak = (cache, px) => sprite(cache, "streak", px, STREAK.w, STREAK.h, 4, (c) => {
  const g = c.createLinearGradient(0, STREAK.h, STREAK.w, 0);
  stops(g, [L.star, L.hazeOff]);
  c.beginPath();
  c.moveTo(0, STREAK.h + 1.4);
  c.lineTo(STREAK.w, 0);
  c.lineTo(1.4, STREAK.h - 1.4);
  c.closePath();
  c.fillStyle = g;
  c.fill();
  oval(c, 1, STREAK.h - 0.4, 1.8, 1.8, L.star);
});

// ---------- the ticket of a gift ----------
export const TICKET = Object.freeze({ w: 420, h: 264, cut: 172, notch: 9, window: { x: 92, y: 92, r: 62 } });
function ticketPath(c, w, h) {
  const r = LOBBY.radius.card;
  const n = TICKET.notch;
  c.beginPath();
  c.moveTo(r, 0);
  c.lineTo(w - r, 0);
  c.arcTo(w, 0, w, r, r);
  c.lineTo(w, TICKET.cut - n);
  c.arc(w, TICKET.cut, n, -Math.PI / 2, Math.PI / 2, true);
  c.lineTo(w, h - r);
  c.arcTo(w, h, w - r, h, r);
  c.lineTo(r, h);
  c.arcTo(0, h, 0, h - r, r);
  c.lineTo(0, TICKET.cut + n);
  c.arc(0, TICKET.cut, n, Math.PI / 2, -Math.PI / 2, true);
  c.lineTo(0, r);
  c.arcTo(0, 0, r, 0, r);
  c.closePath();
}
export function ticketPaper(cache, px, won) {
  const { w, h, cut, notch, window: { x, y, r } } = TICKET;
  return sprite(cache, `ticket:${won}`, px, w, h, 26, (c) => {
    c.save();
    c.shadowColor = LOBBY.shade;
    c.shadowBlur = LOBBY.soft.blur * px;
    c.shadowOffsetY = LOBBY.soft.drop * px;
    ticketPath(c, w, h);
    c.fillStyle = L.ticket;
    c.fill();
    c.restore();
    c.save();
    ticketPath(c, w, h);
    c.clip();
    c.fillStyle = vertical(c, 0, cut, [L.ticketStub, L.ticket]);
    c.fillRect(0, 0, w, cut);
    glowOn(c, x, y, r + 70, r + 70, won ? [L.lamp, L.beam, L.lampOff] : [L.haze, L.hazeOff]);
    c.restore();
    c.setLineDash([5, 6]); // where it tears
    c.beginPath();
    c.moveTo(notch + 8, cut);
    c.lineTo(w - notch - 8, cut);
    c.lineWidth = 1.5;
    c.strokeStyle = L.ticketEdge;
    c.stroke();
    c.setLineDash([]);
    ticketPath(c, w, h);
    c.lineWidth = 1.2;
    c.stroke();
    oval(c, x, y, r, r, radial(c, x - r * 0.2, y - r * 0.5, r * 1.6, won ? L.glassLit : L.glass));
  });
}

// ---------- TODAY ----------
// A large sprite of which one is enough: the one before it, with another state, is given back.
function only(cache, kind, key, px, w, h, pad, paint) {
  const name = `${kind}:${key}:${w}x${h}`;
  if (!cache.has(`${name}@${px}`)) for (const k of [...cache.keys()]) if (k.startsWith(`${kind}:`)) cache.delete(k);
  return sprite(cache, name, px, w, h, pad, paint);
}

// The window on the place of the Daily Duel. picture(): its map (a canvas), drawn from `shift` left of the box.
export function dailyWindow(cache, px, w, h, key, picture, pictureW, shift, shut) {
  return only(cache, "daily", `${key}:${shut}`, px, w, h, 26, (c) => {
    const path = () => {
      c.beginPath();
      c.roundRect(0, 0, w, h, LOBBY.radius.card);
    };
    c.save();
    c.shadowColor = LOBBY.shade;
    c.shadowBlur = LOBBY.soft.blur * px;
    c.shadowOffsetY = LOBBY.soft.drop * px;
    path();
    c.fillStyle = COLORS.dialog;
    c.fill();
    c.restore();
    c.save();
    path();
    c.clip();
    const image = picture();
    if (image) {
      c.globalAlpha = shut ? L.far : 1;
      c.drawImage(image, shift, 0, pictureW, h);
      c.globalAlpha = 1;
    }
    // The words stand on the left: nothing of the picture shows through them.
    for (const [from, to] of [[0, 0.8], [0.18, 0.48]]) {
      c.fillStyle = stops(c.createLinearGradient(w * from, 0, w * to, 0), [L.cardShade, L.cardShadeOff]);
      c.fillRect(0, 0, w, h);
    }
    c.fillStyle = vertical(c, h * 0.62, h, [L.cardShadeOff, L.cardShade]);
    c.fillRect(0, h * 0.62, w, h * 0.38);
    c.restore();
    path();
    c.lineWidth = 1.2;
    c.strokeStyle = LOBBY.discEdge;
    c.stroke();
  });
}

export const GOAL = Object.freeze({ top: 46, pitch: 80, r: 23, x: 38, textX: 74, right: 16, barY: 21, barH: 7 });
// The card of the three goals. goals: [{ id, fraction, done }].
export function goalsCard(cache, px, w, h, goals) {
  const key = goals.map((g) => `${g.id}/${g.fraction}/${g.done}`).join("|");
  return only(cache, "goals", key, px, w, h, 26, (c) => {
    c.save();
    c.shadowColor = LOBBY.shade;
    c.shadowBlur = LOBBY.soft.blur * px;
    c.shadowOffsetY = LOBBY.soft.drop * px;
    c.beginPath();
    c.roundRect(0, 0, w, h, LOBBY.radius.card);
    c.fillStyle = L.tag;
    c.fill();
    c.restore();
    c.beginPath();
    c.roundRect(0, 0, w, h, LOBBY.radius.card);
    c.lineWidth = 1.2;
    c.strokeStyle = LOBBY.discEdge;
    c.stroke();
    goals.forEach((g, i) => {
      const y = GOAL.top + GOAL.pitch * (i + 0.5);
      if (g.done) glowOn(c, GOAL.x, y, GOAL.r + 12, GOAL.r + 12, [L.halo, [0.6, L.halo], L.haloOff]);
      oval(c, GOAL.x, y, GOAL.r, GOAL.r, g.done ? COLORS.accent : radial(c, GOAL.x - 6, y - 12, GOAL.r * 1.7, L.glassLit));
      c.beginPath();
      c.arc(GOAL.x, y, GOAL.r - 0.75, 0, TAU);
      c.lineWidth = 1.5;
      c.strokeStyle = g.done ? COLORS.accentTop : L.rim;
      c.stroke();
      c.save();
      c.translate(GOAL.x, y);
      goalSign(c, g.id, g.done ? COLORS.accentInk : COLORS.impact);
      c.restore();
      const track = w - GOAL.textX - GOAL.right;
      const bar = (width, fill) => {
        c.beginPath();
        c.roundRect(GOAL.textX, y + GOAL.barY - GOAL.barH / 2, width, GOAL.barH, GOAL.barH / 2);
        c.fillStyle = fill;
        c.fill();
      };
      bar(track, LOBBY.track);
      if (g.fraction > 0) bar(Math.max(GOAL.barH, track * g.fraction), COLORS.accent);
    });
  });
}

const SIGN_R = 3;
// The sign of a goal (GOALS in config/progress.js), in a box from -11 to 11.
function goalSign(c, id, color) {
  c.strokeStyle = color;
  c.fillStyle = color;
  c.lineWidth = 2.4;
  c.lineCap = "round";
  c.lineJoin = "round";
  const line = (...points) => {
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  };
  if (id === "play3") { // two that meet
    for (const s of [-1, 1]) {
      oval(c, s * 8, 3, 5.4, 5.4, color);
      line([s * 5.5, 11], [s * 10.5, 11]);
    }
    star(c, 0, -7, 5.4, color);
  } else if (id === "win2") { // a cup
    c.beginPath();
    c.moveTo(-6, -9);
    c.lineTo(6, -9);
    c.quadraticCurveTo(6, 2, 0, 3);
    c.quadraticCurveTo(-6, 2, -6, -9);
    c.fill();
    line([0, 3], [0, 8]);
    line([-5, 9], [5, 9]);
    c.beginPath();
    c.arc(-6.5, -5, 3.2, Math.PI * 0.5, Math.PI * 1.5);
    c.stroke();
    c.beginPath();
    c.arc(6.5, -5, 3.2, -Math.PI * 0.5, Math.PI * 0.5);
    c.stroke();
  } else if (id === "rounds5") { // the count of five
    for (const x of [-7.5, -2.5, 2.5, 7.5]) line([x, -7], [x, 7]);
    line([-10.5, 4], [10.5, -4]);
  } else if (id === "pickupKo") { // a box with a star
    c.beginPath();
    c.roundRect(-9, -9, 18, 18, SIGN_R);
    c.stroke();
    star(c, 0, 0.5, 6, color);
  } else if (id === "locker") { // a tall locker, somebody looks out
    c.beginPath();
    c.roundRect(-7, -11, 14, 21, SIGN_R);
    c.stroke();
    for (const x of [-2.6, 2.6]) oval(c, x, -4.5, 1.5, 2.2, color);
    line([3.6, 3], [3.6, 5]);
  } else if (id === "clean") { // a shield
    c.beginPath();
    c.moveTo(0, -10);
    c.lineTo(8, -7);
    c.quadraticCurveTo(8, 5, 0, 10);
    c.quadraticCurveTo(-8, 5, -8, -7);
    c.closePath();
    c.stroke();
    line([-3.4, -0.5], [-0.8, 2.4], [3.8, -3.2]);
  } else if (id === "flare") { // a light that bursts
    oval(c, 0, 0, 3.4, 3.4, color);
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      line([Math.cos(a) * 6.6, Math.sin(a) * 6.6], [Math.cos(a) * 10, Math.sin(a) * 10]);
    }
  } else { // the Daily: a leaf of the calendar
    c.beginPath();
    c.roundRect(-9, -8, 18, 17, SIGN_R);
    c.stroke();
    line([-9, -3], [9, -3]);
    line([-4, -11], [-4, -7]);
    line([4, -11], [4, -7]);
    star(c, 0, 3.4, 4.2, color);
  }
  c.lineCap = "butt";
  c.lineJoin = "miter";
}

// The signs of the two rules of the Daily: a disc for the number of its tries, and the arrows of an upgrade, crossed out.
export const RULE_R = 9;
export const ruleSign = (cache, px, id) => sprite(cache, `rule:${id}`, px, RULE_R * 2, RULE_R * 2, 1, (c) => {
  oval(c, RULE_R, RULE_R, RULE_R, RULE_R, radial(c, RULE_R * 0.8, RULE_R * 0.5, RULE_R * 1.7, L.glass));
  if (id !== "noUpgrades") return;
  kindGlyph(c, "rival", RULE_R, RULE_R, 5.5, COLORS.mutedOn);
  c.beginPath();
  c.moveTo(3, RULE_R * 2 - 3);
  c.lineTo(RULE_R * 2 - 3, 3);
  c.lineWidth = 2;
  c.strokeStyle = COLORS.impact;
  c.stroke();
});

// The rounds of a played Daily: a light for each, won or lost.
export const roundLight = (cache, px, won) => sprite(cache, `round:${won}`, px, 18, 18, 5, (c) => {
  oval(c, 9, 9, 9, 9, won ? COLORS.accent : COLORS.muted);
  oval(c, 6.4, 5.6, 3, 2, L.gloss);
});
