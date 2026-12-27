// The six ranks of the robot of the free duel as six painted heads on one line, ROOKIE to LEGEND: the one it plays at now
// has a mint ring, the best one the player reached has a star, and a rank not reached yet stands in the dark. Shown on
// the free duel page and on RECORDS of the Star Book. Drawing only: the ranks come from the save.
// LIGHTS OUT! has no robots: there each rank is a face in the dark, odd eyes and a grin that grows with the rank.
import { COLORS, LOBBY, ROBOTS, TROPHY, TYPE } from "../theme/tokens.js";
import { BOT_RANKS } from "../config/progress.js";
import { LIGHTS_OUT } from "../config/edition.js";
import { put, sprite } from "./sprites.js";
import { star } from "./uiKit.js";

const TAU = Math.PI * 2;
const PAD = 2;
const RING = 4; // from a head to its ring

const oval = (c, x, y, rx, ry, color) => {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fillStyle = color;
  c.fill();
};
const shape = (c, points, color) => {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = color;
  c.fill();
};

// Lays one colour over what is painted so far: the shape of a thing that still waits.
export function darken(c, w, h, color = TROPHY.wait) {
  c.globalCompositeOperation = "source-atop";
  c.fillStyle = color;
  c.fillRect(-w, -h, w * 3, h * 3);
  c.globalCompositeOperation = "source-over";
}

// One head round 0,0 in a circle of radius 10. Each rank has its own top and its own eyes.
function head(c, rank, look) {
  if (rank === 5) shape(c, [[-7, -5], [-8, -12], [-3.6, -8.6], [0, -13], [3.6, -8.6], [8, -12], [7, -5]], TROPHY.gold);
  else if (rank === 4) for (const s of [-1, 1]) shape(c, [[s * 3, -6], [s * 9, -12.5], [s * 8.6, -3]], look.deep);
  else if (rank === 3) shape(c, [[-2.4, -6], [0, -13], [2.4, -6]], look.deep);
  else {
    c.fillStyle = look.deep;
    for (const x of rank === 1 ? [-4.5, 4.5] : [0]) {
      c.fillRect(x - 0.8, -11, 1.6, 5);
      oval(c, x, -11.4, 1.9, 1.9, look.eye);
    }
  }
  for (const s of [-1, 1]) oval(c, s * 9.2, 0.6, 1.9, 3, look.deep); // the ears
  c.beginPath();
  c.roundRect(-9, -7, 18, 15.4, LOBBY.radius.bar * 3);
  c.fillStyle = look.deep;
  c.fill();
  c.beginPath();
  c.roundRect(-9, -7, 18, 13.8, LOBBY.radius.bar * 3);
  c.fillStyle = look.body;
  c.fill();
  oval(c, -3.4, -4.7, 3.6, 1.1, LOBBY.gloss);
  c.beginPath(); // the dark glass of the face
  c.roundRect(-6.8, -3.4, 13.6, 7.2, LOBBY.radius.bar * 1.8);
  c.fillStyle = LOBBY.paint.ink;
  c.fill();
  for (const s of [-1, 1]) {
    if (rank < 2) oval(c, s * 3, 0, 1.7, rank ? 1.7 : 2.1, look.eye);
    else if (rank === 2) oval(c, s * 3, 0.2, 2.3, 1.3, look.eye);
    else shape(c, [[s * 1.1, 0.9], [s * 5.2, -1.9], [s * 4.8, 1.7]], look.eye); // a frown
  }
}

// The face in the dark of a rank, round 0,0 as head(): a dark ball in the light of its rank.
function darkFace(c, rank, look) {
  if (rank === 5) shape(c, [[-7, -5], [-8, -12], [-3.6, -8.6], [0, -13], [3.6, -8.6], [8, -12], [7, -5]], TROPHY.gold);
  else for (let i = 0; i <= rank; i += 1) { // a tuft of hair more each rank
    const x = (i - rank / 2) * 3.6;
    shape(c, [[x - 2, -6.5], [x * 1.25 + 1.4, -12.5 + Math.abs(x) * 0.35], [x + 2, -6.5]], look.deep);
  }
  oval(c, 0, 0, 9.4, 9.2, look.body);
  oval(c, 0, 0.2, 8.3, 8.1, LOBBY.paint.ink);
  for (const [x, r] of [[-3.4, 2], [3, 2.9]]) { // one eye is always bigger
    oval(c, x, -2, r, rank < 3 ? r : r * 0.8, look.eye);
    oval(c, x + 0.5, -1.7, r * 0.42, r * 0.42, LOBBY.paint.ink);
  }
  const [w, deep] = [3.4 + rank * 0.45, 3.4 + rank * 0.55];
  c.beginPath();
  c.moveTo(-w, 2.2);
  c.quadraticCurveTo(0, 2.2 + deep * 1.6, w, 1.8);
  c.quadraticCurveTo(0, 2.2 + deep * 0.5, -w, 2.2);
  c.closePath();
  c.fillStyle = look.eye;
  c.fill();
}

// The head of a robot. wait: the colour that lies over one the player has not reached yet, null for none.
const HEAD_AT = 0.58; // its middle, of the height of its picture
export function robotHead(cache, px, rank, r, wait = null) {
  const k = r / 10;
  const w = 24 * k;
  const h = 26 * k;
  return sprite(cache, `robot:${rank}:${r}:${wait}`, px, w, h, PAD, (c) => {
    c.save();
    c.translate(w / 2, h * HEAD_AT);
    c.scale(k, k);
    (LIGHTS_OUT ? darkFace : head)(c, rank, ROBOTS[rank]);
    c.restore();
    if (wait) darken(c, w, h, wait);
  });
}
// Draws it with the middle of the head at x, y.
export function drawRobot(ctx, image, x, y) {
  if (image) put(ctx, image, x - image.w / 2, y - image.h * HEAD_AT);
}

// The line in the rect r. now, best: indexes into BOT_RANKS. y: the middle of the heads. size: their radius. names: also
// the name of each rank, with NOW and BEST under them. pop: (i) => 0..1, how far head i has come in. press(i, paint)
// draws robot i with its name, for a page where a robot answers a tap.
const NAME = Object.freeze({ y: 15, tagY: 29 }); // from the foot of a head, inside a panel that ends 14 px lower
export const rankCell = (r, i) => ({ x: r.x + (r.width / BOT_RANKS.length) * i, width: r.width / BOT_RANKS.length });
export function rankLine(kit, ctx, r, { cache, px, now, best, y, size, names = false, pop = () => 1, press = (_i, paint) => paint() }) {
  const at = (i) => rankCell(r, i).x + rankCell(r, i).width / 2;
  const track = (from, to, color) => {
    ctx.beginPath();
    ctx.roundRect(at(from), y - LOBBY.radius.bar / 2, at(to) - at(from), LOBBY.radius.bar, LOBBY.radius.bar / 2);
    ctx.fillStyle = color;
    ctx.fill();
  };
  track(0, BOT_RANKS.length - 1, LOBBY.track);
  if (best > 0) track(0, best, TROPHY.goldDeep);
  BOT_RANKS.forEach((name, i) => press(i, () => {
    const k = pop(i);
    const image = robotHead(cache, px, i, size, i <= best ? null : TROPHY.wait);
    ctx.save();
    ctx.translate(at(i), y);
    ctx.scale(k, k);
    if (i === now) {
      ctx.beginPath();
      ctx.arc(0, 0, size + RING, 0, TAU);
      ctx.fillStyle = COLORS.dialog;
      ctx.fill();
      ctx.strokeStyle = COLORS.accent;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    drawRobot(ctx, image, 0, 0);
    if (i === best) { // on the dark, so it reads beside the crown too
      star(ctx, size, -size * 0.95, size * 0.72, COLORS.dialog);
      star(ctx, size, -size * 0.95, size * 0.46, TROPHY.gold);
    }
    ctx.restore();
    if (!names) return;
    kit.kitLabel(ctx, name, at(i), y + size + NAME.y, { size: TYPE.t2, color: i === now ? COLORS.text : COLORS.mutedOn, align: "center", owner: r });
    const tag = i === now ? "NOW" : i === best ? "BEST" : "";
    kit.kitLabel(ctx, tag, at(i), y + size + NAME.tagY, { color: i === now ? COLORS.accent : TROPHY.gold, align: "center", owner: r });
  }));
}
