// "The smile in the glass", the intro film of LIGHTS OUT!: its clock, its words, and everything that is drawn on top of
// the built pictures (scripts/film/blender): captions, CRUNCH, the crack in your own screen, the title and the smile
// that opens under it. All times are seconds of the film; the pictures and the sound (score.js) use the same ones.
import { drawTitles } from "./titles.js";

export const LENGTH = 65.6;
export const FPS = 24;
export const T = Object.freeze({
  lamp: 1.45, wake: [2.15, 2.67, 3.19, 3.71, 4.23, 4.75], ride: 5.3, room: 7.5,
  wave: 9.9, silly: 12.3, grin: 13.95, yawn: 15.6, still: 17.4, sees: 19.75, lean: 20.6, tilt: 22.3, fist: 24.7,
  knocks: [25.9, 26.65, 27.4], palm: 28.9, cracks: [29.02, 29.52, 30.02], dies: 30.75, eyesShut: 31.12, grinOut: 31.5,
  crunch: 32.0, smile: 32.7, sleep: [35.2, 35.7, 36.15, 36.55, 36.95, 37.35], smileOut: 38.0,
  eyes: [38.55, 38.95, 39.3, 39.65, 40.0, 40.75], come: 40.2, turn: 41.05, says: 41.9, shard: 43.4, gather: 43.75, shots: 45.75, flash: 46.62,
  inside: 49.0, climb: 50.4, lampAgain: 52.9, seesYou: 53.8, turns: 54.2, comes: 54.8, yours: [56.2, 56.95, 57.7], breaks: 58.72,
  blue: 59.4, title: 60.5, opens: 61.5, asks: 62.3, off: 64.3, end: 64.95,
});

const clamp = (x) => Math.max(0, Math.min(1, x));
const ramp = (t, a, b) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
const show = (t, a, b, fade = 0.3) => ramp(t, a, a + fade) * (1 - ramp(t, b - fade, b));
const mix = (a, b, x) => a + (b - a) * x;

// [text, from, to]. Few words, and never what the picture already shows.
export const WORDS = Object.freeze([
  ["ONE LAMP LIT SIX WORLDS.", 2.6, 5.5],
  ["GULP KEPT IT SHINING.", 8.3, 11.4],
  ["ONE NIGHT, GULP STOPPED SMILING.", 16.6, 19.3],
  ["IT DIDN'T.", 20.2, 22.4],
  ["NOBODY SAW WHO DID IT.", 32.9, 35.1],
  ["EVERYBODY SAW A SMILE.", 35.7, 38.3],
  ["\u201CI ONLY WANTED TO HELP.\u201D", 41.8, 43.6],
  ["ONLY A DUEL CAN LIGHT IT.", 44.0, 46.3],
  ["THE GLASS REMEMBERS.", 46.9, 48.45],
  ["THAT NIGHT, GULP WAS STILL OUTSIDE.", 48.6, 50.95],
]);

function seeded(seed) { let k = seed; return () => { k = (k * 16807) % 2147483647; return k / 2147483647; }; }

// ---------- your screen breaks ----------
// Glass breaks from the place he knocks at: a few long crooked cracks that fork, and between them pieces that show the
// picture a little out of its place. Parts of 0..1 of the picture's height.
const HIT = { x: 0.118, y: 0.45 }; // where his knuckles meet the glass (blender/story.py, reach(1) in pose_memory)
const GLASS = (() => {
  const rnd = seeded(29), rays = 11, rings = [0, 0.07, 0.19, 0.46, 0.95, 2.2];
  const ways = Array.from({ length: rays }, (_, i) => (i + 0.62 * (rnd() - 0.5)) / rays * Math.PI * 2);
  // the joints: every ray bends on its way out, and no two pieces reach equally far
  const p = rings.map((r, k) => ways.map((a) => {
    const b = a + (k ? 0.26 * (rnd() - 0.5) : 0), rr = r * (k ? 0.62 + 0.76 * rnd() : 0);
    return [Math.cos(b) * rr, Math.sin(b) * rr];
  }));
  const cells = [], lines = [];
  for (let k = 0; k < rings.length - 1; k += 1) for (let i = 0; i < rays; i += 1) {
    const j = (i + 1) % rays, from = p[k][i], to = p[k + 1][i];
    cells.push({ far: rings[k], pts: [from, p[k][j], p[k + 1][j], to], dx: (rnd() - 0.5) * 0.026, dy: (rnd() - 0.5) * 0.026, turn: (rnd() - 0.5) * 0.04, lit: rnd() });
    lines.push({ far: rings[k], a: from, b: to, w: 1.25 - 0.17 * k });
    if (k && rnd() < (k === 1 ? 0.62 : 0.30)) lines.push({ far: rings[k], a: from, b: p[k][j], w: 0.6 }); // a piece that nearly falls out
    if (k > 0 && k < 4 && rnd() < 0.55) { // a fork
      const s = 0.35 + 0.4 * rnd(), q = [mix(to[0], p[k + 1][j][0], s), mix(to[1], p[k + 1][j][1], s)], u = 0.5 + 0.4 * rnd();
      lines.push({ far: rings[k], a: from, b: [mix(from[0], q[0], u), mix(from[1], q[1], u)], w: 0.55 });
    }
  }
  return { cells, lines };
})();

function crackScreen(ctx, picture, t, W, H) {
  const [one, two, three] = T.yours;
  // it reaches further with every knock; after the third it runs on by itself
  const reach = t < one ? 0 : t < two ? 0.10 * ramp(t, one, one + 0.05) : t < three ? mix(0.10, 0.20, ramp(t, two, two + 0.05))
    : t < three + 0.34 ? mix(0.20, 0.55, ramp(t, three, three + 0.06)) : mix(0.55, 2.0, ramp(t, three + 0.34, three + 0.46));
  if (reach <= 0) return;
  const X = HIT.x * W, Y = HIT.y * H, open = t > three ? 1 : 0.45;
  for (const c of GLASS.cells) {
    if (c.far >= reach) continue;
    const k = open * Math.min(1, (reach - c.far) * 8);
    ctx.save();
    ctx.beginPath();
    c.pts.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](X + x * H, Y + y * H));
    ctx.closePath();
    ctx.clip();
    ctx.translate(X + c.dx * k * H, Y + c.dy * k * H);
    ctx.rotate(c.turn * k);
    ctx.drawImage(picture, -X, -Y, W, H);
    ctx.fillStyle = c.lit > 0.5 ? `rgba(210,230,255,${0.10 * (c.lit - 0.5) * 2 * k})` : `rgba(0,0,10,${0.30 * (0.5 - c.lit) * 2 * k})`;
    ctx.fillRect(-W, -H, 3 * W, 3 * H);
    ctx.restore();
  }
  ctx.lineCap = "round";
  for (const [dx, colour, wide] of [[0.0024, "rgba(0,0,8,0.75)", 0.0066], [0, "rgba(232,244,255,0.94)", 0.0036]]) {
    ctx.strokeStyle = colour;
    for (const l of GLASS.lines) {
      if (l.far >= reach) continue;
      const k = Math.min(1, (reach - l.far) / 0.12);
      ctx.lineWidth = Math.max(0.8, wide * l.w * H);
      ctx.beginPath();
      ctx.moveTo(X + (l.a[0] + dx) * H, Y + (l.a[1] + dx) * H);
      ctx.lineTo(X + (mix(l.a[0], l.b[0], k) + dx) * H, Y + (mix(l.a[1], l.b[1], k) + dx) * H);
      ctx.stroke();
    }
  }
}

// ---------- the blue light and the smile it opens into ----------
function blueLight(ctx, x, y, r, a) {
  if (a <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 11);
  g.addColorStop(0, `rgba(120,200,255,${0.75 * a})`);
  g.addColorStop(0.12, `rgba(60,150,255,${0.34 * a})`);
  g.addColorStop(0.4, `rgba(40,110,240,${0.08 * a})`);
  g.addColorStop(1, "rgba(30,80,220,0)");
  ctx.fillStyle = g;
  ctx.fillRect(x - r * 11, y - r * 11, r * 22, r * 22);
  ctx.fillStyle = `rgba(215,240,255,${a})`;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// the reflection's own mouth (scripts/film/blender/kit.py, WIDE, seen in the glass): open 0 is a thin line
function smile(ctx, x, y, w, open, a) {
  if (a <= 0 || w <= 0) return;
  const n = 48, top = [], low = [];
  for (let i = 0; i <= n; i += 1) {
    const s = i / n, bow = 4 * s * (1 - s), base = mix(0.38, 0.27, s);
    const px = mix(-0.84, 0.76, s) / 1.6 * w;
    top.push([x + px, y - (base + mix(-0.44, -0.24, open) * bow) / 1.6 * w]);
    low.push([x + px, y - (base + mix(-0.47, -0.82, open) * bow ** mix(1, 0.72, open)) / 1.6 * w]);
  }
  const shape = () => { ctx.beginPath(); top.forEach(([p, q], i) => ctx[i ? "lineTo" : "moveTo"](p, q)); low.reverse().forEach(([p, q]) => ctx.lineTo(p, q)); low.reverse(); ctx.closePath(); };
  ctx.save();
  ctx.globalAlpha = a;
  for (const [blur, colour] of [[0.30, "rgba(40,120,255,0.55)"], [0.10, "rgba(90,175,255,0.75)"], [0, "rgb(222,241,255)"]]) {
    ctx.filter = blur ? `blur(${blur * w * 0.4}px)` : "none";
    ctx.fillStyle = colour;
    shape();
    ctx.fill();
  }
  if (open > 0.4) { // its one dark tooth
    const k = 0.24, bow = 4 * k * (1 - k), tx = x + mix(-0.84, 0.76, k) / 1.6 * w, ty = y - (mix(0.38, 0.27, k) - 0.24 * bow) / 1.6 * w, u = w / 1.6 * (open - 0.4) / 0.6;
    ctx.filter = "none";
    ctx.fillStyle = "rgb(4,5,12)";
    ctx.beginPath();
    ctx.moveTo(tx - 0.058 * u, ty - 0.034 * u);
    ctx.lineTo(tx + 0.058 * u, ty - 0.008 * u);
    ctx.lineTo(tx - 0.012 * u, ty + 0.16 * u);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function titleScene(ctx, words, t, W, H) {
  const x = W / 2, from = 0.115 * H, to = 0.655 * H;
  const go = ramp(t, T.blue + 0.35, T.title + 0.7), y = mix(from, to, go);
  const on = 1 - ramp(t, T.end - 0.05, T.end), open = ramp(t, T.opens + 0.25, T.opens + 1.15), wide = ramp(t, T.opens, T.opens + 0.6);
  blueLight(ctx, x, y, 0.0052 * H, ramp(t, T.blue, T.blue + 0.4) * (1 - ramp(t, T.opens + 0.05, T.opens + 0.45)));
  smile(ctx, x, to, 0.36 * H * (0.03 + 0.97 * wide), open, ramp(t, T.opens, T.opens + 0.15) * on);
  // the title comes on like a lamp: on, one short dip, on
  const lamp = ramp(t, T.title, T.title + 0.10) * (1 - 0.6 * ramp(t, T.title + 0.34, T.title + 0.40) * (1 - ramp(t, T.title + 0.62, T.title + 0.70))) * (1 - ramp(t, T.off, T.off + 0.06));
  words.push({ text: "LIGHTS OUT!", y: 0.36, size: 138, weight: 700, spacing: 0.1, alpha: lamp, glow: 1.4 });
  words.push({ text: "WHO IS SMILING BACK?", y: 0.90, size: 43, spacing: 0.13, alpha: ramp(t, T.asks, T.asks + 0.4) * (1 - ramp(t, T.off, T.off + 0.06)), glow: 0.6, colour: "214,234,255", glowColour: "70,150,255" });
}

let wordCanvas = null;
// Draws the finished picture of second t. picture: the built picture of that second, or null (black).
// without: leaves out the words (for people who judge the pictures alone).
export function drawFilm(ctx, picture, t, W, H, { without = false } = {}) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, H);
  const words = [];
  if (picture && t < T.breaks) {
    ctx.drawImage(picture, 0, 0, W, H);
    crackScreen(ctx, picture, t, W, H);
  }
  for (const [text, from, to] of WORDS) if (t > from && t < to) words.push({ text, y: 0.885, size: 43, spacing: 0.13, alpha: show(t, from, to), shade: 1, glow: 0.5 });
  const since = t - T.crunch;
  if (since >= 0 && since < 0.75) words.push({ text: "CRUNCH.", y: 0.5, size: 118 * (1 + 0.05 * Math.exp(-since * 9)), weight: 700, spacing: 0.1, alpha: 1 - ramp(t, T.crunch + 0.45, T.crunch + 0.72), glow: 1.2 });
  if (t >= T.blue) titleScene(ctx, words, t, W, H);
  if (without || !words.length) return;
  wordCanvas ??= document.createElement("canvas");
  if (wordCanvas.width !== W || wordCanvas.height !== H) { wordCanvas.width = W; wordCanvas.height = H; }
  drawTitles(wordCanvas.getContext("2d"), words, W, H);
  ctx.drawImage(wordCanvas, 0, 0);
}
