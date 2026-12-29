import { COLORS, TYPE } from "../theme/tokens.js";
import { FULL_LOOK } from "../story/glim.js";
import { glass, rect } from "./uiKit.js";

// Glim as drawn (chapters 1-2 look, story plan "How Glim grows"): a tiny flickering golden spark with two dot eyes. Plain
// 2D canvas, nothing to load. Moods (story/glim.js): happy, cheer (bounces, eyes as two arcs), sad (droops, eyes down),
// sleep (dim, eyes shut, a small z), dim (his glow drops for a moment), flat (no smile), hum (eyes shut, a note floats).
// `stage` 0-2 makes him a little steadier as the friendship grows; `look` is his row of the chapter (story/glim.js
// GLIM_LOOKS): first a spark without a face, then eyes, a smile, a heart. Without a face his moods show in how he moves
// and glows.

const TAU = Math.PI * 2;
export const GLIM_COLORS = Object.freeze({ core: "#fffbe8", gold: "#ffd76a", deep: "#ffb43a", edge: "rgba(255, 196, 70, 0)", eye: "#3a2a10", halo: "255, 215, 106", heart: "#e8671a" });
// What he is underneath: the cold blue of Hush. It shows for one second in chapter 6 and never before.
export const GLIM_BLUE = Object.freeze({ core: "#f2fbff", gold: "#7fd0ff", deep: "#3f8fe0", edge: "rgba(90, 170, 255, 0)", eye: "#0d2340", halo: "127, 208, 255", heart: "#dff4ff" });
// Chapter 9: all the light of the way has gone to him. Almost white.
export const GLIM_PALE = Object.freeze({ ...GLIM_COLORS, core: "#ffffff", gold: "#fff0c0", deep: "#ffd98a", halo: "255, 238, 190" });
export const GLIM_R = 9; // his body, in design px

// Where Glim floats at `t` ms: a slow bob and drift around (x, y), calmer when he sleeps.
export function glimFloat(x, y, t, mood = "happy") {
  const k = mood === "sleep" ? 0.35 : mood === "cheer" ? 1.6 : 1;
  return { x: x + Math.sin(t / 1300) * 4 * k, y: y + Math.sin(t / 520) * 3 * k - (mood === "cheer" ? Math.abs(Math.sin(t / 180)) * 6 : 0) };
}

// How wide his slow smile is at t ms, 0 to 1: his reflection has the same one, earlier.
const smile = (t) => Math.max(0, Math.sin(t / 1500)) ** 0.5;

export function drawGlim(ctx, x, y, { mood = "happy", t = 0, r = GLIM_R, stage = 1, look = FULL_LOOK, reduce = false, blue = 0 } = {}) {
  if (look.gone) return; // after the lamp door his place stays empty
  const C = blue > 0.5 ? GLIM_BLUE : look.pale ? GLIM_PALE : GLIM_COLORS;
  r *= look.size;
  const time = reduce ? 0 : t;
  const flicker = reduce ? 1 : 0.86 + 0.14 * Math.sin(time / 90) * Math.sin(time / 37 + 1) * (stage >= 2 ? 0.5 : 1);
  const dimmed = mood === "sleep" ? 0.45 : mood === "dim" ? 0.3 + 0.3 * Math.abs(Math.sin(time / 120)) : 1;
  const glow = flicker * dimmed;
  ctx.save();
  // the glow around him
  const halo = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 3.2);
  halo.addColorStop(0, `rgba(${C.halo}, ${Math.min(0.9, 0.55 * glow * (look.glow ?? 1))})`);
  halo.addColorStop(1, C.edge);
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, r * 3.2, 0, TAU);
  ctx.fill();
  // his shadow, where he has one: a dark round shape behind him, down to the right
  if (look.shadow) {
    ctx.globalAlpha = look.shadow * dimmed;
    ctx.fillStyle = C.eye;
    ctx.beginPath();
    // From chapter 7 on it moves by itself: it wanders off a little, late, and comes back.
    const own = look.alone ? Math.max(0, Math.sin(time / 1900)) ** 2 : 0;
    ctx.ellipse(x + r * (0.75 + own * 1.1), y + r * (0.7 - own * 0.9 * Math.sin(time / 700)), r * 1.05, r * 0.95, 0, 0, TAU);
    ctx.fill();
  }
  // From chapter 8 on a reflection under him, as on dark glass: it smiles a moment before he does, and in blue
  if (look.mirror) {
    const early = reduce ? 1 : smile(time + (look.sync ? 0 : 700)), ry = y + r * 3.1;
    ctx.globalAlpha = 0.34 * dimmed;
    ctx.fillStyle = C.gold;
    ctx.beginPath();
    ctx.ellipse(x, ry, r * 0.95, r * 0.6, 0, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 0.75 * early * dimmed;
    ctx.strokeStyle = look.sync ? C.gold : GLIM_BLUE.core;
    ctx.lineWidth = Math.max(1, r * 0.14);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(x, ry + r * 0.1, r * 0.42, Math.PI * 1.15, Math.PI * 1.85); // upside down, as a reflection is
    ctx.stroke();
  }
  // four soft rays, turning slowly: a spark, not a ball
  ctx.globalAlpha = 0.7 * glow;
  ctx.fillStyle = C.gold;
  const turn = time / 2400;
  for (let i = 0; i < 4; i += 1) {
    const a = turn + (i * TAU) / 4, len = r * (i % 2 ? 1.7 : 2.1);
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.lineTo(x + Math.cos(a + 0.5) * r * 0.6, y + Math.sin(a + 0.5) * r * 0.6);
    ctx.lineTo(x + Math.cos(a - 0.5) * r * 0.6, y + Math.sin(a - 0.5) * r * 0.6);
    ctx.closePath();
    ctx.fill();
  }
  // the body
  ctx.globalAlpha = Math.max(0.5, glow);
  const body = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, 1, x, y, r);
  body.addColorStop(0, C.core);
  body.addColorStop(0.6, C.gold);
  body.addColorStop(1, C.deep);
  ctx.fillStyle = body;
  const squash = mood === "sad" ? 0.9 : 1;
  ctx.beginPath();
  ctx.ellipse(x, y + (1 - squash) * r, r, r * squash, 0, 0, TAU);
  ctx.fill();
  // the heart: two soft beats, then a rest
  if (look.heart) {
    const at = (time % 1200) / 1200;
    const beat = reduce ? 0 : Math.max(0, Math.sin(at * TAU * 2)) * (at < 0.5 ? 1 : 0);
    const s = r * (0.3 + 0.08 * beat), hx = x, hy = y + r * 0.62;
    ctx.globalAlpha = Math.max(0.5, dimmed);
    ctx.fillStyle = C.heart;
    ctx.beginPath();
    ctx.moveTo(hx, hy + s);
    ctx.bezierCurveTo(hx - s * 1.9, hy - s * 0.3, hx - s * 0.9, hy - s * 1.5, hx, hy - s * 0.5);
    ctx.bezierCurveTo(hx + s * 0.9, hy - s * 1.5, hx + s * 1.9, hy - s * 0.3, hx, hy + s);
    ctx.fill();
  }
  // the face: two dot eyes, a small mouth
  ctx.globalAlpha = 1;
  ctx.fillStyle = C.eye;
  ctx.strokeStyle = C.eye;
  ctx.lineWidth = Math.max(1, r * 0.14);
  ctx.lineCap = "round";
  const ey = y - r * (look.heart ? 0.26 : 0.12) + (mood === "sad" ? r * 0.12 : 0), ex = r * 0.34;
  const blink = !reduce && mood !== "sleep" && Math.sin(time / 1700) > 0.985;
  for (const s of look.eyes ? [-1, 1] : []) {
    ctx.beginPath();
    if (mood === "sleep" || mood === "hum" || blink) { ctx.moveTo(x + s * ex - r * 0.14, ey); ctx.lineTo(x + s * ex + r * 0.14, ey); ctx.stroke(); }
    else if (mood === "cheer") { ctx.arc(x + s * ex, ey + r * 0.06, r * 0.14, Math.PI, TAU); ctx.stroke(); }
    else { ctx.arc(x + s * ex, ey, r * 0.13, 0, TAU); ctx.fill(); }
  }
  ctx.beginPath();
  const my = y + r * (look.heart ? 0.14 : 0.3);
  if (!look.smile);
  else if (mood === "sad") ctx.arc(x, my + r * 0.18, r * 0.18, Math.PI * 1.15, Math.PI * 1.85);
  else if (mood === "flat" || mood === "dim") { ctx.moveTo(x - r * 0.14, my); ctx.lineTo(x + r * 0.14, my); }
  else if (mood === "hum") ctx.arc(x, my, r * 0.08, 0, TAU);
  else if (mood !== "sleep") ctx.arc(x, my - r * 0.08, r * (mood === "cheer" ? 0.24 : 0.17 + (look.mirror && !reduce ? 0.09 * smile(time) : 0)), Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  // a small z when he sleeps, a note when he hums
  if (mood === "sleep" || mood === "hum") {
    const k = reduce ? 0.5 : (time / 1800) % 1;
    ctx.globalAlpha = 1 - k;
    ctx.fillStyle = C.gold;
    ctx.font = `700 ${Math.round(r * 1.1)}px ${"Inter, Arial, sans-serif"}`;
    ctx.fillText(mood === "sleep" ? "z" : "\u266A", x + r * 1.1 + k * r, y - r * 1.1 - k * r * 1.6);
  }
  ctx.restore();
}

// A small glass bubble beside Glim with one line, in design px: from (x, y) it grows `side` (1 right, -1 left). The scene's
// kitLabel draws the words (it keeps the text floor). Returns the bubble's rect.
export function drawGlimSays(scene, ctx, x, y, text, { side = 1, width = 210, alpha = 1 } = {}) {
  if (!text || alpha <= 0) return null;
  const h = 34;
  const r = rect(side > 0 ? x : x - width, y - h / 2, width, h);
  ctx.save();
  ctx.globalAlpha *= alpha;
  glass(ctx, r, { radius: h / 2 });
  scene.kitLabel(ctx, text, r.x + 14, y, { size: TYPE.t2, role: "body", color: COLORS.text, owner: r, fit: width - 28 });
  ctx.restore();
  return r;
}
