// The level map (harness/design/hero-hall.md): the sea in daylight and one island per chapter of 10 levels. paintSea() is
// painted once per screen size (ScreenBase.beginPlace), islandPicture() once per chapter. The islands take turns through
// seven biomes; the seed of a chapter gives each its own coast, trees and rocks. Coordinates are design px.
// The colours live here: they are paint, no UI part.
import { islandMap } from "../config/levels.js";
import { COLORS, withAlpha } from "../theme/tokens.js";
import { recipeOf, worldNumber } from "../worlds/plan.js";
import { POD_COLORS } from "./hallWorld.js";
import { getHeroDef } from "../scenes/versus/versusHeroLayer.js";
import { drawItem } from "./itemPicture.js";
import { drawShade } from "./lanternCard.js";

const LOW = 10; // the island lies this much under the place it is painted for: the flag of its castle stays under the top bar
export const ISLAND = Object.freeze({ x: -8, y: 74 + LOW, width: 616, height: 348 }); // the box of its picture: the widest shallow water lies in it whole
// The ten stops of the way, from the beach to the castle, as painted. Two stops stand 66 apart or more on one axis:
// each is a control of 56 with 10 between.
const WAY = Object.freeze([
  [84, 250], [130, 316], [205, 336], [284, 326], [362, 340], [438, 322], [494, 256], [428, 214], [342, 226], [250, 216],
].map(([x, y]) => Object.freeze({ x, y })));
export const STOPS = Object.freeze(WAY.map(({ x, y }) => Object.freeze({ x, y: y + LOW }))); // on the screen
const SEA = Object.freeze(["#0d5fae", "#1583cb", "#22a6dc", "#38bfe0"]);
const WHITE = "#ffffff";
const SHADE_END = 190;

export const BIOMES = Object.freeze([
  { name: "GREEN ISLE", land: ["#a5ea62", "#6cc63f"], side: "#a8713c", sand: "#ffe7a8", road: "#fff1c9", edge: "#c89b57", tree: "round", leaf: ["#3fae4a", "#7edb5c"], peak: ["#58b244", "#8fdd63", null], wall: ["#e9e3d6", "#b9ad9a"], roof: "#e84c4c" },
  { name: "SAND ISLE", land: ["#ffdf8c", "#f0b952"], side: "#b9772f", sand: "#fff0c4", road: "#fffaf0", edge: "#cf9440", tree: "cactus", leaf: ["#2f9e62", "#5fcf86"], peak: ["#d9973c", "#f7c768", null], wall: ["#ffe2ad", "#d9a55c"], roof: "#2aa7c9" },
  { name: "SNOW ISLE", land: ["#ffffff", "#cfe6fb"], side: "#7f9fc4", sand: "#e3f2ff", road: "#b9d6f2", edge: "#7ea6d0", tree: "pine", leaf: ["#23796b", "#e9f7ff"], peak: ["#8fb1d6", "#c3dcf4", "#ffffff"], wall: ["#d6e8fa", "#94b4d8"], roof: "#4d6fe0" },
  { name: "FIRE ISLE", land: ["#8a5a5e", "#5d3a44"], side: "#38222c", sand: "#c99a72", road: "#ffcf87", edge: "#3a2029", tree: "crystal", leaf: ["#ff6a2a", "#ffc24a"], peak: ["#4c2f3a", "#7a4a52", "#ff6a2a"], wall: ["#7c6272", "#4d3846"], roof: "#ff7a1f" },
  { name: "CANDY ISLE", land: ["#ffc4e4", "#ff8fc7"], side: "#b4568f", sand: "#fff0d8", road: "#fffaf2", edge: "#d9689f", tree: "candy", leaf: ["#ff5fa2", "#ffffff"], peak: ["#8a4f36", "#b5714c", "#fff3f8"], wall: ["#fff1f8", "#f3b1d4"], roof: "#8a5cf0" },
  { name: "PALM ISLE", land: ["#63d991", "#22a56c"], side: "#7d5a34", sand: "#ffeeb8", road: "#fff3cf", edge: "#9c7a43", tree: "palm", leaf: ["#138a52", "#4fd07e"], peak: ["#1f8a63", "#4cc48c", null], wall: ["#f3dcae", "#c39b5e"], roof: "#ff8a2a" },
  { name: "MOON ISLE", land: ["#c9b6ff", "#8d74dd"], side: "#513f96", sand: "#e8dfff", road: "#fff6c9", edge: "#5b47a6", tree: "crystal", leaf: ["#39d0e8", "#c4f6ff"], peak: ["#6d57bd", "#a893f0", null], wall: ["#e4dbff", "#a692e6"], roof: "#ffc62e" },
].map(Object.freeze));
// The island of the weekly event is no chapter: its own land, and a coast of its own.
export const EVENT_ISLAND = "event";
const EVENT_BIOME = Object.freeze({ name: "PARTY ISLE", seed: 7, land: ["#ffc65e", "#ff8a4c"], side: "#8c3560", sand: "#fff1cc", road: "#fff8ee", edge: "#c4476f", tree: "crystal", leaf: ["#ff4f9e", "#ffd0ea"], peak: ["#7038c9", "#a46cff", "#ffe27a"], wall: ["#fff3ff", "#d3a4ff"], roof: "#ff3d81" });
export const EVENT_BALLOONS = Object.freeze([[92, 170, 0.9, "#ff4f9e"], [470, 150, 1, "#3dff8f"], [506, 176, 0.8, "#ffd23f"]]); // x, y, size, colour
// An island with a painted world (src/worlds) looks like it, and has its name.
const WORLD_BIOMES = Object.freeze({
  snow: { land: ["#ffffff", "#cfe6fb"], side: "#7f9fc4", sand: "#e3f2ff", road: "#b9d6f2", edge: "#7ea6d0", tree: "pine", leaf: ["#23796b", "#e9f7ff"], peak: ["#8fb1d6", "#c3dcf4", "#ffffff"], wall: ["#d6e8fa", "#94b4d8"], roof: "#4d6fe0" },
  moon: { land: ["#d5c9f2", "#9c8ccc"], side: "#4a3f80", sand: "#e8dfff", road: "#fff6c9", edge: "#5b47a6", tree: "crystal", leaf: ["#ff8ad8", "#ffd6f2"], peak: ["#6d57bd", "#a893f0", null], wall: ["#f0ecff", "#a692e6"], roof: "#d9536b" },
  wood: { land: ["#5fc48a", "#2b8a6c"], side: "#6d4538", sand: "#cfe8a8", road: "#e8d2a0", edge: "#6a4a34", tree: "mushroom", leaf: ["#e8503f", "#fff0c4"], peak: ["#23705e", "#3fa27c", null], wall: ["#b98a62", "#7c5140"], roof: "#e8503f" },
  sea: { land: ["#ffe3a0", "#e2b56c"], side: "#2f6f8f", sand: "#fff3cc", road: "#ffffff", edge: "#c08a4a", tree: "coral", leaf: ["#ff6f7d", "#ff9a4d"], peak: ["#2f8ea6", "#5fc4cc", null], wall: ["#c08a5a", "#85553c"], roof: "#35b8c8" },
  works: { land: ["#9fb6b4", "#5f8288"], side: "#2f4550", sand: "#d9b98a", road: "#e8c98a", edge: "#4a3a30", tree: "gear", leaf: ["#e2a24a", "#a8553a"], peak: ["#3f5f68", "#6f9aa0", "#ff9a4a"], wall: ["#c9824f", "#8a4a36"], roof: "#4f7f8a" },
  manor: { land: ["#8a78a8", "#54466f"], side: "#2c2140", sand: "#b8a0b8", road: "#e8cfa0", edge: "#3a2a48", tree: "pumpkin", leaf: ["#f09a44", "#5f8a45"], peak: ["#3f3260", "#6a5890", null], wall: ["#8a6a8a", "#54405f"], roof: "#9a3050" },
  volcano: { land: ["#a5605a", "#6a343c"], side: "#38222c", sand: "#c99a72", road: "#ffcf87", edge: "#3a2029", tree: "palm", leaf: ["#2f7a54", "#5fb86a"], peak: ["#4c2f3a", "#7a4a52", "#ff6a2a"], wall: ["#f0c492", "#a06c58"], roof: "#1f9a84" },
  candy: { land: ["#ffc4e4", "#ff8fc7"], side: "#8a4d3e", sand: "#fff0d8", road: "#fffaf2", edge: "#d9689f", tree: "candy", leaf: ["#ff5fa2", "#ffffff"], peak: ["#8a4f36", "#b5714c", "#fff3f8"], wall: ["#fff1f8", "#f3b1d4"], roof: "#7fd8c0" },
  sky: { land: ["#c8f08a", "#84c95a"], side: "#b0785a", sand: "#ffe9c4", road: "#fff6dc", edge: "#b88a5c", tree: "round", leaf: ["#4fa05f", "#a8e56a"], peak: ["#a873c4", "#f0b0c4", "#ffffff"], wall: ["#fff4dc", "#d9b494"], roof: "#ff7a5c" },
  neon: { land: ["#5a3fa0", "#2f1f66"], side: "#160c38", sand: "#8f5fff", road: "#35f0ff", edge: "#1c1240", tree: "pixel", leaf: ["#ff3fa8", "#35f0ff"], peak: ["#2a1a5f", "#4a2f9a", "#ff3fa8"], wall: ["#8f7fe0", "#3f2f8a"], roof: "#ff3fa8" },
});
const worldIslands = new Map();
function worldIsland(chapter) {
  if (!worldIslands.has(chapter)) {
    const n = worldNumber(islandMap(chapter));
    const recipe = n ? recipeOf(n) : null;
    worldIslands.set(chapter, recipe ? Object.freeze({ ...WORLD_BIOMES[recipe.world], name: recipe.name }) : null);
  }
  return worldIslands.get(chapter);
}
export const biomeOf = (chapter) => (chapter === EVENT_ISLAND ? EVENT_BIOME : worldIsland(chapter) ?? BIOMES[chapter % BIOMES.length]);

const seeded = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};
function gradient(g, stops) {
  stops.forEach((c, i) => g?.addColorStop(i / (stops.length - 1), c));
  return g;
}
const vertical = (ctx, y0, y1, stops) => gradient(ctx.createLinearGradient(0, y0, 0, y1), stops);

function oval(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}
function poly(ctx, points, fill) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

export function paintSea(ctx, v) {
  ctx.fillStyle = vertical(ctx, v.top, v.bottom, SEA);
  ctx.fillRect(v.left, v.top, v.width, v.height);
  const rnd = seeded(77);
  ctx.lineCap = "round";
  for (let i = 0; i < 90; i += 1) { // small waves
    const x = v.left + rnd() * v.width;
    const y = v.top + rnd() * v.height;
    const w = 6 + rnd() * 9;
    ctx.beginPath();
    ctx.moveTo(x - w, y);
    ctx.quadraticCurveTo(x - w / 2, y - 4, x, y);
    ctx.quadraticCurveTo(x + w / 2, y - 4, x + w, y);
    ctx.strokeStyle = withAlpha(WHITE, 0.1 + rnd() * 0.16);
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }
  // The sky over it goes dark towards the top: the words of the top bar and the name of the island stand on it.
  ctx.fillStyle = vertical(ctx, v.top, SHADE_END, [withAlpha("#05294f", 0.85), withAlpha("#05294f", 0.8), withAlpha("#05294f", 0.45), withAlpha("#05294f", 0)]);
  ctx.fillRect(v.left, v.top, v.width, SHADE_END - v.top);
}

// A closed coast: points round an oval, each a little in or out.
function coast(ctx, bumps, grow, dy = 0) {
  const n = bumps.length;
  const at = (i) => {
    const a = ((i % n) / n) * Math.PI * 2;
    const k = bumps[((i % n) + n) % n];
    return [300 + Math.cos(a) * (246 * k + grow), 248 + dy + Math.sin(a) * (122 * k + grow * 0.8)];
  };
  ctx.beginPath();
  for (let i = 0; i <= n; i += 1) {
    const [x, y] = at(i);
    const [nx, ny] = at(i + 1);
    const [mx, my] = [(x + nx) / 2, (y + ny) / 2];
    if (i === 0) ctx.moveTo(mx, my);
    else ctx.quadraticCurveTo(x, y, mx, my);
  }
  ctx.closePath();
}

const TREES = {
  round(ctx, B) {
    ctx.fillStyle = "#8a5a2c";
    ctx.fillRect(-2.5, -10, 5, 11);
    for (const [x, y, r] of [[-7, -15, 8], [7, -15, 8], [0, -22, 10]]) oval(ctx, x, y, r, r, B.leaf[0]);
    oval(ctx, -3, -24, 5, 4, B.leaf[1]);
  },
  pine(ctx, B) {
    ctx.fillStyle = "#6d4a2b";
    ctx.fillRect(-2, -6, 4, 7);
    for (const [y, w] of [[-4, 13], [-14, 10], [-23, 7]]) {
      poly(ctx, [[-w, y], [w, y], [0, y - 15]], B.leaf[0]);
      poly(ctx, [[-w * 0.5, y - 7.5], [w * 0.5, y - 7.5], [0, y - 15]], B.leaf[1]);
    }
  },
  cactus(ctx, B) {
    ctx.strokeStyle = B.leaf[0];
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.lineTo(0, -26);
    ctx.stroke();
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(-10, -11);
    ctx.lineTo(-10, -19);
    ctx.moveTo(0, -15);
    ctx.lineTo(10, -15);
    ctx.lineTo(10, -23);
    ctx.stroke();
    ctx.strokeStyle = B.leaf[1];
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-1.5, -6);
    ctx.lineTo(-1.5, -25);
    ctx.stroke();
  },
  palm(ctx, B) {
    ctx.strokeStyle = "#a87238";
    ctx.lineWidth = 4.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-1, -14, 5, -25);
    ctx.stroke();
    for (const [i, a] of [-2.9, -2.2, -0.9, -0.2, 0.5, 2.7].entries()) {
      ctx.beginPath();
      ctx.moveTo(5, -25);
      ctx.quadraticCurveTo(5 + Math.cos(a) * 10, -32 + Math.sin(a) * 5, 5 + Math.cos(a) * 18, -23 + Math.sin(a) * 9);
      ctx.strokeStyle = B.leaf[i % 2];
      ctx.lineWidth = 5;
      ctx.stroke();
    }
  },
  crystal(ctx, B) {
    poly(ctx, [[-10, 0], [-13, -12], [-7, -19], [-2, 0]], B.leaf[0]);
    poly(ctx, [[-4, 0], [-6, -21], [1, -30], [7, -20], [5, 0]], B.leaf[0]);
    poly(ctx, [[-4, 0], [-6, -21], [1, -30], [0, 0]], B.leaf[1]);
    poly(ctx, [[5, 0], [9, -11], [13, -7], [11, 0]], B.leaf[1]);
  },
  mushroom(ctx, B) {
    ctx.fillStyle = "#f2e4cc";
    ctx.beginPath();
    ctx.roundRect(-4, -14, 8, 15, 3);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-14, -12);
    ctx.bezierCurveTo(-14, -31, 14, -31, 14, -12);
    ctx.quadraticCurveTo(0, -8, -14, -12);
    ctx.fillStyle = B.leaf[0];
    ctx.fill();
    for (const [x, y, r] of [[-7, -17, 2.4], [1, -21, 3], [8, -16, 2]]) oval(ctx, x, y, r, r * 0.8, B.leaf[1]);
  },
  coral(ctx, B) {
    ctx.lineCap = "round";
    for (const [i, line] of [[[0, 0], [0, -26]], [[0, -9], [-9, -18]], [[0, -13], [9, -24]], [[-9, -18], [-9, -26]], [[9, -17], [9, -28]]].entries()) {
      ctx.beginPath();
      ctx.moveTo(...line[0]);
      ctx.lineTo(...line[1]);
      ctx.strokeStyle = B.leaf[i % 2];
      ctx.lineWidth = 5.5;
      ctx.stroke();
    }
  },
  gear(ctx, B) {
    ctx.fillStyle = "#5a4a40";
    ctx.fillRect(-2, -10, 4, 11);
    for (let i = 0; i < 8; i += 1) {
      ctx.save();
      ctx.translate(0, -19);
      ctx.rotate((i * Math.PI) / 4);
      ctx.fillStyle = B.leaf[0];
      ctx.fillRect(-3, -13, 6, 8);
      ctx.restore();
    }
    oval(ctx, 0, -19, 9.5, 9.5, B.leaf[0]);
    oval(ctx, 0, -19, 4, 4, B.leaf[1]);
  },
  pumpkin(ctx, B) {
    for (const x of [-6, 6, 0]) oval(ctx, x, -8, 7, 8.5, x ? "#d9742c" : B.leaf[0]);
    ctx.fillStyle = B.leaf[1];
    ctx.fillRect(-1.5, -20, 3, 5);
    for (const x of [-4, 4]) poly(ctx, [[x - 2.4, -8], [x + 2.4, -8], [x, -12]], "#3a2430");
    poly(ctx, [[-5.5, -5], [5.5, -5], [0, -1.5]], "#3a2430");
  },
  pixel(ctx, B) {
    ctx.fillStyle = "#1c1240";
    ctx.fillRect(-9, -26, 18, 27);
    ctx.strokeStyle = B.leaf[0];
    ctx.lineWidth = 2;
    ctx.strokeRect(-9, -26, 18, 26);
    ctx.fillStyle = B.leaf[1];
    for (const [x, y] of [[-6, -22], [2, -22], [-2, -18], [-6, -14], [2, -14]]) ctx.fillRect(x, y, 4, 4);
    ctx.fillStyle = B.leaf[0];
    ctx.fillRect(-5, -7, 10, 3);
  },
  candy(ctx, B) {
    ctx.fillStyle = WHITE;
    ctx.fillRect(-1.8, -18, 3.6, 19);
    oval(ctx, 0, -24, 11, 11, B.leaf[0]);
    ctx.beginPath();
    for (let a = 0; a < 11; a += 0.4) ctx.lineTo(Math.cos(a) * a * 0.85, -24 + Math.sin(a) * a * 0.85);
    ctx.strokeStyle = B.leaf[1];
    ctx.lineWidth = 2.4;
    ctx.stroke();
  },
};

// A hill, a mountain with snow, a volcano or a cake: cap is the colour of its top.
function peak(ctx, x, y, w, h, [dark, light, cap]) {
  const top = w * 0.12;
  const body = (inset) => {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.quadraticCurveTo(x - w * 0.2, y - h * 0.55, x - top, y - h);
    ctx.quadraticCurveTo(x, y - h - 4, x + top, y - h);
    ctx.quadraticCurveTo(x + w * 0.2, y - h * 0.55, x + w / 2 - inset, y);
    ctx.quadraticCurveTo(x, y + 9, x - w / 2, y);
    ctx.closePath();
  };
  body(0);
  ctx.fillStyle = dark;
  ctx.fill();
  ctx.save();
  ctx.clip();
  poly(ctx, [[x - w / 2, y + 9], [x - w / 2, y - h - 6], [x + 2, y - h - 6], [x - w * 0.06, y + 9]], light);
  if (cap) {
    poly(ctx, [[x - w, y - h - 9], [x + w, y - h - 9], [x + w * 0.24, y - h * 0.72], [x + w * 0.12, y - h * 0.58], [x + w * 0.04, y - h * 0.74], [x - w * 0.07, y - h * 0.52], [x - w * 0.16, y - h * 0.7], [x - w * 0.26, y - h * 0.62]], cap);
  }
  ctx.restore();
}

// The castle of the champion, its gate at (x, y).
function castle(ctx, x, y, B) {
  const [light, dark] = B.wall;
  oval(ctx, x, y + 2, 66, 13, withAlpha("#1a2a3a", 0.25));
  const tower = (cx, w, h, roof) => {
    ctx.fillStyle = gradient(ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0), [light, light, dark]);
    ctx.fillRect(cx - w / 2, y - h, w, h);
    ctx.fillStyle = dark;
    ctx.fillRect(cx - w / 2 - 2, y - h, w + 4, 5);
    poly(ctx, [[cx - w / 2 - 5, y - h], [cx + w / 2 + 5, y - h], [cx, y - h - roof]], B.roof);
    poly(ctx, [[cx - w / 2 - 5, y - h], [cx, y - h], [cx, y - h - roof]], withAlpha(WHITE, 0.25));
    ctx.beginPath();
    ctx.roundRect(cx - 3.5, y - h + 13, 7, 11, [4, 4, 0, 0]);
    ctx.fillStyle = "#33405c";
    ctx.fill();
  };
  tower(x, 34, 82, 26);
  ctx.fillStyle = vertical(ctx, y - 46, y, [light, dark]);
  ctx.fillRect(x - 46, y - 46, 92, 46);
  for (let i = -4; i <= 4; i += 2) {
    ctx.fillStyle = light;
    ctx.fillRect(x + i * 10.5 - 5, y - 53, 10, 9);
  }
  tower(x - 48, 24, 62, 22);
  tower(x + 48, 24, 62, 22);
  ctx.beginPath();
  ctx.roundRect(x - 14, y - 34, 28, 34, [14, 14, 0, 0]);
  ctx.fillStyle = "#3a2430";
  ctx.fill();
  ctx.strokeStyle = B.roof;
  ctx.lineWidth = 3;
  ctx.stroke();
}
const GATE = Object.freeze({ x: 250, y: 200 }); // as painted
export const CASTLE = Object.freeze({ x: GATE.x, y: GATE.y + LOW, top: GATE.y + LOW - 82 - 26 });

const farFrom = (x, y, points, d) => points.every((p) => Math.hypot(p.x - x, (p.y - y) * 1.25) > d);

function paintIsland(ctx, chapter) {
  const B = biomeOf(chapter);
  const rnd = seeded((B.seed ?? chapter) * 9973 + 41);
  for (let i = 0; i < 6; i += 1) rnd();
  const bumps = Array.from({ length: 14 }, () => 0.96 + rnd() * 0.13);
  // shallow water, foam, beach, the cliff and the land
  for (const [grow, a] of [[38, 0.16], [27, 0.24]]) {
    coast(ctx, bumps, grow, 9);
    ctx.fillStyle = withAlpha("#b6fff4", a);
    ctx.fill();
  }
  coast(ctx, bumps, 18, 10);
  ctx.fillStyle = withAlpha(WHITE, 0.75);
  ctx.fill();
  coast(ctx, bumps, 14, 9);
  ctx.fillStyle = B.sand;
  ctx.fill();
  coast(ctx, bumps, 0, 9);
  ctx.fillStyle = B.side;
  ctx.fill();
  coast(ctx, bumps, 0, 0);
  ctx.fillStyle = vertical(ctx, 126, 372, B.land);
  ctx.fill();
  ctx.save();
  ctx.clip();
  for (let i = 0; i < 26; i += 1) oval(ctx, 60 + rnd() * 480, 130 + rnd() * 240, 14 + rnd() * 30, 6 + rnd() * 10, withAlpha(rnd() < 0.5 ? B.land[0] : B.land[1], 0.45));
  coast(ctx, bumps, -5, 3);
  ctx.strokeStyle = withAlpha(WHITE, 0.4);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  // Things that stand on the land, the far ones first
  const things = [];
  peak(ctx, 398, 178, 118, 66, B.peak);
  peak(ctx, 462, 194, 88, 44, B.peak);
  peak(ctx, 128, 200, 96, 48, B.peak);
  const keep = [...WAY, { x: 250, y: 180 }, { x: 206, y: 190 }, { x: 294, y: 190 }];
  for (let i = 0; i < WAY.length - 1; i += 1) keep.push({ x: (WAY[i].x + WAY[i + 1].x) / 2, y: (WAY[i].y + WAY[i + 1].y) / 2 });
  for (let i = 0; i < 260 && things.length < 24; i += 1) {
    const a = rnd() * Math.PI * 2;
    const k = Math.sqrt(rnd()) * 0.9;
    const [x, y] = [300 + Math.cos(a) * 236 * k, 254 + Math.sin(a) * 112 * k];
    if (!farFrom(x, y, keep, 39) || !farFrom(x, y, things, 27)) continue;
    if (y < 190 && x > 330 && x < 510) continue; // the mountains
    things.push({ x, y, s: 0.8 + rnd() * 0.4, rock: rnd() < 0.2 });
  }

  // The way: a wide road with an edge
  const way = () => {
    ctx.beginPath();
    WAY.forEach((p, i) => {
      if (i === 0) {
        ctx.moveTo(p.x, p.y);
        return;
      }
      const [q, r, s] = [WAY[i - 2] ?? WAY[i - 1], WAY[i - 1], WAY[i + 1] ?? p];
      ctx.bezierCurveTo(r.x + (p.x - q.x) / 6, r.y + (p.y - q.y) / 6, p.x - (s.x - r.x) / 6, p.y - (s.y - r.y) / 6, p.x, p.y);
    });
  };
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [w, c] of [[19, B.edge], [14, B.road]]) {
    way();
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.stroke();
  }
  way();
  ctx.setLineDash([1, 11]);
  ctx.strokeStyle = withAlpha(B.edge, 0.7);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.setLineDash([]);

  castle(ctx, GATE.x, GATE.y, B);
  things.sort((a, b) => a.y - b.y).forEach((t) => {
    oval(ctx, t.x + 3, t.y, 12 * t.s, 4.5 * t.s, withAlpha("#1a2a3a", 0.22));
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.scale(t.s, t.s);
    if (t.rock) {
      poly(ctx, [[-11, 0], [-8, -10], [1, -14], [9, -8], [11, 0]], B.wall[1]);
      poly(ctx, [[-11, 0], [-8, -10], [1, -14], [-1, 0]], B.wall[0]);
    } else TREES[B.tree](ctx, B);
    ctx.restore();
  });
}

// The picture of a chapter's island, px device px per design px. Its box is ISLAND.
export function islandPicture(chapter, px) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(ISLAND.width * px);
  canvas.height = Math.ceil(ISLAND.height * px);
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.scale(px, px);
  ctx.translate(-ISLAND.x, LOW - ISLAND.y);
  paintIsland(ctx, chapter);
  return canvas;
}

// The flag on the castle: white for a champion that still stands, gold when it is beaten.
export function drawFlag(ctx, x, won, ms) {
  const top = CASTLE.top - 18;
  ctx.fillStyle = "#33405c";
  ctx.fillRect(x - 1, top, 2, 20);
  const w = Math.sin(ms / 260) * 2;
  ctx.beginPath();
  ctx.moveTo(x + 1, top);
  ctx.quadraticCurveTo(x + 9, top - 3 + w, x + 19, top + 2);
  ctx.lineTo(x + 19, top + 11);
  ctx.quadraticCurveTo(x + 9, top + 6 + w, x + 1, top + 10);
  ctx.closePath();
  ctx.fillStyle = won ? "#ffc62e" : WHITE;
  ctx.fill();
}

// A cloud over the sea.
export function drawCloud(ctx, x, y, s, alpha) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.scale(s, s);
  for (const [cx, cy, rx, ry, c] of [[4, 9, 44, 9, "#bfe3f5"], [-20, 1, 19, 13, WHITE], [20, 1, 21, 14, WHITE], [0, -8, 21, 17, WHITE], [0, 5, 42, 9, WHITE]]) oval(ctx, cx, cy, rx, ry, c);
  ctx.restore();
}

// The picture of a gift or of a rival in a round window: a hero, or the hero in use with that design or colour. One still
// serves every size, but a large window (sharp) has its own. scene: its stills, its progress and its px.
export const WINDOW_R = 17; // on the map
export function drawWindow(ctx, { stills, progress, px }, { kind, id }, x, y, r, { sharp = false } = {}) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = kind === "hero" || kind === "copy" ? POD_COLORS[id] : COLORS.glass;
  ctx.fill();
  ctx.clip();
  ctx.translate(x, y);
  ctx.scale(r / WINDOW_R, r / WINDOW_R);
  const [bottom, height] = kind === "design" ? [1.5, 4.2] : [0.95, 2.7]; // a design is seen on the planet, not on what stands on it
  if (kind === "copy") drawShade(ctx, getHeroDef(id), 0, WINDOW_R * bottom, WINDOW_R * height, { dark: true }); // LIGHTS OUT!: a dark copy of a hero of the team
  else drawItem(ctx, { stills, progress, kind, id, x: 0, bottom: WINDOW_R * bottom, height: WINDOW_R * height, px: sharp ? (px * r) / WINDOW_R : px });
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = COLORS.impact;
  ctx.lineWidth = 2.6;
  ctx.stroke();
}
// The point under a window that stands over its stop.
export function drawTip(ctx, x, y, r) {
  poly(ctx, [[x - 6, y + r - 3], [x, y + r + 7], [x + 6, y + r - 3]], COLORS.impact);
}

// A balloon over the island of the event.
export function drawBalloon(ctx, x, y, s, color, ms) {
  ctx.save();
  ctx.translate(x, y + Math.sin(ms / 900 + x) * 3);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 15);
  ctx.quadraticCurveTo(5, 24, 0, 33);
  ctx.quadraticCurveTo(-4, 40, 0, 46);
  ctx.strokeStyle = withAlpha(WHITE, 0.8);
  ctx.lineWidth = 1.2;
  ctx.stroke();
  oval(ctx, 0, 0, 12.5, 15, color);
  poly(ctx, [[-3.5, 18], [3.5, 18], [0, 14]], color);
  oval(ctx, -4.5, -5.5, 3, 4.5, withAlpha(WHITE, 0.55));
  ctx.restore();
}

// A small boat that rocks on the waves.
export function drawBoat(ctx, x, y, ms) {
  ctx.save();
  ctx.translate(x, y + Math.sin(ms / 700) * 1.6);
  ctx.rotate(Math.sin(ms / 900) * 0.07);
  oval(ctx, 0, 7, 21, 3.4, withAlpha(WHITE, 0.5));
  poly(ctx, [[-16, 0], [16, 0], [10, 8], [-11, 8]], "#c4552e");
  ctx.fillStyle = "#6d3a1e";
  ctx.fillRect(-1, -24, 2, 24);
  poly(ctx, [[2, -24], [2, -3], [15, -3]], WHITE);
  poly(ctx, [[-2, -21], [-2, -3], [-12, -3]], "#ffd23f");
  ctx.restore();
}

// A stop of the way: a round stone. won: gold; now: bright, with a light that pulses; shut: grey. picked: a white ring.
export const STOP_INK = "#14233c"; // the number on it
const STOP = Object.freeze({ won: ["#ffe27a", "#ffc62e", "#b97708"], now: ["#ffffff", "#dffcef", "#1fae7c"], shut: ["#b8c4d4", "#94a3b8", "#5a687d"] }); // top, face, side
export function drawStop(ctx, x, y, r, { state, picked = false, ms = 0 }) {
  const [top, face, side] = STOP[state];
  if (state === "now") {
    const glow = r + 7 + 2.5 * Math.sin(ms / 260);
    oval(ctx, x, y + 3, glow, glow * 0.86, "rgba(94, 240, 184, 0.5)");
  }
  oval(ctx, x, y + 6, r + 1, (r + 1) * 0.86, "rgba(20, 35, 60, 0.35)");
  oval(ctx, x, y + 5, r, r * 0.86, side);
  oval(ctx, x, y, r, r * 0.86, face);
  oval(ctx, x, y - 1.5, r - 4, (r - 4) * 0.86, top);
  if (!picked) return;
  ctx.beginPath();
  ctx.ellipse(x, y + 1, r + 4.5, (r + 4.5) * 0.92, 0, 0, Math.PI * 2);
  ctx.strokeStyle = WHITE;
  ctx.lineWidth = 3;
  ctx.stroke();
}
