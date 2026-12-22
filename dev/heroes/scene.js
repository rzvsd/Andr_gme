import { bendPoint, buildMesh, createBody } from "./rig.js";
import { muzzle } from "./blaster.js";

// A hero on a small stage: the soft body plus its sparks, light and dust, drawn into a 2D canvas.
const STEP = 1 / 120;

// the slow part, once per hero; any number of actors can share it
export const prepare = (stage, def, mesh = buildMesh(def)) => stage.load(def, mesh);

export function createActor(stage, hero, { seed = 0 } = {}) {
  const { def, mesh } = hero, body = createBody(def, mesh.bones, seed);
  const fx = [];
  let acc = 0, reveal = 0;
  const actor = {
    def, mesh, body, fx, yaw: 0.66,
    act: (a) => body.start(a),
    tick(dt) {
      acc = Math.min(acc + dt, 0.1);
      while (acc >= STEP) { acc -= STEP; body.step(STEP); }
      for (const e of body.s.events.splice(0)) {
        if (e === "shoot") {
          const p = def.hand ? bendPoint(body, muzzle(def.hand), def.hand.bone, actor.yaw) : [0.7, 1, 0];
          fx.push({ kind: "flash", x: p[0], y: p[1], t: 0, T: 0.13 }, { kind: "shot", x: p[0] + 0.1, y: p[1], t: 0, T: 0.7 });
          reveal = 1;
        }
        if (e === "hit") { reveal = 1; for (let i = 0; i < 6; i++) fx.push({ kind: "spark", x: 0.1, y: 1, a: i * 1.05 + 0.4, t: 0, T: 0.35 }); }
        if (e === "pop") for (let i = 0; i < 7; i++) fx.push({ kind: "spark", x: 0.75, y: 0.75 + body.s.y, a: i * 0.9, t: 0, T: 0.3 });
        if (e === "land") for (const d of [-1, 1]) for (let i = 0; i < 2; i++) fx.push({ kind: "dust", x: d * 0.35, y: 0.04, vx: d * (1.1 + i * 0.6), t: 0, T: 0.42 });
      }
      for (const f of fx) f.t += dt;
      for (let i = fx.length; i--;) if (fx[i].t > fx[i].T) fx.splice(i, 1);
      reveal = Math.max(0, reveal - dt * 1.5);
    },
    get reveal() { return reveal; },
    // draws the hero with the feet at (x, y) in the 2D context, ppu px per unit;
    // `live` {w, h, z, left, bottom}: draws straight into that box of the visible WebGL canvas instead
    paint(ctx, x, y, ppu, { live, ...o } = {}) {
      if (live) { const { z } = live; stage.draw(hero, body, { ...live, w: live.w * z, h: live.h * z, ppu: ppu * z, ox: x * z, oy: (live.h - y) * z, yaw: actor.yaw, ...o, outline: (o.outline ?? 0) * z }); return; }
      const w = Math.ceil(ppu * 4), h = Math.ceil(ppu * 4.6), oy = ppu * 0.5;
      const z = Math.min(ctx.getTransform().a || 1, stage.canvas.width / h); // the real pixel size of the canvas, if it fits
      const pic = stage.draw(hero, body, { w: w * z, h: h * z, ppu: ppu * z, ox: (w / 2) * z, oy: oy * z, yaw: actor.yaw, ...o, outline: (o.outline ?? 0) * z });
      ctx.drawImage(pic.canvas, pic.sx, pic.sy, pic.w, pic.h, x - w / 2, y - h + oy, w, h);
    },
    shadow(ctx, x, y, ppu, color = "rgba(0,0,0,.22)") {
      const s = body.s, k = 1 / (1 + (s.y + (s.bob ?? 0)) * 0.9);
      ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y + ppu * 0.02, ppu * 0.58 * k, ppu * 0.1 * k, 0, 0, 7); ctx.fill();
    },
    effects(ctx, x, y, ppu, tint = "#fff4c4") {
      ctx.save(); ctx.lineCap = "round";
      for (const f of fx) {
        const u = f.t / f.T, px = x + f.x * ppu, py = y - f.y * ppu;
        if (f.kind === "flash") { const r = ppu * (0.36 - 0.18 * u); star(ctx, px + r * 0.4, py, r, r * 0.45, 7, u * 0.6, tint); star(ctx, px + r * 0.4, py, r * 0.55, r * 0.3, 7, 0.3, "#fff"); }
        if (f.kind === "shot") { const X = px + f.t * ppu * 11; ctx.strokeStyle = tint; ctx.lineWidth = ppu * 0.15; ctx.globalAlpha = 0.45; line(ctx, X - ppu * 0.5, py, X, py); ctx.globalAlpha = 1; ctx.lineWidth = ppu * 0.13; ctx.strokeStyle = "#fff"; line(ctx, X - ppu * 0.12, py, X, py); }
        if (f.kind === "spark") { const r = ppu * (0.65 + u * 0.5) * (f.r ?? 1); ctx.globalAlpha = 1 - u; ctx.strokeStyle = "#fff"; ctx.lineWidth = ppu * 0.06 * (f.r ? 0.6 : 1); line(ctx, px + Math.cos(f.a) * r * 0.8, py + Math.sin(f.a) * r * 0.8, px + Math.cos(f.a) * r, py + Math.sin(f.a) * r); }
        if (f.kind === "dust") { ctx.globalAlpha = 0.6 * (1 - u); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(px + f.vx * f.t * ppu * (1 - u * 0.5), py - u * ppu * 0.14, ppu * 0.1 * (0.6 + u), 0, 7); ctx.fill(); }
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    },
  };
  return actor;
}
const line = (c, a, b, d, e) => { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); };
function star(c, x, y, R, r, n, a, col) {
  c.fillStyle = col; c.beginPath();
  for (let i = 0; i < n * 2; i++) { const q = i % 2 ? r : R, t = a + (i * Math.PI) / n; c.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q); }
  c.fill();
}

// The match as the player sees it: black, thin floor lines, and a round pool of light only while something shines.
// `ppu` 21 is the real size on a phone (the 891 x 411 design frame).
export function paintMatch(ctx, actor, w, h, ppu, { rim = "#ff5e57", light, live, over = ctx } = {}) {
  const x = w * 0.42, y = h * 0.68, k = light ?? Math.min(1, actor.reveal * 1.6);
  ctx.fillStyle = "#000"; ctx.fillRect(0, 0, w, h);
  if (k > 0.01) {
    const R = ppu * 7.5, cy = y - ppu;
    ctx.save(); ctx.beginPath(); ctx.arc(x, cy, R, 0, 7); ctx.clip(); ctx.globalAlpha = k;
    ctx.fillStyle = "#1c2a55"; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#111832"; for (let i = -6; i < 8; i++) for (let j = -3; j < 3; j++) ctx.fillRect(x + (i * 2.3 - 0.3) * ppu, y + (j * 4.6 + 0.5) * ppu, 1.75 * ppu, 3.3 * ppu);
    const g = ctx.createRadialGradient(x, cy, R * 0.15, x, cy, R); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.55, "rgba(0,0,0,.35)"); g.addColorStop(1, "#000");
    ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.restore();
  }
  ctx.fillStyle = "#33363f"; ctx.fillRect(0, y, w, Math.max(1, ppu * 0.07)); ctx.fillRect(0, y - ppu * 5.2, w * 0.3, Math.max(1, ppu * 0.07)); ctx.fillRect(w * 0.62, y - ppu * 5.2, w, Math.max(1, ppu * 0.07));
  if (k > 0.01) {
    ctx.globalAlpha = k; ctx.fillStyle = "#c9ccd8"; ctx.fillRect(Math.max(0, x - ppu * 4), y, ppu * 8, ppu * 0.3);
    actor.paint(ctx, x, y, ppu, { light: "match", yaw: 0.8, tilt: 0.03, outline: Math.max(2, ppu * 0.09), outlineColor: rim, live, alpha: live ? k : 1 });
    ctx.globalAlpha = 1;
  }
  actor.effects(over, x, y, ppu);
}
