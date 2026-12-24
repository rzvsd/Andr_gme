// Parts painted once: a small picture at the pixels of the screen, drawn as an image, so a frame at rest builds no
// gradient and no path. The lobby, the bar and the main key are made of them.

// A part painted once. cache: a Map; w, h: its box in design px; pad: room round the box for a shade or a thing that
// breaks its edge; paint(c, px) draws with the box at 0,0 and may return false (not ready: nothing is kept, null comes back).
export function sprite(cache, key, px, w, h, pad, paint) {
  const id = `${key}@${px}`;
  const kept = cache.get(id);
  if (kept) return kept;
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil((w + pad * 2) * px));
  canvas.height = Math.max(1, Math.ceil((h + pad * 2) * px));
  const c = canvas.getContext("2d");
  if (!c) return null;
  c.scale(px, px);
  c.translate(pad, pad);
  if (paint(c, px) === false) return null;
  const made = { canvas, pad, w, h, px };
  cache.set(id, made);
  return made;
}

// Draws a sprite with its box at x, y, on whole pixels of the screen while nothing scales it, so a hairline stays one
// pixel wide.
export function put(ctx, s, x, y) {
  if (!s) return;
  let left = x - s.pad;
  let top = y - s.pad;
  let w = s.w + s.pad * 2;
  let h = s.h + s.pad * 2;
  const m = ctx.getTransform?.();
  if (m && m.a > 0 && m.d > 0 && !m.b && !m.c) {
    left = (Math.round(m.a * left + m.e) - m.e) / m.a;
    top = (Math.round(m.d * top + m.f) - m.f) / m.d;
    if (Math.abs(m.a - s.px) < 1e-6 && Math.abs(m.d - s.px) < 1e-6) {
      w = s.canvas.width / m.a;
      h = s.canvas.height / m.d;
    }
  }
  ctx.drawImage(s.canvas, left, top, w, h);
}

// A gradient from y0 down to y1. list: colours, or [share, colour] where one is not at an even step.
export function vertical(c, y0, y1, list) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  list.forEach((s, i) => (Array.isArray(s) ? g?.addColorStop(s[0], s[1]) : g?.addColorStop(i / (list.length - 1), s)));
  return g;
}
