// Bot ranks: the bot gets sharper as the player wins (progress.js moves the rank). Each rank differs in how fast
// it shoots after it sees the player, how often it hesitates, how far it hears quiet steps and how far it sees
// in the dark. Index = rank (ROOKIE .. LEGEND in src/config/progress.js).

const RANKS = [
  { reaction: 1.0, shootEvery: 1.8, hesitate: 0.45, hear: 6, sight: 3, range: 10, pickupChance: 0.2 },
  { reaction: 0.8, shootEvery: 1.5, hesitate: 0.3, hear: 9, sight: 4, range: 12, pickupChance: 0.3 },
  { reaction: 0.62, shootEvery: 1.25, hesitate: 0.2, hear: 12, sight: 5, range: 14, pickupChance: 0.4 },
  { reaction: 0.5, shootEvery: 1.1, hesitate: 0.12, hear: 14, sight: 5, range: 16, pickupChance: 0.45 },
  { reaction: 0.4, shootEvery: 0.95, hesitate: 0.06, hear: 17, sight: 6, range: 17, pickupChance: 0.5 },
  { reaction: 0.3, shootEvery: 0.8, hesitate: 0, hear: 20, sight: 6, range: 18, pickupChance: 0.55 },
].map(Object.freeze);

export const BOT_RANK_COUNT = RANKS.length;

export function botParams(rank = 0) {
  const i = Math.max(0, Math.min(RANKS.length - 1, Math.round(Number(rank) || 0)));
  return RANKS[i];
}

// The levels (config/levels.js) grow a rival in small steps: `power` 0..5 lies between two ranks, and above 5 (LEGEND)
// it goes on toward MASTER at 9, which is still slower than a good player's first shot.
const MASTER = { reaction: 0.22, shootEvery: 0.62, hesitate: 0, hear: 26, sight: 7, range: 22, pickupChance: 0.75 };
export const POWER_MAX = 9;

export function powerParams(power = 0) {
  const p = Math.max(0, Math.min(POWER_MAX, Number(power) || 0));
  const top = RANKS.length - 1;
  const i = Math.min(top, Math.floor(p));
  const a = RANKS[i], b = i === top ? MASTER : RANKS[i + 1];
  const t = i === top ? (p - top) / (POWER_MAX - top) : p - i;
  return Object.fromEntries(Object.keys(a).map((key) => [key, a[key] + (b[key] - a[key]) * t]));
}
