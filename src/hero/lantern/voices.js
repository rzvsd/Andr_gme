import { CREATURES } from "./creatures.js";

// Voices and tells of the creatures (DDC 6): colour only. Every preset sounds with one peak gain (the presets are in
// src/audio/synthAudio.js), and every tell mark has the same ink, life and alpha. Only the sound and the shape differ.

// The SFX name of a preset. The prefix keeps it apart from the map sounds ("pop" and "fizz" are both).
export const voiceSfx = (preset) => `voice_${preset}`;

// The SFX of one moment ("shot", "hit", "land", "ko") of a creature, or null for a fighter without a voice.
export function creatureSfx(id, moment) {
  const preset = CREATURES.find((def) => def.id === id)?.sounds[moment];
  return preset ? voiceSfx(preset) : null;
}

// Footstep and landing marks. Each one adds its shape to the path, centred on x, y, inside the plain ripple of radius r
// (an ellipse of r by 0.35 r). All lines together are as long as that ellipse (4.49 r), so one line width gives one area. The
// lines keep clear of each other: where they cross, a small mark would have less ink (tests/versusHeroLayer.test.js).
const FLAT = 0.35;
export const TELL_MARKS = Object.freeze({
  ring(ctx, x, y, r) {
    ctx.moveTo(x + r, y);
    ctx.ellipse(x, y, r, r * FLAT, 0, 0, Math.PI * 2);
  },
  ember(ctx, x, y, r) {
    const dot = r * 0.0893;
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      const cx = x + Math.cos(a) * (r - dot);
      const cy = y + Math.sin(a) * (r * FLAT - dot);
      ctx.moveTo(cx + dot, cy);
      ctx.ellipse(cx, cy, dot, dot, 0, 0, Math.PI * 2);
    }
  },
  soot(ctx, x, y, r) {
    for (const at of [-0.94, 0.28]) ctx.rect(x + at * r, y - r * 0.23, r * 0.66, r * 0.4627);
  },
  // two small bursts of three ticks; the inner ticks end 0.2 r apart
  spark(ctx, x, y, r) {
    for (const at of [-0.55, 0.55]) {
      for (const side of [-1, 0, 1]) {
        ctx.moveTo(x + (at + side * 0.15) * r, y + FLAT * r);
        ctx.lineTo(x + (at + side * 0.45) * r, y - FLAT * r);
      }
    }
  },
  // two leaves, tip to tip
  leaf(ctx, x, y, r) {
    for (const way of [-1, 1]) {
      ctx.moveTo(x + way * 0.04 * r, y);
      for (let i = 1; i <= 12; i += 1) {
        const a = (i * Math.PI) / 6;
        ctx.lineTo(x + way * (0.52 - 0.48 * Math.cos(a)) * r, y - 0.243 * Math.sin(a) * Math.abs(Math.sin(a)) ** 0.4 * r);
      }
    }
  },
  // six prints, three a side
  dot(ctx, x, y, r) {
    for (let i = 0; i < 6; i += 1) {
      const cx = x + (-0.8 + i * 0.32) * r;
      const cy = y + (i % 2 ? 0.23 : -0.23) * r;
      ctx.moveTo(cx + 0.119 * r, cy);
      ctx.ellipse(cx, cy, 0.119 * r, 0.119 * r, 0, 0, Math.PI * 2);
    }
  },
  // one fat drop between two small ones
  drop(ctx, x, y, r) {
    for (const [at, size] of [[-0.75, 0.182], [0, 0.35], [0.75, 0.182]]) {
      ctx.moveTo(x + (at + size) * r, y);
      ctx.ellipse(x + at * r, y, size * r, size * r, 0, 0, Math.PI * 2);
    }
  },
  // two cut triangles, one of them on its tip
  gem(ctx, x, y, r) {
    for (const way of [-1, 1]) {
      const at = way * 0.42;
      ctx.moveTo(x + (at - 0.374) * r, y + way * 0.324 * r);
      ctx.lineTo(x + (at + 0.374) * r, y + way * 0.324 * r);
      ctx.lineTo(x + at * r, y - way * 0.324 * r);
      ctx.lineTo(x + (at - 0.374) * r, y + way * 0.324 * r);
    }
  },
});
