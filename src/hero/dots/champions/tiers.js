import { CHAMPION_LOOKS } from "./index.js";

// The stronger looks of a champion: every eight islands it comes back in new colours and brighter glow. A tier def keeps
// the id of its champion, so it shares the mesh and the shader; only its palette and its size change.
// Tier 2 and 3 are hand-picked per champion; after that the hue turns a little more with each tier.
const PALS = {
  krag: [["#2c2f3f", "#33d6ff", "#1c1f2c", "#a8f3ff"], ["#3a2a12", "#ffd23a", "#22180a", "#fff0a8"]],
  bolt: [["#4a2a6a", "#ff4ad8", "#2e1a46", "#ffc2f2"], ["#1d1d22", "#ff3b2f", "#121216", "#ffb0a8"]],
  eclipse: [["#101c30", "#2fd8ff", "#16243c", "#c8f6ff"], ["#2a0d0d", "#c6ff3a", "#3a1414", "#f0ffb0"]],
  crater: [["#2e3345", "#ffcf3a", "#1a1d2a", "#ff5a3a"], ["#e8d9a8", "#2fc8ff", "#9a7a2a", "#ff3b6b"]],
  frost: [["#b07aff", "#f4e8ff", "#5a2fb0", "#e2ccff"], ["#262a3a", "#7fffd4", "#14182a", "#c8fff0"]],
  viper: [["#1f6a3a", "#ff8a1a", "#123f22", "#ffd23a"], ["#1a1a1a", "#ff2f4a", "#0d0d0d", "#2fffd0"]],
  maw: [["#0c2a2a", "#2fffb0", "#14504a", "#ff4ad8"], ["#2a0c0c", "#ff7a1a", "#5a1a14", "#ffe23a"]],
  zorg: [["#ff5ac8", "#2fd8ff", "#3a2a56", "#c8b0ff"], ["#ffd23a", "#ff3b3b", "#2a2a2a", "#3a3a3a"]],
};
export const TIER_PALS = Object.freeze(PALS);

const hex = (r, g, b) => `#${[r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("")}`;
function turnHue(h, deg) {
  const n = parseInt(h.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  // rotation about the grey axis
  const k = (1 - c) / 3, q = Math.sqrt(1 / 3) * s;
  return hex(r * (c + k) + g * (k - q) + b * (k + q), r * (k + q) + g * (c + k) + b * (k - q), r * (k - q) + g * (k + q) + b * (c + k));
}

const cache = new Map();
// The def of a champion at a tier (1 = as made). Null for an unknown id.
export function tierLook(id, tier = 1) {
  const base = CHAMPION_LOOKS.find((d) => d.id === id);
  if (!base) return null;
  const t = Math.max(1, Math.floor(Number(tier)) || 1);
  if (t === 1) return base;
  const key = `${id}-${t}`;
  if (!cache.has(key)) {
    const hand = PALS[id]?.[t - 2];
    const pal = hand ?? PALS[id][1].map((h) => turnHue(h, (t - 3) * 47));
    cache.set(key, { ...base, pal, tier: t, size: base.size * Math.min(1.12, 1 + 0.03 * (t - 1)) }); // not frozen: body.js keeps its lists on the def
  }
  return cache.get(key);
}

// "krag" or "krag-3" in; its def out, or null.
export function lookOfId(lookId) {
  const [id, tier] = String(lookId ?? "").split("-");
  return tierLook(id, tier ? Number(tier) : 1);
}
