// A small show of a superpower behind a hero, for the hall and the workshop: what POWER does in a match, as a loop.
// (x, y): the middle of the hero; s: px from there to its edge; ms: the clock. With REDUCE FLASHING one still moment.
// top: nothing may stand above this y (the top bar): a star that flies there is gone before it.
import { EASE, withAlpha } from "../theme/tokens.js";

const TURN = Math.PI * 2;
const LOOP_MS = 3200;
const TOP_FADE = 26; // px on which a star fades under `top`
const WHITE = "#ffffff";

function star(ctx, x, y, r, turn) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const a = turn - Math.PI / 2 + (i * Math.PI) / 5;
    const d = i % 2 ? r * 0.46 : r;
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.fill();
}

function ring(ctx, x, y, rx, ry, width, color) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TURN);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

const rise = (t, from, to) => Math.min(1, Math.max(0, (t - from) / (to - from)));
const hill = (t, a, b) => Math.min(rise(t, a, a + 0.12), 1 - rise(t, b - 0.14, b)); // comes, stays, goes

const SHOWS = {
  dot(ctx, x, y, s, t, c) {
    const on = hill(t, 0.05, 0.9);
    const r = s * (0.6 + 0.62 * EASE.outQuart(on));
    ctx.globalAlpha *= on;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TURN);
    ctx.fillStyle = withAlpha(c, 0.28);
    ctx.fill();
    ring(ctx, x, y, r, r, 3, withAlpha(WHITE, 0.85));
    ctx.beginPath();
    ctx.arc(x, y, r * 0.82, 3.5, 4.4);
    ctx.stroke();
    for (const [a, at] of [[2.7, 0.25], [0.35, 0.42], [3.6, 0.6]]) { // shots break on it
      const k = rise(t, at, at + 0.12);
      if (k <= 0 || k >= 1) continue;
      ring(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r, 4 + 12 * k, 4 + 12 * k, 2.4 * (1 - k), WHITE);
    }
  },
  clunk(ctx, x, y, s, t, c) {
    for (const at of [0.12, 0.24]) {
      const k = rise(t, at, at + 0.5);
      if (k <= 0 || k >= 1) continue;
      const r = s * (0.5 + 1.1 * EASE.outQuad(k));
      ring(ctx, x, y + s * 0.92, r, r * 0.24, 7 * (1 - k), withAlpha(at > 0.2 ? c : WHITE, 1 - k));
    }
    const k = rise(t, 0.12, 0.6);
    if (k > 0 && k < 1) {
      ctx.fillStyle = withAlpha(WHITE, 0.8 * (1 - k));
      for (let i = 0; i < 9; i += 1) {
        const a = Math.PI + (i * Math.PI) / 8;
        const d = s * (0.7 + 0.8 * EASE.outQuad(k));
        ctx.fillRect(x + Math.cos(a) * d - 2.5, y + s * 0.9 + Math.sin(a) * d * 0.7 + 30 * k * k - 2.5, 5, 5);
      }
    }
  },
  zip(ctx, x, y, s, t, c) {
    ctx.lineCap = "round";
    for (let i = 0; i < 9; i += 1) {
      const k = (t * 2.6 + i * 0.37) % 1;
      const yy = y + s * (-0.85 + (i * 1.7) / 8);
      const len = s * (0.5 + 0.35 * (i % 3));
      const xx = x + s * 1.5 - k * s * 3.2;
      ctx.beginPath();
      ctx.moveTo(xx, yy);
      ctx.lineTo(xx - len, yy);
      ctx.strokeStyle = withAlpha(i % 2 ? WHITE : c, 0.9 * Math.sin(k * Math.PI));
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.lineCap = "butt";
  },
  hoop(ctx, x, y, s, t, c) {
    const a = t * TURN * 1.5;
    for (let i = 5; i >= 0; i -= 1) {
      const b = a - i * 0.13;
      const [xx, yy] = [x + Math.cos(b) * s * 1.18, y - s * 0.05 + Math.sin(b) * s * 0.5];
      ring(ctx, xx, yy, 12, 7, i ? 2 : 4.5, withAlpha(i ? c : WHITE, i ? 0.55 - i * 0.09 : 1));
    }
  },
  nap(ctx, x, y, s, t, c) {
    ctx.fillStyle = withAlpha(c, 0.32);
    ctx.beginPath();
    ctx.arc(x, y, s * (1 + 0.14 * Math.sin(t * TURN)), 0, TURN);
    ctx.fill();
    ctx.lineJoin = "round";
    for (let i = 0; i < 5; i += 1) {
      const k = (t + i / 5) % 1;
      const z = 6 + 9 * k;
      const xx = x + s * (0.45 + 0.4 * k) * (i % 2 ? 1 : -1) + Math.sin(k * 7 + i) * 5;
      const yy = y + s * 0.2 - s * 1.35 * k;
      ctx.beginPath();
      ctx.moveTo(xx - z / 2, yy - z / 2);
      ctx.lineTo(xx + z / 2, yy - z / 2);
      ctx.lineTo(xx - z / 2, yy + z / 2);
      ctx.lineTo(xx + z / 2, yy + z / 2);
      ctx.strokeStyle = withAlpha(WHITE, Math.sin(k * Math.PI));
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  },
  nova(ctx, x, y, s, t, c, top) {
    for (let i = 0; i < 10; i += 1) {
      const k = (t * 2 + (i % 2) * 0.5) % 1;
      const a = (i * TURN) / 10 - Math.PI / 2 + Math.floor(t * 2 + (i % 2) * 0.5) * 0.3;
      const d = s * (0.55 + 0.95 * EASE.outQuad(k));
      const r = 5 + 5 * (1 - k);
      const yy = y + Math.sin(a) * d;
      ctx.fillStyle = withAlpha(i % 2 ? WHITE : c, Math.min(1, 2.2 * (1 - k)) * rise(yy - r, top, top + TOP_FADE));
      star(ctx, x + Math.cos(a) * d, yy, r, k * 3);
    }
  },
  ray(ctx, x, y, s, t, c) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * TURN * 0.25);
    for (let i = 0; i < 12; i += 1) {
      ctx.rotate(TURN / 12);
      const long = s * (i % 2 ? 1.5 : 1.8) * (0.94 + 0.06 * Math.sin(t * TURN * 3 + i));
      const g = ctx.createLinearGradient(0, 0, long, 0);
      g?.addColorStop(0, withAlpha(WHITE, 0.95));
      g?.addColorStop(1, withAlpha(c, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.1);
      ctx.lineTo(long, -s * 0.2);
      ctx.lineTo(long, s * 0.2);
      ctx.lineTo(0, s * 0.1);
      ctx.fill();
    }
    ctx.restore();
  },
  gulp(ctx, x, y, s, t, c) {
    ctx.fillStyle = withAlpha("#05020f", 0.6);
    ctx.beginPath();
    ctx.arc(x, y, s * 1.05, 0, TURN);
    ctx.fill();
    ctx.lineCap = "round";
    for (let i = 0; i < 9; i += 1) { // everything turns in
      const k = (t * 1.6 + i / 9) % 1;
      const r = s * (1.55 - 0.9 * k);
      const a = (i * TURN) / 9 + k * 4.4;
      ctx.beginPath();
      ctx.arc(x, y, r, a, a + 0.75);
      ctx.strokeStyle = withAlpha(i % 3 ? c : WHITE, Math.sin(k * Math.PI) * 0.95);
      ctx.lineWidth = 3.4;
      ctx.stroke();
    }
    ctx.lineCap = "butt";
  },
  mochi(ctx, x, y, s, t, c) { // caps grow left and right of her, one after another, and pop
    for (let i = 0; i < 6; i += 1) {
      const k = Math.min(1, Math.max(0, t * 3.2 - i * 0.22));
      const out = Math.max(0, t - 0.78) / 0.22;
      const r = s * 0.24 * EASE.outQuad(k) * (1 + 0.5 * out);
      if (r <= 0) continue;
      const cx = x + (i % 2 ? -1 : 1) * s * (0.62 + 0.42 * Math.floor(i / 2)), cy = y + s * 0.78;
      ctx.fillStyle = withAlpha(WHITE, 0.8 * (1 - out));
      ctx.fillRect(cx - r * 0.3, cy, r * 0.6, r * 0.8);
      ctx.fillStyle = withAlpha(c, 1 - out);
      ctx.beginPath();
      ctx.arc(cx, cy, r, Math.PI, TURN);
      ctx.fill();
    }
  },
  hush(ctx, x, y, s, t, c) { // the dark comes over him, only the smile stays, then a ring of light
    const dark = Math.min(1, t * 5, Math.max(0, 0.78 - t) * 8), out = Math.max(0, t - 0.76) / 0.24;
    ctx.fillStyle = withAlpha(WHITE, dark);
    ctx.beginPath();
    ctx.moveTo(x - s * 0.5, y);
    ctx.quadraticCurveTo(x, y + s * 0.22, x + s * 0.5, y);
    ctx.quadraticCurveTo(x, y + s * 0.75, x - s * 0.5, y);
    ctx.fill();
    if (out <= 0) return;
    ctx.beginPath();
    ctx.arc(x, y, s * (0.3 + 1.1 * EASE.outQuad(out)), 0, TURN);
    ctx.strokeStyle = withAlpha(c, 1 - out);
    ctx.lineWidth = 4;
    ctx.stroke();
  },
  bite(ctx, x, y, s, t, c) { // teeth fly out to both sides, chatter, and snap
    for (const [side, from] of [[1, 0.05], [-1, 0.5]]) {
      const k = rise(t, from, from + 0.42);
      if (k <= 0 || k >= 1) continue;
      const shut = k > 0.72;
      const xx = x + side * s * (0.35 + 1.05 * EASE.outQuad(Math.min(1, k / 0.72)));
      const w = s * 0.42 * Math.min(1, k * 6) * (shut ? rise(1 - k, 0, 0.12) : 1);
      const open = shut ? 0.02 * s : s * (0.12 + 0.07 * Math.sin(k * 40));
      for (const up of [-1, 1]) {
        const yy = y + up * open;
        ctx.beginPath();
        ctx.ellipse(xx, yy + up * w * 0.18, w, w * 0.62, 0, up > 0 ? 0 : Math.PI, up > 0 ? Math.PI : TURN);
        ctx.fillStyle = c;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(xx - w * 0.9, yy + up * w * 0.3);
        for (let i = 0; i < 5; i += 1) {
          ctx.lineTo(xx - w * 0.9 + (i + 0.5) * w * 0.36, yy - up * w * 0.12);
          ctx.lineTo(xx - w * 0.9 + (i + 1) * w * 0.36, yy + up * w * 0.3);
        }
        ctx.closePath();
        ctx.fillStyle = WHITE;
        ctx.fill();
      }
    }
  },
};

const STILL = Object.freeze({ dot: 0.4, clunk: 0.4, zip: 0.3, hoop: 0.1, nap: 0.3, nova: 0.3, ray: 0, gulp: 0.3, bite: 0.3, mochi: 0.5, hush: 0.4 }); // the moment that says it best

export function powerShow(ctx, id, x, y, s, color, ms, quiet = false, top = -1e6) {
  if (!SHOWS[id]) return;
  ctx.save();
  SHOWS[id](ctx, x, y, s, quiet ? STILL[id] : (ms % LOOP_MS) / LOOP_MS, color, top);
  ctx.restore();
}
