// The small signs of the level ladder: one per kind of level, and the flames of a level that is beaten.

// Draws the sign of a level kind (KINDS in config/levels.js), `s` px from its middle to its edge.
export function kindGlyph(ctx, kind, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 8, s / 8);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  if (kind === "map") { // two floors and a ladder
    ctx.moveTo(-8, 6);
    ctx.lineTo(8, 6);
    ctx.moveTo(-8, -4);
    ctx.lineTo(2, -4);
    ctx.moveTo(5, -7);
    ctx.lineTo(5, 6);
    ctx.stroke();
  } else if (kind === "arms") { // a blaster
    ctx.moveTo(-7, -4);
    ctx.lineTo(8, -4);
    ctx.lineTo(8, 0);
    ctx.lineTo(-1, 0);
    ctx.lineTo(-3, 7);
    ctx.lineTo(-7, 7);
    ctx.closePath();
    ctx.fill();
  } else if (kind === "rival") { // two arrows up: stronger
    for (const dy of [-6, 0]) {
      ctx.moveTo(-6, dy + 5);
      ctx.lineTo(0, dy);
      ctx.lineTo(6, dy + 5);
    }
    ctx.stroke();
  } else if (kind === "more") { // plus
    ctx.moveTo(-7, 0);
    ctx.lineTo(7, 0);
    ctx.moveTo(0, -7);
    ctx.lineTo(0, 7);
    ctx.stroke();
  } else if (kind === "duo") { // two of them
    for (const dx of [-5, 5]) {
      ctx.moveTo(dx + 3, -4);
      ctx.arc(dx, -4, 3, 0, Math.PI * 2);
      ctx.moveTo(dx - 4, 7);
      ctx.arc(dx, 7, 4, Math.PI, 0);
    }
    ctx.fill();
  } else if (kind === "stars") {
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 ? 3.6 : 8.4, a = -Math.PI / 2 + (i * Math.PI) / 5;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  } else if (kind === "light") { // a beam on the floor
    ctx.moveTo(-2.5, -8);
    ctx.lineTo(2.5, -8);
    ctx.lineTo(7, 5);
    ctx.lineTo(-7, 5);
    ctx.closePath();
    ctx.fill();
  } else if (kind === "rush") { // three of them
    for (const [dx, dy] of [[-5.5, 2], [5.5, 2], [0, -4.5]]) {
      ctx.moveTo(dx + 3.4, dy);
      ctx.arc(dx, dy, 3.4, 0, Math.PI * 2);
    }
    ctx.fill();
  } else { // champion: a crown
    ctx.moveTo(-8, 6);
    ctx.lineTo(-8, -5);
    ctx.lineTo(-3.5, 0);
    ctx.lineTo(0, -7);
    ctx.lineTo(3.5, 0);
    ctx.lineTo(8, -5);
    ctx.lineTo(8, 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function flameGlyph(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.moveTo(x, y - r * 1.4);
  ctx.quadraticCurveTo(x + r * 1.5, y + r * 0.2, x, y + r);
  ctx.quadraticCurveTo(x - r * 1.5, y + r * 0.2, x, y - r * 1.4);
  ctx.fillStyle = color;
  ctx.fill();
}

// Three flames in a row, centred on x: `count` of them burn.
export function flames(ctx, x, y, count, color, off, r = 5) {
  for (let i = 0; i < 3; i += 1) flameGlyph(ctx, x + (i - 1) * r * 2.4, y, r, i < count ? color : off);
}
