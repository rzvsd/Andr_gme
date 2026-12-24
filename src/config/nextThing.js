// The one next thing (harness/design/lobby.md 2): what the bubble beside the hero on the lobby says, and where a tap on
// it leads. A pure function of the save and the date. The first rung of this ladder that holds wins:
//   hero     a hero that opened and was not looked at yet          -> the hall, at that hero
//   gift     a toy, a colour, a map or a design, owned and new     -> the page where it is used
//   upgrade  a step the coins can pay: for the hero in use, or for
//            another one when the hero in use has them all; it
//            speaks after every second match                       -> the hero page, UPGRADES
//   goal     a goal of today, begun, with one step left            -> ROAD, tab TODAY
//   card     a star card that was not looked at yet                -> the book, at that card
// Then the nearest prize, counted in wins, so the line moves with every match and there is always one:
//   road     the next gift of the Star Road and the stars to go    -> ROAD, tab STAR ROAD
//   ahead    the next hero, then the next design; the next
//            champion                                              -> the level map, at that level
//            the night lights of the hero in use                   -> its page, where their switch is
// The Daily Duel and the next level have no rung: the TODAY card and PLAY say them on the same screen.
// It returns { id, kind, lines: [first, second], picture: { kind, id }, target: { scene, payload } }. The lines are in
// capitals, LINE_MAX letters at most, and say only what the save says. picture.kind is a kind of thing ("hero",
// "thing", "palette", "design", "map", "card"), or "upgrade" (id: its track) or "goal" (id: the goal). A thing that is
// still ahead shows as it will look: that is what the player wants. A hero with `glowUp` has its night lights on.

import { cardDef } from "../hero/lantern/cards.js";
import { glowUpCard } from "../hero/lantern/glowups.js";
import { CHAMPION_EVERY, DESIGNS, championsBeaten, designOpen } from "../hero/dots/world.js";
import { ROSTER, heroOrder } from "../hero/roster.js";
import { KIND_NAMES, itemName } from "../ui/itemNames.js";
import { levelFor, rivalCreatures } from "./levels.js";
import { bookTabOf, idOf, kindOf, newLeaves } from "./marks.js";
import { UPGRADES, priceOf, stepsOf } from "./powers.js";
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
  return answer(key, "hero", ["NEW HERO", itemName("hero", id)], { kind: "hero", id }, "hall", { hero: id });
}

// The gifts of the road first, in its order; then a design, which a champion gives.
function newGift(fresh) {
  const [key] = fresh.filter((k) => !["hero", "card"].includes(kindOf(k))).sort((a, b) => roadOrder(a) - roadOrder(b));
  if (!key) return null;
  const { kind, id } = itemOf(key);
  const lines = [`NEW ${KIND_NAMES[kind]}`, itemName(kind, id)];
  // A map is picked on the free duel page; a toy, a colour and a design on their tab of the hero page.
  return kind === "map" ? answer(key, "gift", lines, { kind, id }, "duel") : answer(key, "gift", lines, { kind, id }, "workshop", { tab: kind });
}

// The cheapest step of a hero that the coins can pay, or null. all: it has no step left to buy.
function stepFor(p, hero) {
  const steps = stepsOf(p, hero);
  const left = UPGRADES.map((u) => ({ ...u, price: priceOf(steps, u.id) })).filter((u) => u.price !== null);
  const [best] = left.filter((u) => u.price <= p.coins).sort((a, b) => a.price - b.price);
  return { best: best ?? null, all: !left.length };
}

// For the hero in use. While it still saves for a step of its own, no other hero asks for the coins; when it has every
// step, the first other open hero that can have one does. A child may keep its coins: after every second match the
// bubble leaves the upgrade out and says what else there is.
function upgradeReady(p) {
  if (p.matches % 2 === 0) return null;
  const { hero } = p.equipped;
  const mine = stepFor(p, hero);
  if (mine.best) return answer(`upgrade:${mine.best.id}`, "upgrade", ["UPGRADE", `${mine.best.name} · ${mine.best.price}`], { kind: "upgrade", id: mine.best.id }, "workshop", { tab: "upgrades" });
  if (!mine.all) return null;
  for (const id of heroOrder()) {
    const { best } = id === hero || !isUnlocked(p, "hero", id) ? {} : stepFor(p, id);
    if (best) return answer(`upgrade:${id}:${best.id}`, "upgrade", ["UPGRADE", `${itemName("hero", id)} · ${best.price}`], { kind: "hero", id }, "workshop", { hero: id, tab: "upgrades" });
  }
  return null;
}

// A goal the player has begun and that one more step finishes. A goal of one step is not "nearly done" all day.
function goalNear(p, today) {
  if (p.goals.day !== today) return null;
  const id = p.goals.ids.find((g) => GOALS[g] && !p.goals.done.includes(g) && (p.goals.counts[g] ?? 0) >= 1 && GOALS[g].target - (p.goals.counts[g] ?? 0) === 1);
  if (!id) return null;
  return answer(`goal:${id}`, "goal", [GOALS[id].label, `${p.goals.counts[id]} OF ${GOALS[id].target}`], { kind: "goal", id }, "road", { tab: "today" });
}

function newCard(fresh) {
  const key = fresh.find((k) => kindOf(k) === "card");
  if (!key) return null;
  const id = idOf(key);
  return answer(key, "card", ["NEW CARD", cardDef(id).title], { kind: "card", id }, "book", { card: id, tab: bookTabOf(id) });
}

// ---------- the nearest prize ----------
// Each prize is { wins: about how many wins it takes, thing }. "6 STARS TO GO" / "COLOUR · ICE".
const toGo = (n, what) => `${n} ${what}${n === 1 ? "" : "S"} TO GO`;
const named = (kind, id) => `${KIND_NAMES[kind]} · ${itemName(kind, id)}`;

function nextGift(p) {
  const { next } = roadProgress(p.stars, p);
  if (!next) return null;
  const { kind, id } = next;
  const left = next.stars - p.stars;
  return { wins: left / STARS.win, thing: answer(`road:${itemKey(kind, id)}`, "road", [toGo(left, "STAR"), named(kind, id)], { kind, id }, "road", { tab: "road" }) };
}

// A prize that a level gives when it is beaten.
function atLevel(p, level, id, name, picture) {
  const left = level - p.levels.length;
  return { wins: left, thing: answer(`ahead:${id}`, "ahead", [toGo(left, "LEVEL"), name], picture, "levels", { level }) };
}

function nextHero(p) {
  const id = heroOrder().find((h) => !isUnlocked(p, "hero", h));
  return id ? atLevel(p, ROSTER.find((c) => c.id === id).earn.value, id, named("hero", id), { kind: "hero", id }) : null;
}

function nextDesign(p) {
  const id = DESIGNS.findIndex((_, n) => !designOpen(p, n));
  return id < 0 ? null : atLevel(p, DESIGNS[id].champions * CHAMPION_EVERY, `design:${id}`, named("design", id), { kind: "design", id });
}

// There is always a next champion.
function nextChampion(p) {
  const level = (championsBeaten(p) + 1) * CHAMPION_EVERY;
  const [id] = rivalCreatures(levelFor(level), p.equipped.hero);
  return atLevel(p, level, `champion:${level}`, `CHAMPION · ${itemName("hero", id)}`, { kind: "hero", id });
}

function nightLights(p) {
  const { hero } = p.equipped;
  const { count, target } = glowUpCard(hero);
  const left = target - count(p);
  return left > 0 ? { wins: left, thing: answer(`ahead:night:${hero}`, "ahead", [toGo(left, "WIN"), "NIGHT LIGHTS"], { kind: "hero", id: hero, glowUp: true }, "workshop", { tab: "palette" }) } : null;
}

// Of two that are as near, the first of this list.
function nearestPrize(p) {
  return [nextHero(p) ?? nextDesign(p), nextGift(p), nextChampion(p), nightLights(p)].filter(Boolean).reduce((near, x) => (x.wins < near.wins ? x : near)).thing;
}

export function nextThing(progress, today = dayKey()) {
  const fresh = newLeaves(progress);
  return newHero(fresh) ?? newGift(fresh) ?? upgradeReady(progress) ?? goalNear(progress, today) ?? newCard(fresh) ?? nearestPrize(progress);
}
