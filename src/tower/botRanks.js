// Bot ranks: the bot gets sharper as the player wins (progress.js moves the rank). Index = rank (ROOKIE .. LEGEND in
// src/config/progress.js). Every rank hunts: it always knows about where the player is, unless the player hides in a locker.
// reaction: seconds from seeing the player to the first shot. shootEvery: seconds between shots. hesitate: chance to let
// a shot pass. hear: how far it hears quiet steps. sight: how far it sees in the dark. range: how far it shoots.
// pickupChance: chance to go for a weapon. track: seconds between two looks at where the player is. fuzz: how far that
// look can be wrong. dodge: chance to jump over a shot.

const RANKS = [
  { reaction: 0.45, shootEvery: 0.5, hesitate: 0.12, hear: 14, sight: 8, range: 14, pickupChance: 0.2, track: 2.2, fuzz: 2.2, dodge: 0.2 },
  { reaction: 0.4, shootEvery: 0.46, hesitate: 0.09, hear: 15, sight: 8.5, range: 15, pickupChance: 0.25, track: 2, fuzz: 2, dodge: 0.27 },
  { reaction: 0.37, shootEvery: 0.44, hesitate: 0.07, hear: 17, sight: 9, range: 16, pickupChance: 0.3, track: 1.7, fuzz: 1.7, dodge: 0.33 },
  { reaction: 0.33, shootEvery: 0.41, hesitate: 0.05, hear: 19, sight: 10, range: 18, pickupChance: 0.35, track: 1.3, fuzz: 1.2, dodge: 0.41 },
  { reaction: 0.28, shootEvery: 0.37, hesitate: 0.03, hear: 21, sight: 11, range: 20, pickupChance: 0.4, track: 0.9, fuzz: 0.6, dodge: 0.5 },
  { reaction: 0.21, shootEvery: 0.32, hesitate: 0.01, hear: 24, sight: 12, range: 22, pickupChance: 0.45, track: 0.5, fuzz: 0, dodge: 0.6 },
].map(Object.freeze);

export const BOT_RANK_COUNT = RANKS.length;

export function botParams(rank = 0) {
  const i = Math.max(0, Math.min(RANKS.length - 1, Math.round(Number(rank) || 0)));
  return RANKS[i];
}

// The levels (config/levels.js) grow a rival in small steps: `power` 0..5 lies between two ranks, and above 5 (LEGEND)
// it goes on toward MASTER at 9. Under 0 it goes down toward NOVICE at -1 and TRAINEE at -3: the first islands. A child
// on a phone aims, turns and fires far slower than a robot brain (T-420: robots of -1 beat the owner on the first
// levels), so a TRAINEE waits a second before its first shot, lets half its chances pass, sees and shoots close only and
// loses the player for seconds. It still hunts and shoots.
const MASTER = { reaction: 0.14, shootEvery: 0.27, hesitate: 0, hear: 28, sight: 13.5, range: 24, pickupChance: 0.5, track: 0.3, fuzz: 0, dodge: 0.8 };
const NOVICE = { reaction: 0.6, shootEvery: 0.56, hesitate: 0.2, hear: 12, sight: 7.5, range: 13, pickupChance: 0.15, track: 2.6, fuzz: 2.8, dodge: 0.12 };
const TRAINEE = { reaction: 1.1, shootEvery: 0.85, hesitate: 0.5, hear: 8, sight: 5.5, range: 9, pickupChance: 0.05, track: 4.5, fuzz: 5, dodge: 0 };
export const POWER_MAX = 9;
export const POWER_MIN = -3;
const NOVICE_AT = -1;

const blendRows = (a, b, t) => Object.fromEntries(Object.keys(a).map((key) => [key, a[key] + (b[key] - a[key]) * t]));

export function powerParams(power = 0) {
  const p = Math.max(POWER_MIN, Math.min(POWER_MAX, Number(power) || 0));
  if (p < NOVICE_AT) return blendRows(TRAINEE, NOVICE, (p - POWER_MIN) / (NOVICE_AT - POWER_MIN));
  if (p < 0) return blendRows(NOVICE, RANKS[0], p - NOVICE_AT);
  const top = RANKS.length - 1;
  const i = Math.min(top, Math.floor(p));
  const a = RANKS[i], b = i === top ? MASTER : RANKS[i + 1];
  const t = i === top ? (p - top) / (POWER_MAX - top) : p - i;
  return blendRows(a, b, t);
}
