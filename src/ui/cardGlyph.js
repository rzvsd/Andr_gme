// A small card: the arched window of the Star Book.
export function cardGlyph(ctx, cx, cy, color) {
  ctx.beginPath();
  ctx.moveTo(cx - 6, cy + 9);
  ctx.lineTo(cx - 6, cy - 2);
  ctx.arc(cx, cy - 2, 6, Math.PI, 0);
  ctx.lineTo(cx + 6, cy + 9);
  ctx.closePath();
  ctx.moveTo(cx - 6, cy + 4);
  ctx.lineTo(cx + 6, cy + 4);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();
}
