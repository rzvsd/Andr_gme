// The main key: the one filled mint control of a page. PLAY on Home, NEXT LEVEL, SHARE and the safe answer of a dialog
// are the same key: a deep base that stands still with its light under it, and a face, lit from above, that sinks into
// it under a finger. From HIT.hero up it is as big as PLAY on Home; a lower one is that key made smaller, so its
// corner, its base and its light go down with its height. No control, no word and no clock here: the kit
// (ScreenBase.primary) and Home bring them.
import { COLORS, EASE, HIT, LOBBY } from "../theme/tokens.js";
import { put, sprite, vertical } from "./sprites.js";

const EDGE = 1.5; // the lit line round the upper half of the face
const GLOSS = Object.freeze({ inset: 4, high: 0.44, round: 0.7 }); // the light on the face: from its edge, of its height, its lower corners
const BAND = Object.freeze({ width: 34, lean: 36, run: 70 }); // the shine: how wide, how far it leans, how far outside it starts

const share = (h) => Math.min(1, h / HIT.hero);
export const keyRadius = (h) => LOBBY.radius.key * share(h);
export const keyFoot = (h) => Math.round(LOBBY.keyBase * share(h)); // how much of the base shows under the face

function base(cache, px, w, h) {
  const glow = LOBBY.glow * share(h);
  return sprite(cache, `key:base:${w}x${h}`, px, w, h, glow * 1.6, (c) => {
    c.save();
    c.shadowColor = COLORS.accentGlow;
    c.shadowBlur = glow * px;
    c.shadowOffsetY = LOBBY.soft.drop * share(h) * px;
    c.beginPath();
    c.roundRect(0, 0, w, h, keyRadius(h));
    c.fillStyle = COLORS.accentDeep;
    c.fill();
    c.restore();
    c.beginPath();
    c.roundRect(0, 0, w, h, keyRadius(h));
    c.fillStyle = vertical(c, h - keyFoot(h) * 2.5, h, [COLORS.accentDeep, LOBBY.keyFoot]);
    c.fill();
  });
}

// Light from above, a gloss on the upper half, and it turns away at its lower edge.
function face(cache, px, w, h) {
  const r = keyRadius(h);
  const fh = h - keyFoot(h);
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
    const inset = GLOSS.inset * share(h);
    c.beginPath();
    c.roundRect(inset, inset, w - inset * 2, fh * GLOSS.high, [r - inset, r - inset, r * GLOSS.round, r * GLOSS.round]);
    c.fillStyle = vertical(c, inset, inset + fh * GLOSS.high, [LOBBY.gloss, LOBBY.glossOff]);
    c.fill();
    c.beginPath();
    c.roundRect(EDGE / 2, EDGE / 2, w - EDGE, fh - EDGE, r - EDGE / 2);
    c.lineWidth = EDGE;
    c.strokeStyle = vertical(c, 0, fh * 0.5, [LOBBY.rim, LOBBY.rimOff]);
    c.stroke();
  });
}

// One band of light crosses the face. t: 0..1. A moving part: drawn live while it runs.
function band(ctx, r, fh, t) {
  const x = r.x - BAND.run + (r.width + BAND.run * 2) * EASE.inOutCubic(t);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.width, fh, keyRadius(r.height));
  ctx.clip();
  ctx.globalAlpha *= LOBBY.shine;
  ctx.fillStyle = COLORS.impact;
  ctx.beginPath();
  ctx.moveTo(x, r.y);
  ctx.lineTo(x + BAND.width, r.y);
  ctx.lineTo(x + BAND.width - BAND.lean, r.y + fh);
  ctx.lineTo(x - BAND.lean, r.y + fh);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Draws the key in the rect r. sink: how far its face has gone down, design px (under 0 while it springs back).
// shine: 0..1 through one band of light. It returns the rect of the face at rest: what lies on it (the veil, the words)
// is drawn there, moved down by `sink`.
export function drawKey(ctx, cache, px, r, { sink = 0, shine = 0 } = {}) {
  const fh = r.height - keyFoot(r.height);
  ctx.save();
  if (sink > 0) { // the base gives way at its top and keeps its foot, so it never shows over the face
    ctx.translate(0, r.y + r.height);
    ctx.scale(1, 1 - sink / r.height);
    ctx.translate(0, -r.y - r.height);
  }
  put(ctx, base(cache, px, r.width, r.height), r.x, r.y);
  ctx.restore();
  ctx.save();
  ctx.translate(0, sink);
  put(ctx, face(cache, px, r.width, r.height), r.x, r.y);
  if (shine > 0 && shine < 1) band(ctx, r, fh, shine);
  ctx.restore();
  return { x: r.x, y: r.y, width: r.width, height: fh };
}
