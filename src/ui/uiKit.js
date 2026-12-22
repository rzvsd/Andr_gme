// Small drawing and touch kit shared by the Home, Locker and Result screens. Everything is drawn in the
// 891 x 411 design box (DESIGN.md) with the tokens in src/theme/tokens.js; tap rects use the same box.

import { COLORS, DESIGN_BOX, HIT, MOTION, RADII, designBoxTransform, displayFont, textFont, trackingPx, withAlpha } from "../theme/tokens.js";
import { loadSettings } from "../config/settings.js";
import { HERO_RIG_HEIGHT_UNITS, heroLayer } from "../scenes/versus/versusHeroLayer.js";

export const rect = (x, y, width, height) => ({ x, y, width, height });
export const inRect = (p, r, pad = 0) => p.x >= r.x - pad && p.x <= r.x + r.width + pad && p.y >= r.y - pad && p.y <= r.y + r.height + pad;
const nowMs = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

export function label(ctx, text, x, y, { size = 12, display = false, weight = 600, color = COLORS.text, align = "left", caps = true } = {}) {
  ctx.font = display ? displayFont(size, weight === 600 ? 700 : weight) : textFont(size, weight);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.letterSpacing = caps ? `${trackingPx(size)}px` : "0px";
  ctx.fillText(text, x, y);
  ctx.letterSpacing = "0px";
}

export function panel(ctx, r, { fill = COLORS.surface, stroke = COLORS.line, radius = RADII.panel, width = 1 } = {}) {
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.width, r.height, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

// Five-point star, the currency of the Star Road.
export function star(ctx, cx, cy, r, color = COLORS.accent) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

export function lockGlyph(ctx, cx, cy, color = COLORS.muted) {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy - 3, 3.6, Math.PI, 0);
  ctx.stroke();
  ctx.fillRect(cx - 5, cy - 3, 10, 8);
}

export function bar(ctx, r, fraction, color = COLORS.accent) {
  panel(ctx, r, { fill: COLORS.surface2, stroke: null, radius: r.height / 2 });
  const w = Math.max(r.height, r.width * Math.min(1, Math.max(0, fraction)));
  if (fraction <= 0) return;
  ctx.save();
  ctx.shadowColor = withAlpha(color, 0.6);
  ctx.shadowBlur = 10;
  panel(ctx, { ...r, width: w }, { fill: color, stroke: null, radius: r.height / 2 });
  ctx.restore();
}

// A tappable control: { id, rect, onPress, kind: "primary" | "secondary" | "chip", disabled }
export class ScreenBase {
  constructor() {
    this.width = 1;
    this.height = 1;
    this.transform = designBoxTransform(1, 1);
    this.controls = [];
    this.pressed = new Map(); // pointer id -> control id
    this.pressT = new Map(); // control id -> 0..1
    this.game = null;
  }

  onResize(width, height) {
    this.width = Math.max(1, Number(width) || 1);
    this.height = Math.max(1, Number(height) || 1);
    this.transform = designBoxTransform(this.width, this.height);
  }

  enterBase(game) {
    this.game = game;
    this.pressed.clear();
    this.pressT.clear();
    this.onResize(game?.viewWidth, game?.viewHeight);
    this.reduceFlashing = Boolean(loadSettings().reduceFlashing);
    heroLayer.setLightPreset("menu");
  }

  exitBase() {
    heroLayer.clear();
    heroLayer.setLightPreset("match");
    this.pressed.clear();
    this.game = null;
  }

  tickPress(dt) {
    const ms = Math.max(0, Number(dt) || 0) * 1000;
    for (const [id, t] of this.pressT) {
      const held = [...this.pressed.values()].includes(id);
      this.pressT.set(id, held ? 1 : Math.max(0, t - ms / MOTION.releaseMs));
    }
  }

  toDesign(pointer) {
    const { scale, offsetX, offsetY } = this.transform;
    return { x: (pointer.x - offsetX) / scale, y: (pointer.y - offsetY) / scale };
  }

  controlAt(p) {
    // Small targets get padding up to the 48 px minimum.
    return this.controls.find((c) => !c.disabled && inRect(p, c.rect, Math.max(0, (HIT.min - Math.min(c.rect.width, c.rect.height)) / 2)));
  }

  handlePointerDown(pointer) {
    const c = this.controlAt(this.toDesign(pointer));
    if (c) {
      this.pressed.set(pointer.id, c.id);
      this.pressT.set(c.id, 1);
    }
    return true;
  }

  handlePointerMove() {
    return true;
  }

  handlePointerUp(pointer, game) {
    const id = this.pressed.get(pointer.id);
    this.pressed.delete(pointer.id);
    if (!id) return true;
    const c = this.controlAt(this.toDesign(pointer));
    if (c && c.id === id) {
      game?.eventBus?.emit("ui_click", { source: id });
      c.onPress(game ?? this.game);
    }
    return true;
  }

  handlePointerCancel(pointer) {
    this.pressed.delete(pointer.id);
    return true;
  }

  // Draw helpers ------------------------------------------------------------
  beginBox(ctx) {
    const { scale, offsetX, offsetY } = this.transform;
    ctx.save();
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);
    // Faint stage light so the black has value.
    const g = ctx.createRadialGradient(DESIGN_BOX.width / 2, DESIGN_BOX.height * 0.35, 10, DESIGN_BOX.width / 2, DESIGN_BOX.height * 0.35, DESIGN_BOX.width * 0.6);
    g.addColorStop(0, withAlpha(COLORS.structure, 0.07));
    g.addColorStop(1, withAlpha(COLORS.structure, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, DESIGN_BOX.width, DESIGN_BOX.height);
  }

  endBox(ctx) {
    ctx.restore();
  }

  withPress(ctx, c, paint) {
    const t = this.pressT.get(c.id) ?? 0;
    const s = 1 - (1 - MOTION.pressScale) * t;
    const cx = c.rect.x + c.rect.width / 2;
    const cy = c.rect.y + c.rect.height / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.translate(-cx, -cy);
    paint();
    ctx.restore();
  }

  // Primary: the one accent button. Secondary: outline. Sub text sits under the main text.
  button(ctx, c, text, sub = "", kind = c.kind ?? "secondary") {
    this.withPress(ctx, c, () => {
      const r = c.rect;
      const cx = r.x + r.width / 2;
      const cy = r.y + r.height / 2;
      if (kind === "primary") {
        ctx.save();
        ctx.shadowColor = COLORS.accentGlow;
        ctx.shadowBlur = 32;
        panel(ctx, r, { fill: COLORS.accent, stroke: null, radius: RADII.control });
        ctx.restore();
        label(ctx, text, cx, sub ? cy - 9 : cy + 1, { size: 24, display: true, color: COLORS.accentInk, align: "center" });
        if (sub) label(ctx, sub, cx, cy + 17, { size: 11, color: COLORS.accentInk, align: "center" });
      } else {
        panel(ctx, r, { fill: COLORS.surface2, stroke: c.highlight ? COLORS.accent : COLORS.lineStrong, radius: RADII.control, width: c.highlight ? 2 : 1 });
        label(ctx, text, cx, sub ? cy - 8 : cy + 1, { size: sub ? 13 : 13, color: c.disabled ? COLORS.dim : COLORS.text, align: "center" });
        if (sub) label(ctx, sub, cx, cy + 10, { size: 11, color: c.subColor ?? COLORS.muted, align: "center" });
      }
    });
  }

  roundIcon(ctx, c, paintGlyph) {
    this.withPress(ctx, c, () => {
      const r = c.rect;
      ctx.beginPath();
      ctx.arc(r.x + r.width / 2, r.y + r.height / 2, r.width / 2, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.surface2;
      ctx.fill();
      ctx.strokeStyle = COLORS.lineStrong;
      ctx.lineWidth = 1;
      ctx.stroke();
      paintGlyph(r.x + r.width / 2, r.y + r.height / 2);
    });
  }

  // Creatures on the WebGL overlay. actors: [{ slot, heroId, x, feetY (design px), facing, dim, rim, win, glowUp, trim }]
  // rigHeight: feet to the top of the hit box, in design px. rim: hex colour (default the player's red). win: true plays
  // the full win once. glowUp and trim: see HeroLayer.render.
  renderHeroes(game, rigHeight, actors) {
    if (!heroLayer.isAvailable()) return false;
    const { scale, offsetX, offsetY } = this.transform;
    return heroLayer.safeRender({
      width: this.width,
      height: this.height,
      dpr: Number(game?.dpr) || 1,
      unitPx: (rigHeight * scale) / HERO_RIG_HEIGHT_UNITS,
      nowMs: nowMs(),
      reduceFlashing: this.reduceFlashing,
      actors: actors.map((a) => ({
        slot: a.slot,
        heroId: a.heroId,
        x: offsetX + a.x * scale,
        y: offsetY + a.feetY * scale,
        facing: a.facing,
        rimColor: a.rim,
        dim: a.dim,
        win: a.win,
        glowUp: a.glowUp,
        trim: a.trim,
      })),
    });
  }

  // A soft spotlight cone and floor ellipse behind a fighter (2D, under the WebGL rig).
  spotlight(ctx, x, feetY, h, color = COLORS.structure, strength = 0.14) {
    const top = feetY - h * 1.9;
    const g = ctx.createLinearGradient(0, top, 0, feetY);
    g.addColorStop(0, withAlpha(color, 0));
    g.addColorStop(1, withAlpha(color, strength));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - 22, top);
    ctx.lineTo(x + 22, top);
    ctx.lineTo(x + h * 0.62, feetY);
    ctx.lineTo(x - h * 0.62, feetY);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, feetY, h * 0.55, 9, 0, 0, Math.PI * 2);
    ctx.fillStyle = withAlpha(color, strength * 1.4);
    ctx.fill();
  }
}

export function speakerGlyph(ctx, cx, cy, on) {
  ctx.fillStyle = COLORS.text;
  ctx.beginPath();
  ctx.moveTo(cx - 9, cy - 4);
  ctx.lineTo(cx - 5, cy - 4);
  ctx.lineTo(cx, cy - 9);
  ctx.lineTo(cx, cy + 9);
  ctx.lineTo(cx - 5, cy + 4);
  ctx.lineTo(cx - 9, cy + 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = COLORS.text;
  ctx.lineWidth = 1.8;
  if (on) {
    ctx.beginPath();
    ctx.arc(cx + 2, cy, 5, -0.9, 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 2, cy, 9, -0.9, 0.9);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(cx + 4, cy - 5);
    ctx.lineTo(cx + 12, cy + 5);
    ctx.moveTo(cx + 12, cy - 5);
    ctx.lineTo(cx + 4, cy + 5);
    ctx.stroke();
  }
}
