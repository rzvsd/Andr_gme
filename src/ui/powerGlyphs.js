// The signs of the superpowers (config/powers.js), of the four upgrades and of a coin. One picture each, the same in the
// hall, in the workshop and on the POWER button of a match. `s`: px from the middle to the edge.
import { LIGHTS_OUT } from "../config/edition.js";
import { COLORS } from "../theme/tokens.js";
import { championPower } from "../hero/championPowers.js";

const TURN = Math.PI * 2;

function starPath(ctx, x, y, r, points = 5, inner = 0.46) {
  for (let i = 0; i < points * 2; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    const d = i % 2 ? r * inner : r;
    ctx[i ? "lineTo" : "moveTo"](x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.closePath();
}

// Each draws in a box from -10 to 10, y down, with the colour already set.
const SIGNS = {
  dot(ctx) { // a bubble with somebody in it
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, TURN);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 1, 3.4, 0, TURN);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 6, Math.PI * 1.08, Math.PI * 1.42);
    ctx.stroke();
  },
  clunk(ctx) { // a rock that comes down hard
    ctx.beginPath();
    ctx.arc(0, 1, 4.6, 0, TURN);
    ctx.fill();
    ctx.beginPath();
    for (const [x, y] of [[-3.4, -5], [0, -6.5], [3.4, -5]]) {
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - 3.4);
    }
    ctx.moveTo(-9, 9);
    ctx.lineTo(9, 9);
    ctx.moveTo(-6, 5);
    ctx.lineTo(-9, 2);
    ctx.moveTo(6, 5);
    ctx.lineTo(9, 2);
    ctx.stroke();
  },
  zip(ctx) { // a comet
    ctx.beginPath();
    ctx.arc(4.5, 0, 4.6, 0, TURN);
    ctx.fill();
    ctx.beginPath();
    for (const [y, x0, x1] of [[-3.6, -2, -7], [0, -3.4, -10], [3.6, -2, -7]]) {
      ctx.moveTo(x0, y);
      ctx.lineTo(x1, y);
    }
    ctx.stroke();
  },
  hoop(ctx) { // a ring on its way back
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.ellipse(-2, 1.5, 6.6, 4.4, -0.35, 0, TURN);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(1, 0, 9, -1.5, 0.75);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4.4, 7.4);
    ctx.lineTo(9.6, 7.6);
    ctx.lineTo(8.4, 2.6);
    ctx.stroke();
  },
  nap(ctx) { // a moon and two Z
    ctx.beginPath();
    ctx.arc(-2.4, 1.6, 7.4, 0.5, 4.9);
    ctx.quadraticCurveTo(-4.4, 4.2, 4.1, 5.15);
    ctx.fill();
    ctx.beginPath();
    for (const [x, y, z] of [[3, -1, 2.6], [6.4, -7, 3.4]]) {
      ctx.moveTo(x - z / 2, y - z / 2);
      ctx.lineTo(x + z / 2, y - z / 2);
      ctx.lineTo(x - z / 2, y + z / 2);
      ctx.lineTo(x + z / 2, y + z / 2);
    }
    ctx.lineWidth = 1.6;
    ctx.stroke();
  },
  nova(ctx) { // a star that throws stars
    ctx.beginPath();
    starPath(ctx, 0, 0.6, 5.8);
    for (let i = 0; i < 5; i += 1) {
      const a = -Math.PI / 2 + Math.PI / 5 + (i * TURN) / 5;
      ctx.moveTo(Math.cos(a) * 8.6 + 1.5, 0.6 + Math.sin(a) * 8.6);
      ctx.arc(Math.cos(a) * 8.6, 0.6 + Math.sin(a) * 8.6, 1.5, 0, TURN);
    }
    ctx.fill();
  },
  ray(ctx) { // the sun comes up
    ctx.beginPath();
    ctx.arc(0, 4, 4.8, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-10, 7.6);
    ctx.lineTo(10, 7.6);
    for (const a of [-2.75, -2.15, -Math.PI / 2, -1, -0.4]) {
      ctx.moveTo(Math.cos(a) * 7.4, 4 + Math.sin(a) * 7.4);
      ctx.lineTo(Math.cos(a) * 11, 4 + Math.sin(a) * 11);
    }
    ctx.stroke();
  },
  gulp(ctx) { // a hole that pulls
    ctx.beginPath();
    ctx.arc(0, 0, 3.4, 0, TURN);
    ctx.fill();
    for (const [r, a] of [[6.2, 0.2], [9.2, 2.3]]) {
      ctx.beginPath();
      ctx.arc(0, 0, r, a, a + 2.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r, a + Math.PI, a + Math.PI + 2.3);
      ctx.stroke();
    }
  },
  mochi(ctx) { // a glowing cap
    ctx.beginPath();
    ctx.arc(0, 0.5, 8.6, Math.PI, TURN);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-2.6, 2.6, 5.2, 6.4);
    ctx.beginPath();
    for (const s of [-1, 1]) {
      ctx.moveTo(s * 6, 5);
      ctx.lineTo(s * 8.4, 8);
    }
    ctx.stroke();
  },
  hush(ctx) { // only a smile
    ctx.beginPath();
    ctx.moveTo(-9, -1);
    ctx.quadraticCurveTo(0, 4, 9, -1);
    ctx.quadraticCurveTo(0, 14, -9, -1);
    ctx.fill();
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(s * 4, -5.5, 1.9, 0, TURN);
      ctx.fill();
    }
  },
  bite(ctx) { // two rows of teeth about to meet
    for (const up of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-9, up * 1.6);
      ctx.quadraticCurveTo(-9, up * 9.4, 0, up * 9.4);
      ctx.quadraticCurveTo(9, up * 9.4, 9, up * 1.6);
      for (const [x, y] of [[6, 5.4], [3, 1.6], [0, 5.4], [-3, 1.6], [-6, 5.4]]) ctx.lineTo(x, up * y);
      ctx.closePath();
      ctx.fill();
    }
  },
  // The upgrades
  power(ctx) { // a flash
    ctx.beginPath();
    for (const [i, [x, y]] of [[2, -10], [-6.5, 1.6], [-0.6, 1.6], [-2, 10], [6.5, -2.2], [0.8, -2.2]].entries()) ctx[i ? "lineTo" : "moveTo"](x, y);
    ctx.closePath();
    ctx.fill();
  },
  charge(ctx) { // a clock that runs faster
    ctx.beginPath();
    ctx.arc(0, 0, 8.4, -1.1, 4.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6.8, -8.6);
    ctx.lineTo(-2.8, -8.2);
    ctx.lineTo(-3.6, -4.2);
    ctx.moveTo(0, -4);
    ctx.lineTo(0, 0.4);
    ctx.lineTo(3.4, 2.4);
    ctx.stroke();
  },
  hearts(ctx) {
    ctx.beginPath();
    ctx.moveTo(0, 8.6);
    ctx.bezierCurveTo(-14, -1, -8, -10.4, 0, -4.6);
    ctx.bezierCurveTo(8, -10.4, 14, -1, 0, 8.6);
    ctx.fill();
  },
  speed(ctx) {
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (const x of [-7, -0.6, 5.8]) {
      ctx.moveTo(x - 1.6, -6);
      ctx.lineTo(x + 2.8, 0);
      ctx.lineTo(x - 1.6, 6);
    }
    ctx.stroke();
  },
};

// id: a hero (its superpower) or an upgrade ("power", "charge", "hearts", "speed").
// The discs behind the signs of the upgrades; POWER takes the colour of the hero.
export const UPGRADE_COLORS = Object.freeze({ charge: "#1f9bd6", hearts: "#e8455c", speed: "#e08a1e" });

export function powerGlyph(ctx, id, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 10, s / 10);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  (SIGNS[id] ?? SIGNS[championPower(id)?.move] ?? SIGNS.power)(ctx); // a champion has the sign of the power it is built on
  ctx.restore();
}

// A gold coin with a star on it.
// LIGHTS OUT!: a spark of light in place of the coin: four long points round a white heart, so it reads as neither the
// star (five points, mint) nor the flame.
export function lightPath(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TURN - TURN / 4;
    const len = i % 2 ? r * 0.42 : r;
    ctx[i ? "lineTo" : "moveTo"](x + Math.cos(a) * len, y + Math.sin(a) * len);
  }
  ctx.closePath();
}

function lightGlyph(ctx, x, y, r) {
  ctx.save();
  ctx.lineJoin = "round";
  ctx.strokeStyle = COLORS.coinEdge;
  ctx.lineWidth = r * 0.28;
  lightPath(ctx, x, y, r * 0.98);
  ctx.stroke();
  ctx.fillStyle = COLORS.coin;
  ctx.fill();
  ctx.fillStyle = COLORS.text;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.24, 0, TURN);
  ctx.fill();
  ctx.restore();
}

export function coinGlyph(ctx, x, y, r) {
  if (LIGHTS_OUT) return lightGlyph(ctx, x, y, r);
  ctx.save();
  ctx.fillStyle = COLORS.coinEdge;
  ctx.beginPath();
  ctx.arc(x, y + r * 0.14, r, 0, TURN);
  ctx.fill();
  ctx.fillStyle = COLORS.coin;
  ctx.beginPath();
  ctx.arc(x, y - r * 0.06, r * 0.94, 0, TURN);
  ctx.fill();
  ctx.fillStyle = COLORS.coinEdge;
  ctx.beginPath();
  starPath(ctx, x, y - r * 0.02, r * 0.58);
  ctx.fill();
  ctx.restore();
}
