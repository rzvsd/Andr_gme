// The world behind the menu screens (harness/design/menu-world.md): each map as a painted night place. The creature stands on
// its ledge, in front of a big light: the moon (TOWER), the fan window (DEPOT) or the clock with the real time (SPIRE).
// All that stands still is painted once per map and screen size into one picture; a frame copies it pixel for pixel and
// draws only the turning part (with a small patch in front of and behind it) and some small lights. Nothing moves with REDUCE FLASHING. Coordinates are design px (891 x 411); the picture covers the whole
// view, also outside the design box.
// The colours live here and not in tokens.js: they are the paint of three pictures, no UI part uses them.

import { COLORS, TINTS, withAlpha } from "../theme/tokens.js";
import { MAP_IDS, getMap } from "../tower/towerMaps.js";
import { FRAME } from "./frame.js";

const PAINT = Object.freeze({
  tower: {
    sky: ["#070a22", "#14205a", "#443a86", "#a8527c"], disc: ["#7f97ff", "#3b479f"], far: "#1b2560", mid: "#0f1640",
    ground: "#0a0f2a", edge: "#8ea6ff", lamp: "#ffcf87", windows: ["#ffcf87", "#ffb06a", "#9fd0ff"], mote: "#c9d6ff",
  },
  warehouse: {
    sky: ["#120a0c", "#35171a", "#6b2c1f", "#b3582a"], disc: ["#ffa257", "#9a3f22"], far: "#4a2220", mid: "#23100f",
    ground: "#170b0a", edge: "#ffb27a", lamp: "#ffd9a0", windows: ["#ffd9a0", "#ffb06a", "#7fe0d0"], mote: "#ffd2a0",
  },
  spire: {
    sky: ["#0d0720", "#2a1552", "#5a2a80", "#a04a92"], disc: ["#c79bff", "#5b3aa0"], far: "#35205f", mid: "#1a0d36",
    ground: "#12082a", edge: "#d3a8ff", lamp: "#ffe0a0", windows: ["#ffe0a0", "#e9a8ff", "#9fd0ff"], mote: "#e6ccff",
  },
});
const BOXES = ["#8a3d2c", "#1f6a66", "#7c6a26", "#3a4a78"]; // DEPOT containers
const LIGHT = Object.freeze({ x: 206, y: 196, r: 112 }); // the big light, behind the creature on its ledge
// The roof of the lobby (harness/design/lobby.md 3): a longer ledge, the hero at x, the big light beside it.
export const ROOF = Object.freeze({ y: 322, left: 128, right: 520, x: 300 });
export const ROOF_LIGHT = Object.freeze({ x: 392, y: 176 });
const LEDGE_H = 13;
const ROOF_H = 16;
const ROOF_AERIAL = Object.freeze({ x: 168, h: 58 });
const RIM = Object.freeze({ top: 92, left: 150, dark: 0.55 }); // the calmer rim of the lobby's picture: under the top bar and the rail
// The town of the lobby. SEEN: where no part of the lobby and no hero covers it [left, top, right, bottom]; a level beaten
// lights one window there, WINDOWS at most. PERCHES: where a hero of the family stands, one place each, whole on the
// screen and clear of every part of the lobby and of each other: [x, y of its feet, width of the narrow house under it,
// 1 when it stands in front]. Until it is opened only its eyes are there.
export const WINDOWS = 60;
const SEEN = Object.freeze([[462, 186, 570, 318], [846, 90, 1200, 400], [-300, 90, 44, 400], [118, 100, 150, 318], [526, 322, 570, 404]]);
export const PERCHES = Object.freeze([[546, 258, 40, 0], [862, 300, 46, 1], [27, 306, 46, 1], [492, 298, 42, 1], [133, 262, 32, 0], [870, 206, 34, 0], [21, 212, 34, 0]].map(Object.freeze));
const CAP = Object.freeze({ over: 2, h: 5 }); // the flat top of such a house
const BEACON = Object.freeze({ everyMs: 3200, r: 11 }); // the light of the aerial breathes
const STREAK = Object.freeze({ everyMs: 13000, ms: 700, from: [852, 90], way: [-170, 66], tail: 0.22 }); // a shooting star over the open sky
const HOP = Object.freeze({ everyMs: 9000, ms: 420, px: 5 }); // each friend hops now and then
const CHEER = Object.freeze({ atMs: 260, gapMs: 90, hops: 2, px: 8 }); // after a won match they hop with the hero, one after the other
const CLOUD = Object.freeze({ w: 260, h: 40, alpha: 0.18, speed: 0.005, room: 340 }); // speed: design px per ms
const CLOUDS = Object.freeze([[0.1, 92, 1], [0.5, 142, 0.8], [0.8, 66, 0.9]]); // start (share of the way), y, size
const FADE_MS = 400;
const MAX_PX = 2; // painted px per CSS px at most
const MAX_WORLDS = 4; // painted worlds kept: about 6 MB each on a phone
const AHEAD_MS = 700; // on Home: this long after the last painting, one more map is painted, so a map pick does not stall

const seeded = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

function gradient(g, stops) {
  stops.forEach((c, i) => g?.addColorStop(Array.isArray(c) ? c[0] : i / (stops.length - 1), Array.isArray(c) ? c[1] : c));
  return g;
}
// Is a star of the sky behind the words of the top bar? A dot there reads as a part of a letter. Also for the Star Road.
const WORDS = Object.freeze({ left: FRAME.back.x, right: FRAME.tool.x + FRAME.tool.width, top: FRAME.titleY - 16, bottom: FRAME.titleY + 14 });
export const behindWords = (x, y, r) => x > WORDS.left - r && x < WORDS.right + r && y > WORDS.top - r && y < WORDS.bottom + r;

const vertical = (ctx, y0, y1, stops) => gradient(ctx.createLinearGradient(0, y0, 0, y1), stops);
const radial = (ctx, x, y, r, stops) => gradient(ctx.createRadialGradient(x, y, 0, x, y, r), stops);

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function shape(ctx, points, fill) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

// town: what the picture is made of, collected while it is painted: cells (places of windows that are dark), front
// (those of the houses in front) and near (left, right and top of what stands in front).
const roofOf = (x0, x1, top) => ({ x0, x1, top });
function buildings(ctx, v, rnd, P, { base, min, max, color, lit, wide }, tops, cells) {
  for (let x = v.left - 20; x < v.right + 20;) {
    const w = wide * (0.6 + rnd() * 0.8);
    const top = base - min - rnd() * (max - min);
    ctx.fillStyle = color;
    ctx.fillRect(x, top, w, v.bottom - top);
    tops?.push(roofOf(x, x + w, top));
    if (rnd() < 0.4) ctx.fillRect(x + w * 0.45, top - 16, 2, 16); // an aerial
    else if (rnd() < 0.4) ctx.fillRect(x + w * 0.2, top - 7, w * 0.3, 7);
    for (let wy = top + 10; wy < v.bottom; wy += 13) {
      for (let wx = x + 6; wx < x + w - 7; wx += 10) {
        if (rnd() > lit) {
          cells?.push([wx, wy]);
          continue;
        }
        ctx.fillStyle = withAlpha(P.windows[Math.floor(rnd() * 3)], 0.3 + rnd() * 0.55);
        ctx.fillRect(wx, wy, 4.5, 6);
      }
    }
    x += w + 3;
  }
}

const FAR = {
  tower(ctx, v, rnd, P, at, town) {
    for (let i = 0; i < 70; i += 1) {
      const star = [v.left + rnd() * v.width, rnd() * 210, 0.5 + rnd() * 0.9];
      const fill = withAlpha(P.mote, 0.25 + rnd() * 0.6);
      if (!behindWords(...star)) circle(ctx, ...star, fill);
    }
    disc(ctx, P, at);
    for (const [x, y, r] of [[-54, -30, 17], [38, -58, 11], [56, 16, 21], [-20, 44, 13]]) circle(ctx, at.x + x, at.y + y, r, withAlpha(P.disc[1], 0.55));
    buildings(ctx, v, rnd, P, { base: 330, min: 40, max: 150, color: P.far, lit: 0.22, wide: 52 }, null, town?.cells);
  },
  warehouse(ctx, v, rnd, P, at, town) {
    for (let x = v.left - 40; x < v.right + 60; x += 74) { // roof beams
      shape(ctx, [[x, 0], [x + 37, 46], [x + 74, 0], [x + 68, 0], [x + 37, 38], [x + 6, 0]], P.far);
    }
    ctx.fillStyle = P.far;
    ctx.fillRect(v.left, 44, v.width, 6);
    disc(ctx, P, at);
    let i = 0;
    for (let x = v.left - 20; x < v.right + 20; x += 88) { // stacks of containers
      const n = 1 + Math.floor(rnd() * 4);
      for (let k = 0; k < n; k += 1) {
        const y = 372 - (k + 1) * 42;
        ctx.globalAlpha = 0.62;
        ctx.fillStyle = BOXES[(i += 1 + Math.floor(rnd() * 2)) % BOXES.length];
        ctx.fillRect(x, y, 84, 40);
        ctx.fillStyle = withAlpha(P.ground, 0.4);
        for (let rx = x + 6; rx < x + 80; rx += 9) ctx.fillRect(rx, y + 4, 3, 32);
        ctx.fillStyle = withAlpha(P.lamp, 0.22);
        ctx.fillRect(x, y, 84, 1.5);
        ctx.globalAlpha = 1;
        for (let wx = x + 7; wx < x + 76; wx += 13) town?.cells.push([wx, y + 5], [wx, y + 17], [wx, y + 29]);
      }
    }
  },
  spire(ctx, v, rnd, P, at, town) {
    for (let x = v.left - 30; x < v.right + 40; x += 118) { // tall windows between pillars
      ctx.beginPath();
      ctx.moveTo(x, 340);
      ctx.lineTo(x, 110);
      ctx.quadraticCurveTo(x + 6, 52, x + 42, 34);
      ctx.quadraticCurveTo(x + 78, 52, x + 84, 110);
      ctx.lineTo(x + 84, 340);
      ctx.closePath();
      ctx.fillStyle = vertical(ctx, 34, 340, [withAlpha(P.windows[1], 0.34), withAlpha(P.windows[1], 0.05)]);
      ctx.fill();
      ctx.fillStyle = P.far;
      ctx.fillRect(x + 40, 34, 4, 306);
      for (let y = 90; y < 340; y += 52) ctx.fillRect(x, y, 84, 3);
      for (let y = 99; town && y < 326; y += 13) { // the small panes, but those behind the clock
        for (const dx of [8, 19, 30, 50, 61, 72]) if (Math.hypot(x + dx - at.x, y - at.y) > LIGHT.r + 10 && (y - 90) % 52 < 44) town.cells.push([x + dx, y]);
      }
    }
    disc(ctx, P, at);
    for (let k = 0; k < 12 && !at.bare; k += 1) { // the hour marks
      ctx.save();
      ctx.translate(at.x, at.y);
      ctx.rotate((k * Math.PI) / 6);
      ctx.fillStyle = withAlpha(P.ground, 0.7);
      ctx.fillRect(k % 3 ? -1.5 : -3, -LIGHT.r + 7, k % 3 ? 3 : 6, k % 3 ? 10 : 17);
      ctx.restore();
    }
  },
};

function disc(ctx, P, { x, y }) {
  const { r } = LIGHT;
  circle(ctx, x, y, r * 2.5, radial(ctx, x, y, r * 2.5, [withAlpha(P.disc[0], 0.6), withAlpha(P.disc[0], 0.16), withAlpha(P.disc[0], 0)]));
  circle(ctx, x, y, r, vertical(ctx, y - r, y + r, P.disc));
  ctx.strokeStyle = withAlpha(P.edge, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
}

// A narrow house with a flat, lit top: a hero of the family stands on it.
function house(ctx, v, P, [x, y, w, front], town) {
  const left = x - w / 2;
  ctx.fillStyle = front ? P.mid : P.far;
  ctx.fillRect(left, y, w, v.bottom - y);
  if (!front) { // darker than the far town, lighter than the near one
    ctx.fillStyle = withAlpha(P.mid, 0.5);
    ctx.fillRect(left, y, w, v.bottom - y);
  }
  ctx.fillStyle = front ? P.mid : P.far;
  ctx.fillRect(left - CAP.over, y, w + CAP.over * 2, CAP.h);
  ctx.fillStyle = withAlpha(P.edge, front ? 0.55 : 0.4);
  ctx.fillRect(left - CAP.over, y, w + CAP.over * 2, 1.5);
  if (!town) return;
  const hides = (r) => ([wx, wy]) => !(wx + 5 > left && wx < left + w && wy + 7 > r);
  town.cells = town.cells.filter(hides(y));
  town.front = town.front.filter(hides(y));
  for (let wy = y + 14; wy < v.bottom - 8; wy += 13) for (let wx = left + 6; wx < left + w - 9; wx += 10) town.front.push([wx, wy]);
}

function near(ctx, v, rnd, P, id, stage, at, open, town) {
  if (id === "tower") buildings(ctx, v, rnd, P, { base: 372, min: 20, max: 92, color: P.mid, lit: 0.13, wide: 78 }, town?.near, open ? town?.front : null);
  else {
    for (let x = v.left - 10; x < v.right + 30;) {
      const w = 40 + rnd() * 60;
      const h = 30 + rnd() * 62;
      ctx.fillStyle = P.mid;
      if (id === "warehouse") ctx.fillRect(x, 372 - h, w, v.bottom - 372 + h);
      else shape(ctx, [[x, v.bottom], [x, 372 - h], [x + w / 2, 340 - h], [x + w, 372 - h], [x + w, v.bottom]], P.mid);
      if (id === "warehouse") {
        town?.near.push(roofOf(x, x + w, 372 - h));
        for (let wy = 382 - h; wy < v.bottom - 10; wy += 13) for (let wx = x + 7; wx < x + w - 8; wx += 13) town?.front.push([wx, wy]);
      } else {
        town?.near.push(roofOf(x, x + w, 356 - h));
      }
      x += w + 6;
    }
  }
  if (open) for (const front of [0, 1]) PERCHES.filter((p) => p[3] === front).forEach((p) => house(ctx, v, P, p, town));
  ctx.fillStyle = vertical(ctx, 250, v.bottom, [withAlpha(P.ground, 0), withAlpha(P.ground, 0.92)]);
  ctx.fillRect(v.left, 250, v.width, v.bottom - 250);
  if (open) {
    // the lobby: only the rim of the picture is calmer, where its small words stand on the world
    ctx.fillStyle = gradient(ctx.createLinearGradient(0, 0, 0, RIM.top), [withAlpha(P.ground, RIM.dark), withAlpha(P.ground, 0)]);
    ctx.fillRect(v.left, 0, v.width, RIM.top);
    ctx.fillStyle = gradient(ctx.createLinearGradient(v.left, 0, RIM.left, 0), [withAlpha(P.ground, RIM.dark), withAlpha(P.ground, 0)]);
    ctx.fillRect(v.left, 0, RIM.left - v.left, v.bottom);
  } else {
    // the right half is calmer: the words stand there
    const calm = gradient(ctx.createLinearGradient(330, 0, 560, 0), [withAlpha(P.ground, 0), withAlpha(P.ground, 0.5)]);
    ctx.fillStyle = calm;
    ctx.fillRect(330, 0, v.right - 330, v.bottom);
  }
  if (!stage) return;
  if (open) {
    roof(ctx, v, P, stage);
    return;
  }
  const { y, right } = stage;
  const h = LEDGE_H;
  ctx.fillStyle = vertical(ctx, y + h, v.bottom, [withAlpha(P.ground, 0.96), withAlpha(P.ground, 0.6)]);
  ctx.fillRect(v.left, y + h, right - 22 - v.left, v.bottom - y - h);
  shape(ctx, [[v.left, y], [right, y], [right - 10, y + h], [v.left, y + h]], P.mid);
  ctx.fillStyle = vertical(ctx, y, y + h, [withAlpha(P.edge, 0.5), withAlpha(P.edge, 0.06)]);
  ctx.fillRect(v.left, y, right - 6 - v.left, h);
  ctx.fillStyle = P.edge;
  ctx.fillRect(v.left, y, right - v.left, 2);
  for (let x = 62; x < right - 20; x += 42) circle(ctx, x, y + 7, 1.6, withAlpha(P.ground, 0.8)); // bolts
  ctx.save(); // the creature lights its ledge
  ctx.translate(stage.x ?? at.x, y + 3);
  ctx.scale(1, 0.12);
  circle(ctx, 0, 0, 130, radial(ctx, 0, 0, 130, [withAlpha(P.lamp, 0.75), withAlpha(P.lamp, 0)]));
  ctx.restore();
}

// The roof of the lobby: the house under it as one dark mass, a slab with a lit upper edge, an aerial and a vent
// that say "roof", and the light of the hero on the slab.
function roof(ctx, v, P, stage) {
  const { y, left, right } = stage;
  const h = ROOF_H;
  ctx.fillStyle = vertical(ctx, y + h, v.bottom, [withAlpha(P.ground, 0.98), withAlpha(P.ground, 0.9)]);
  ctx.fillRect(left + 14, y + h, right - left - 28, v.bottom - y - h);
  // what stands on the roof, behind the hero
  const a = ROOF_AERIAL;
  ctx.fillStyle = P.mid;
  ctx.fillRect(a.x - 1.2, y - a.h, 2.4, a.h);
  ctx.fillRect(a.x - 9, y - a.h * 0.72, 18, 1.8);
  ctx.fillRect(a.x - 5.5, y - a.h * 0.86, 11, 1.8);
  ctx.fillRect(a.x + 16, y - 15, 26, 15);
  ctx.fillStyle = withAlpha(P.edge, 0.35);
  ctx.fillRect(a.x + 16, y - 15, 26, 1.5);
  ctx.fillStyle = withAlpha(P.ground, 0.7);
  for (let x = a.x + 20; x < a.x + 40; x += 5) ctx.fillRect(x, y - 11, 2, 8);
  circle(ctx, a.x, y - a.h, 7, radial(ctx, a.x, y - a.h, 7, [withAlpha(P.lamp, 0.5), withAlpha(P.lamp, 0)]));
  circle(ctx, a.x, y - a.h, 1.8, P.lamp);
  // the slab
  shape(ctx, [[left, y], [right, y], [right, y + h - 5], [right - 6, y + h], [left + 6, y + h], [left, y + h - 5]], P.mid);
  ctx.fillStyle = vertical(ctx, y, y + h, [withAlpha(P.edge, 0.55), withAlpha(P.edge, 0.05)]);
  shape(ctx, [[left, y], [right, y], [right, y + h - 5], [right - 6, y + h], [left + 6, y + h], [left, y + h - 5]], ctx.fillStyle);
  ctx.fillStyle = P.edge;
  ctx.fillRect(left, y, right - left, 2);
  ctx.fillStyle = vertical(ctx, y + h, y + h + 9, [withAlpha(P.ground, 0.9), withAlpha(P.ground, 0)]); // the slab shades the wall
  ctx.fillRect(left + 14, y + h, right - left - 28, 9);
  ctx.save(); // the hero lights its roof
  ctx.translate(stage.x, y + 3);
  ctx.scale(1, 0.12);
  circle(ctx, 0, 0, 150, radial(ctx, 0, 0, 150, [withAlpha(P.lamp, 0.8), withAlpha(P.lamp, 0)]));
  ctx.restore();
  ctx.save(); // and stands on it
  ctx.translate(stage.x, y + 2.5);
  ctx.scale(1, 0.085);
  circle(ctx, 0, 0, 66, radial(ctx, 0, 0, 66, [withAlpha(P.ground, 0.7), [0.6, withAlpha(P.ground, 0.5)], withAlpha(P.ground, 0)]));
  ctx.restore();
}

// The part that turns in front of the big light: fan blades, or the clock hands at the time of the phone.
function turning(ctx, id, P, now, date, at) {
  if (id === "tower") return;
  ctx.save();
  ctx.translate(at.x, at.y);
  if (id === "warehouse") {
    ctx.rotate(now / 4200);
    for (let i = 0; i < 6; i += 1) {
      ctx.rotate(Math.PI / 3);
      shape(ctx, [[-7, 0], [7, 0], [25, -LIGHT.r + 10], [-12, -LIGHT.r + 6]], withAlpha(P.ground, 0.42));
    }
    circle(ctx, 0, 0, 15, P.mid);
  } else {
    const minute = date.getMinutes() / 60;
    for (const [turn, len, w] of [[(date.getHours() % 12) / 12 + minute / 12, 58, 8], [minute, 90, 5]]) {
      ctx.save();
      ctx.rotate(turn * Math.PI * 2);
      shape(ctx, [[-w / 2, 12], [w / 2, 12], [1, -len], [-1, -len]], withAlpha(P.ground, 0.78));
      ctx.restore();
    }
  }
  ctx.restore();
}

const MOTES = Array.from({ length: 26 }, (_, i) => {
  const rnd = seeded(i * 7919 + 104729);
  return { x: rnd(), y: rnd(), r: 0.8 + rnd() * 1.7, speed: 5 + rnd() * 9, sway: rnd() * 6.3 };
});
// Someone is out there: pairs of eyes in the dark that blink. x, y, hero.
const EYES = Object.freeze([[28, 270, "ray"], [366, 246, "gulp"], [866, 100, "clunk"], [330, 292, "zip"], [868, 262, "hoop"]]);

function lights(ctx, v, P, now, bright, eyes) {
  for (const m of MOTES) {
    const y = v.bottom - ((m.y * 460 + (now / 1000) * m.speed) % (v.bottom + 20));
    const x = v.left + m.x * v.width + Math.sin(now / 2300 + m.sway) * 9;
    ctx.globalAlpha = bright * (0.18 + 0.5 * Math.sin(now / 1300 + m.sway) ** 2);
    circle(ctx, x, y, m.r, P.mote);
  }
  eyes.forEach(([x, y, hero], i) => {
    const t = (now + i * 1730) % (5200 + i * 700);
    const open = Math.min(1, Math.abs(t - 120) / 120); // shut for a moment, then open again
    ctx.globalAlpha = bright * 0.85;
    ctx.fillStyle = TINTS[hero];
    for (const dx of [-4, 4]) {
      ctx.beginPath();
      ctx.ellipse(x + dx, y, 2, 2.8 * open, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.globalAlpha = 1;
}

// ---------- the town of the lobby ----------
const inside = (x, y, [l, t, r, b]) => x >= l && x <= r && y >= t && y <= b;
// The dark windows that can be seen, in the order they light up.
function settle(town, v, seed) {
  const hidden = (x, y) => town.near.some((n) => x + 5 > n.x0 && x < n.x1 && y + 7 > n.top);
  const cells = [...town.cells.filter(([x, y]) => !hidden(x, y)), ...town.front].filter(([x, y]) => x > v.left + 4 && x < v.right - 8 && SEEN.some((box) => inside(x, y, box)));
  const rnd = seeded(seed);
  for (let i = cells.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rnd() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return { cells: cells.slice(0, WINDOWS) };
}

// Lights the windows from..to on a painted picture.
function light(picture, cells, from, to, P, top) {
  const c = picture?.ctx;
  if (!c) return;
  c.save();
  c.translate(0, top);
  for (const [x, y] of cells.slice(from, to)) {
    circle(c, x + 2.2, y + 3, 9, radial(c, x + 2.2, y + 3, 9, [withAlpha(P.lamp, 0.34), withAlpha(P.lamp, 0)]));
    c.fillStyle = withAlpha(P.lamp, 0.92);
    c.fillRect(x, y, 4.5, 6);
  }
  c.restore();
}

// A cloud: soft balls along a flat foot.
function cloud(P, px) {
  const { w, h, alpha } = CLOUD;
  return paint({ left: 0, top: 0, width: w, height: h }, px, (c) => {
    for (const [x, y, rx, ry] of [[62, 28, 60, 11], [112, 20, 52, 18], [160, 24, 58, 14], [202, 30, 54, 9]]) {
      c.save();
      c.translate(x, y);
      c.scale(1, ry / rx);
      circle(c, 0, 0, rx, radial(c, 0, 0, rx, [withAlpha(P.mote, alpha), [0.55, withAlpha(P.mote, alpha * 0.7)], withAlpha(P.mote, 0)]));
      c.restore();
    }
  });
}
function clouds(ctx, v, picture, now) {
  if (!picture) return;
  const way = v.width + CLOUD.room;
  for (const [at, y, k] of CLOUDS) {
    const x = v.left - CLOUD.room + ((at * way + now * CLOUD.speed * k) % way);
    ctx.drawImage(picture.canvas, x, y, CLOUD.w * k, CLOUD.h * k);
  }
}

// Two quiet lights: the aerial of the roof breathes, and now and then a star falls over the open sky.
function alive(ctx, id, P, now, alpha) {
  const { x, h } = ROOF_AERIAL;
  const y = ROOF.y - h;
  ctx.globalAlpha = alpha * 0.4 * Math.sin((Math.PI * (now % BEACON.everyMs)) / BEACON.everyMs) ** 2;
  circle(ctx, x, y, BEACON.r, P.lamp);
  const t = (now % STREAK.everyMs) / STREAK.ms;
  if (id === "tower" && t < 1) {
    const at = (k) => [STREAK.from[0] + STREAK.way[0] * k, STREAK.from[1] + STREAK.way[1] * k];
    ctx.globalAlpha = alpha * 0.7 * Math.sin(Math.PI * t);
    ctx.strokeStyle = P.mote;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(...at(Math.max(0, t - STREAK.tail)));
    ctx.lineTo(...at(t));
    ctx.stroke();
  }
  ctx.globalAlpha = alpha;
}

// The family on the roofs: { hero, picture: { canvas, w, h, foot }, alpha } stands there, { hero } alone is a pair of
// eyes. Each blinks or hops in its own time. cheer: ms since they began to be glad about a win, or null.
function family(ctx, friends, perches, now, cheer) {
  const a = ctx.globalAlpha;
  const eyes = [];
  friends.forEach((f, i) => {
    if (!perches[i]) return;
    const at = { x: perches[i][0], y: perches[i][1] };
    if (!f.open) eyes.push([at.x, at.y - 9, f.hero]);
    else if (f.picture) {
      const t = ((now + i * 1370) % HOP.everyMs) / HOP.ms;
      const glad = cheer === null ? -1 : (cheer - CHEER.atMs - i * CHEER.gapMs) / HOP.ms;
      const up = !now ? 0 : glad > 0 && glad < CHEER.hops ? CHEER.px * Math.abs(Math.sin(Math.PI * glad)) : t < 1 ? HOP.px * Math.sin(Math.PI * t) : 0;
      ctx.globalAlpha = a * f.alpha;
      ctx.drawImage(f.picture.canvas, at.x - f.picture.w / 2, at.y - f.picture.h + f.picture.foot - up, f.picture.w, f.picture.h);
    }
  });
  ctx.globalAlpha = a;
  return eyes;
}

// A picture of a box of the view; draw works in the coordinates of the view.
function paint(box, px, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(box.width * px);
  canvas.height = Math.round(box.height * px);
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.scale(px, px);
  ctx.translate(-box.left, -box.top);
  draw(ctx);
  return { canvas, ctx, ...box };
}
const put = (ctx, p) => ctx.drawImage(p.canvas, p.left, p.top, p.width, p.height);

// A made map has the world of its look; behind the menus of a painted world (src/worlds) stands the TOWER.
const worldId = (id) => [id, getMap(id).look, "tower"].find((k) => PAINT[k]);

const layerKey = (id, stage, at, veil, open) => `${id}:${stage?.y},${stage?.left},${stage?.right},${stage?.x}:${at.x},${at.y}:${veil}:${open}`;

class MenuWorld {
  constructor() {
    this.layers = new Map(); // the painted pictures of this screen size
    this.size = "";
    this.id = null;
    this.from = null;
    this.changedAt = 0;
    this.paintedAt = 0;
  }

  // Draws the world over the whole view. The context is in CSS px, before the design-box transform.
  // stage: a ledge like ROOF, or null; light: the place of the big light; veil: 0..1, how much of it a dark cover hides (screens full of words).
  // open: the right half keeps its light (the lobby). eyes: the pairs of eyes in the dark, [x, y, hero] each.
  // bright: 0..1, the lights come on (0 is black).
  // levels: how many windows the beaten levels light (with open). friends, cheer: the family on the roofs, see family().
  draw(ctx, { width, height, transform, dpr = 1, map, now, quiet = false, stage = null, light: bigLight = LIGHT, veil = 0, ahead = false, open = false, eyes = EYES, bright = 1, levels = 0, friends = [], cheer = null }) {
    if (typeof document === "undefined" || !(width > 0)) return;
    const { scale, offsetX, offsetY } = transform;
    const top = offsetY / scale;
    const v = { left: -offsetX / scale, right: (width - offsetX) / scale, top, bottom: height / scale };
    v.width = v.right - v.left;
    const px = Math.min(MAX_PX, dpr) * scale; // so a picture has the pixels of the screen
    const look = { v, px, stage, top, at: bigLight, veil, open, levels: open ? Math.min(WINDOWS, levels) : 0 };
    const size = `${width}x${height}x${dpr}`;
    if (size !== this.size) {
      this.layers.clear();
      this.size = size;
    }
    const id = worldId(map);
    if (id !== this.id) {
      this.from = this.id;
      this.id = id;
      this.changedAt = now;
    }
    const t = quiet || !this.from ? 1 : Math.min(1, (now - this.changedAt) / FADE_MS);
    const clock = quiet ? 0 : now;
    ctx.save();
    ctx.scale(scale, scale);
    ctx.translate(offsetX / scale, 0);
    if (t < 1) this.#one(ctx, this.from, look, clock);
    ctx.globalAlpha = t;
    this.#one(ctx, id, look, clock);
    ctx.globalAlpha = 1;
    if (open) {
      const set = this.layers.get(layerKey(id, stage, bigLight, veil, open));
      ctx.globalAlpha = t;
      ctx.translate(0, top);
      clouds(ctx, v, set?.cloud, clock);
      eyes = [...eyes, ...family(ctx, friends, PERCHES, clock, cheer)];
      if (clock && stage) alive(ctx, id, PAINT[id], clock, t);
      ctx.translate(0, -top);
      ctx.globalAlpha = 1;
    }
    if (ahead && t >= 1 && now - this.paintedAt > AHEAD_MS) {
      const next = MAP_IDS.find((m) => !this.layers.has(layerKey(m, stage, bigLight, veil, open)));
      if (next) this.#pictures(next, look, now);
    }
    if (t >= 1 && !quiet && bright > 0) lights(ctx, v, PAINT[id], now, (1 - veil) * bright, eyes);
    ctx.restore();
    if (bright < 1) { // the lights are not on yet
      ctx.save();
      ctx.globalAlpha = 1 - Math.max(0, bright);
      ctx.fillStyle = COLORS.bg;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  }

  // The painted pictures of a map, painted at the first use: the whole view, and for a turning part what is behind and
  // in front of it.
  #pictures(id, { v, px, stage, top, at, veil, open, levels }, now) {
    const P = PAINT[id];
    const key = layerKey(id, stage, at, veil, open);
    let set = this.layers.get(key);
    if (set) this.layers.delete(key); // set again below: the last used stands at the end
    if (set && set.lit > levels) set = null; // fewer than before (a new save): painted again
    if (!set) {
      this.paintedAt = now;
      const seed = MAP_IDS.indexOf(id) * 31 + 7;
      const cover = (c, mode) => {
        c.globalCompositeOperation = mode;
        c.fillStyle = withAlpha(P.ground, veil);
        c.fillRect(v.left, 0, v.width, v.bottom);
      };
      const town = { cells: [], front: [], near: [] };
      let told = false; // the town is collected in the first painting only
      const back = (c) => {
        c.fillStyle = vertical(c, 0, v.bottom, P.sky);
        c.fillRect(v.left, 0, v.width, v.bottom);
        c.save();
        c.translate(0, top);
        FAR[id](c, v, seeded(seed), P, at, told ? null : town);
        c.restore();
      };
      const front = (c) => {
        c.save();
        c.translate(0, top);
        near(c, v, seeded(seed + 1000), P, id, stage, at, open, told ? null : town);
        c.restore();
        told = true;
      };
      const whole = { left: v.left, top: 0, width: v.width, height: v.bottom };
      set = { all: paint(whole, px, (c) => { back(c); front(c); cover(c, "source-over"); }) };
      if (id !== "tower") {
        const snap = (n) => Math.floor(n * px) / px; // on whole pixels, so the patch has no seam
        const side = snap(LIGHT.r * 2);
        const box = { left: v.left + snap(at.x - LIGHT.r - v.left), top: snap(at.y + top - LIGHT.r), width: side, height: side };
        set.behind = paint(box, px, (c) => { back(c); cover(c, "source-over"); });
        set.before = paint(box, px, (c) => { front(c); cover(c, "source-atop"); });
      }
      set.lit = 0;
      if (open) Object.assign(set, settle(town, v, seed + 2000), { cloud: cloud(P, px) });
    }
    if (levels > set.lit) { // one more window for each level beaten, on the picture that is there
      for (const picture of [set.all, set.before]) light(picture, set.cells, set.lit, levels, P, top);
      set.lit = levels;
    }
    this.layers.set(key, set);
    if (this.layers.size > MAX_WORLDS) this.layers.delete(this.layers.keys().next().value);
    return set;
  }

  #one(ctx, id, look, now) {
    const set = this.#pictures(id, look, now);
    if (!set.all) return;
    put(ctx, set.all);
    if (!set.behind || !set.before) return;
    put(ctx, set.behind);
    ctx.save();
    ctx.globalAlpha *= 1 - look.veil;
    ctx.translate(0, look.top);
    turning(ctx, id, PAINT[id], now, new Date(), look.at);
    ctx.restore();
    put(ctx, set.before);
  }
}

export const menuWorld = new MenuWorld(); // one for all screens, so a scene change keeps the pictures

// A small picture of a map for its chip, w x h design px, painted once by the caller's cache. dial: false leaves the
// marks and the hands of the clock of SPIRE out, where a hero and words stand in front of it: they would stick out.
export function mapPicture(id, w, h, px, { dial = true } = {}) {
  const v = { left: 60, right: 352, top: 0, bottom: 340 };
  v.width = v.right - v.left;
  const P = PAINT[worldId(id)];
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(w * px);
  canvas.height = Math.ceil(h * px);
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const k = (w * px) / v.width;
  ctx.scale(k, k);
  ctx.translate(-v.left, -(LIGHT.y - (h * px) / k / 2));
  ctx.fillStyle = vertical(ctx, 0, v.bottom, P.sky);
  ctx.fillRect(v.left, 0, v.width, v.bottom);
  const rnd = seeded(MAP_IDS.indexOf(worldId(id)) * 31 + 7);
  FAR[worldId(id)](ctx, v, rnd, P, { ...LIGHT, bare: !dial });
  if (dial || worldId(id) !== "spire") turning(ctx, worldId(id), P, 0, new Date(2026, 0, 1, 10, 10), LIGHT);
  return canvas;
}

// A soft round light of one colour, for the hero on its roof: r design px, painted once by the caller's cache.
export function lightPicture(color, r, px, strength = 0.4) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.ceil(r * 2 * px);
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.scale(px, px);
  ctx.fillStyle = radial(ctx, r, r, r, [withAlpha(color, strength), [0.5, withAlpha(color, strength * 0.35)], withAlpha(color, 0)]);
  ctx.fillRect(0, 0, r * 2, r * 2);
  return canvas;
}
