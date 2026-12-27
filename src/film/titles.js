// The words of the film: title cards and captions, drawn on a clear canvas the size of the picture and laid over it
// before the grain. Sizes are for a picture 780 high and scale with it.
//   { text, y (0..1), size, alpha, spacing (em), x (0..1), weight, face, colour, glow, shade }

const CREAM = "255,241,207";
export function drawTitles(ctx, titles, W, H) {
  ctx.clearRect(0, 0, W, H);
  const k = H / 780;
  for (const t of titles) {
    const alpha = Math.max(0, Math.min(1, t.alpha ?? 1));
    if (alpha <= 0.002) continue;
    const size = (t.size ?? 30) * k;
    ctx.save();
    ctx.font = `${t.weight ?? 600} ${size}px "${t.face ?? "Chakra Petch"}", sans-serif`;
    ctx.letterSpacing = `${(t.spacing ?? 0.32) * size}px`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const x = (t.x ?? 0.5) * W + ((t.spacing ?? 0.32) * size) / 2, y = (t.y ?? 0.5) * H;
    const rgb = t.colour ?? CREAM;
    if (t.shade) { // a soft dark bed, for words that lie on a bright picture
      const w = ctx.measureText(t.text).width;
      ctx.save();
      ctx.filter = `blur(${size * 0.8}px)`;
      ctx.fillStyle = `rgba(4,3,10,${0.62 * alpha * t.shade})`;
      ctx.fillRect(x - w / 2 - size * 0.6, y - size * 0.75, w + size * 1.2, size * 1.5);
      ctx.restore();
    }
    if (t.glow !== 0) { // a soft warm glow under the letters
      ctx.save();
      ctx.filter = `blur(${size * 0.5}px)`;
      ctx.fillStyle = `rgba(${t.glowColour ?? "255,170,80"},${0.5 * alpha * (t.glow ?? 1)})`;
      ctx.fillText(t.text, x, y);
      ctx.filter = `blur(${size * 0.12}px)`;
      ctx.fillStyle = `rgba(${t.glowColour ?? "255,170,80"},${0.35 * alpha * (t.glow ?? 1)})`;
      ctx.fillText(t.text, x, y);
      ctx.restore();
    }
    ctx.shadowColor = `rgba(0,0,0,${0.7 * alpha})`;
    ctx.shadowBlur = size * 0.25;
    ctx.fillStyle = `rgba(${rgb},${alpha})`;
    ctx.fillText(t.text, x, y);
    ctx.restore();
  }
}
