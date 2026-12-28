// The six relics as small signs, drawn round (x, y) in a circle of radius r: the hero page (its relics), the ball of a gift
// and the line under the hearts in a match.
import { RELIC_PAINT as P } from "../theme/storyTokens.js";

const TAU = Math.PI * 2;

const DRAW = {
  // The Dream Jar: a glass jar with a cork and two eyes in it.
  jar(c) {
    c.fillStyle = P.glass;
    c.strokeStyle = P.line;
    c.beginPath();
    c.roundRect(-0.62, -0.42, 1.24, 1.32, 0.34);
    c.fill();
    c.stroke();
    c.fillStyle = P.cork;
    c.beginPath();
    c.roundRect(-0.42, -0.86, 0.84, 0.4, 0.1);
    c.fill();
    c.stroke();
    for (const s of [-1, 1]) {
      c.fillStyle = P.white;
      c.beginPath();
      c.ellipse(s * 0.26, 0.22, 0.19, 0.27, 0, 0, TAU);
      c.fill();
      c.fillStyle = P.line;
      c.beginPath();
      c.arc(s * 0.26 + 0.04, 0.27, 0.1, 0, TAU);
      c.fill();
    }
  },
  // The Brass Latch: a round lock with teeth.
  latch(c) {
    c.strokeStyle = P.brassDeep;
    c.lineWidth = 0.3;
    c.beginPath();
    c.arc(0, -0.3, 0.44, Math.PI, 0);
    c.stroke();
    c.strokeStyle = P.line;
    c.lineWidth = 0.1;
    c.fillStyle = P.brass;
    c.beginPath();
    c.roundRect(-0.76, -0.28, 1.52, 1.16, 0.26);
    c.fill();
    c.stroke();
    c.fillStyle = P.line;
    c.beginPath();
    c.roundRect(-0.52, 0.06, 1.04, 0.5, 0.1);
    c.fill();
    c.fillStyle = P.white;
    for (let i = 0; i < 4; i += 1) {
      const x = -0.48 + i * 0.24;
      c.beginPath();
      c.moveTo(x, 0.07);
      c.lineTo(x + 0.24, 0.07);
      c.lineTo(x + 0.12, 0.34);
      c.fill();
    }
  },
  // The Ember Heart.
  heart(c) {
    c.fillStyle = P.ember;
    c.strokeStyle = P.line;
    heart(c, 1);
    c.fill();
    c.stroke();
    c.fillStyle = P.emberGlow;
    heart(c, 0.5);
    c.fill();
  },
  // The Power Cartridge of Crash.
  cartridge(c) {
    c.fillStyle = P.cart;
    c.strokeStyle = P.line;
    c.beginPath();
    c.roundRect(-0.7, -0.82, 1.4, 1.64, 0.18);
    c.fill();
    c.stroke();
    c.fillStyle = P.white;
    c.beginPath();
    c.moveTo(0.16, -0.62);
    c.lineTo(-0.36, 0.1);
    c.lineTo(-0.02, 0.1);
    c.lineTo(-0.16, 0.62);
    c.lineTo(0.36, -0.12);
    c.lineTo(0.02, -0.12);
    c.fill();
  },
  // The Root Seed of Thorn.
  seed(c) {
    c.strokeStyle = P.leaf;
    c.lineWidth = 0.16;
    c.beginPath();
    c.moveTo(0, -0.1);
    c.quadraticCurveTo(0.02, -0.6, 0.4, -0.84);
    c.stroke();
    c.strokeStyle = P.line;
    c.lineWidth = 0.1;
    c.fillStyle = P.seed;
    c.beginPath();
    c.ellipse(0, 0.3, 0.56, 0.6, 0, 0, TAU);
    c.fill();
    c.stroke();
    c.fillStyle = P.leaf;
    c.beginPath();
    c.ellipse(-0.3, -0.52, 0.34, 0.17, 0.5, 0, TAU);
    c.fill();
  },
  // The Crown Lens of Eclipse.
  lens(c) {
    c.fillStyle = P.brass;
    c.strokeStyle = P.line;
    c.beginPath();
    c.moveTo(-0.66, -0.3);
    c.lineTo(-0.66, -0.9);
    c.lineTo(-0.3, -0.6);
    c.lineTo(0, -0.96);
    c.lineTo(0.3, -0.6);
    c.lineTo(0.66, -0.9);
    c.lineTo(0.66, -0.3);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = P.glass;
    c.beginPath();
    c.arc(0, 0.24, 0.62, 0, TAU);
    c.fill();
    c.stroke();
  },
};
function heart(c, k) {
  c.beginPath();
  c.moveTo(0, 0.86 * k);
  c.bezierCurveTo(-1.5 * k, -0.2 * k, -0.76 * k, -1.24 * k, 0, -0.42 * k);
  c.bezierCurveTo(0.76 * k, -1.24 * k, 1.5 * k, -0.2 * k, 0, 0.86 * k);
}

export function relicGlyph(ctx, id, x, y, r) {
  if (!DRAW[id]) return false;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(r, r);
  ctx.lineWidth = 0.1;
  ctx.lineJoin = "round";
  DRAW[id](ctx);
  ctx.restore();
  return true;
}
