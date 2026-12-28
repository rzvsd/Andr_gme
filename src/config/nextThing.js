// The one next thing (harness/design/lobby.md 2): what the bubble beside the hero on the lobby says, and where a tap on
// it leads. A pure function of the save and the date. The first rung of this ladder that holds wins:
//   hero     a hero that opened and was not looked at yet          -> the hall, at that hero
//   gift     a toy, a colour, a map, the night lights of a hero
//            or a design, owned and new                            -> the page where it is used, a map at that map
//   upgrade  a step the coins can pay: for the hero in use, or for
//            another one when the hero in use has them all; it
//            speaks after every second match                       -> the hero page, UPGRADES
//   goal     a goal of today, begun, with one step left            -> ROAD, tab TODAY
//   card     a star card that was not looked at yet, the newest    -> the book, at that card
// A child may not follow a line, and then it must not stand for days: after every third match the bubble leaves out all
// that is new (not in the first three, where the first gifts come), but never what the last match gave. The dots stay.
// Then the nearest prize, counted in wins, so the line moves with every match and there is always one. Result shows it
// too (nextPrize in ui/resultParts.js):
//   road     the next gift of the Star Road and the stars to go    -> ROAD, tab STAR ROAD
//   ahead    the next hero, then the next design; the next
//            champion                                              -> the level map, at that level
//            the night lights of the hero in use                   -> its page, where their switch is
// A hero or a gift of the last match (given) comes before all of these.
// The Daily Duel and the next level have no rung: the TODAY card and PLAY say them on the same screen.
// It returns { id, kind, lines: [first, second], picture: { kind, id }, target: { scene, payload } }. The lines are in
// capitals, LINE_MAX letters at most, and say only what the save says. picture.kind is a kind of thing ("hero",
// "thing", "palette", "design", "map", "card"), or "foe" (id: the form a champion fights in), "upgrade" (id: its track) or "goal" (id: the goal). A thing that is
// still ahead shows as it will look: that is what the player wants. A hero with `glowUp` has its night lights on.

import { cardDef } from "../hero/lantern/cards.js";
import { glowUpCard } from "../hero/lantern/glowups.js";
import { CHAMPION_EVERY, championsBeaten } from "../hero/dots/world.js";
import { heroOrder } from "../hero/roster.js";
import { KIND_NAMES, itemName } from "../ui/itemNames.js";
import { KEYS, NEXT, RESULT } from "../ui/words.js";
import { LEVEL_GIFTS, nextLevelGift, pictureOf, wayTo } from "./gifts.js";
import { facing, foeName } from "../story/index.js";
import { levelFor, rivalCreatures } from "./levels.js";
import { bookTabOf, idOf, kindOf, newLeaves } from "./marks.js";
import { UPGRADES, firstSteps, isFull, priceOf, stepsOf } from "./powers.js";
import { GOALS, ROAD, STARS, dayKey, isUnlocked, itemKey, roadProgress } from "./progress.js";

export const LINE_MAX = 16;
export const NEXT_KINDS = Object.freeze(["hero", "gift", "upgrade", "goal", "card", "road", "ahead"]);

const answer = (id, kind, lines, picture, scene, payload = {}) => ({ id, kind, lines, picture, target: { scene, payload } });
// A design is saved by its number.
const itemOf = (key) => ({ kind: kindOf(key), id: kindOf(key) === "design" ? Number(idOf(key)) : idOf(key) });
const ROAD_KEYS = ROAD.map((s) => itemKey(s.kind, s.id));
const roadOrder = (key) => (ROAD_KEYS.includes(key) ? ROAD_KEYS.indexOf(key) : ROAD_KEYS.length);

function newHero(fresh) {
  const key = fresh.find((k) => kindOf(k) === "hero");
  if (!key) return null;
  const { id } = itemOf(key);
  return answer(key, "hero", [NEXT.newHero, itemName("hero", id)], { kind: "hero", id }, "hall", { hero: id });
}

// The gifts of the road first, in its order; then the night lights, then a design, which a champion gives.
function newGift(fresh) {
  const [key] = fresh.filter((k) => !["hero", "card"].includes(kindOf(k))).sort((a, b) => roadOrder(a) - roadOrder(b));
  if (!key) return null;
  const gift = itemOf(key);
  const { scene, payload } = wayTo(gift);
  return answer(key, "gift", [RESULT.newKind(KIND_NAMES[gift.kind]), itemName(gift.kind, gift.id)], pictureOf(gift), scene, payload);
}

// The cheapest step of a hero that the coins can pay, or null; first: only its first steps (powers.js). all: it has every
// first step (the steps after them never end).
function stepFor(p, hero, { first = true } = {}) {
  const steps = stepsOf(p, hero);
  const left = UPGRADES.filter((u) => !first || steps[u.id] < firstSteps(u.id)).map((u) => ({ ...u, price: priceOf(steps, u.id, hero) })).filter((u) => u.price !== null);
  const [best] = left.filter((u) => u.price <= p.coins).sort((a, b) => a.price - b.price);
  return { best: best ?? null, all: isFull(steps) };
}

// For the hero in use. While it still saves for a first step of its own, no other hero asks for the coins; when it has
// every first step, the first other open hero that can have one does, and when they all have theirs, the hero in use asks
// for a step further (they never end). A child may keep its coins: after every second match the bubble leaves the upgrade
// out and says what else there is.
const ask = (best) => answer(`upgrade:${best.id}`, "upgrade", [KEYS.upgrade, `${best.name} · ${best.price}`], { kind: "upgrade", id: best.id }, "workshop", { tab: "upgrades" });
function upgradeReady(p) {
  if (p.matches % 2 === 0) return null;
  const { hero } = p.equipped;
  const mine = stepFor(p, hero);
  if (mine.best) return ask(mine.best);
  if (!mine.all) return null;
  for (const id of heroOrder()) {
    const { best } = id === hero || !isUnlocked(p, "hero", id) ? {} : stepFor(p, id);
    if (best) return answer(`upgrade:${id}:${best.id}`, "upgrade", [KEYS.upgrade, `${itemName("hero", id)} · ${best.price}`], { kind: "hero", id }, "workshop", { hero: id, tab: "upgrades" });
  }
  const further = stepFor(p, hero, { first: false }).best;
  return further ? ask(further) : null;
}

// After a lost level (Result): the step for the hero in use that the coins can pay, a first one before a further one, or null.
export function upgradeAfterLoss(p) {
  const { hero } = p.equipped;
  const best = stepFor(p, hero).best ?? stepFor(p, hero, { first: false }).best;
  return best ? ask(best) : null;
}

// A goal the player has begun and that one more step finishes. A goal of one step is not "nearly done" all day.
function goalNear(p, today) {
  if (p.goals.day !== today) return null;
  const id = p.goals.ids.find((g) => GOALS[g] && !p.goals.done.includes(g) && (p.goals.counts[g] ?? 0) >= 1 && GOALS[g].target - (p.goals.counts[g] ?? 0) === 1);
  if (!id) return null;
  return answer(`goal:${id}`, "goal", [GOALS[id].label, NEXT.goal(p.goals.counts[id], GOALS[id].target)], { kind: "goal", id }, "road", { tab: "today" });
}

// Of several the newest: the save keeps its cards in the order they were won.
function newCard(p, fresh) {
  const id = p.cards.filter((card) => fresh.includes(`card:${card}`)).at(-1);
  if (!id) return null;
  return answer(`card:${id}`, "card", [NEXT.newCard, cardDef(id).title], { kind: "card", id }, "book", { card: id, tab: bookTabOf(id) });
}

// ---------- the nearest prize ----------
// Each prize is { wins: about how many wins it takes, share: how far the way to it is done, 0 to 1 from the one before it
// of its own kind, gift: the player gets a thing, thing: the answer }. "6 STARS TO GO" / "COLOUR · ICE".
const named = (kind, id) => `${KIND_NAMES[kind]} · ${itemName(kind, id)}`;

// stars: what the count shows, while the stars of a match are counted up. How near it is comes from the save.
function nextGift(p, stars) {
  const { next, fraction } = roadProgress(stars, p);
  if (!next) return null;
  const { kind, id } = next;
  const left = next.stars - Math.floor(stars);
  return { wins: (next.stars - p.stars) / STARS.win, share: fraction, gift: true, thing: answer(`road:${itemKey(kind, id)}`, "road", [NEXT.starsToGo(left), named(kind, id)], { kind, id }, "road", { tab: "road" }) };
}

// A prize that waits at a level. from: the level of the one before it.
function atLevel(p, level, from, id, name, picture) {
  const beaten = p.levels.length;
  const left = level - beaten;
  return { wins: left, share: (beaten - from) / (level - from), gift: true, thing: answer(`ahead:${id}`, "ahead", [NEXT.levelsToGo(left), name], picture, "levels", { level }) };
}

// The next hero, then the next design.
function levelGift(p) {
  const gift = nextLevelGift(p);
  if (!gift) return null;
  const { level, kind, id } = gift;
  const from = Math.max(0, ...LEVEL_GIFTS.map((g) => g.level).filter((n) => n <= p.levels.length));
  return atLevel(p, level, from, kind === "hero" ? id : itemKey(kind, id), named(kind, id), { kind, id });
}

// There is always a next champion. It is a robot to beat and no gift.
function nextChampion(p) {
  const from = championsBeaten(p) * CHAMPION_EVERY;
  const level = from + CHAMPION_EVERY;
  // Of the story's champions the look is known: the form it fights in (COSMIC GULP).
  const foe = levelFor(level).foes?.[0];
  const [id] = rivalCreatures(levelFor(level), p.equipped.hero);
  const [name, picture] = foe ? [foeName(facing(p, [foe], level)[0]), { kind: "foe", id: foe.look }] : [NEXT.champion(itemName("hero", id)), { kind: "hero", id }];
  return { ...atLevel(p, level, from, `champion:${level}`, name, picture), gift: false };
}

function nightLights(p) {
  const { hero } = p.equipped;
  const card = glowUpCard(hero);
  if (!card) return null; // a champion has no night lights
  const { count, target } = card;
  const left = target - count(p);
  return left > 0 ? { wins: left, share: count(p) / target, gift: true, thing: answer(`ahead:night:${hero}`, "ahead", [NEXT.winsToGo(left), itemName("night", hero)], pictureOf({ kind: "night", id: hero }), "workshop", { tab: "palette" }) } : null;
}

// The one rule for the bubble of Home and for Result. Of two that are as near, the first of this list.
export function nearestPrize(p, stars = p.stars) {
  return [levelGift(p), nextGift(p, stars), nextChampion(p), nightLights(p)].filter(Boolean).reduce((near, x) => (x.wins < near.wins ? x : near));
}

// given: the keys of what the last match gave (cameSince in marks.js). It comes before older things that are still new.
export function nextThing(progress, today = dayKey(), given = []) {
  const { matches } = progress;
  const rests = matches > 3 && matches % 3 === 0;
  const now = newLeaves(progress).filter((key) => given.includes(key));
  const fresh = rests ? now : newLeaves(progress);
  return newHero(now) ?? newGift(now) ?? newHero(fresh) ?? newGift(fresh) ?? upgradeReady(progress) ?? goalNear(progress, today) ?? newCard(progress, fresh) ?? nearestPrize(progress).thing;
}
