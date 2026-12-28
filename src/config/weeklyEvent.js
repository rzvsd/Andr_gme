// The weekly event (T-408, A-408): an island that changes every Monday. Everybody in the world gets the same one that week:
// one twist (a weapon in every hand), three duels and one reward, a colour for a hero that nothing else in the game gives.
// Three wins, one on each stop, give the reward. Nothing is lost by missing a week: every colour comes back, and who has
// it already gets coins in its place. Only the strength of the robots is the player's own (config/eventDuel.js).
// Pure rules over the save and a day of the phone's calendar, as the Daily Duel; no clock, no storage.

import { ROSTER } from "../hero/roster.js";
import { createDice, hashString } from "../utils/seeded.js";

export const EVENT_DUELS = 3;
export const EVENT_FROM = 3; // matches played before the event opens: the first minutes have enough that is new
// duel: a duel won for the first time, loss: a lost one, again: a won one once more, big: in place of a colour the player has.
// The island of the player raises them, as every pay (progress.js islandPay).
export const EVENT_COINS = Object.freeze({ duel: 40, loss: 15, again: 20, big: 150 });

// The twists take turns, one a week. arm: the weapon every fighter starts each round with, and the only one on the map.
// The order is part of the calendar: a new one goes at the end.
export const EVENT_TWISTS = Object.freeze([
  { id: "bombs", label: "BOMB PARTY", line: "BOMBS FOR EVERYBODY", arm: "popper" },
  { id: "firefly", label: "FIREFLY NIGHT", line: "SHOTS FLY TO LIGHT", arm: "firefly" },
  { id: "bouncy", label: "BOUNCY SHOTS", line: "OFF THE WALLS", arm: "bouncer" },
  { id: "double", label: "DOUBLE SHOTS", line: "TWO IN A ROW", arm: "twin" },
  { id: "laser", label: "LASER WEEK", line: "SUPER FAST SHOTS", arm: "lance" },
  { id: "spy", label: "SPY WEEK", line: "NO NOISE, NO LAMPS", arm: "quiet", lampsOff: true },
  { id: "punch", label: "PUNCH WEEK", line: "SHOTS BREAK THROUGH", arm: "punch" },
].map(Object.freeze));

// The colours of the event, in turns too (hero/dots/world.js COLOURS).
export const EVENT_COLOURS = Object.freeze(["neon", "melon", "silver"]);
const EVENT_MAPS = Object.freeze(["tower", "warehouse", "spire"]);

const DAY = 86400000;
const FIRST_WEEK = Date.UTC(2026, 11, 21); // event #1: the week of Monday 2026-12-21
const at = (key) => {
  const [y, m, d] = key.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
const sinceMonday = (key) => (new Date(at(key)).getUTCDay() + 6) % 7;

// The Monday of the week a day lies in, as a day key: the name of that week. key: dayKey() of config/progress.js.
export const weekKey = (key) => new Date(at(key) - sinceMonday(key) * DAY).toISOString().slice(0, 10);
export const eventNumber = (key) => Math.round((at(weekKey(key)) - FIRST_WEEK) / (7 * DAY)) + 1;
// Days until the next event, today counted: 7 on a Monday, 1 on a Sunday.
export const daysLeft = (key) => 7 - sinceMonday(key);

const turn = (list, n) => list[((n % list.length) + list.length) % list.length]; // also for a phone whose clock stands before event #1

// The event of the week of a day: the same for every player.
export function eventFor(key) {
  const week = weekKey(key);
  const n = eventNumber(key) - 1;
  const dice = createDice(hashString(`event:${week}`));
  const heroes = dice.shuffle(ROSTER.filter((c) => c.ready && !c.secret).map((c) => c.id));
  return Object.freeze({
    week, number: n + 1, twist: turn(EVENT_TWISTS, n), colour: turn(EVENT_COLOURS, n),
    // creatures: who waits there, and who comes when that is the hero of the player (a cast of three: the next one)
    duels: Object.freeze(dice.shuffle(EVENT_MAPS).map((map, i) => Object.freeze({ map, creatures: Object.freeze([heroes[i], heroes[i + EVENT_DUELS] ?? heroes[(i + 1) % heroes.length]]) }))),
  });
}

// How far the player is in the event of a week: { week, wins, losses }. losses: on the duel that comes next, they make its
// robot weaker. The save holds the last event played; any other week starts at nothing.
export const eventOf = (progress, week) => (progress.event.week === week ? progress.event : { week, wins: 0, losses: 0 });
export const eventOpen = (progress) => progress.matches >= EVENT_FROM;
export const eventWon = (event) => event.wins >= EVENT_DUELS;
export const eventNext = (event) => Math.min(EVENT_DUELS, event.wins + 1); // the duel that comes next, or the last one
// Days until a colour can be won again: 0 while it is the reward of this week.
export function daysUntil(colour, key) {
  const n = eventNumber(key) - 1;
  const weeks = EVENT_COLOURS.findIndex((_, i) => turn(EVENT_COLOURS, n + i) === colour);
  return weeks ? daysLeft(key) + (weeks - 1) * 7 : 0;
}

// Reads the field from a save. A week has the name of its Monday.
export function cleanEvent(raw, isDay) {
  const count = (n, max) => Math.min(max, Math.max(0, Math.floor(Number(n)) || 0));
  if (!isDay(raw?.week) || weekKey(raw.week) !== raw.week) return { week: null, wins: 0, losses: 0 };
  return { week: raw.week, wins: count(raw.wins, EVENT_DUELS), losses: count(raw.losses, 99) };
}

// Writes a match of the event into `state` (a copy the caller owns) and says what it changed. played: { week, duel } as the
// match began, so a duel that ends after midnight on Sunday still counts for its own week. A won duel gives nothing twice.
// first: this win counts; gift: the colour is won now; big: the coins in its place.
export function recordEvent(state, played, won) {
  const now = eventOf(state, played.week);
  const next = !eventWon(now) && played.duel === now.wins + 1;
  const first = won && next;
  const wins = now.wins + (first ? 1 : 0);
  state.event = { week: played.week, wins, losses: next && !won ? now.losses + 1 : first ? 0 : now.losses };
  const { colour } = eventFor(played.week);
  const last = first && wins === EVENT_DUELS;
  const has = state.unlocked.includes(`palette:${colour}`);
  return { week: played.week, duel: played.duel, wins, first, gift: last && !has ? colour : null, big: last && has };
}
