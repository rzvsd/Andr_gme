// The plan of the worlds: which world, shape and rules a map number has. The first ten are chosen by hand; from there the
// plan mixes the parts so that a map shares no world, no shape and no rule with the one before it.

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

export function recipeOf(n) {
  const recipe = FIRST[(n - 1) % FIRST.length];
  return { ...recipe, id: `w${n}`, n };
}

// The number of a world map ("w12" -> 12), or 0 for another map.
export const worldNumber = (id) => (/^w[1-9]\d{0,3}$/.test(id) ? Number(id.slice(1)) : 0);
