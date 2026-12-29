// The HUD of a match with a goal (tower/matchGoals.js, T-470): the strip under the mini map with what each side has, and
// the sign that shows the way to the star or the light.

import { COLORS, textFont, trackingPx, withAlpha } from "../../theme/tokens.js";
import { LENS_COLORS } from "../../theme/storyTokens.js";

export function star(ctx, x, y, r, fill, stroke = null) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const q = i % 2 ? r * 0.44 : r, a = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (!stroke) return;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

const H = 24;
export function drawGoalStrip(ctx, goal, x, y, { team, gold }) {
  const w = goal.id === "rush" ? 26 + goal.size * 18 : 196;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - H / 2, w, H, H / 2);
  ctx.fillStyle = withAlpha(COLORS.bg, 0.86);
  ctx.fill();
  const none = withAlpha(COLORS.text, 0.18);
  if (goal.id === "rush") { // a head for each robot: the ones that are down are dark
    for (let i = 0; i < goal.size; i += 1) {
      const cx = x + (i - (goal.size - 1) / 2) * 18;
      ctx.beginPath();
      ctx.arc(cx, y, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = i < goal.left ? team[1] : none;
      ctx.fill();
      if (i >= goal.left) continue;
      ctx.fillStyle = COLORS.text;
      for (const s of [-1, 1]) ctx.fillRect(cx + s * 2.6 - 1.1, y - 2.5, 2.2, 4);
    }
    return;
  }
  if (goal.id === "last" || goal.id === "climb") { // one bar: the time that is up, or how high the hero is, with the dark behind it
    const [bw, bh] = [160, 10], x0 = x - bw / 2, part = Math.min(1, goal.id === "last" ? goal.got[0] / goal.wins : goal.got[0]);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x0, y - bh / 2, bw, bh, bh / 2);
    ctx.fillStyle = none;
    ctx.fill();
    ctx.clip();
    ctx.fillStyle = gold;
    ctx.fillRect(x0, y - bh / 2, part * bw, bh);
    ctx.fillStyle = team[1];
    ctx.fillRect(x0, y - bh / 2, goal.late * bw, bh);
    ctx.restore();
    return;
  }
  if (goal.id === "six") { // six lamps, and the three falls
    goal.lamps.forEach((lamp, i) => {
      ctx.beginPath();
      ctx.arc(x - 76 + i * 19, y, 7, 0, Math.PI * 2);
      ctx.fillStyle = lamp >= 0 ? LENS_COLORS[i] : none;
      ctx.fill();
    });
    for (let i = 0; i < goal.falls; i += 1) {
      ctx.beginPath();
      ctx.arc(x + 50 + i * 15, y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = i < goal.falls - goal.got[1] ? team[0] : none;
      ctx.fill();
    }
    return;
  }
  for (const side of [0, 1]) {
    const dir = side ? 1 : -1;
    if (goal.id === "stars") {
      for (let i = 0; i < goal.wins; i += 1) star(ctx, x + dir * (24 + i * 24), y, 9, i < goal.got[side] ? team[side] : none, i < goal.got[side] ? COLORS.text : null);
      continue;
    }
    if (goal.id === "build") {
      for (let i = 0; i < goal.wins; i += 1) {
        ctx.beginPath();
        ctx.arc(x + dir * (22 + i * 19), y, 7, 0, Math.PI * 2);
        ctx.fillStyle = i < goal.got[side] ? team[side] : none;
        ctx.fill();
      }
      continue;
    }
    // Seconds in the light, filled from the middle out.
    const [bw, bh] = [70, 9];
    const x0 = side ? x + 18 : x - 18 - bw;
    ctx.beginPath();
    ctx.roundRect(x0, y - bh / 2, bw, bh, bh / 2);
    ctx.fillStyle = none;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = team[side];
    const part = Math.min(1, goal.got[side] / goal.wins) * bw;
    ctx.fillRect(side ? x0 : x0 + bw - part, y - bh / 2, part, bh);
    ctx.restore();
    if (goal.holder === side) {
      ctx.strokeStyle = COLORS.text;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  if (goal.id === "stars" || goal.id === "build") {
    ctx.font = textFont(10, 700);
    ctx.letterSpacing = `${trackingPx(10)}px`;
    ctx.fillStyle = COLORS.mutedOn;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("VS", x, y + 0.5);
  } else {
    ctx.beginPath(); // the beam
    ctx.moveTo(x - 3, y - 8);
    ctx.lineTo(x + 3, y - 8);
    ctx.lineTo(x + 8, y + 8);
    ctx.lineTo(x - 8, y + 8);
    ctx.closePath();
    ctx.fillStyle = goal.holder >= 0 ? team[goal.holder] : gold;
    ctx.fill();
  }
}

const EDGE = { side: 60, top: 140, bottom: 190 }; // clear of the score, the clock and the buttons
const THUMBS = { w: 210, h: 160 }; // the corners with the stick and the buttons: a star there is hidden too
// An arrow at the edge of the picture toward a star or a light that is outside it.
export function drawGoalPointer(ctx, world, goal, { width, height, scale, t, color }) {
  const [sx, sy] = world.toScreen(goal.mark.x, goal.mark.y + 1.5);
  const thumbs = sy > height - THUMBS.h * scale && (sx < (THUMBS.w - 40) * scale || sx > width - THUMBS.w * scale);
  if (!thumbs && sx > 20 * scale && sx < width - 20 * scale && sy > 70 * scale && sy < height - 10 * scale) return;
  const x = Math.max(EDGE.side * scale, Math.min(width - EDGE.side * scale, sx));
  const y = Math.max(EDGE.top * scale, Math.min(height - EDGE.bottom * scale, sy));
  const a = Math.atan2(sy - y, sx - x);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const beat = Math.sin(t * 6) * 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fillStyle = withAlpha(COLORS.bg, 0.8);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();
  star(ctx, 0, 0, 9, color);
  ctx.rotate(a);
  ctx.beginPath();
  ctx.moveTo(29 + beat, 0);
  ctx.lineTo(19 + beat, -7);
  ctx.lineTo(19 + beat, 7);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}
