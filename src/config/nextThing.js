// The one next thing (harness/design/lobby.md 2): what the bubble beside the hero on the lobby says, and where a tap on
// it leads. A pure function of the save and the date. The first rung of this ladder that holds wins:
//   hero     a hero that opened and was not looked at yet          -> the hall, at that hero
//   gift     a toy, a colour, a map or a design, owned and new     -> the page where it is used
//   upgrade  an upgrade of the hero in use that the coins can pay  -> the hero page, UPGRADES
//   daily    the Daily Duel of today, not played                   -> ROAD, tab TODAY
//   goal     a goal of today, begun, with one step left            -> ROAD, tab TODAY
//   card     a star card that was not looked at yet                -> the book, at that card
//   road     the next gift of the Star Road and the stars to go    -> ROAD, tab STAR ROAD
//   ahead    road done: the next hero and the level that opens it  -> the level map
//   level    every hero open: the next level and its kind          -> the level map
// It returns { id, kind, lines: [first, second], picture: { kind, id }, target: { scene, payload } }. The lines are in
// capitals, LINE_MAX letters at most, and say only what the save says. picture.kind is a kind of thing ("hero",
// "thing", "palette", "design", "map", "card"), or "upgrade" (id: its track), "daily" (id: the map of the day),
// "goal" (id: the goal) or "level" (id: its number).

import { cardDef } from "../hero/lantern/cards.js";
import { ROSTER } from "../hero/roster.js";
import { KIND_NAMES, itemName } from "../ui/itemNames.js";
import { KINDS, levelFor } from "./levels.js";
import { bookTabOf, idOf, kindOf, newLeaves } from "./marks.js";
import { UPGRADES, priceOf, stepsOf } from "./powers.js";
import { GOALS, ROAD, dailyFor, dayKey, isUnlocked, itemKey, nextLevel, roadProgress } from "./progress.js";

export const LINE_MAX = 16;
export const NEXT_KINDS = Object.freeze(["hero", "gift", "upgrade", "daily", "goal", "card", "road", "ahead", "level"]);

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

// The cheapest step the coins can pay, for the hero in use.
function upgradeReady(p) {
  const steps = stepsOf(p, p.equipped.hero);
  const [best] = UPGRADES.map((u) => ({ u, price: priceOf(steps, u.id) })).filter((x) => x.price !== null && x.price <= p.coins).sort((a, b) => a.price - b.price);
  if (!best) return null;
  return answer(`upgrade:${best.u.id}`, "upgrade", ["UPGRADE", `${best.u.name} · ${best.price}`], { kind: "upgrade", id: best.u.id }, "workshop", { tab: "upgrades" });
}

// The Daily Duel opens after the first match, as on Home.
function dailyOpen(p, today) {
  if (p.matches === 0 || (p.daily.day === today && p.daily.played)) return null;
  return answer(`daily:${today}`, "daily", ["DAILY DUEL", "NOT PLAYED"], { kind: "daily", id: dailyFor(today).map }, "road", { tab: "today" });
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

// Always something: the next gift of the road, then the next hero of the ladder, then the next level.
function theRoad(p) {
  const { next } = roadProgress(p.stars, p);
  if (next) {
    const left = next.stars - p.stars;
    return answer(`road:${itemKey(next.kind, next.id)}`, "road", [`${left} ${left === 1 ? "STAR" : "STARS"} TO`, itemName(next.kind, next.id)], { kind: next.kind, id: next.id }, "road", { tab: "road" });
  }
  const [hero] = ROSTER.filter((c) => c.ready && c.earn.kind === "level" && !isUnlocked(p, "hero", c.id)).sort((a, b) => a.earn.value - b.earn.value);
  if (hero) return answer(`ahead:${hero.id}`, "ahead", [`AT LEVEL ${hero.earn.value}`, itemName("hero", hero.id)], { kind: "hero", id: hero.id }, "levels");
  const n = nextLevel(p);
  return answer(`level:${n}`, "level", [`LEVEL ${n}`, KINDS[levelFor(n).kind]], { kind: "level", id: n }, "levels", { level: n });
}

export function nextThing(progress, today = dayKey()) {
  const fresh = newLeaves(progress);
  return newHero(fresh) ?? newGift(fresh) ?? upgradeReady(progress) ?? dailyOpen(progress, today) ?? goalNear(progress, today) ?? newCard(fresh) ?? theRoad(progress);
}
