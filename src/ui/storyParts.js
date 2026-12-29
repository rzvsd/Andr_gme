import { COLORS, RADII, textFont } from "../theme/tokens.js";
import { LENS_COLORS, STORY_COLORS as S, STORY_LIGHT as LIGHT, STORY_SHAPE as SHAPE, glowOf } from "../theme/storyTokens.js";

// Drawing parts of the LIGHTS OUT! story screens (T-486..T-488), in design px of the 891 x 411 box. Plain 2D canvas,
// no assets to load: each part draws at once, so nothing waits on a file (AGENTS.md, asset loading).

const TAU = Math.PI * 2;
const unit = (t) => Math.min(1, Math.max(0, t));

// Fixed stars of the night sky, the same every frame (a small seeded list, no Math.random in a frame).
const STARS = Array.from({ length: 46 }, (_, i) => {
  const a = Math.sin(i * 12.9898) * 43758.5453;
  const b = Math.sin(i * 78.233) * 12345.6789;
  return { x: (a - Math.floor(a)) * 1, y: (b - Math.floor(b)) * 0.62, r: 0.6 + ((i * 7) % 5) * 0.25 };
});

// The lighthouse on its rock: where the parts stand, for the hand, the crack and the bite.
export const TOWER = Object.freeze({ x: 445, base: 336, top: 112, wBase: 124, wTop: 76, lampY: 72, lampW: 92, lampH: 44 });

// The night before the blackout over the whole view v ({ left, right, top, bottom } in design px), lit by `lights` 0..1.
export function drawNight(ctx, v, lights = 1) {
  const g = ctx.createLinearGradient(0, v.top, 0, v.bottom);
  g.addColorStop(0, S.skyTop);
  g.addColorStop(0.75, S.skyLow);
  g.addColorStop(1, S.sea);
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(v.left, v.top, v.right - v.left, v.bottom - v.top);
  if (lights <= 0) return;
  const base = ctx.globalAlpha; // the fade the caller draws under (a REDUCE cross-fade)
  ctx.save();
  ctx.globalAlpha *= lights;
  ctx.fillStyle = g;
  ctx.fillRect(v.left, v.top, v.right - v.left, v.bottom - v.top);
  ctx.fillStyle = COLORS.text;
  for (const s of STARS) {
    ctx.globalAlpha = base * lights * 0.7;
    ctx.beginPath();
    ctx.arc(v.left + s.x * (v.right - v.left), v.top + s.y * (v.bottom - v.top), s.r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = base * lights;
  ctx.fillStyle = S.sea;
  ctx.fillRect(v.left, TOWER.base, v.right - v.left, v.bottom - TOWER.base);
  ctx.strokeStyle = S.seaLine;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 4; i++) {
    const y = TOWER.base + 14 + i * 16;
    ctx.globalAlpha = base * lights * (0.6 - i * 0.12);
    ctx.beginPath();
    ctx.moveTo(v.left, y);
    for (let x = v.left; x <= v.right; x += 24) ctx.lineTo(x, y + Math.sin(x * 0.05 + i) * 2);
    ctx.stroke();
  }
  ctx.restore();
}

// The lighthouse: tower, six family windows, the lamp room with its great lamp and two beams. ms turns the beams
// (0 holds them still). crack 0..1 runs a hairline crack down the lamp glass; bitten takes a bite out of the lamp room.
export function drawLighthouse(ctx, { lights = 1, crack = 0, bitten = false, ms = 0 } = {}) {
  if (lights <= 0) return;
  const T = TOWER;
  ctx.save();
  ctx.globalAlpha *= lights;
  // Beams first, behind the tower: two soft cones that sweep slowly.
  if (!bitten) {
    const a = ms ? Math.sin(ms / 1400) * 0.35 : 0.15;
    for (const side of [-1, 1]) {
      const g = ctx.createLinearGradient(T.x, T.lampY, T.x + side * 460, T.lampY);
      g.addColorStop(0, LIGHT.beam);
      g.addColorStop(1, glowOf(S.lampGlow).edge);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(T.x, T.lampY);
      ctx.lineTo(T.x + side * 470, T.lampY - 70 + side * a * 90);
      ctx.lineTo(T.x + side * 470, T.lampY + 50 + side * a * 90);
      ctx.closePath();
      ctx.fill();
    }
  }
  // The rock and the tower.
  ctx.fillStyle = S.stone;
  ctx.beginPath();
  ctx.ellipse(T.x, T.base + 4, T.wBase * 0.9, 18, 0, 0, TAU);
  ctx.fill();
  const tg = ctx.createLinearGradient(T.x - T.wBase / 2, 0, T.x + T.wBase / 2, 0);
  tg.addColorStop(0, S.stoneLit);
  tg.addColorStop(0.55, S.stone);
  tg.addColorStop(1, S.skyTop);
  ctx.fillStyle = tg;
  ctx.beginPath();
  ctx.moveTo(T.x - T.wBase / 2, T.base);
  ctx.lineTo(T.x - T.wTop / 2, T.top);
  ctx.lineTo(T.x + T.wTop / 2, T.top);
  ctx.lineTo(T.x + T.wBase / 2, T.base);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = S.stoneEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Six windows, one per family, two columns of three. Only their light shows.
  for (let i = 0; i < 6; i++) {
    const row = Math.floor(i / 2);
    const y = T.base - 56 - row * 62;
    const halfW = (T.wBase / 2) + ((T.wTop - T.wBase) / 2) * ((T.base - y) / (T.base - T.top));
    const x = T.x + (i % 2 ? 1 : -1) * halfW * 0.42;
    const c = LENS_COLORS[i];
    const glow = ctx.createRadialGradient(x, y, 1, x, y, 22);
    glow.addColorStop(0, glowOf(c).core);
    glow.addColorStop(1, glowOf(c).edge);
    ctx.fillStyle = glow;
    ctx.fillRect(x - 22, y - 22, 44, 44);
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.roundRect(x - 7, y - 11, 14, 22, [7, 7, 2, 2]);
    ctx.fill();
  }
  // The gallery and the lamp room.
  ctx.fillStyle = S.stoneEdge;
  ctx.fillRect(T.x - T.wTop / 2 - 10, T.top - 6, T.wTop + 20, 8);
  const lr = { x: T.x - T.lampW / 2, y: T.lampY - T.lampH / 2, w: T.lampW, h: T.lampH };
  const halo = ctx.createRadialGradient(T.x, T.lampY, 4, T.x, T.lampY, 90);
  halo.addColorStop(0, bitten ? LIGHT.lampHaloBitten : LIGHT.lampHalo);
  halo.addColorStop(1, glowOf(S.lampGlow).edge);
  ctx.fillStyle = halo;
  ctx.fillRect(T.x - 90, T.lampY - 90, 180, 180);
  ctx.fillStyle = bitten ? LIGHT.lampFaceBitten : LIGHT.lampFace;
  ctx.beginPath();
  ctx.roundRect(lr.x, lr.y, lr.w, lr.h, SHAPE.lampRadius);
  ctx.fill();
  ctx.strokeStyle = S.stoneEdge;
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(lr.x + (lr.w * i) / 4, lr.y);
    ctx.lineTo(lr.x + (lr.w * i) / 4, lr.y + lr.h);
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.fillStyle = S.stone; // the roof
  ctx.beginPath();
  ctx.moveTo(lr.x - 8, lr.y);
  ctx.lineTo(T.x, lr.y - 26);
  ctx.lineTo(lr.x + lr.w + 8, lr.y);
  ctx.closePath();
  ctx.fill();
  if (crack > 0) drawCrack(ctx, lr, crack);
  if (bitten) drawBite(ctx, lr.x + lr.w, lr.y + lr.h * 0.45, 22);
  ctx.restore();
}

// The hairline crack: a zigzag from the top of the lamp glass, drawn up to `amount` of its length.
const CRACK = [[0.62, 0], [0.55, 0.22], [0.66, 0.38], [0.5, 0.58], [0.6, 0.74], [0.44, 1]];
function drawCrack(ctx, lr, amount) {
  const pts = CRACK.map(([x, y]) => [lr.x + x * lr.w, lr.y + y * lr.h]);
  const segs = pts.length - 1;
  const upto = unit(amount) * segs;
  ctx.save();
  ctx.strokeStyle = S.crack;
  ctx.lineWidth = 1.6;
  ctx.shadowColor = S.crack;
  ctx.shadowBlur = SHAPE.crackBlur;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < segs && i < upto; i++) {
    const k = Math.min(1, upto - i);
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 1];
    ctx.lineTo(ax + (bx - ax) * k, ay + (by - ay) * k);
  }
  ctx.stroke();
  ctx.restore();
}

// A bite out of the edge at (x, y): a dark half disc with three tooth marks.
export function drawBite(ctx, x, y, r) {
  ctx.save();
  ctx.fillStyle = COLORS.bg;
  ctx.beginPath();
  ctx.arc(x, y, r, Math.PI / 2, (Math.PI * 3) / 2);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  for (let i = 0; i < 3; i++) ctx.arc(x - r + 1, y - r * 0.55 + i * r * 0.55, r * 0.26, 0, TAU);
  ctx.fill();
  ctx.restore();
}

// Gulp's hand out of the dark from the right: a violet puff with three soft fingers, reaching `reach` 0..1 of the way
// from off screen to the lamp.
export function drawHand(ctx, v, reach = 0) {
  if (reach <= 0) return;
  const tx = TOWER.x + TOWER.lampW / 2 + 18;
  const ty = TOWER.lampY + 4;
  const sx = v.right + 60;
  const sy = TOWER.lampY - 40;
  const e = 1 - (1 - unit(reach)) ** 3;
  const hx = sx + (tx - sx) * e;
  const hy = sy + (ty - sy) * e;
  ctx.save();
  ctx.strokeStyle = S.gulpDeep;
  ctx.lineCap = "round";
  ctx.lineWidth = 30;
  ctx.beginPath();
  ctx.moveTo(sx + 80, sy - 20);
  ctx.quadraticCurveTo((sx + hx) / 2 + 20, hy - 40, hx + 18, hy);
  ctx.stroke();
  ctx.fillStyle = S.gulp;
  ctx.beginPath();
  ctx.arc(hx + 14, hy, 22, 0, TAU);
  ctx.fill();
  for (let i = 0; i < 3; i++) { // fingers curl toward the lamp
    ctx.beginPath();
    ctx.ellipse(hx - 6, hy - 14 + i * 14, 12, 7, -0.25 + i * 0.25, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

// Gulp's two odd eyes in the dark: a small one, and one twice its size on the side of the chipped tooth. open 0..1.
export function drawOddEyes(ctx, cx, cy, size, open = 1) {
  if (open <= 0) return;
  const lid = unit(open);
  ctx.save();
  ctx.globalAlpha *= lid;
  for (const [dx, r] of [[-size * 1.1, size * 0.5], [size * 1.0, size]]) {
    const g = ctx.createRadialGradient(cx + dx, cy, 0, cx + dx, cy, r * 2.4);
    g.addColorStop(0, glowOf(S.gulp).core);
    g.addColorStop(1, glowOf(S.gulp).edge);
    ctx.fillStyle = g;
    ctx.fillRect(cx + dx - r * 2.4, cy - r * 2.4, r * 4.8, r * 4.8);
    ctx.fillStyle = S.grin;
    ctx.beginPath();
    ctx.ellipse(cx + dx, cy, r, Math.max(0.5, r * lid), 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = S.ink;
    ctx.beginPath();
    ctx.ellipse(cx + dx + r * 0.2, cy + r * 0.1 * lid, r * 0.45, Math.max(0.3, r * 0.45 * lid), 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

// Gulp's grin: a cream crescent, corners turned up, the chipped tooth on the right. draw 0..1 reveals it from the left
// corner (it "draws itself"); w, h: half width and depth.
export function drawGrin(ctx, cx, cy, w, h, draw = 1, color = S.grin) {
  if (draw <= 0) return;
  const up = h * 0.9; // the corners turn up
  const low = h * 2.4; // control point of the lower lip
  const top = h * 0.5; // control point of the upper lip
  ctx.save();
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, w * 1.4);
  glow.addColorStop(0, glowOf(color).soft);
  glow.addColorStop(1, glowOf(color).edge);
  ctx.save();
  ctx.globalAlpha *= unit(draw);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, w * 1.4, 0, TAU);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.rect(cx - w - 4, cy - w * 2, (2 * w + 8) * unit(draw), w * 4);
  ctx.clip();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx - w, cy - up);
  ctx.quadraticCurveTo(cx, cy + low, cx + w, cy - up);
  ctx.quadraticCurveTo(cx, cy + top, cx - w, cy - up);
  ctx.closePath();
  ctx.fill();
  // The chipped tooth: a dark gap cut down from the upper lip, always on the right (the side of the big eye).
  const lip = (x) => { // y of the upper lip at x (a symmetric quadratic: x is linear in t)
    const t = (x - cx + w) / (2 * w);
    return (1 - t) ** 2 * (cy - up) + 2 * t * (1 - t) * (cy + top) + t * t * (cy - up);
  };
  const tx = cx + w * 0.3;
  const gw = w * 0.07;
  ctx.fillStyle = COLORS.bg;
  ctx.beginPath();
  ctx.moveTo(tx - gw, lip(tx - gw) - 1);
  ctx.lineTo(tx + gw, lip(tx + gw) - 1);
  ctx.lineTo(tx + gw * 0.6, lip(tx) + h * 0.7);
  ctx.lineTo(tx - gw * 0.6, lip(tx) + h * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ---------- the memory cards ----------

// The paper of a memory card, rect r, lifted off its shadow.
export function drawPaper(ctx, r) {
  ctx.save();
  ctx.fillStyle = LIGHT.cardShadow;
  ctx.beginPath();
  ctx.roundRect(r.x + 4, r.y + 8, r.width, r.height, SHAPE.cardRadius);
  ctx.fill();
  ctx.fillStyle = S.paper;
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.width, r.height, SHAPE.cardRadius);
  ctx.fill();
  ctx.strokeStyle = S.paperEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

// The picture of a memory in its window r. kind "clock" (level 10), "dream" (level 20), "latch" (30), "heart" (40), "screen" (50), "roots" (60), "painting" (70), "key" (80), "names" (90), "lamp" (100) or "lens"
// (the old level 20). replay 0..1: a band of light
// crosses it once, as the memory plays.
export function drawMemoryPicture(ctx, r, kind, replay = 1) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.width, r.height, SHAPE.pictureRadius);
  ctx.clip();
  const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.height);
  g.addColorStop(0, S.skyTop);
  g.addColorStop(1, kind === "lens" ? S.iceDeep : S.skyLow);
  if (kind === "dream") g.addColorStop(0, S.skyTop);
  ctx.fillStyle = g;
  ctx.fillRect(r.x, r.y, r.width, r.height);
  const cx = r.x + r.width / 2;
  const cy = r.y + r.height / 2;
  const rad = r.height * 0.36;
  if (kind === "lens") drawLensMemory(ctx, cx, cy, rad, r);
  else if (kind === "dream") drawDreamMemory(ctx, cx, cy, rad, r);
  else if (kind === "latch") drawLatchMemory(ctx, cx, cy, rad);
  else if (kind === "heart") drawHeartMemory(ctx, cx, cy, rad, replay);
  else if (kind === "screen") drawScreenMemory(ctx, cx, cy, rad, replay);
  else if (kind === "roots") drawRootsMemory(ctx, cx, cy, rad, r, replay);
  else if (kind === "painting") drawPaintingMemory(ctx, cx, cy, rad, replay);
  else if (kind === "key") drawKeyMemory(ctx, cx, cy, rad, replay);
  else if (kind === "names") drawNamesMemory(ctx, cx, cy, rad, replay);
  else if (kind === "lamp") drawLampMemory(ctx, cx, cy, rad, replay);
  else if (kind === "morning") drawMorningMemory(ctx, cx, cy, rad, replay);
  else drawClockMemory(ctx, cx, cy, rad);
  if (replay < 1) { // the light of the memory runs across once
    const x = r.x - 60 + (r.width + 120) * replay;
    const band = ctx.createLinearGradient(x - 50, 0, x + 50, 0);
    band.addColorStop(0, glowOf(S.lamp).edge);
    band.addColorStop(0.5, LIGHT.band);
    band.addColorStop(1, glowOf(S.lamp).edge);
    ctx.fillStyle = band;
    ctx.fillRect(x - 50, r.y, 100, r.height);
  }
  ctx.restore();
  ctx.strokeStyle = S.paperEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.width, r.height, SHAPE.pictureRadius);
  ctx.stroke();
}

// Level 50 (Crash): an old arcade screen with a row of players, one light for each family. The seventh has no colour, only
// a gap with a faint blue edge; while the memory plays it is there for a moment, then it goes.
function drawScreenMemory(ctx, cx, cy, rad, replay) {
  const w = rad * 3, h = rad * 1.9;
  ctx.fillStyle = S.shadow;
  ctx.strokeStyle = S.voltHot;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, cy - h / 2, w, h, RADII.tag);
  ctx.fill();
  ctx.stroke();
  const step = w / 8, y = cy - h * 0.02, k = rad * 0.13;
  [...LENS_COLORS, null].forEach((color, i) => {
    const x = cx + (i - 3) * step;
    const here = color || replay < 0.75;
    ctx.fillStyle = color ?? S.hush;
    ctx.strokeStyle = S.hush;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); // a head and shoulders of square pixels
    ctx.rect(x - k * 0.7, y - k * 2.1, k * 1.4, k * 1.4);
    ctx.rect(x - k * 1.2, y - k * 0.5, k * 2.4, k * 2);
    if (here) ctx.fill();
    else ctx.stroke();
  });
  ctx.fillStyle = S.volt; // the line of text under them, as blocks
  for (let i = 0; i < 9; i += 1) ctx.fillRect(cx - w * 0.34 + i * w * 0.077, cy + h * 0.28, w * 0.05, rad * 0.12);
}

// Level 70 (Eclipse): the old painting of six families in its gold frame. Where the light of the memory has passed, the
// piece that was folded away shows: a seventh, in cold blue, who waves.
function drawPaintingMemory(ctx, cx, cy, rad, replay) {
  const w = rad * 3.3, h = rad * 2, step = w / 8, feet = cy + h * 0.3, k = rad * 0.2;
  ctx.fillStyle = S.shadow;
  ctx.strokeStyle = S.royal;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.rect(cx - w / 2, cy - h / 2, w, h);
  ctx.fill();
  ctx.stroke();
  const person = (x, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, feet - k * 2.6, k * 0.8, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(x - k, feet - k * 1.9, k * 2, k * 2, k * 0.8);
    ctx.fill();
  };
  LENS_COLORS.forEach((color, i) => person(cx + (i - 3) * step, color));
  const x = cx + 3 * step, seen = Math.max(0, Math.min(1, (replay - 0.6) * 4));
  ctx.strokeStyle = S.royal; // the fold
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(x - step * 0.6, cy - h / 2);
  ctx.lineTo(x - step * 0.6, cy + h / 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha *= seen;
  person(x, S.hush);
  ctx.strokeStyle = S.hush;
  ctx.lineWidth = k * 0.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x + k * 0.6, feet - k * 1.4);
  ctx.lineTo(x + k * (1.5 + 0.3 * Math.sin(replay * 18)), feet - k * 3.2);
  ctx.stroke();
}

// Level 80 (the Hollow King): a key made of the six relics. Its bow is a ring with a stone of each family; while the
// memory plays they come in from outside and click into place.
// Memory 9: the lamp door with seven name plates. Six are gold, the seventh was scratched out; the light writes it again.
function drawNamesMemory(ctx, cx, cy, rad, replay) {
  const w = rad * 1.5, top = cy - rad * 1.25, foot = cy + rad * 1.3, on = Math.min(1, replay * 1.3);
  ctx.fillStyle = S.shadow;
  ctx.strokeStyle = S.royal;
  ctx.lineWidth = rad * 0.12;
  ctx.beginPath();
  ctx.moveTo(cx - w, foot);
  ctx.lineTo(cx - w, cy - rad * 0.4);
  ctx.quadraticCurveTo(cx - w, top, cx, top);
  ctx.quadraticCurveTo(cx + w, top, cx + w, cy - rad * 0.4);
  ctx.lineTo(cx + w, foot);
  ctx.stroke();
  ctx.fill();
  LENS_COLORS.forEach((color, i) => {
    const x = cx + (i % 2 ? 1 : -1) * w * 0.48, y = cy - rad * 0.62 + Math.floor(i / 2) * rad * 0.42;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x - w * 0.36, y - rad * 0.13, w * 0.72, rad * 0.26, rad * 0.06);
    ctx.fill();
  });
  const y = cy + rad * 0.86;
  const g = ctx.createRadialGradient(cx, y, 0, cx, y, rad * 1.3);
  g.addColorStop(0, glowOf(S.hush).core);
  g.addColorStop(1, glowOf(S.hush).edge);
  ctx.save();
  ctx.globalAlpha *= on;
  ctx.fillStyle = g;
  ctx.fillRect(cx - rad * 1.3, y - rad * 1.3, rad * 2.6, rad * 2.6);
  ctx.restore();
  ctx.strokeStyle = S.hush;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(cx - w * 0.78, y - rad * 0.26, w * 1.56, rad * 0.52, rad * 0.08);
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.rect(cx - w * 0.78, y - rad * 0.4, w * 1.56 * on, rad * 0.8);
  ctx.clip();
  ctx.fillStyle = S.hush;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = textFont(Math.round(rad * 0.42), 700);
  ctx.fillText("HUSH", cx, y);
  ctx.restore();
}

// Memory 10: the lamp burns, its rays run to six small worlds. In the dark glass below there is Gulp's smile, and none answers.
function drawLampMemory(ctx, cx, cy, rad, replay) {
  const on = Math.min(1, replay * 1.4), ly = cy - rad * 0.35;
  LENS_COLORS.forEach((color, i) => {
    const a = Math.PI * (1.08 + (i / 5) * 0.84), x = cx + Math.cos(a) * rad * 2.3, y = ly + Math.sin(a) * rad * 1.05 + rad * 0.35;
    ctx.save();
    ctx.globalAlpha *= on * SHAPE.rays;
    ctx.strokeStyle = S.lampGlow;
    ctx.lineWidth = rad * 0.16;
    ctx.beginPath();
    ctx.moveTo(cx, ly);
    ctx.lineTo(cx + (x - cx) * on, ly + (y - ly) * on);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = on > 0.8 ? color : S.shadow;
    ctx.beginPath();
    ctx.arc(x, y, rad * 0.2, 0, TAU);
    ctx.fill();
  });
  const g = ctx.createRadialGradient(cx, ly, 0, cx, ly, rad * 1.4);
  g.addColorStop(0, glowOf(S.lampGlow).core);
  g.addColorStop(1, glowOf(S.lampGlow).edge);
  ctx.save();
  ctx.globalAlpha *= on;
  ctx.fillStyle = g;
  ctx.fillRect(cx - rad * 1.4, ly - rad * 1.4, rad * 2.8, rad * 2.8);
  ctx.restore();
  ctx.fillStyle = S.lampGlow;
  ctx.beginPath();
  ctx.ellipse(cx, ly, rad * 0.36, rad * 0.5, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = S.shadow; // the glass, empty
  ctx.strokeStyle = S.hush;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(cx - rad * 0.9, cy + rad * 0.42, rad * 1.8, rad * 0.9, rad * 0.12);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath(); // a pale streak on it and nothing else
  ctx.moveTo(cx - rad * 0.55, cy + rad * 1.15);
  ctx.lineTo(cx - rad * 0.2, cy + rad * 0.6);
  ctx.stroke();
}

function drawKeyMemory(ctx, cx, cy, rad, replay) {
  const bx = cx - rad * 0.85, ring = rad * 0.62, on = Math.min(1, replay * 1.4), far = (1 - on) ** 2 * rad * 1.6;
  const g = ctx.createRadialGradient(bx, cy, 0, bx, cy, rad * 1.5);
  g.addColorStop(0, glowOf(S.lampGlow).core);
  g.addColorStop(1, glowOf(S.lampGlow).edge);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(bx, cy, rad * 1.5, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = S.royal;
  ctx.lineWidth = rad * 0.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(bx, cy, ring, 0, TAU);
  ctx.stroke();
  ctx.beginPath(); // the stem and its three teeth
  ctx.moveTo(bx + ring, cy);
  ctx.lineTo(bx + rad * 2.45, cy);
  for (const [at, long] of [[1.65, 0.34], [2.0, 0.5], [2.4, 0.4]]) {
    ctx.moveTo(bx + rad * at, cy);
    ctx.lineTo(bx + rad * at, cy + rad * long);
  }
  ctx.stroke();
  LENS_COLORS.forEach((color, i) => {
    const a = (i / 6) * TAU - Math.PI / 2;
    ctx.fillStyle = color;
    ctx.strokeStyle = S.shadow;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(bx + Math.cos(a) * (ring + far), cy + Math.sin(a) * (ring + far), rad * 0.2, 0, TAU);
    ctx.fill();
    ctx.stroke();
  });
}

// Level 60 (Thorn): the lamp above, and golden light that runs down its roots to six small worlds. In the lamp, a tiny
// blue shape grows dimmer while it plays.
function drawRootsMemory(ctx, cx, cy, rad, r, replay) {
  const top = r.y + rad * 0.62;
  const ends = LENS_COLORS.map((color, i) => ({ color, x: cx + (i - 2.5) * rad * 0.82, y: r.y + r.height - rad * (i % 2 ? 0.34 : 0.56) }));
  ctx.lineCap = "round";
  for (const { x, y } of ends) {
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(cx, top);
      ctx.bezierCurveTo(cx, top + rad * 0.9, x, y - rad * 1.1, x, y);
    };
    ctx.strokeStyle = S.root;
    ctx.lineWidth = 7;
    path();
    ctx.stroke();
    ctx.strokeStyle = S.lampGlow; // the light on its way down
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 9]);
    ctx.lineDashOffset = -replay * 60;
    path();
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const { color, x, y } of ends) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad * 0.44);
    g.addColorStop(0, glowOf(color).core);
    g.addColorStop(1, glowOf(color).edge);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad * 0.44, 0, TAU);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, rad * 0.2, 0, TAU);
    ctx.fill();
  }
  const g = ctx.createRadialGradient(cx, top, 0, cx, top, rad * 0.8);
  g.addColorStop(0, S.lamp);
  g.addColorStop(0.45, glowOf(S.lampGlow).core);
  g.addColorStop(1, glowOf(S.lampGlow).edge);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, top, rad * 0.8, 0, TAU);
  ctx.fill();
  ctx.fillStyle = replay < 0.7 ? S.hush : glowOf(S.hush).core; // someone small in there, growing dim
  ctx.beginPath();
  ctx.ellipse(cx, top + 2, rad * 0.12, rad * 0.15, 0, 0, TAU);
  ctx.fill();
}

// Level 10: the Tower clock stopped at the crunch, a bite out of its rim.
function drawClockMemory(ctx, cx, cy, rad) {
  ctx.fillStyle = LIGHT.clockHalo;
  ctx.beginPath();
  ctx.arc(cx, cy, rad * 1.35, 0, TAU);
  ctx.fill();
  ctx.fillStyle = S.clock;
  ctx.strokeStyle = S.clockEdge;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, rad, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = S.ink;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    const k = i % 3 ? 0.86 : 0.78;
    ctx.lineWidth = i % 3 ? 1.5 : 3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * rad * k, cy + Math.sin(a) * rad * k);
    ctx.lineTo(cx + Math.cos(a) * rad * 0.94, cy + Math.sin(a) * rad * 0.94);
    ctx.stroke();
  }
  // Stopped hands: eleven fifty-eight, the minute before the lights went out.
  ctx.lineCap = "round";
  for (const [a, len, wide] of [[-Math.PI / 2 - 0.2, 0.75, 2.5], [-Math.PI / 2 - 0.55, 0.5, 4]]) {
    ctx.lineWidth = wide;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * rad * len, cy + Math.sin(a) * rad * len);
    ctx.stroke();
  }
  ctx.fillStyle = S.ink;
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, TAU);
  ctx.fill();
  const a = -0.55; // the bite, top right
  ctx.save();
  ctx.translate(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
  ctx.rotate(a + Math.PI);
  drawBite(ctx, 0, 0, rad * 0.32);
  ctx.restore();
}

// Level 20 (the ten-chapter story): Boo let go of the dreams he caught. They float up as bubbles, each with a little light
// of its own; one is dark and drifts back to the lighthouse, to its one lit window, where two small eyes look out.
const DREAMS = [[-0.95, 0.35, 0.2], [-0.62, -0.38, 0.16], [-0.3, 0.5, 0.13], [0.06, -0.62, 0.18], [0.36, 0.42, 0.12], [-1.2, -0.3, 0.11], [0.62, -0.3, 0.1]];
function drawDreamMemory(ctx, cx, cy, rad, r) {
  const lx = r.x + r.width - rad * 0.9, base = r.y + r.height; // the lighthouse stands at the right
  ctx.fillStyle = S.stone;
  ctx.beginPath();
  ctx.moveTo(lx - rad * 0.32, base);
  ctx.lineTo(lx - rad * 0.2, r.y + rad * 0.5);
  ctx.lineTo(lx + rad * 0.2, r.y + rad * 0.5);
  ctx.lineTo(lx + rad * 0.32, base);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(lx - rad * 0.26, r.y + rad * 0.2, rad * 0.52, rad * 0.32); // the dark lamp room
  const wy = r.y + rad * 0.36; // its one window
  ctx.fillStyle = S.shadow;
  ctx.fillRect(lx - rad * 0.14, wy - rad * 0.1, rad * 0.28, rad * 0.2);
  ctx.fillStyle = S.hush;
  for (const dx of [-0.05, 0.05]) {
    ctx.beginPath();
    ctx.ellipse(lx + dx * rad, wy, 2.2, 1.2, 0, 0, TAU);
    ctx.fill();
  }
  for (const [i, [x, y, k]] of DREAMS.entries()) { // the dreams Boo let go
    const bx = cx + x * rad, by = cy + y * rad, br = k * rad * 1.6;
    const g = ctx.createRadialGradient(bx - br * 0.3, by - br * 0.3, 1, bx, by, br);
    g.addColorStop(0, COLORS.text);
    g.addColorStop(0.5, LENS_COLORS[i % LENS_COLORS.length]);
    g.addColorStop(1, S.dream);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  const dx = lx - rad * 0.55, dy = wy + rad * 0.25; // the one that belongs to nobody, on its way home
  ctx.fillStyle = S.shadow;
  ctx.strokeStyle = S.hush;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(dx, dy, rad * 0.26, 0, TAU);
  ctx.fill();
  ctx.stroke();
  drawGrin(ctx, dx, dy + rad * 0.04, rad * 0.16, rad * 0.04, 1, S.hush);
}

// Level 30 (chapter 3): the Brass Latch Maw gave back, the lock Gulp bit. The tooth marks are on the outside, but the
// latch is bent outward: it broke from the inside. Shards of glass fly away from it, and among them one small golden spark.
function drawLatchMemory(ctx, cx, cy, rad) {
  ctx.save();
  ctx.translate(cx - rad * 0.35, cy + rad * 0.1);
  ctx.rotate(-0.18);
  ctx.fillStyle = S.brassDeep;
  ctx.beginPath();
  ctx.roundRect(-rad * 0.72, -rad * 0.3, rad * 1.1, rad * 0.6, rad * 0.08); // the plate
  ctx.fill();
  ctx.fillStyle = S.brass;
  ctx.beginPath();
  ctx.roundRect(-rad * 0.66, -rad * 0.24, rad * 0.98, rad * 0.48, rad * 0.06);
  ctx.fill();
  ctx.strokeStyle = S.brass; // the bolt, bent outward
  ctx.lineWidth = rad * 0.16;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(rad * 0.2, 0);
  ctx.quadraticCurveTo(rad * 0.55, 0, rad * 0.7, -rad * 0.28);
  ctx.stroke();
  ctx.fillStyle = S.skyTop; // two rows of tooth marks
  for (const [y, n] of [[-0.24, 5], [0.24, 4]]) {
    for (let i = 0; i < n; i++) {
      ctx.beginPath();
      ctx.arc(-rad * (0.5 - i * 0.2) + (n === 4 ? rad * 0.1 : 0), y * rad, rad * 0.055, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
  const ox = cx + rad * 0.45, oy = cy - rad * 0.2; // the glass flies outward from the bent bolt
  ctx.fillStyle = glowOf(S.crack).core; // clear glass, half seen
  for (const [a, d, k] of [[-0.9, 0.5, 0.09], [-0.4, 0.8, 0.07], [0.1, 0.62, 0.08], [0.6, 0.9, 0.05], [-1.4, 0.85, 0.06], [0.35, 1.25, 0.045]]) {
    const x = ox + Math.cos(a) * rad * d, y = oy + Math.sin(a) * rad * d, s = rad * k;
    ctx.beginPath();
    ctx.moveTo(x - s, y - s * 0.4);
    ctx.lineTo(x + s * 0.6, y - s);
    ctx.lineTo(x + s, y + s * 0.6);
    ctx.lineTo(x - s * 0.3, y + s);
    ctx.closePath();
    ctx.fill();
  }
  const sx = ox + rad * 0.95, sy = oy - rad * 0.45; // the spark that got out
  const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, rad * 0.3);
  g.addColorStop(0, COLORS.text);
  g.addColorStop(0.3, S.spark);
  g.addColorStop(1, glowOf(S.spark).edge);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sx, sy, rad * 0.3, 0, TAU);
  ctx.fill();
}

// Level 40 (chapter 4): the Ember Heart, lifted out of Ruby's chest. It beats on its own (the light runs with replay).
function drawHeartMemory(ctx, cx, cy, rad, replay) {
  ctx.fillStyle = S.rock; // Ruby's two stone hands, holding it up
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + s * rad * 0.42, cy + rad * 0.62, rad * 0.42, rad * 0.22, s * 0.35, 0, TAU);
    ctx.fill();
  }
  const beat = 1 + 0.08 * Math.max(0, Math.sin(replay * TAU * 3)); // three beats while the memory plays
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad * 1.2 * beat);
  g.addColorStop(0, glowOf(S.emberGlow).core);
  g.addColorStop(1, glowOf(S.ember).edge);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, rad * 1.2 * beat, 0, TAU);
  ctx.fill();
  const k = rad * 0.5 * beat; // the shard
  ctx.fillStyle = S.ember;
  ctx.beginPath();
  ctx.moveTo(cx, cy - k);
  ctx.lineTo(cx + k * 0.62, cy - k * 0.1);
  ctx.lineTo(cx + k * 0.2, cy + k * 0.9);
  ctx.lineTo(cx - k * 0.5, cy + k * 0.4);
  ctx.lineTo(cx - k * 0.55, cy - k * 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = S.emberGlow;
  ctx.beginPath();
  ctx.moveTo(cx - k * 0.1, cy - k * 0.6);
  ctx.lineTo(cx + k * 0.3, cy - k * 0.1);
  ctx.lineTo(cx - k * 0.2, cy + k * 0.2);
  ctx.closePath();
  ctx.fill();
}

// The old level 20: the frozen lens. In its reflection the crack is already there, and Gulp's grin is still far away. At the
// edge, two eyes that belong to no hero: the first hint of Hush.
function drawLensMemory(ctx, cx, cy, rad, r) {
  const g = ctx.createRadialGradient(cx - rad * 0.3, cy - rad * 0.3, 2, cx, cy, rad);
  g.addColorStop(0, COLORS.text);
  g.addColorStop(0.4, S.ice);
  g.addColorStop(1, S.iceDeep);
  ctx.fillStyle = g;
  ctx.strokeStyle = S.ice;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, rad, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, rad - 2, 0, TAU);
  ctx.clip();
  ctx.globalAlpha *= SHAPE.reflection;
  drawGrin(ctx, cx + rad * 0.5, cy + rad * 0.4, rad * 0.3, rad * 0.08, 1, S.gulp); // far off, coming
  ctx.restore();
  drawCrack(ctx, { x: cx - rad * 0.6, y: cy - rad * 0.9, w: rad * 0.9, h: rad * 1.6 }, 1);
  ctx.fillStyle = S.shadow; // the shadow at the edge
  ctx.beginPath();
  ctx.ellipse(r.x + r.width - 30, cy, 46, r.height * 0.6, 0, 0, TAU);
  ctx.fill();
  for (const dy of [-6, 6]) {
    ctx.fillStyle = LIGHT.shadowEyes;
    ctx.beginPath();
    ctx.ellipse(r.x + r.width - 34, cy - 8 + dy * 0.2, 2.5, 1.2, 0, 0, TAU);
    ctx.ellipse(r.x + r.width - 22, cy - 8 + dy * 0.2, 2.5, 1.2, 0, 0, TAU);
    ctx.fill();
  }
}

// ---------- the line after a win (for the result screen, joined in T-489) ----------

// One quiet picture-sentence: a small lens glyph and the line, in rect r of the result screen. `scene` is the
// ScreenBase that draws (its kitLabel keeps the text floor). ms since the result opened: it fades in after 600 ms so it
// never covers the score; reduce shows it at once.
export function drawStoryLine(scene, ctx, r, text, { ms = Infinity, reduce = false } = {}) {
  if (!text) return;
  const a = reduce ? 1 : unit((ms - 600) / 300);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.fillStyle = COLORS.glass;
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.width, r.height, r.height / 2);
  ctx.fill();
  const cx = r.x + r.height / 2;
  const cy = r.y + r.height / 2;
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, r.height * 0.45);
  glow.addColorStop(0, S.lamp);
  glow.addColorStop(1, glowOf(S.lampGlow).edge);
  ctx.fillStyle = glow;
  ctx.fillRect(cx - r.height / 2, cy - r.height / 2, r.height, r.height);
  scene.kitLabel(ctx, text, r.x + r.height + 4, cy, { role: "body", color: COLORS.text, owner: r, fit: r.width - r.height - 16 });
  ctx.restore();
}

// Level 110: the lighthouse stands dark and open, and behind it six small suns rise, one for each family.
function drawMorningMemory(ctx, cx, cy, rad, replay) {
  const up = Math.min(1, replay * 1.3), ground = cy + rad * 0.75;
  LENS_COLORS.forEach((color, i) => {
    const x = cx + (i - 2.5) * rad * 0.86, y = ground - up * rad * (1.05 + 0.22 * Math.sin((i + 0.5) * 1.05));
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad * 0.75);
    g.addColorStop(0, glowOf(color).core);
    g.addColorStop(1, glowOf(color).edge);
    ctx.fillStyle = g;
    ctx.fillRect(x - rad * 0.75, y - rad * 0.75, rad * 1.5, rad * 1.5);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, rad * 0.2, 0, TAU);
    ctx.fill();
  });
  ctx.fillStyle = S.shadow;
  ctx.fillRect(cx - rad * 3, ground, rad * 6, rad);
  ctx.beginPath(); // the tower, its room open and empty
  ctx.moveTo(cx - rad * 0.24, ground);
  ctx.lineTo(cx - rad * 0.15, cy - rad * 0.45);
  ctx.lineTo(cx + rad * 0.15, cy - rad * 0.45);
  ctx.lineTo(cx + rad * 0.24, ground);
  ctx.fill();
  ctx.strokeStyle = S.shadow;
  ctx.lineWidth = rad * 0.05;
  ctx.strokeRect(cx - rad * 0.13, cy - rad * 0.75, rad * 0.26, rad * 0.3);
}
