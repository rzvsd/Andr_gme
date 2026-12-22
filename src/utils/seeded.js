// Numbers from a seed: the same seed gives the same numbers on every phone. The Daily Duel (config/progress.js), the
// levels (config/levels.js) and the map maker (tower/mapMaker.js) draw from these.

export function hashString(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Small seeded generator (mulberry32).
export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The rolls the makers use. Only + - * / and rounding, so every browser gives the same result.
export function createDice(seed) {
  const next = seededRandom(seed);
  const int = (a, b) => a + Math.floor(next() * (b - a + 1));
  return {
    next,
    int, // a whole number from a to b, both included
    chance: (p) => next() < p,
    pick: (list) => list[int(0, list.length - 1)],
    shuffle(list) {
      const out = [...list];
      for (let i = out.length - 1; i > 0; i -= 1) {
        const j = int(0, i);
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
  };
}
