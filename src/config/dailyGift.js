// The daily gift (T-407): coins once a day, in the bubble of Home. Every seventh gift is a big one. The seven count the
// gifts that were taken, not days in a row, so a missed day takes nothing away and no word speaks of it. There is nothing
// to buy and nothing is drawn by chance: the bubble says what is in it before the tap. It waits until the first match is
// played, so a new player sees PLAY first. "A day" is the day of the phone, as for the Daily Duel.

import { NEXT } from "../ui/words.js";
import { islandPay, nextLevel } from "./progress.js";

export const DAILY_GIFT = Object.freeze({ coins: 30, big: 100, every: 7 }); // on the first island; it grows as the pay of a match does

export const giftDue = (p, key) => p.matches > 0 && p.gift.day !== key;

// What the next gift is: { n: 1 to 7, big, coins }.
export function nextGift(p) {
  const n = (p.gift.taken % DAILY_GIFT.every) + 1;
  const big = n === DAILY_GIFT.every;
  return { n, big, coins: Math.round(((big ? DAILY_GIFT.big : DAILY_GIFT.coins) * islandPay(nextLevel(p))) / 5) * 5 };
}

// Takes the gift of the day: { state, gift }, or null when there is none.
export function takeGift(prev, key) {
  if (!giftDue(prev, key)) return null;
  const gift = nextGift(prev);
  return { state: { ...prev, coins: prev.coins + gift.coins, gift: { day: key, taken: prev.gift.taken + 1 } }, gift };
}

// The line of the bubble, in the shape of nextThing(). It leads nowhere: the tap takes the gift.
const line = (id, lines, picture) => ({ id: `present:${id}`, kind: "present", lines, picture: { kind: "present", id: picture }, target: null });
export function giftThing(p, key) {
  if (!giftDue(p, key)) return null;
  const { n, big, coins } = nextGift(p);
  return line(key, [(big ? NEXT.bigGift : NEXT.dailyGift)(n, DAILY_GIFT.every), NEXT.coins(coins)], "wrapped");
}
// After it was taken, for a moment: when the next one comes.
export const tomorrowThing = (p) => line("tomorrow", [nextGift(p).big ? NEXT.bigOne : NEXT.nextOne, NEXT.tomorrow], "open");
