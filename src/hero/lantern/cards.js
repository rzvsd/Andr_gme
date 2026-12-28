// The lantern cards (DDC 7.7): what each card is, its one rule, its finish, its prop and its hint lines.
// Pure: no storage, no DOM. The player's cards are saved in src/config/progress.js, which imports this file, so the
// star counts and rank names below are written out here; tests/progress.test.js holds them equal to ROAD and BOT_RANKS.
import { EGGS, EGG_TOTAL, secretCount } from "../../tower/eggs.js";
import { getMap } from "../../tower/towerMaps.js";
import { ROSTER, kindled } from "../roster.js";
import { HERO_PAGE } from "../../ui/words.js";
import { rivals } from "../../config/rivalWord.js";

export const FINISHES = Object.freeze(["plain", "gold", "glow"]);
export const GOLD_WINS = 10; // wins with one creature: its card turns gold and its night lights open
export const GLOW_WINS = 50;
export const HINT_MATCHES = Object.freeze([5, 15]); // matches on the map before the first and the second hint line

// Road cards: every road step that gives a map, a toy or a colour is in one card. `stars` is the last step of the group.
// No title is the name of a toy or of a colour: those have stars of their own (tests/starCard.test.js).
// The picture of a map card is its prop; the others show the player's hero with these toys in this colour (`look`).
export const ROAD_CARDS = Object.freeze([
  { id: "firstSteps", title: "FIRST STEPS", stars: 9, items: ["thing:moon", "palette:mint"] },
  { id: "depot", title: "DEPOT", stars: 15, items: ["map:warehouse"], prop: "crate" },
  { id: "capStand", title: "TWO TOWERS", stars: 30, items: ["thing:light", "thing:mill"] },
  { id: "spire", title: "SPIRE", stars: 52, items: ["map:spire"], prop: "bell" },
  { id: "freshPaint", title: "ICE AND LAVA", stars: 96, items: ["palette:sky", "palette:coral"] },
  { id: "fezNight", title: "HONEY ROCKET", stars: 134, items: ["thing:rocket", "palette:lemon"] },
  { id: "fullBucket", title: "GALAXY VOLCANO", stars: 180, items: ["thing:volcano", "palette:lavender"] },
  { id: "roadsEnd", title: "ROAD END", stars: 240, items: ["palette:bone", "thing:ufo"] },
].map(Object.freeze));

export const RANK_NAMES = Object.freeze(["ROOKIE", "SCOUT", "HUNTER", "RANGER", "SHADOW", "LEGEND"]);

// Map secrets by egg id. The first hint says where, the second says what to do.
const SECRETS = {
  "tower.mug": { title: "NIGHT MUG", prop: "mug", hints: ["LOOK ON THE TOP FLOOR", "SHOOT THE MUG ON THE TOP FLOOR"] },
  "tower.chair": { title: "CHAIR RIDE", prop: "chair", hints: ["LOOK ON THE GROUND FLOOR", "SHOOT A CHAIR ON THE GROUND FLOOR"] },
  "depot.forklift": { title: "LOUD TRUCK", prop: "forklift", hints: ["LOOK ON THE GROUND FLOOR", "SHOOT ONE TRUCK 3 TIMES IN A ROUND"] },
  "depot.chicken": { title: "RUBBER CHICKEN", prop: "chicken", hints: ["LOOK TWO FLOORS UP", "SHOOT THE PILE OF WOOD TWO FLOORS UP"] },
  "spire.cuckoo": { title: "CUCKOO", prop: "cuckoo", hints: ["LOOK AT THE BIG CLOCK", "SHOOT THE CLOCK, ONE FLOOR UNDER THE TOP"] },
  "spire.clock": { title: "TIRED CLOCK", prop: "clock", hints: ["IT GETS TIRED OF THE BELL", "RING THE BELL TWICE IN ONE MATCH"] },
};

// Every prop a card names: the list the card render builds meshes for (DDC D-19).
export const CARD_PROPS = Object.freeze([
  "cup", "lamp", "crate", "bell", "mug", "chair", "forklift", "chicken", "cuckoo", "clock",
]);

const lookOf = (items) => {
  const ids = (kind) => items.filter((key) => key.startsWith(`${kind}:`)).map((key) => key.split(":")[1]);
  return Object.freeze({ things: ids("thing"), colour: ids("palette")[0] ?? "default" });
};
// The rule line and the bar of a creature card, per earn kind. Whether it is earned comes from kindled() only.
const EARN = {
  free: () => ({ rule: "YOURS FROM THE START", target: 1, count: () => 1 }),
  level: (n) => ({ rule: `BEAT LEVEL ${n}`, target: n, count: (s) => s.levels.length }),
};

// A card row: { id, kind, title, finish, rule, target, count(state), prop, robot, look, creature, heroes, map, hints, ready }.
// `rule` follows "HOW: " on a card that is not won yet (see cardRule); count and target fill its bar. heroes: the
// ids a family card asks for. robot: the rank whose head stands in the window in place of a hero. `ready` is false while the creature
// of the card has no def, so it cannot be drawn. A creature card has no fixed finish: see cardFinish().
// The ids are saved: never rename one.
export function makeCards(all = ROSTER) {
  const roster = all.filter((c) => !c.secret); // no card may name Hush before he joins
  const card = (row) => Object.freeze({ finish: "plain", target: 1, prop: null, robot: null, look: null, creature: null, heroes: null, map: null, hints: Object.freeze([]), ready: true, ...row });
  const wins = (n, finish) => card({ id: `moment.wins${n}`, kind: "moment", title: `${n} WINS`, finish, rule: `WIN ${n} MATCHES`, target: n, count: (s) => s.wins, prop: "cup" });
  const duels = (n, finish, title) => card({ id: `daily.duels${n}`, kind: "daily", title, finish, rule: n === 1 ? "PLAY A DAILY DUEL" : `PLAY ${n} DAILY DUELS`, target: n, count: (s) => s.dailyPlays, prop: "lamp" });
  const goals = (n, finish) => card({ id: `daily.goals${n}`, kind: "daily", title: `${n} GOALS`, finish, rule: `FINISH ${n} DAILY GOALS`, target: n, count: (s) => s.goalsDone, prop: "cup" });
  // A shelf card needs a family of 2 or more: one creature alone would give its own card and a GLOW card at once.
  const families = [...new Set(roster.map((c) => c.kin))].map((kin) => roster.filter((c) => c.kin === kin)).filter((list) => list.length >= 2);

  return Object.freeze([
    ...roster.map((c) => card({ id: `creature.${c.id}`, kind: "creature", title: c.name.toUpperCase(), finish: null, creature: c.id, ready: c.ready, ...EARN[c.earn.kind](c.earn.value), ...(c.earn.hint && { hints: c.earn.hint }) })),

    card({ id: "moment.firstWin", kind: "moment", title: "FIRST WIN", rule: "WIN A MATCH", count: (s) => s.wins, prop: "cup" }),
    card({ id: "moment.flawless", kind: "moment", title: "WON 3-0", rule: "WIN A MATCH 3-0", count: (s) => s.flawless, prop: "cup" }),
    wins(10, "gold"), wins(50, "gold"), wins(100, "glow"),
    ...RANK_NAMES.slice(1).map((name, i) => {
      const rank = i + 2; // rank 1 is ROOKIE; the saved bestRank is an index, so rank 2 is 1
      return card({ id: `moment.rank${rank}`, kind: "moment", title: name, finish: rank === 6 ? "glow" : rank >= 4 ? "gold" : "plain", rule: rivals(`REACH ROBOT RANK ${name}`), target: rank - 1, count: (s) => s.bestRank, robot: rank - 1 });
    }),
    ...roster.map((c) => card({ id: `moment.glowup.${c.id}`, kind: "moment", title: `${c.name.toUpperCase()} AT NIGHT`, finish: "gold", rule: `WIN ${GOLD_WINS} MATCHES WITH ${c.name.toUpperCase()}`, target: GOLD_WINS, count: (s) => s.heroWins[c.id] ?? 0, prop: "lamp", creature: c.id, ready: c.ready })),
    ...families.map((list) => {
      const name = list[0].kin.toUpperCase();
      return card({ id: `moment.shelf.${list[0].kin}`, kind: "moment", title: `${name} FAMILY`, finish: "glow", rule: `OPEN ALL HEROES OF THE ${name} FAMILY`, heroes: Object.freeze(list.map((c) => c.id)), target: list.length, count: (s) => kindled(s).filter((id) => list.some((c) => c.id === id)).length, prop: "lamp", ready: list.every((c) => c.ready) });
    }),

    ...ROAD_CARDS.map((r) => card({ id: `road.${r.id}`, kind: "road", title: r.title, rule: HERO_PAGE.getStars(r.stars), target: r.stars, count: (s) => s.stars, prop: r.prop ?? null, look: r.prop ? null : lookOf(r.items) })),

    duels(1, "plain", "DAILY DUEL"), duels(7, "gold", "7 DAILY DUELS"), duels(30, "glow", "30 DAILY DUELS"),
    goals(10, "plain"), goals(50, "gold"),

    ...Object.entries(EGGS).flatMap(([map, eggs]) => {
      const { name } = getMap(map);
      return [
        ...eggs.map(({ id }) => card({ id: `secret.${id}`, kind: "secret", ...SECRETS[id], hints: Object.freeze(SECRETS[id].hints), rule: `FIND THIS SECRET IN ${name}`, count: (s) => Number(s.eggs.includes(id)), map })),
        card({ id: `secret.${eggs[0].id.split(".")[0]}.all`, kind: "secret", title: `${name} SECRETS`, finish: "gold", rule: `FIND BOTH SECRETS IN ${name}`, target: EGG_TOTAL, count: (s) => secretCount(s.eggs, map), prop: "lamp", map }),
      ];
    }),
  ]);
}

export const CARDS = makeCards();
const BY_ID = new Map(CARDS.map((c) => [c.id, c]));
export const cardDef = (id) => BY_ID.get(id) ?? null;

// The ids of every card whose rule the state meets, in table order. The same state always gives the same list.
// A creature card is the creature's unlock: it follows kindled(state) and nothing else.
export function cardsEarned(state, cards = CARDS) {
  const own = kindled(state);
  return cards.filter((c) => (c.kind === "creature" ? own.includes(c.creature) : c.count(state) >= c.target)).map((c) => c.id);
}

// The finish of a creature card rises with the wins with that creature; every other card keeps its own.
export function cardFinish(state, card) {
  if (card.kind !== "creature") return card.finish;
  const wins = state.heroWins[card.creature] ?? 0;
  return wins >= GLOW_WINS ? "glow" : wins >= GOLD_WINS ? "gold" : "plain";
}

// The rule of a card for this save. A family card names the heroes that are missing: "OPEN HOOP AND NAP".
const NAMES = new Map(ROSTER.map((c) => [c.id, c.name.toUpperCase()]));
export function cardRule(state, card) {
  const own = card.heroes && kindled(state);
  const missing = (card.heroes ?? []).filter((id) => !own.includes(id)).map((id) => NAMES.get(id));
  if (!missing.length) return card.rule;
  const last = missing.pop();
  return `OPEN ${missing.length ? `${missing.join(", ")} AND ` : ""}${last}`;
}

// The bar of an unlit card: "6 / 10".
export const cardProgress = (state, card) => ({ count: Math.min(card.target, card.count(state)), target: card.target });

// The hint lines an unlit secret card shows now: none, then one, then both, by matches on its map.
export function cardHints(state, card) {
  const played = state.mapMatches[card.map] ?? 0;
  return card.hints.slice(0, HINT_MATCHES.filter((n) => played >= n).length);
}
