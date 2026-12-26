// Parts of the match HUD that sit in the arena: the hearts over each head, the player's shots, the red edge of a hit,
// and words with a dark line around them. TowerScene.js draws them; nothing here changes the match.

import { COLORS, withAlpha } from "../../theme/tokens.js";

const INK = "#070910";
const BAR = { w: 50, h: 8, up: 2.95, gap: 2 }; // design px; `up`: world units over the feet
const PIPS_MAX = 10;
const AMMO = { h: 5, full: "#ffd45c", wait: "#8d7a4c" };
const LOST_WAIT = 0.35, LOST_SPEED = 5; // the lost hearts stay white for a moment, then shrink (hearts a second)
const POP = 0.22;
const APART = { w: BAR.w + 8, h: 22 }; // two bars closer than this go aside, each to its fighter's side

// A heart, `size` wide, with its middle at (x, y). part: how much of it is left, from the left.
export function heart(ctx, x, y, size, color, empty, part = 1) {
  const s = size / 2;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.92);
  ctx.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.8, y - s * 1.25, x, y - s * 0.42);
  ctx.bezierCurveTo(x + s * 0.8, y - s * 1.25, x + s * 1.5, y - s * 0.1, x, y + s * 0.92);
  ctx.closePath();
  ctx.fillStyle = part >= 1 ? color : empty;
  ctx.fill();
  if (part >= 1 || part <= 0) return;
  ctx.save();
  ctx.clip();
  ctx.fillStyle = color;
  ctx.fillRect(x - s, y - s, size * part, size);
  ctx.restore();
}

// A dark line around the letters. The caller draws the letters over it.
export function inked(ctx, text, x, y, font, align = "center", caps = 0) {
  const size = Number(/([\d.]+)px/.exec(font)?.[1] ?? 12);
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.letterSpacing = `${caps}px`;
  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(3, size * 0.24);
  ctx.strokeStyle = withAlpha(INK, 0.85);
  ctx.strokeText(text, x, y);
}

// Words that jump in: too big for a blink, a little too small, then right. age: seconds since they came.
export function popIn(ctx, x, y, age, draw, tilt = 0) {
  const u = Math.min(1, age / 0.26);
  const scale = u < 1 ? 1 + 0.9 * (1 - u) ** 2 - 0.1 * Math.sin(u * Math.PI) : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  draw();
  ctx.restore();
}

// Once per tick: what the bars show follows what is true.
export function stepBars(bars, world, dt) {
  for (const f of world.fighters ?? []) {
    let b = bars.get(f);
    if (!b) bars.set(f, (b = { hp: f.hp, lost: f.hp, wait: 0, pop: 0, shots: f.shots, ready: 0, seen: 0 }));
    if (f.hp < b.hp) {
      b.wait = LOST_WAIT;
      b.pop = POP;
    } else if (f.hp > b.hp) b.lost = f.hp;
    b.hp = f.hp;
    b.wait -= dt;
    if (b.wait <= 0) b.lost = Math.max(b.hp, b.lost - dt * LOST_SPEED * Math.max(1, f.maxHp / 6));
    b.pop = Math.max(0, b.pop - dt);
    if (f.shots > b.shots && b.shots === 0) b.ready = POP;
    b.shots = f.shots;
    b.ready = Math.max(0, b.ready - dt);
    const show = f.rig.root.visible && !(f.ko > 0);
    b.seen = Math.max(0, Math.min(1, b.seen + dt * (show ? 12 : -20)));
  }
}

// Where the bars stand: over the heads, and side by side when two heads are close. shown: [{ x, y }] in design px.
export function spreadBars(shown) {
  for (let round = 0; round < 3; round += 1) {
    for (let i = 0; i < shown.length; i += 1) for (let j = i + 1; j < shown.length; j += 1) {
      const a = shown[i], b = shown[j];
      const near = APART.w - Math.abs(a.x - b.x);
      if (near <= 0 || Math.abs(a.y - b.y) >= APART.h) continue;
      const way = b.x === a.x ? 1 : Math.sign(b.x - a.x);
      a.x -= (way * near) / 2;
      b.x += (way * near) / 2;
    }
  }
  return shown;
}

export function drawBars(ctx, bars, world, { scale, team }) {
  const shown = world.fighters.filter((f) => bars.get(f)?.seen > 0).map((f) => {
    const [x, y] = world.toScreen(f.drawX, f.drawY + BAR.up);
    return { f, x: x / scale, y: y / scale };
  });
  for (const { f, x, y } of spreadBars(shown)) {
    const b = bars.get(f);
    const sx = x * scale, sy = y * scale;
    const swell = 1 + 0.28 * (b.pop / POP);
    ctx.save();
    ctx.globalAlpha = b.seen;
    ctx.translate(sx, sy);
    ctx.scale(scale * swell, scale * swell);
    const { w, h } = BAR;
    const cell = f.maxHp > PIPS_MAX ? w : w / f.maxHp;
    ctx.fillStyle = withAlpha(INK, 0.82);
    ctx.beginPath();
    ctx.roundRect(-w / 2 - 2, -h - 2, w + 4, h + 4, 4);
    ctx.fill();
    const part = (upTo, color) => {
      ctx.fillStyle = color;
      if (f.maxHp > PIPS_MAX) {
        ctx.fillRect(-w / 2, -h, w * Math.max(0, upTo / f.maxHp), h);
        return;
      }
      for (let i = 0; i < f.maxHp; i += 1) {
        const k = Math.min(1, Math.max(0, upTo - i));
        if (k > 0) ctx.fillRect(-w / 2 + i * cell + 0.5, -h, (cell - 1) * k, h);
      }
    };
    part(b.lost, COLORS.text);
    part(b.hp, team[f.team]);
    ctx.fillStyle = withAlpha(COLORS.text, 0.28); // a light upper edge
    ctx.fillRect(-w / 2 + 0.5, -h, w - 1, 2.2);
    if (f.index === 0) drawShots(ctx, f, b, w);
    ctx.restore();
  }
}

// Three bars for three shots. An empty clip fills again from the left; full, the bars jump.
function drawShots(ctx, f, b, w) {
  const y = BAR.gap + 2;
  const swell = 1 + 0.5 * (b.ready / POP);
  const h = AMMO.h * swell;
  ctx.fillStyle = withAlpha(INK, 0.82);
  ctx.beginPath();
  ctx.roundRect(-w / 2 - 2, y - 2, w + 4, AMMO.h + 4, 3);
  ctx.fill();
  const cell = w / f.maxShots;
  const waits = f.shots <= 0;
  const filled = waits ? f.maxShots * (1 - f.refill / f.reloadSeconds) : f.shots;
  for (let i = 0; i < f.maxShots; i += 1) {
    const k = Math.min(1, Math.max(0, filled - i));
    if (k <= 0) continue;
    ctx.fillStyle = b.ready > 0 ? "#ffffff" : waits ? AMMO.wait : AMMO.full;
    ctx.fillRect(-w / 2 + i * cell + 0.5, y - (h - AMMO.h) / 2, (cell - 1) * k, h);
  }
}

// The red edge when the player is hit, strongest where the shot came from. k: 1 to 0. dir: the way the shot flew.
export function drawHurt(ctx, width, height, k, dir, calm) {
  const alpha = (calm ? 0.22 : 0.5) * k * k;
  for (const side of [-1, 1]) {
    const from = -dir === side;
    const reach = width * (from ? 0.34 : 0.16);
    const x = side < 0 ? 0 : width;
    const g = ctx.createLinearGradient(x, 0, x - side * reach, 0);
    g.addColorStop(0, withAlpha(COLORS.p1, alpha * (from || !dir ? 1 : 0.45)));
    g.addColorStop(1, withAlpha(COLORS.p1, 0));
    ctx.fillStyle = g;
    ctx.fillRect(side < 0 ? 0 : width - reach, 0, reach, height);
  }
}
