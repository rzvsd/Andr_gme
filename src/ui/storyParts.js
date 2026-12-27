import { COLORS } from "../theme/tokens.js";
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
// windows 0..6: how many family windows are lit, in order; the next one is coming on by the fraction.
export function drawLighthouse(ctx, { lights = 1, crack = 0, bitten = false, ms = 0, windows = 6 } = {}) {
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
    const on = unit(windows - i);
    ctx.fillStyle = LIGHT.windowOff; // the window itself, with no light in it
    ctx.beginPath();
    ctx.roundRect(x - 7, y - 11, 14, 22, [7, 7, 2, 2]);
    ctx.fill();
    if (on <= 0) continue;
    ctx.save();
    ctx.globalAlpha *= on;
    const glow = ctx.createRadialGradient(x, y, 1, x, y, 22);
    glow.addColorStop(0, glowOf(c).core);
    glow.addColorStop(1, glowOf(c).edge);
    ctx.fillStyle = glow;
    ctx.fillRect(x - 22, y - 22, 44, 44);
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.roundRect(x - 7, y - 11, 14, 22, [7, 7, 2, 2]);
    ctx.fill();
    ctx.restore();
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

// The keeper's game in the lit sky: two small players on two rocks, left and right of the lighthouse, who shoot in
// turn; the one shot at hops over it. ms: the clock of the game; a holds it still when 0 moves are wanted (REDUCE).
const ROCKS = Object.freeze([{ x: 170, y: 322, c: 3 }, { x: 716, y: 322, c: 2 }]);
const SHOT_EVERY = 1000;
const SHOT_FLIES = 520;
export function drawKeeperGame(ctx, alpha = 1, ms = 0, still = false) {
  if (alpha <= 0) return;
  const turn = Math.floor(ms / SHOT_EVERY);
  const fly = still ? 0.5 : (ms - turn * SHOT_EVERY) / SHOT_FLIES; // 0..1 while a shot is on its way
  const from = turn % 2;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ROCKS.forEach((p, i) => {
    ctx.fillStyle = S.stone;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 14, 46, 14, 0, 0, TAU);
    ctx.fill();
    // The one shot at hops as the shot arrives.
    const hop = !still && i !== from && fly > 0.45 && fly < 1.25 ? Math.sin(((fly - 0.45) / 0.8) * Math.PI) * 26 : 0;
    drawPlayer(ctx, p.x, p.y - hop, LENS_COLORS[p.c], i ? -1 : 1);
  });
  if (fly >= 0 && fly <= 1) {
    const a = ROCKS[from];
    const b = ROCKS[1 - from];
    const x = a.x + (b.x - a.x) * fly;
    const y = a.y - 12;
    const dir = Math.sign(b.x - a.x);
    const g = ctx.createLinearGradient(x - dir * 70, 0, x, 0);
    g.addColorStop(0, glowOf(S.lamp).edge);
    g.addColorStop(1, LIGHT.tracer);
    ctx.strokeStyle = g;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - dir * 70, y);
    ctx.lineTo(x, y);
    ctx.stroke();
  }
  ctx.restore();
}

// A small round player with two eyes, standing on (x, feet y), looking to `dir`.
function drawPlayer(ctx, x, y, color, dir) {
  const glow = ctx.createRadialGradient(x, y - 14, 2, x, y - 14, 34);
  glow.addColorStop(0, glowOf(color).soft);
  glow.addColorStop(1, glowOf(color).edge);
  ctx.fillStyle = glow;
  ctx.fillRect(x - 34, y - 48, 68, 68);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y - 14, 14, 0, TAU);
  ctx.fill();
  ctx.fillStyle = S.ink;
  for (const dx of [2, 8]) {
    ctx.beginPath();
    ctx.arc(x + dir * dx, y - 17, 2, 0, TAU);
    ctx.fill();
  }
}

// One shot in the dark (beat "dark"): the shot lights its shooter for a moment, flies, and where it goes two eyes open.
// t 0..1. Nothing else shows: this is how every match looks.
export function drawDarkShot(ctx, t) {
  const a = { x: 210, y: 236 };
  const b = { x: 680, y: 236 };
  const lit = 1 - unit((t - 0.25) / 0.6);
  if (lit > 0) {
    ctx.save();
    ctx.globalAlpha *= lit;
    drawPlayer(ctx, a.x, a.y, LENS_COLORS[3], 1);
    ctx.restore();
  }
  const x = a.x + 20 + (b.x - a.x - 60) * unit(t / 0.7);
  if (t < 0.7) {
    const g = ctx.createLinearGradient(x - 110, 0, x, 0);
    g.addColorStop(0, glowOf(S.lamp).edge);
    g.addColorStop(1, LIGHT.tracer);
    ctx.strokeStyle = g;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - 110, a.y - 12);
    ctx.lineTo(x, a.y - 12);
    ctx.stroke();
  }
  drawOddEyes(ctx, b.x, b.y - 16, 9, Math.min(unit((t - 0.35) / 0.2), 1 - unit((t - 0.85) / 0.15)));
}

// The other eyes (beat "shadow"): two thin slits that belong to no hero. open 0..1.
export function drawHushEyes(ctx, x, y, open = 1) {
  if (open <= 0) return;
  ctx.save();
  ctx.fillStyle = LIGHT.shadowEyes;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(x + side * 13, y, 9, Math.max(0.4, 2.6 * unit(open)), side * 0.28, 0, TAU);
    ctx.fill();
  }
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

// The picture of a memory in its window r. kind "clock" (level 10) or "lens" (level 20). replay 0..1: a band of light
// crosses it once, as the memory plays.
export function drawMemoryPicture(ctx, r, kind, replay = 1) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.width, r.height, SHAPE.pictureRadius);
  ctx.clip();
  const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.height);
  g.addColorStop(0, S.skyTop);
  g.addColorStop(1, kind === "lens" ? S.iceDeep : S.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(r.x, r.y, r.width, r.height);
  const cx = r.x + r.width / 2;
  const cy = r.y + r.height / 2;
  const rad = r.height * 0.36;
  if (kind === "lens") drawLensMemory(ctx, cx, cy, rad, r);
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

// Level 20: the frozen lens. In its reflection the crack is already there, and Gulp's grin is still far away. At the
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
