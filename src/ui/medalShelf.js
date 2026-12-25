// The medal shelf (config/awards.js): every medal in rows, the won ones bright with their ribbon, the others dim with how
// far the player is. Pure layout and canvas paint, no save and no clock: the page that shows it (the hall, T-399) hands in
// the box and the save. Kid-friendly: a big round medal, a star on it, the name under it, never a lock that scolds.

import { MEDALS, medalProgress } from "../config/awards.js";
import { COLORS, TYPE } from "../theme/tokens.js";

const TAU = Math.PI * 2;

// The ribbon colours, by the tint names of MEDALS (the same colours as the worlds' paints).
export const MEDAL_LOOK = Object.freeze({
  tints: Object.freeze({ mint: "#2fd6b0", sky: "#5cc8ee", lemon: "#f2b705", coral: "#ff7a33", lavender: "#7d63ff" }),
  gold: "#ffd23f",
  goldDark: "#c98a12",
  dim: "rgba(255, 255, 255, 0.16)",
  disc: "#1c2335", // a medal not won yet
  cols: 6,
  gap: 12,
  name: 14, // px under the medal for its name
  count: 12, // and for "3 / 10" under a medal not won yet
});

// The slots of `count` medals in box: MEDAL_LOOK.cols a row (fewer when the box is narrow), every slot the same size.
export function medalShelfLayout(box, count = MEDALS.length) {
  const { gap } = MEDAL_LOOK;
  const cols = Math.max(1, Math.min(MEDAL_LOOK.cols, count, Math.floor((box.width + gap) / (56 + gap))));
  const rows = Math.max(1, Math.ceil(count / cols));
  const width = (box.width - gap * (cols - 1)) / cols;
  const height = (box.height - gap * (rows - 1)) / rows;
  const slots = Array.from({ length: count }, (_, i) => ({
    x: box.x + (i % cols) * (width + gap),
    y: box.y + Math.floor(i / cols) * (height + gap),
    width,
    height,
  }));
  return { cols, rows, slots };
}

function starPath(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * TAU) / 10;
    const k = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  ctx.closePath();
}

// One medal, its middle at x, y, radius r. won: bright gold on its ribbon; else a dim disc with a ring of how far it is.
export function paintMedal(ctx, x, y, r, medal, { won = false, fraction = 0 } = {}) {
  const tint = MEDAL_LOOK.tints[medal.tint] ?? MEDAL_LOOK.gold;
  ctx.save();
  // The ribbon: two tails behind the disc.
  ctx.fillStyle = won ? tint : MEDAL_LOOK.dim;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + s * r * 0.2, y - r * 0.2);
    ctx.lineTo(x + s * r * 0.75, y - r * 1.25);
    ctx.lineTo(x + s * r * 0.15, y - r * 1.25);
    ctx.lineTo(x - s * r * 0.15, y - r * 0.2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  if (won) {
    const g = typeof ctx.createRadialGradient === "function" ? ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r) : null;
    if (g) {
      g.addColorStop(0, "#fff6c8");
      g.addColorStop(0.55, MEDAL_LOOK.gold);
      g.addColorStop(1, MEDAL_LOOK.goldDark);
    }
    ctx.fillStyle = g ?? MEDAL_LOOK.gold;
  } else ctx.fillStyle = MEDAL_LOOK.disc; // solid, so the ribbon does not show through
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, r * 0.1);
  ctx.strokeStyle = won ? MEDAL_LOOK.goldDark : COLORS.line;
  ctx.stroke();
  if (!won && fraction > 0) { // how far: a ring in the ribbon's colour
    ctx.beginPath();
    ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, fraction));
    ctx.strokeStyle = tint;
    ctx.lineWidth = Math.max(2, r * 0.14);
    ctx.stroke();
  }
  starPath(ctx, x, y, r * 0.52);
  ctx.fillStyle = won ? "#fff9e0" : MEDAL_LOOK.dim;
  ctx.fill();
  ctx.restore();
}

// The whole shelf. kit: the page's ui kit (kitLabel); progress: the save.
export function paintMedalShelf(kit, ctx, box, progress) {
  const { slots } = medalShelfLayout(box, MEDALS.length);
  MEDALS.forEach((medal, i) => {
    const r = slots[i];
    const at = medalProgress(progress, medal.id);
    const words = MEDAL_LOOK.name + MEDAL_LOOK.count; // the same size, won or not
    const radius = Math.max(8, Math.min(r.width / 2 - 4, (r.height - words) / 2.6));
    const cx = r.x + r.width / 2;
    const cy = r.y + radius * 1.35;
    paintMedal(ctx, cx, cy, radius, medal, { won: at.won, fraction: at.fraction });
    const nameY = cy + radius + MEDAL_LOOK.name / 2 + 2;
    kit.kitLabel(ctx, medal.name, cx, nameY, { size: TYPE.t2, color: at.won ? COLORS.text : COLORS.muted, align: "center", owner: r, fit: r.width });
    if (!at.won) kit.kitLabel(ctx, `${at.count} / ${at.goal}`, cx, nameY + MEDAL_LOOK.count, { size: TYPE.t2, color: COLORS.muted, align: "center", owner: r, fit: r.width });
  });
}
