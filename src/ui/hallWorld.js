// The hero hall (harness/design/hero-hall.md): a long steel hall with a row of glass pods. paintHall() is the part that
// stands still: the walls, the lamps and the shining floor, painted once per screen size (ScreenBase.beginPlace).
// drawPod() and drawGlass() draw one pod, live. Coordinates are design px. The colours live here: they are paint, no UI part.
import { LIGHTS_OUT } from "../config/edition.js";
import { EASE, GRID, withAlpha } from "../theme/tokens.js";
import { vertical } from "./sprites.js";

const STEEL = Object.freeze({
  sky: ["#0a1220", "#16253a", "#2a4160"], panel: "#1f3149", edge: "#7fa2cc", dark: "#0a111c", lamp: "#e9f6ff", glow: "#7cc4ff",
  floor: ["#2c4566", "#142236", "#080d16"], metal: ["#d9e6f6", "#8aa0bd", "#465a76", "#24344b"], shade: "#101a29",
});
// The light in the pod of each hero.
export const POD_COLORS = Object.freeze({
  dot: "#2f6bff", clunk: "#7fae12", zip: "#12a8d6", hoop: "#e0479b", nap: "#8a6bd1", nova: "#f0a800", ray: "#ff6a1f", gulp: "#6a2fe0",
  ...(LIGHTS_OUT ? { bite: "#a85a24", mochi: "#d8456a", hush: "#3a4fd0" } : {}), // the heroes that are new in LIGHTS OUT!
});
// The light in the pod of each champion (T-396): deeper, hotter lights than the family's, so their wing looks stronger.
// Apart from POD_COLORS, which holds the eight heroes only (tests/result.test.js).
export const CHAMPION_POD_COLORS = Object.freeze({
  krag: "#e0441a", bolt: "#d8a800", eclipse: "#c2361f", crater: "#2a86b8", frost: "#4aa8e0", viper: "#5ea80c", maw: "#c0249e", zorg: "#36a83a",
});
export const podColor = (id) => POD_COLORS[id] ?? CHAMPION_POD_COLORS[String(id ?? "").split("-")[0]] ?? POD_COLORS.dot;
// The champions' wing of the hall (T-396): the same steel hall, lit by ember and danger red in place of cold blue.
const EMBER = Object.freeze({
  ...STEEL, sky: ["#12080a", "#2a1014", "#4a1c1c"], panel: "#3a1a1c", edge: "#cc8a72", dark: "#0e0607", lamp: "#ffeede", glow: "#ff5a2a",
  floor: ["#4a2420", "#241012", "#0c0607"], rib: ["#4a2224", "#3a1a1e"],
});
const FLOOR_Y = 262;
const FAR = Object.freeze({ x: 445, y: 176 }); // where all lines of the hall meet

function radial(ctx, x, y, r, stops) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  stops.forEach((c, i) => g?.addColorStop(i / (stops.length - 1), c));
  return g;
}

function poly(ctx, points, fill) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

// A point on the way from (x, y) to the far end: 0 is here, 1 is the far end.
const deep = (x, y, t) => [x + (FAR.x - x) * t, y + (FAR.y - y) * t];

export const paintHall = (ctx, v) => paintSteel(ctx, v, STEEL);
export const paintVault = (ctx, v) => paintSteel(ctx, v, EMBER);

function paintSteel(ctx, v, pal) {
  ctx.fillStyle = vertical(ctx, v.top, FLOOR_Y, pal.sky);
  ctx.fillRect(v.left, v.top, v.width, FLOOR_Y - v.top);
  const [L, R, T] = [Math.min(-60, v.left), Math.max(951, v.right), Math.min(-70, v.top)];
  // The far gate and its light
  ctx.fillStyle = radial(ctx, FAR.x, FAR.y, 330, [withAlpha(pal.glow, 0.62), withAlpha(pal.glow, 0.16), withAlpha(pal.glow, 0)]);
  ctx.fillRect(v.left, v.top, v.width, FLOOR_Y - v.top);
  // Ribs of the hall, the near ones last
  const DEPTH = [0.86, 0.76, 0.63, 0.46, 0.24];
  DEPTH.forEach((t, i) => {
    const [x0, y0] = deep(L, T, t);
    const [x1] = deep(R, T, t);
    const y1 = FAR.y + (FLOOR_Y + 150 - FAR.y) * (1 - t);
    const w = 5 + i * 7;
    const cut = (x1 - x0) * 0.1;
    const frame = (inset) => [[x0 + inset, y1], [x0 + inset, y0 + cut + inset * 0.4], [x0 + cut + inset * 0.4, y0 + inset], [x1 - cut - inset * 0.4, y0 + inset], [x1 - inset, y0 + cut + inset * 0.4], [x1 - inset, y1]];
    const [outer, inner] = [frame(0), frame(w)];
    poly(ctx, [...outer, ...inner.reverse()], withAlpha(pal.rib?.[i % 2] ?? (i % 2 ? "#33506f" : "#294360"), 0.95));
    ctx.beginPath();
    frame(w).forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.strokeStyle = withAlpha(pal.lamp, 0.34 + i * 0.1);
    ctx.lineWidth = 1 + i * 0.45;
    ctx.stroke();
  });
  // Soft light from lamps under the roof
  for (const x of [FAR.x - 250, FAR.x + 250]) {
    ctx.fillStyle = radial(ctx, x, 8, 230, [withAlpha(pal.lamp, 0.4), withAlpha(pal.glow, 0.12), withAlpha(pal.glow, 0)]);
    ctx.fillRect(x - 230, v.top, 460, 240);
  }
  // Dark under the top bar: the ribs stay quiet behind its words
  ctx.fillStyle = vertical(ctx, v.top, GRID.top, [0.88, 0.86, 0.84, 0.74, 0].map((a) => withAlpha(pal.dark, a)));
  ctx.fillRect(v.left, v.top, v.width, GRID.top - v.top);
  // The floor shines: long lines to the far end and the light of the gate in it
  ctx.fillStyle = vertical(ctx, FLOOR_Y, v.bottom, pal.floor);
  ctx.fillRect(v.left, FLOOR_Y, v.width, v.bottom - FLOOR_Y);
  ctx.save();
  ctx.beginPath();
  ctx.rect(v.left, FLOOR_Y, v.width, v.bottom - FLOOR_Y);
  ctx.clip();
  for (let i = -9; i <= 9; i += 1) {
    ctx.beginPath();
    ctx.moveTo(FAR.x + i * 46, FLOOR_Y);
    ctx.lineTo(FAR.x + i * 46 * ((v.bottom - FAR.y) / (FLOOR_Y - FAR.y)), v.bottom);
    ctx.strokeStyle = withAlpha(pal.edge, 0.16);
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  for (const y of [272, 290, 318, 360, 420]) {
    ctx.fillStyle = withAlpha(pal.edge, 0.12);
    ctx.fillRect(v.left, y, v.width, 1.2);
  }
  ctx.translate(FAR.x, FLOOR_Y);
  ctx.scale(1, 0.3);
  ctx.fillStyle = radial(ctx, 0, 0, 420, [withAlpha(pal.lamp, 0.42), withAlpha(pal.glow, 0.14), withAlpha(pal.glow, 0)]);
  ctx.fillRect(-450, 0, 900, 520);
  ctx.restore();
  ctx.fillStyle = withAlpha(pal.lamp, 0.5);
  ctx.fillRect(v.left, FLOOR_Y - 1, v.width, 1.5);
}

// The glass tube of a pod inside its box: under the cap, over the base.
export const tubeOf = (r, { cap, base }) => ({ x: r.x + 5, y: r.y + cap, width: r.width - 10, height: r.height - cap - base });

function tubePath(ctx, t) {
  const top = Math.min(t.width / 2, t.height * 0.34);
  ctx.beginPath();
  ctx.roundRect(t.x, t.y, t.width, t.height, [top, top, 4, 4]);
}

// The tube as a clip for what happens inside a pod.
export function insidePod(ctx, r, parts, paint) {
  ctx.save();
  tubePath(ctx, tubeOf(r, parts));
  ctx.clip();
  paint();
  ctx.restore();
}

// Light or dark along the width of the tube, strongest at both edges: it is round. at: how far it reaches in, of the width.
function rounded(ctx, t, color, alpha, at) {
  const g = ctx.createLinearGradient(t.x, 0, t.x + t.width, 0);
  for (const [k, a] of [[0, alpha], [at, 0], [1 - at, 0], [1, alpha]]) g?.addColorStop(k, withAlpha(color, a));
  ctx.fillStyle = g;
  ctx.fillRect(t.x, t.y, t.width, t.height);
}

// Behind the hero: the light on the floor, the lit tube, the floor of the pod with its ring of light. light: 0..1; beam: the
// light from the roof on the pod in front, 0..1; it comes out under the top bar. night: the pod of a hero that is not open
// yet is dark, with one lamp in its colour behind the hero.
export function drawPod(ctx, r, parts, { color, light, beam = 0, night = false }) {
  const t = tubeOf(r, parts);
  const cx = r.x + r.width / 2;
  const foot = r.y + r.height;
  if (beam > 0.02) {
    const top = GRID.bandBottom;
    poly(ctx, [[cx - r.width * 0.36, top], [cx + r.width * 0.36, top], [cx + r.width * 0.78, foot], [cx - r.width * 0.78, foot]], vertical(ctx, top, foot, [withAlpha(STEEL.lamp, 0), withAlpha(STEEL.lamp, 0.22 * beam), withAlpha(color, 0.2 * beam), withAlpha(color, 0.1 * beam), withAlpha(color, 0)]));
  }
  ctx.save();
  ctx.translate(cx, foot);
  ctx.scale(1, 0.2);
  ctx.fillStyle = radial(ctx, 0, 0, r.width * 0.95, [withAlpha(color, 0.75 * light + 0.12), withAlpha(color, 0)]);
  ctx.fillRect(-r.width, -r.width, r.width * 2, r.width * 2);
  ctx.restore();

  tubePath(ctx, t);
  ctx.fillStyle = STEEL.dark;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.globalAlpha = night ? 0.3 + 0.4 * light : 0.28 + 0.72 * light;
  ctx.fillStyle = vertical(ctx, t.y, t.y + t.height, [withAlpha(color, 0.55), withAlpha(color, 0.9), color]);
  ctx.fillRect(t.x, t.y, t.width, t.height);
  ctx.fillStyle = radial(ctx, cx, t.y + 2, t.height * 0.95, [withAlpha(STEEL.lamp, 0.85), withAlpha(STEEL.lamp, 0.2), withAlpha(STEEL.lamp, 0)]);
  if (!night) ctx.fillRect(t.x, t.y, t.width, t.height);
  ctx.globalAlpha = 1;
  if (night) {
    ctx.fillStyle = radial(ctx, cx, t.y + t.height * 0.62, t.height * 0.55, [color, withAlpha(color, 0.6), withAlpha(color, 0)]);
    ctx.fillRect(t.x, t.y, t.width, t.height);
  }
  rounded(ctx, t, STEEL.dark, night ? 0.5 : 0.2, 0.34);
  // the round floor of the pod
  ctx.beginPath();
  ctx.ellipse(cx, t.y + t.height, t.width * 0.62, t.width * 0.13, 0, 0, Math.PI * 2);
  ctx.fillStyle = withAlpha(STEEL.dark, 0.45);
  ctx.fill();
  ctx.strokeStyle = withAlpha(STEEL.lamp, 0.25 + 0.5 * light);
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

// A pod wakes when it has come to the front: a ring of light goes up through it, from its floor to the lamp under the cap.
// k: 0..1. Drawn inside the tube (insidePod), behind the hero.
export function drawWake(ctx, r, parts, color, k) {
  if (!(k > 0 && k < 1)) return;
  const t = tubeOf(r, parts);
  const cx = r.x + r.width / 2;
  const y = t.y + t.height * (1 - EASE.inOutCubic(k));
  const tail = t.height * 0.4;
  ctx.save();
  ctx.globalAlpha *= Math.sin(Math.PI * Math.min(1, k * 1.15 + 0.08));
  ctx.fillStyle = vertical(ctx, y, y + tail, [withAlpha(STEEL.lamp, 0.55), withAlpha(color, 0.35), withAlpha(color, 0)]);
  ctx.fillRect(t.x, y, t.width, tail);
  ctx.beginPath();
  ctx.ellipse(cx, y, t.width * 0.5, t.width * 0.1, 0, 0, Math.PI * 2);
  ctx.fillStyle = withAlpha(STEEL.lamp, 0.3);
  ctx.fill();
  ctx.strokeStyle = STEEL.lamp;
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();
}

// In front of the hero: the glass (shut: 1, slid away: 0), the metal around it, and the base that carries the name.
export function drawGlass(ctx, r, parts, { color, light, shut, chosen = null }) {
  const t = tubeOf(r, parts);
  const cx = r.x + r.width / 2;
  ctx.save();
  tubePath(ctx, t);
  ctx.clip();
  if (shut > 0.01) {
    // Two doors that slide to the sides
    const half = (t.width / 2) * shut;
    for (const side of [-1, 1]) {
      const x = side < 0 ? t.x : t.x + t.width - half;
      ctx.fillStyle = withAlpha(STEEL.lamp, 0.1);
      ctx.fillRect(x, t.y, half, t.height);
    }
    ctx.globalAlpha = shut;
    const s = t.width;
    poly(ctx, [[t.x + s * 0.1, t.y + t.height], [t.x + s * 0.42, t.y], [t.x + s * 0.62, t.y], [t.x + s * 0.3, t.y + t.height]], withAlpha(STEEL.lamp, 0.13));
    poly(ctx, [[t.x + s * 0.38, t.y + t.height], [t.x + s * 0.7, t.y], [t.x + s * 0.76, t.y], [t.x + s * 0.44, t.y + t.height]], withAlpha(STEEL.lamp, 0.13));
    ctx.fillStyle = withAlpha(STEEL.lamp, 0.35);
    ctx.fillRect(cx - 0.6, t.y, 1.2, t.height);
    ctx.globalAlpha = 1;
  }
  rounded(ctx, t, STEEL.lamp, 0.3, 0.12);
  ctx.restore();
  // The light of the hall on its left shoulder
  const bend = Math.min(t.width / 2, t.height * 0.34);
  ctx.beginPath();
  ctx.arc(t.x + bend, t.y + bend, bend - t.width * 0.075, Math.PI * 1.08, Math.PI * 1.36);
  ctx.strokeStyle = withAlpha(STEEL.lamp, 0.28 + 0.4 * light);
  ctx.lineWidth = t.width * 0.035;
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.lineCap = "butt";
  tubePath(ctx, t);
  ctx.strokeStyle = withAlpha(STEEL.metal[0], 0.55 + 0.35 * light);
  ctx.lineWidth = 2;
  ctx.stroke();

  // cap
  const w = r.width * 0.44;
  ctx.fillStyle = vertical(ctx, r.y - 3, t.y + 4, STEEL.metal);
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, r.y - 1, w, parts.cap + 3, [6, 6, 3, 3]);
  ctx.fill();
  ctx.fillStyle = withAlpha(STEEL.lamp, 0.35 + 0.65 * light);
  ctx.fillRect(cx - w * 0.32, t.y - 1, w * 0.64, 2.4);

  // base
  const y = t.y + t.height;
  const h = parts.base;
  ctx.beginPath();
  ctx.roundRect(r.x, y, r.width, h, [5, 5, 9, 9]);
  ctx.fillStyle = vertical(ctx, y, y + h, ["#3b4f6b", "#22324a", "#142033"]);
  ctx.fill();
  ctx.strokeStyle = chosen ?? withAlpha(STEEL.metal[0], 0.3);
  ctx.lineWidth = chosen ? 2 : 1;
  ctx.stroke();
  ctx.fillStyle = light > 0.5 ? color : withAlpha(color, 0.5);
  ctx.fillRect(r.x + 6, y + 1.5, r.width - 12, 2);
}
