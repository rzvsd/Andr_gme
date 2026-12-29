// The superpower of each hero and the upgrades of the workshop (harness/design/hero-hall.md). Pure data and maths: the
// hall and the workshop show it, the match plays it (src/tower/powerMoves.js).
// A power is one of a kind; its `gain` is the one number that the POWER upgrade makes better, one value per step.
import { FIGHTER } from "../tower/towerData.js";
import { CHAMPION_POWERS } from "../hero/championPowers.js";
import { rivals } from "./rivalWord.js";

export const POWERS = Object.freeze({
  dot: { name: "SKY SHIELD", line: "YOUR BUBBLE STOPS EVERY SHOT", gain: { label: "LASTS", unit: " S", steps: [2, 2.4, 2.8, 3.2] } },
  clunk: { name: "METEOR SLAM", line: "JUMPS UP, THEN HITS ALL AROUND", gain: { label: "REACH", unit: " M", steps: [4, 5, 6, 7] } },
  zip: { name: "COMET DASH", line: rivals("FLIES THROUGH SHOTS, HITS ROBOTS"), gain: { label: "FLIES", unit: " M", steps: [7, 8.5, 10, 11.5] } },
  hoop: { name: "RING THROW", line: "THE RING HITS AND COMES BACK", gain: { label: "FLIES", unit: " M", steps: [9, 11, 13, 15] } },
  nap: { name: "MOON SLEEP", line: rivals("ROBOTS NEAR YOU FALL ASLEEP"), gain: { label: "SLEEP", unit: " S", steps: [2.5, 3, 3.5, 4] } },
  nova: { name: "STAR BURST", line: rivals("STARS FLY OUT AND FIND ROBOTS"), gain: { label: "STARS", unit: "", steps: [5, 6, 7, 8] } },
  ray: { name: "SUNRISE", line: rivals("YOU SEE ALL, ROBOTS CANNOT SHOOT"), gain: { label: "SHINES", unit: " S", steps: [2.5, 3, 3.5, 4] } },
  gulp: { name: "BLACK HOLE", line: rivals("PULLS ROBOTS IN AND EATS SHOTS"), gain: { label: "LASTS", unit: " S", steps: [2, 2.5, 3, 3.5] } },
  mochi: { name: "SPORE CAPS", line: rivals("GLOWING CAPS POP UNDER ROBOTS"), gain: { label: "CAPS", unit: "", steps: [3, 4, 5, 6] } },
  hush: { name: "LIGHTS OUT", line: rivals("ONLY YOUR SMILE STAYS. ROBOTS LOSE YOU"), gain: { label: "LASTS", unit: " S", steps: [2, 2.4, 2.8, 3.2] } }, // LIGHTS OUT! only
  bite: { name: "BIG BITE", line: rivals("TEETH FLY OUT, EAT SHOTS, BITE ROBOTS"), gain: { label: "FLIES", unit: " M", steps: [7, 8.5, 10, 11.5] } }, // LIGHTS OUT! only
});

const CHARGE_SECONDS = [16, 14, 12, 10];
const HEARTS = [0, 1]; // more than FIGHTER.hp at the first steps; after them one more each step (heartsOf)
const SPEED = [1, 1.04, 1.08, 1.12];

// The four upgrades, in the order a challenge link holds their steps (config/challenge.js). says: the word before its
// number (POWER has the one of the power); prices: coins for step 1, 2, 3, the first steps. Every upgrade goes on after
// them without end (A-381): each further step costs more (priceAt). POWER, CHARGE and SPEED give less each step (FADE),
// so they never break the match; HEARTS gives one heart a step at a steep price. Hearts decide champion matches most
// (stream L, harness/evidence/T-371): a champion gets one more heart every 4 islands, and the heart prices keep a player
// who plays the levels about in step.
export const UPGRADES = Object.freeze([
  { id: "power", name: "POWER", prices: [60, 140, 280], endless: true },
  { id: "charge", name: "CHARGE", says: "READY IN", prices: [60, 140, 280], endless: true },
  { id: "hearts", name: "HEARTS", says: "YOU HAVE", prices: [200], endless: true },
  { id: "speed", name: "SPEED", says: "FASTER", prices: [60, 140, 280], endless: true },
].map(Object.freeze));
const track = (id) => UPGRADES.find((u) => u.id === id);

// The most steps a save or a link may hold for one upgrade: far past what play reaches (step 100 costs 6120 coins).
// HEARTS has its own: a match with more hit points than this has no end in sight.
export const STEPS_LIMIT = 9999;
// After the first steps every further step gives FADE of what the step before it gave: the gains shrink and add up to a
// ceiling, CEILING more first steps of gain (a power, a charge time and a speed stay possible in the match).
export const FADE = 0.95;
const CEILING = 4;
const fade = (extra) => CEILING * (1 - FADE ** extra); // how many first steps of gain the steps after them add
const CHARGE_FLOOR = 6; // seconds: the ring never fills faster (10 S at the last first step, minus 2 S a step, CEILING x 0.5 S)
const SPEED_TOP = 1.24; // the fastest a hero runs (1.12 at the last first step, plus CEILING x 0.03)

// The power of a hero: the eight of the family, or one added later (a champion's, addPowers). An unknown id gets a plain
// power, so that nothing that reads it breaks.
const MORE_POWERS = new Map();
const PLAIN_POWER = Object.freeze({ name: "POWER", line: "", gain: Object.freeze({ label: "POWER", unit: "", steps: Object.freeze([1, 1.2, 1.4, 1.6]) }) });
export const powerOf = (hero) => POWERS[hero] ?? MORE_POWERS.get(hero) ?? MORE_POWERS.get(String(hero ?? "").split("-")[0]) ?? PLAIN_POWER; // "krag-2": a champion's tier
// Adds powers shaped like POWERS (the champions of src/hero/championPowers.js); one of the family is never replaced.
export function addPowers(entries) {
  for (const [id, power] of Object.entries(entries ?? {})) if (!Object.hasOwn(POWERS, id)) MORE_POWERS.set(id, power);
}

// The steps of one hero as bought and saved: { power, charge, hearts, speed }, each 0 or more. Any hero id.
export function ownSteps(progress, hero) {
  const saved = progress?.upgrades?.[hero] ?? {};
  return Object.fromEntries(UPGRADES.map((u) => [u.id, Math.min(stepsMax(u.id), Math.max(0, Math.floor(Number(saved[u.id]) || 0)))]));
}

// A fair start (T-420): a new hero, or a beaten champion put in use, never starts weaker than the player already is. Each
// upgrade of a hero is at least FAIR_SHARE of the most steps any other hero has bought of it; the Workshop sells the steps
// after that. Before, a hero opened at no upgrades, so a new hero felt weaker than the old one (owner, 2026-12-25).
export const FAIR_SHARE = 0.75;
export function fairSteps(progress, hero) {
  const all = progress?.upgrades ?? {};
  return Object.fromEntries(UPGRADES.map((u) => [u.id, Math.floor(FAIR_SHARE * Math.max(0, ...Object.keys(all).filter((id) => id !== hero).map((id) => ownSteps(progress, id)[u.id])))]));
}

// The steps of one hero: the bought ones, or its fair start where that is more. Any hero id, a champion's too.
export function stepsOf(progress, hero) {
  const own = ownSteps(progress, hero), fair = fairSteps(progress, hero);
  return Object.fromEntries(UPGRADES.map((u) => [u.id, Math.max(own[u.id], fair[u.id])]));
}

// What step s + 1 of an upgrade costs (s: the steps it has). The first steps cost their prices; after them the price
// rises by STEP_RISE a step: 300, 360, 420 ...; a heart after the first costs HEART_PRICE x s: 800, 1600, 2400 ...
// Both rise in a straight line, as the pay of an island does (ISLAND_PAY_STEP), so the coins of one island always buy
// a few steps, however far the player is (T-399: a dearer rise bought nothing on island 30; harness/evidence/T-399).
// Null past the last step.
export const HEART_PRICE = 800;
export const STEP_RISE = 60;
export function priceAt(id, s) {
  const u = track(id);
  if (s < u.prices.length) return u.prices[s];
  if (!u.endless || s >= stepsMax(id)) return null;
  if (id === "hearts") return HEART_PRICE * s;
  return 120 + STEP_RISE * s;
}
// A power that counts (STAR BURST's stars) ends at its first steps: the match draws that many and no more
// (src/tower/powerMoves.js makes its stars before the match). Its other upgrades go on.
export const countsPower = (hero) => powerOf(hero).gain.unit === "";
const ends = (id, hero, s) => id === "power" && hero !== undefined && countsPower(hero) && s >= firstSteps(id);
// What the next step costs; null when the upgrade is full. hero: the hero it is for, when it may be one whose power counts.
export const priceOf = (steps, id, hero) => (ends(id, hero, steps[id]) ? null : priceAt(id, steps[id]));
export const HEARTS_LIMIT = 95; // 100 hit points
export const stepsMax = (id) => (!track(id).endless ? track(id).prices.length : id === "hearts" ? HEARTS_LIMIT : STEPS_LIMIT);
export const firstSteps = (id) => track(id).prices.length; // the steps with a price of their own, shown as pips
export const heroLevel = (steps) => 1 + Object.values(steps).reduce((sum, n) => sum + n, 0); // LEVEL 1, 2 ... on the pods
export const HERO_LEVEL_MAX = Infinity; // the upgrades never end
export const HERO_LEVEL_FIRST = 1 + UPGRADES.reduce((sum, u) => sum + u.prices.length, 0); // LEVEL 11: every first step

// Every first step is bought: the hero is as strong as it gets for its price. Further steps are still there to buy.
export const isFull = (steps) => UPGRADES.every((u) => steps[u.id] >= u.prices.length);

// Which of these heroes to upgrade next: the first with a step the coins can pay, else the first that is not full.
// Null when all are full.
export function nextToUpgrade(progress, heroes) {
  const left = heroes.filter((id) => !isFull(stepsOf(progress, id)));
  const pays = (id) => UPGRADES.some((u) => (priceOf(stepsOf(progress, id), u.id, id) ?? Infinity) <= progress.coins);
  return left.find(pays) ?? left[0] ?? null;
}

// The numbers an upgrade gives at step s, as the match uses them.
export function powerValue(hero, s) {
  const { steps, unit } = powerOf(hero).gain;
  const last = steps.length - 1;
  if (s <= last) return steps[s];
  if (unit === "") return steps[last]; // a count ends at its first steps (countsPower), also for a link that says more
  return steps[last] + (steps[last] - steps[last - 1]) * fade(s - last);
}
export function chargeSeconds(s) {
  const last = CHARGE_SECONDS.length - 1;
  return s <= last ? CHARGE_SECONDS[s] : CHARGE_SECONDS[last] - ((CHARGE_SECONDS[last] - CHARGE_FLOOR) * fade(s - last)) / CEILING;
}
export function speedOf(s) {
  const last = SPEED.length - 1;
  return s <= last ? SPEED[s] : SPEED[last] + ((SPEED_TOP - SPEED[last]) * fade(s - last)) / CEILING;
}
const heartsOf = (s) => (s < HEARTS.length ? HEARTS[s] : HEARTS.at(-1) + s - (HEARTS.length - 1)); // one more a step

// What an upgrade gives, in words. says: "LASTS", "READY IN"; gainText: its number at a step, "2.5 S", "14 S", "6", "+8%".
// Far up the gains are small, so the number keeps as many digits as it takes to differ from the next step's.
export const gainSays = (hero, id) => (id === "power" ? powerOf(hero).gain.label : track(id).says);
const valueAt = (hero, id, s) => (id === "power" ? powerValue(hero, s) : id === "charge" ? chargeSeconds(s) : id === "speed" ? (speedOf(s) - 1) * 100 : FIGHTER.hp + heartsOf(s));
function digits(hero, id, s) {
  for (let d = id === "speed" ? 0 : 1; d < 3; d += 1) {
    const round = (v) => Math.round(v * 10 ** d);
    if (round(valueAt(hero, id, s)) !== round(valueAt(hero, id, s + 1)) && round(valueAt(hero, id, s)) !== round(valueAt(hero, id, Math.max(0, s - 1)))) return d;
  }
  return 2;
}
const num = (v, d) => String(Number(v.toFixed(d)));
// bonus: hearts the hero has on top of its steps (config/heroStrength.js), shown in the number of HEARTS.
export function gainText(hero, id, step, { bonus = 0 } = {}) {
  const v = valueAt(hero, id, step) + (id === "hearts" ? bonus : 0);
  if (id === "hearts") return String(v);
  if (id === "power" && powerOf(hero).gain.unit === "") return String(v);
  const d = step <= firstSteps(id) ? 1 : digits(hero, id, step);
  if (id === "speed") return `+${num(v, step <= firstSteps(id) ? 0 : d)}%`;
  return `${num(v, d)}${id === "power" ? powerOf(hero).gain.unit : " S"}`;
}

export const NO_STEPS = Object.freeze(Object.fromEntries(UPGRADES.map((u) => [u.id, 0])));

// What the hero brings into a match. steps: its upgrades there, when they are not the bought ones (the Daily has none, a
// friend's challenge those of its link). Always finite numbers, whatever the steps.
export function kitOf(progress, hero, { steps = stepsOf(progress, hero) } = {}) {
  const at = (id) => Math.min(stepsMax(id), Math.max(0, Math.floor(Number(steps[id]) || 0)));
  return {
    hero, value: powerValue(hero, at("power")), chargeSeconds: chargeSeconds(at("charge")), hearts: heartsOf(at("hearts")), speed: speedOf(at("speed")),
  };
}

// The champions of the ladder (stream B) are heroes too once beaten: their powers, their upgrades.
addPowers(CHAMPION_POWERS);
