// The plan of the worlds: which world, shape and rule a map number has. The first ten are chosen by hand. From there the
// parts are mixed, ten maps at a time: such a set has every world once and every rule once, and a map shares no world, no
// shape and no rule with the map before it (scripts/check-worlds.mjs proves it for a thousand maps).
import { createDice, hashString } from "../utils/seeded.js";

export const FIRST = [
  { name: "ICE PEAK", world: "snow", shape: "mountain", rules: ["ice"], seed: 1 },
  { name: "MOON HOP", world: "moon", shape: "craters", rules: ["moon"], seed: 1 },
  { name: "BOUNCY WOOD", world: "wood", shape: "trunk", rules: ["bounce"], seed: 1 },
  { name: "SUNKEN SHIP", world: "sea", shape: "wreck", rules: ["swim"], seed: 1 },
  { name: "GEAR WORKS", world: "works", shape: "shafts", rules: ["lifts"], seed: 1 },
  { name: "SPOOKY MANOR", world: "manor", shape: "rooms", rules: ["doors"], seed: 2 },
  { name: "LAVA TEMPLE", world: "volcano", shape: "pillars", rules: ["lava"], seed: 1 },
  { name: "CAKE TOWN", world: "candy", shape: "layers", rules: ["cake"], seed: 1 },
  { name: "WINDY ISLES", world: "sky", shape: "isles", rules: ["wind"], seed: 1 },
  { name: "NEON ARCADE", world: "neon", shape: "arcade", rules: ["loop"], seed: 1 },
];

// The shapes a rule works on: ice needs wide floors, a mushroom needs a floor above it, the lava needs a way up.
export const FITS = {
  ice: ["mountain", "trunk", "shafts", "pillars", "layers", "arcade"],
  moon: ["craters", "mountain", "trunk", "shafts", "pillars", "isles"],
  bounce: ["trunk", "pillars", "layers"],
  swim: ["wreck", "mountain", "craters", "rooms", "pillars", "trunk"],
  lifts: ["shafts", "trunk", "layers"],
  doors: ["rooms", "layers", "shafts", "pillars"],
  lava: ["pillars", "mountain", "trunk", "shafts", "layers"],
  cake: ["layers", "arcade", "shafts", "trunk"],
  wind: ["isles", "trunk", "pillars", "arcade", "mountain"],
  loop: ["arcade"],
};
// A rule with one shape only gets a second rule from map 101 on, another one every hundred maps.
const TWISTS = { loop: [null, "ice", "moon", "wind"] };
// How a child would call a map: what it does, where it is, what it looks like.
const DOES = { ice: "SLIPPY", moon: "FLOATY", bounce: "BOUNCY", swim: "SUNKEN", lifts: "MOVING", doors: "TRICKY", lava: "HOT", cake: "YUMMY", wind: "WINDY", loop: "LOOPY" };
const PLACE = { snow: "SNOW", moon: "MOON", wood: "WOOD", sea: "SEA", works: "GEAR", manor: "SPOOK", volcano: "FIRE", candy: "CANDY", sky: "SKY", neon: "NEON" };
const LOOKS_LIKE = { mountain: "PEAK", craters: "ROCKS", trunk: "TREE", wreck: "SHIP", shafts: "TOWER", rooms: "HOUSE", pillars: "TEMPLE", layers: "STEPS", isles: "ISLES", arcade: "BOX" };

const SET = FIRST.length;
const WORLDS = FIRST.map((r) => r.world), RULE_ORDER = FIRST.map((r) => r.rules[0]);
const TURNS = [0, 3, 7, 1, 8, 4, 6, 2, 9, 5]; // set 0 is the first ten; after it a rule is far from the world it had before
const sets = new Map();

// The cards of set k, not in order yet. Like a round of dances: in ten sets every rule meets every world once, so a pair
// comes back a hundred maps later at the earliest, and then in the next shape of its list.
function cardsOf(k) {
  const hundred = Math.floor(k / SET), turn = TURNS[k % SET];
  const used = {}; // no shape more than twice in a set, where the rules allow it
  const cards = RULE_ORDER.map((rule, i) => ({ rule, w: (i + turn) % SET })).sort((a, b) => FITS[a.rule].length - FITS[b.rule].length);
  return cards.map(({ rule, w }) => {
    const from = w + hundred, fits = FITS[rule].map((_, i, all) => all[(from + i) % all.length]);
    const shape = fits.find((s) => (used[s] ?? 0) < 2) ?? fits[0];
    used[shape] = (used[shape] ?? 0) + 1;
    const twist = TWISTS[rule]?.[hundred % TWISTS[rule].length];
    return { world: WORLDS[w], shape, rules: twist ? [rule, twist] : [rule] };
  });
}
const near = (a, b) => a.world === b.world || a.shape === b.shape || a.rules.some((r) => b.rules.includes(r));

// A set in its order. Its last map is dealt first and depends on no other set, so any map number is found at once.
const lastOf = (k) => (k === 0 ? FIRST.at(-1) : createDice(hashString(`worlds:last:${k}`)).pick(cardsOf(k)));
function setOf(k) {
  if (k === 0) return FIRST;
  if (sets.has(k)) return sets.get(k);
  const d = createDice(hashString(`worlds:set:${k}`));
  const last = lastOf(k), before = lastOf(k - 1);
  const cards = cardsOf(k).filter((c) => c.rules[0] !== last.rules[0]);
  let list;
  do list = [...d.shuffle(cards), last]; while (list.some((c, i) => near(c, i ? list[i - 1] : before)));
  list = list.map((c, i) => ({ ...c, name: `${DOES[c.rules.at(-1)]} ${PLACE[c.world]} ${LOOKS_LIKE[c.shape]}`, seed: (k * SET + i) * 100 + 1 }));
  sets.set(k, list);
  return list;
}

export function recipeOf(n) {
  const recipe = setOf(Math.floor((n - 1) / SET))[(n - 1) % SET];
  return { ...recipe, id: `w${n}`, n };
}

// The number of a world map ("w12" -> 12), or 0 for another map.
export const worldNumber = (id) => (/^w[1-9]\d{0,3}$/.test(id) ? Number(id.slice(1)) : 0);
