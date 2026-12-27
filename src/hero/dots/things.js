import { ball, blend, box, cut, disc, egg, grow, join, limb, meet, move, turn } from "./sdf.js";

// The things a player puts on a planet. All of them are in one mesh, each with its foot at 0, 0, 0; the bone `put<i>`
// carries thing i to its place and size, `sway<i>` lets it wobble. The order is part of the world code (world.js) and of
// the baked mesh: never reorder, only add at the end.

const RED = "#ff4f45", CREAM = "#fff0cc", WOOD = "#8f5a34", LAMP = "#ffe05a";
const none = () => 0;
const whole = () => 1;
const bend = (x, y) => Math.max(0, Math.min(1, (y - 0.03) / 0.45)) ** 1.3; // things are soft: the top sways more than the foot
const thrice = (f) => join(f, turn(f, [0, 0, 0], [0, 120, 0]), turn(f, [0, 0, 0], [0, 240, 0]));
const FIN = meet(box([0.15, 0.07, 0], [0.1, 0.12, 0.024], 0.012), (x, y) => x * 0.75 + y * 0.66 - 0.2, 0.012);
const TOWER = limb([0, -0.06, 0], [0, 0.4, 0], 0.11, 0.075);
const CAP = meet(egg([0, 0.19, 0], [0.21, 0.16, 0.21]), (x, y) => 0.17 - y, 0.03);
const HUB = [0, 0.36, 0.13];
const seen = (f) => (x, y, z) => f(x * 0.79 + z * 0.613, y, -x * 0.613 + z * 0.79); // drawn as the player sees a planet that stands turned
const CRESCENT = seen(meet(cut(ball([0, 0, 0], 0.16), ball([0.085, 0.045, 0], 0.135), 0.012), (u, y, w) => Math.abs(w) - 0.05, 0.03));
const CONE = cut(limb([0, -0.12, 0], [0, 0.15, 0], 0.25, 0.155), ball([0, 0.28, 0], 0.13), 0.03); // goes on under the ground, so the wide foot follows a round planet

const LIST = [
  { id: "tree", name: "TREE", tall: 0.53, parts: [
    { color: WOOD, gloss: 0.2, shape: limb([0, -0.06, 0], [0, 0.2, 0], 0.052, 0.04) },
    { color: "#1fae4f", gloss: 0.45, shape: blend(0.07, ball([0, 0.36, 0], 0.17), ball([0.11, 0.27, 0.03], 0.115), ball([-0.1, 0.29, 0.02], 0.115), ball([0, 0.28, -0.1], 0.1)) },
    { color: "#ff3b47", gloss: 0.9, cell: 0.018, shape: join(ball([0.06, 0.41, 0.13], 0.036), ball([-0.11, 0.33, 0.1], 0.036), ball([0.14, 0.26, 0.1], 0.034)) },
  ] },
  { id: "house", name: "HOUSE", tall: 0.44, parts: [
    { color: CREAM, gloss: 0.3, shape: box([0, 0.1, 0], [0.16, 0.16, 0.14], 0.03) },
    { color: RED, gloss: 0.6, cell: 0.02, shape: meet(meet((x, y) => Math.abs(x) * 0.62 + (y - 0.25) * 0.78 - 0.135, (x, y, z) => Math.abs(z) - 0.19, 0.035), (x, y) => 0.225 - y, 0.035) },
    { color: WOOD, gloss: 0.3, cell: 0.016, shape: box([-0.05, 0.06, 0.14], [0.042, 0.085, 0.015], 0.012) },
    { color: LAMP, glow: 0.6, gloss: 0.8, cell: 0.016, shape: join(box([0.085, 0.13, 0.14], [0.04, 0.042, 0.013], 0.01), box([-0.16, 0.13, 0], [0.013, 0.045, 0.05], 0.01)) },
    { color: "#b9553f", gloss: 0.3, cell: 0.02, shape: box([0.09, 0.37, -0.05], [0.036, 0.07, 0.036], 0.012) },
  ] },
  { id: "rocket", name: "ROCKET", tall: 0.57, parts: [
    { color: "#f4f6ff", gloss: 0.9, shape: limb([0, 0.13, 0], [0, 0.36, 0], 0.105, 0.09) },
    { color: RED, gloss: 0.9, cell: 0.022, shape: join(limb([0, 0.41, 0], [0, 0.56, 0], 0.086, 0.02), thrice(turn(FIN, [0, 0, 0], [0, 30, 0]))) },
    { color: "#39b8ff", glow: 0.35, gloss: 1, cell: 0.016, shape: ball([0, 0.3, 0.086], 0.046) },
  ] },
  { id: "volcano", name: "VOLCANO", tall: 0.48, parts: [
    { color: "#6b5048", gloss: 0.25, shape: CONE },
    { color: "#ff5a1f", glow: 0.9, gloss: 0.8, cell: 0.018, shape: join(disc([0, 0.18, 0], 0.14, 0.035, 0.03),
      meet(grow(CONE, 0.012), join(limb([0.04, 0.22, 0.08], [0.09, 0.02, 0.2], 0.085, 0.05), limb([-0.09, 0.22, 0.03], [-0.2, 0.03, 0.08], 0.08, 0.046), limb([0.03, 0.22, -0.09], [0.07, 0.02, -0.2], 0.075, 0.046), limb([0.1, 0.22, -0.01], [0.21, 0.04, -0.05], 0.07, 0.042)), 0.012)) },
    { color: "#ffd23f", glow: 1, gloss: 1, cell: 0.016, shape: join(ball([0, 0.32, 0], 0.045), ball([0.11, 0.4, 0.02], 0.032), ball([-0.09, 0.45, -0.01], 0.028)) },
  ] },
  { id: "moon", name: "MOON", tall: 0.16, flies: true, parts: [ // not on the ground: it goes round the planet
    { color: "#ffe45c", glow: 0.55, gloss: 0.6, cell: 0.018, shape: CRESCENT },
  ] },
  { id: "light", name: "LIGHTHOUSE", tall: 0.63, parts: [
    { color: "#ffffff", gloss: 0.6, shape: TOWER },
    { color: RED, gloss: 0.6, cell: 0.022, shape: meet(grow(TOWER, 0.008), (x, y) => Math.min(Math.abs(y - 0.13), Math.abs(y - 0.32)) - 0.048, 0.01) },
    { color: "#3b4763", gloss: 0.4, cell: 0.02, shape: disc([0, 0.42, 0], 0.115, 0.02, 0.012) },
    { color: LAMP, glow: 1, gloss: 1, cell: 0.02, shape: disc([0, 0.485, 0], 0.075, 0.05, 0.02) },
    { color: RED, gloss: 0.6, cell: 0.02, shape: limb([0, 0.545, 0], [0, 0.61, 0], 0.09, 0.02) },
  ] },
  { id: "mill", name: "WINDMILL", tall: 0.61, parts: [ // stiff, so the sails stay on it
    { color: CREAM, gloss: 0.3, weight: none, shape: limb([0, -0.06, 0], [0, 0.34, 0], 0.12, 0.075) },
    { color: RED, gloss: 0.6, weight: none, cell: 0.022, shape: egg([0, 0.39, 0], [0.095, 0.075, 0.095]) },
    { color: WOOD, gloss: 0.3, weight: none, cell: 0.016, shape: box([0, 0.05, 0.105], [0.04, 0.075, 0.016], 0.012) },
    { color: "#ffb53a", gloss: 0.5, cell: 0.016, bone: "spin", weight: whole, shape: join(...[20, 110, 200, 290].map((a) => turn(box([HUB[0] + 0.15, HUB[1], HUB[2]], [0.11, 0.042, 0.012], 0.012), HUB, [0, 0, a]))) },
    { color: WOOD, gloss: 0.5, cell: 0.016, bone: "spin", weight: whole, shape: ball([HUB[0], HUB[1], HUB[2] + 0.005], 0.036) },
  ] },
  { id: "shroom", name: "MUSHROOM", tall: 0.36, parts: [
    { color: CREAM, gloss: 0.3, shape: limb([0, -0.06, 0], [0, 0.16, 0], 0.075, 0.06) },
    { color: "#9b5de5", gloss: 0.8, shape: CAP },
    { color: "#ffe9a8", gloss: 0.6, cell: 0.018, shape: meet(grow(CAP, 0.006), join(ball([0, 0.35, 0], 0.05), ball([0.13, 0.27, 0.08], 0.04), ball([-0.12, 0.27, 0.09], 0.04), ball([0.02, 0.26, -0.15], 0.04), ball([-0.02, 0.24, 0.17], 0.036)), 0.008) },
  ] },
  { id: "ufo", name: "UFO", tall: 0.56, level: true, parts: [ // it hovers, and it stays level
    { color: "#b9c2da", gloss: 1, shape: egg([0, 0.42, 0], [0.25, 0.07, 0.25]) },
    { color: "#7dffc0", glow: 0.45, gloss: 1, cell: 0.022, shape: meet(ball([0, 0.44, 0], 0.125), (x, y) => 0.455 - y, 0.02) },
    { color: LAMP, glow: 0.9, gloss: 1, cell: 0.016, shape: join(...[0, 1, 2, 3, 4, 5].map((k) => ball([0.215 * Math.cos(k * 1.047), 0.415, 0.215 * Math.sin(k * 1.047)], 0.034))) },
  ] },
];

export const THINGS = Object.freeze(LIST.map(({ id, name, tall, flies = false, level = false }) => Object.freeze({ id, name, tall, flies, level })));
export const SIZES = Object.freeze([0.8, 1.15, 1.6]); // the scale of a thing at size 1, 2 and 3
export const MILL = THINGS.findIndex((t) => t.id === "mill");
const UP = [0, 0.5, 0];

export const THINGS_DEF = {
  id: "things", centre: [0, 0, 0], glowLights: true, // in the dark the lamps of a world are a hero's lights (paint.js)
  bones: {
    ...Object.fromEntries(LIST.flatMap((t, i) => [
      [`put${i}`, { pivot: [0, 0, 0], tip: UP }],
      [`sway${i}`, { pivot: [0, 0, 0], tip: UP, parent: `put${i}`, parentWeight: 1 }],
    ])),
    spin: { pivot: HUB, tip: [HUB[0], HUB[1], HUB[2] + 0.5], parent: `put${MILL}`, parentWeight: 1 },
  },
  parts: LIST.flatMap((t, i) => t.parts.map((p, j) => ({
    cell: 0.03, weight: t.flies ? whole : bend, bone: t.flies ? `put${i}` : `sway${i}`, ...p, name: `${t.id}${j}`, only: i + 1, thing: i,
  }))),
};
