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
// (an ellipse of r by 0.35 r). All lines together are as long as that ellipse (4.49 r), so one line width gives one area.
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
  spark(ctx, x, y, r) {
    for (let i = 0; i < 8; i += 1) {
      const a = ((i + 0.5) * Math.PI) / 4;
      const dx = Math.cos(a) * r;
      const dy = Math.sin(a) * r * FLAT;
      ctx.moveTo(x + dx * 0.2175, y + dy * 0.2175);
      ctx.lineTo(x + dx, y + dy);
    }
  },
});
