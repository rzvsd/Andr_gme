// The superpower of each hero and the upgrades of the workshop (harness/design/hero-hall.md). Pure data and maths: the
// hall and the workshop show it, the match plays it (src/tower/powerMoves.js).
// A power is one of a kind; its `gain` is the one number that the POWER upgrade makes better, one value per step.
import { FIGHTER } from "../tower/towerData.js";

export const POWERS = Object.freeze({
  dot: { name: "SKY SHIELD", line: "YOUR BUBBLE STOPS EVERY SHOT", gain: { label: "LASTS", unit: " S", steps: [2, 2.4, 2.8, 3.2] } },
  clunk: { name: "METEOR SLAM", line: "JUMPS UP, THEN HITS ALL AROUND", gain: { label: "REACH", unit: " M", steps: [4, 5, 6, 7] } },
  zip: { name: "COMET DASH", line: "FLIES THROUGH SHOTS, HITS ROBOTS", gain: { label: "FLIES", unit: " M", steps: [7, 8.5, 10, 11.5] } },
  hoop: { name: "RING THROW", line: "THE RING HITS AND COMES BACK", gain: { label: "FLIES", unit: " M", steps: [9, 11, 13, 15] } },
  nap: { name: "MOON SLEEP", line: "ROBOTS NEAR YOU FALL ASLEEP", gain: { label: "SLEEP", unit: " S", steps: [2.5, 3, 3.5, 4] } },
  nova: { name: "STAR BURST", line: "STARS FLY OUT AND FIND ROBOTS", gain: { label: "STARS", unit: "", steps: [5, 6, 7, 8] } },
  ray: { name: "SUNRISE", line: "YOU SEE ALL, ROBOTS CANNOT SHOOT", gain: { label: "SHINES", unit: " S", steps: [2.5, 3, 3.5, 4] } },
  gulp: { name: "BLACK HOLE", line: "PULLS ROBOTS IN AND EATS SHOTS", gain: { label: "LASTS", unit: " S", steps: [2, 2.5, 3, 3.5] } },
});

const CHARGE_SECONDS = [16, 14, 12, 10];
const HEARTS = [0, 1]; // more than FIGHTER.hp; automatic matches with 2 more hearts were won 98 times in 100: one is the most
const SPEED = [1, 1.04, 1.08, 1.12];

// The four upgrades, in the order a challenge link holds their steps (config/challenge.js). says: the word before its number (POWER has the one of the power); prices: coins for step 1, 2, 3.
export const UPGRADES = Object.freeze([
  { id: "power", name: "POWER", prices: [60, 140, 280] },
  { id: "charge", name: "CHARGE", says: "READY IN", prices: [60, 140, 280] },
  { id: "hearts", name: "HEARTS", says: "YOU HAVE", prices: [200] },
  { id: "speed", name: "SPEED", says: "FASTER", prices: [60, 140, 280] },
]);
const track = (id) => UPGRADES.find((u) => u.id === id);

// The steps of one hero, from the save: { power, charge, hearts, speed }, each 0 or more.
export function stepsOf(progress, hero) {
  const saved = progress?.upgrades?.[hero] ?? {};
  return Object.fromEntries(UPGRADES.map((u) => [u.id, Math.min(u.prices.length, Math.max(0, Math.floor(Number(saved[u.id]) || 0)))]));
}

// What the next step costs; null when the upgrade is full.
export const priceOf = (steps, id) => track(id).prices[steps[id]] ?? null;
export const stepsMax = (id) => track(id).prices.length;
export const heroLevel = (steps) => 1 + Object.values(steps).reduce((sum, n) => sum + n, 0); // LEVEL 1 .. 11 on the pods
export const HERO_LEVEL_MAX = 1 + UPGRADES.reduce((sum, u) => sum + u.prices.length, 0);

// Every upgrade is bought.
export const isFull = (steps) => UPGRADES.every((u) => priceOf(steps, u.id) === null);

// Which of these heroes to upgrade next: the first with a step the coins can pay, else the first that is not full.
// Null when all are full.
export function nextToUpgrade(progress, heroes) {
  const left = heroes.filter((id) => !isFull(stepsOf(progress, id)));
  const pays = (id) => UPGRADES.some((u) => (priceOf(stepsOf(progress, id), u.id) ?? Infinity) <= progress.coins);
  return left.find(pays) ?? left[0] ?? null;
}

// What an upgrade gives, in words. says: "LASTS", "READY IN"; gainText: its number at a step, "2.5 S", "14 S", "6", "+8%".
export const gainSays = (hero, id) => (id === "power" ? POWERS[hero].gain.label : track(id).says);
export function gainText(hero, id, step) {
  if (id === "power") {
    const { steps, unit } = POWERS[hero].gain;
    return `${steps[step]}${unit}`;
  }
  if (id === "charge") return `${CHARGE_SECONDS[step]} S`;
  if (id === "hearts") return String(FIGHTER.hp + HEARTS[step]);
  return `+${Math.round((SPEED[step] - 1) * 100)}%`;
}

export const NO_STEPS = Object.freeze(Object.fromEntries(UPGRADES.map((u) => [u.id, 0])));

// What the hero brings into a match. steps: its upgrades there, when they are not the bought ones (the Daily has none, a
// friend's challenge those of its link).
export function kitOf(progress, hero, { steps = stepsOf(progress, hero) } = {}) {
  return {
    hero, value: POWERS[hero].gain.steps[steps.power], chargeSeconds: CHARGE_SECONDS[steps.charge], hearts: HEARTS[steps.hearts], speed: SPEED[steps.speed],
  };
}
