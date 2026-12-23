import { ball, box, cut, disc, egg, flipX, grow, join, limb, blend, meet, move, turn } from "../sdf.js";
import { palette } from "../rig.js";

// A tiny planet. The player builds a world on its head: things from a tray, each put where the player wants it,
// each in three sizes. A world is small data (`worlds` below), so it can travel in a link to a friend.
// All things sit in one mesh at the top of the planet; the bones put0..put8 carry each one to its place.
const CENTRE = [0, 0.76, 0], R = 0.6, TOP = CENTRE[1] + R;
const SIZE = [0.8, 1.15, 1.6];
const one = () => 1, none = () => 0;
const bend = (x, y) => Math.max(0, Math.min(1, (y - TOP - 0.03) / 0.45)) ** 1.3; // things are soft: the top sways more than the foot
const spin3 = (f) => join(f, turn(f, [0, 0, 0], [0, 120, 0]), turn(f, [0, 0, 0], [0, 240, 0]));
const FIN = meet(box([0.15, 0.07, 0], [0.1, 0.12, 0.024], 0.012), (x, y) => x * 0.75 + y * 0.66 - 0.2, 0.012);
const RED = "#ff4f45", CREAM = "#fff0cc", WOOD = "#8f5a34", LAMP = "#ffe05a";

// --- the things, each with its foot at y = 0 (a little below, so no gap shows on the round ground) -----------
const tower = limb([0, -0.06, 0], [0, 0.4, 0], 0.11, 0.075);
const cap = meet(egg([0, 0.19, 0], [0.21, 0.16, 0.21]), (x, y) => 0.17 - y, 0.03);
const HUB = [0, 0.36, 0.13];
// drawn in the player's view (the hero stands turned by 0.66): u is to the right on the screen, w comes out of it
const seen = (f) => (x, y, z) => f(x * 0.79 + z * 0.613, y, -x * 0.613 + z * 0.79);
const CRESCENT = seen(meet(cut(ball([0, 0, 0], 0.16), ball([0.085, 0.045, 0], 0.135), 0.012), (u, y, w) => Math.abs(w) - 0.05, 0.03));
const CONE = cut(limb([0, -0.3, 0], [0, 0.15, 0], 0.3, 0.16), ball([0, 0.28, 0], 0.13), 0.03); // it goes on under the ground, so its wide foot follows the round planet
const THINGS = [
  { id: "tree", name: "Tree", parts: [
    { color: WOOD, gloss: 0.2, shape: limb([0, -0.06, 0], [0, 0.2, 0], 0.052, 0.04) },
    { color: "#1fae4f", gloss: 0.45, shape: blend(0.07, ball([0, 0.36, 0], 0.17), ball([0.11, 0.27, 0.03], 0.115), ball([-0.1, 0.29, 0.02], 0.115), ball([0, 0.28, -0.1], 0.1)) },
    { color: "#ff3b47", gloss: 0.9, cell: 0.018, shape: join(ball([0.06, 0.41, 0.13], 0.036), ball([-0.11, 0.33, 0.1], 0.036), ball([0.14, 0.26, 0.1], 0.034)) },
  ] },
  { id: "house", name: "House", parts: [
    { color: CREAM, gloss: 0.3, shape: box([0, 0.1, 0], [0.16, 0.16, 0.14], 0.03) },
    { color: RED, gloss: 0.6, cell: 0.02, shape: meet(meet((x, y) => Math.abs(x) * 0.62 + (y - 0.25) * 0.78 - 0.135, (x, y, z) => Math.abs(z) - 0.19, 0.035), (x, y) => 0.225 - y, 0.035) },
    { color: WOOD, gloss: 0.3, cell: 0.016, shape: box([-0.05, 0.06, 0.14], [0.042, 0.085, 0.015], 0.012) },
    { color: LAMP, glow: 0.6, gloss: 0.8, cell: 0.016, shape: join(box([0.085, 0.13, 0.14], [0.04, 0.042, 0.013], 0.01), box([-0.16, 0.13, 0], [0.013, 0.045, 0.05], 0.01)) },
    { color: "#b9553f", gloss: 0.3, cell: 0.02, shape: box([0.09, 0.37, -0.05], [0.036, 0.07, 0.036], 0.012) },
  ] },
  { id: "rocket", name: "Rocket", parts: [
    { color: "#f4f6ff", gloss: 0.9, shape: limb([0, 0.13, 0], [0, 0.36, 0], 0.105, 0.09) },
    { color: RED, gloss: 0.9, cell: 0.022, shape: join(limb([0, 0.41, 0], [0, 0.56, 0], 0.086, 0.02), spin3(turn(FIN, [0, 0, 0], [0, 30, 0]))) },
    { color: "#39b8ff", glow: 0.35, gloss: 1, cell: 0.016, shape: ball([0, 0.3, 0.086], 0.046) },
  ] },
  { id: "volcano", name: "Volcano", parts: [
    { color: "#6b5048", gloss: 0.25, shape: CONE },
    { color: "#ff5a1f", glow: 0.9, gloss: 0.8, cell: 0.018, shape: join(disc([0, 0.18, 0], 0.14, 0.035, 0.03),
      meet(grow(CONE, 0.012), join(limb([0.04, 0.22, 0.08], [0.09, -0.02, 0.21], 0.085, 0.05), limb([-0.09, 0.22, 0.03], [-0.21, 0.0, 0.08], 0.08, 0.046), limb([0.03, 0.22, -0.09], [0.07, 0.0, -0.21], 0.075, 0.046), limb([0.1, 0.22, -0.01], [0.22, 0.02, -0.055], 0.07, 0.044)), 0.008)) },
    { color: "#ffd23f", glow: 1, gloss: 1, cell: 0.016, shape: join(ball([0.0, 0.32, 0.0], 0.045), ball([0.11, 0.4, 0.02], 0.032), ball([-0.09, 0.45, -0.01], 0.028)) },
  ] },
  { id: "moon", name: "Moon", parts: [ // not on the ground: it goes round the planet (bone "moon")
    { color: "#ffe45c", glow: 0.55, gloss: 0.6, cell: 0.018, bone: "moon", shape: move(CRESCENT, [0, 0.35, 0]) },
  ] },
  { id: "light", name: "Lighthouse", parts: [
    { color: "#ffffff", gloss: 0.6, shape: tower },
    { color: RED, gloss: 0.6, cell: 0.022, shape: meet(grow(tower, 0.008), (x, y) => Math.min(Math.abs(y - 0.13), Math.abs(y - 0.32)) - 0.048, 0.01) },
    { color: "#3b4763", gloss: 0.4, cell: 0.02, shape: disc([0, 0.42, 0], 0.115, 0.02, 0.012) },
    { color: LAMP, glow: 1, gloss: 1, cell: 0.02, shape: disc([0, 0.485, 0], 0.075, 0.05, 0.02) },
    { color: RED, gloss: 0.6, cell: 0.02, shape: limb([0, 0.545, 0], [0, 0.61, 0], 0.09, 0.02) },
  ] },
  { id: "mill", name: "Windmill", parts: [ // stiff, so the sails stay on it
    { color: CREAM, gloss: 0.3, weight: none, shape: limb([0, -0.06, 0], [0, 0.34, 0], 0.12, 0.075) },
    { color: RED, gloss: 0.6, weight: none, cell: 0.022, shape: egg([0, 0.39, 0], [0.095, 0.075, 0.095]) },
    { color: WOOD, gloss: 0.3, weight: none, cell: 0.016, shape: box([0, 0.05, 0.105], [0.04, 0.075, 0.016], 0.012) },
    { color: "#ffb53a", gloss: 0.5, cell: 0.016, bone: "spin", shape: join(...[20, 110, 200, 290].map((a) => turn(box([HUB[0] + 0.15, HUB[1], HUB[2]], [0.11, 0.042, 0.012], 0.012), HUB, [0, 0, a]))) },
    { color: WOOD, gloss: 0.5, cell: 0.016, bone: "spin", shape: ball([HUB[0], HUB[1], HUB[2] + 0.005], 0.036) },
  ] },
  { id: "shroom", name: "Mushroom", parts: [
    { color: CREAM, gloss: 0.3, shape: limb([0, -0.06, 0], [0, 0.16, 0], 0.075, 0.06) },
    { color: "#9b5de5", gloss: 0.8, shape: cap },
    { color: "#ffe9a8", gloss: 0.6, cell: 0.018, shape: meet(grow(cap, 0.006), join(ball([0, 0.35, 0], 0.05), ball([0.13, 0.27, 0.08], 0.04), ball([-0.12, 0.27, 0.09], 0.04), ball([0.02, 0.26, -0.15], 0.04), ball([-0.02, 0.24, 0.17], 0.036)), 0.008) },
  ] },
  { id: "ufo", name: "UFO", level: true, parts: [ // it hovers, and it stays level
    { color: "#b9c2da", gloss: 1, shape: egg([0, 0.3, 0], [0.23, 0.06, 0.23]) },
    { color: "#7dffc0", glow: 0.45, gloss: 1, cell: 0.022, shape: meet(ball([0, 0.31, 0], 0.115), (x, y) => 0.325 - y, 0.02) },
    { color: LAMP, glow: 0.9, gloss: 1, cell: 0.016, shape: join(...[0, 1, 2, 3, 4, 5].map((k) => ball([0.2 * Math.cos(k * 1.047), 0.3, 0.2 * Math.sin(k * 1.047)], 0.03))) },
  ] },
];
const MOON = THINGS.findIndex((t) => t.id === "moon"), MILL = THINGS.findIndex((t) => t.id === "mill");

// a place on the planet: `down` degrees from the top, `round` degrees from the front towards the side that holds the blaster
export const spot = (down, round) => { const a = (down * Math.PI) / 180, b = (round * Math.PI) / 180; return [-Math.sin(a) * Math.sin(b), Math.cos(a), Math.sin(a) * Math.cos(b)]; };
const LEAN = 0.55;
const stand = (n, i) => { if (THINGS[i].level) return [0, 1, 0]; const l = Math.hypot(n[0], n[1] + LEAN, n[2]); return [n[0] / l, (n[1] + LEAN) / l, n[2] / l]; };
const world = (who, pal, list) => ({ who, pal, things: THINGS.map((t) => { const q = list[t.id]; return q ? { size: q[0], n: spot(q[1] ?? 0, q[2] ?? 0) } : null; }) });
// colours: sea, land, arms and legs
const COLOURS = [["#3d9bff", "#5fd86a", "#2a78e2"], ["#ff8a3c", "#c5452c", "#e56420"], ["#ff8fc8", "#fff1bd", "#ee5ea6"], ["#7d63ff", "#39dcc6", "#5b41e0"], ["#ffd23f", "#ff9f1c", "#f2b705"], ["#9fe8ff", "#ffffff", "#5cc8ee"]];
const WORLDS = [
  world("Your world", COLOURS[0], { house: [3, 10, 20], tree: [2, 42, 112], moon: [2] }),
  world("Leo's world", COLOURS[1], { volcano: [3, 6, 0], rocket: [2, 44, -44], ufo: [2, 50, 120], moon: [1] }),
  world("Mia's world", COLOURS[2], { shroom: [3, 8, 20], tree: [1, 42, 112], house: [1, 44, -44] }),
  world("Ana's world", COLOURS[3], { light: [3, 6, 0], tree: [2, 42, 112], mill: [2, 46, -46], moon: [3] }),
];

const leg = blend(0.1, limb([0.22, 0.3, 0], [0.24, 0.12, 0.02], 0.13, 0.11), egg([0.25, 0.07, 0.09], [0.16, 0.085, 0.22]));
const up = (f) => move(f, [0, TOP, 0]);
const P0 = [0, TOP, 0], P1 = [0, TOP + 0.5, 0];

export default {
  id: "dot", name: "Dot", what: "A tiny planet. You build its world.",
  things: THINGS.map((t) => t.name), worlds: WORLDS, colours: COLOURS, centre: CENTRE, radius: R, sizes: SIZE, stand, orbit: (t) => { const a = t * 1.5 + 1; return [Math.cos(a) * 0.93, CENTRE[1] + 0.1 - 0.54 * Math.sin(a), Math.sin(a) * 0.93]; } /* in front it passes low, by the feet, so it never hides the face */,
  height: 1.9, gait: "walk", pal: WORLDS[0].pal,
  feel: { k: 190, c: 6.5, stride: 10.5, lean: 0.14, waddle: 0.12, bounce: 1.15 },
  bones: {
    armR: { pivot: [-0.48, 0.54, 0.1], tip: [-0.6, 0.28, 0.5], stiff: 0.4, limb: true },
    armL: { pivot: [0.52, 0.72, 0.04], tip: [0.86, 0.54, 0.1], stiff: 0.5, limb: true },
    legL: { pivot: [0.22, 0.3, 0], tip: [0.24, 0, 0.05], stiff: 0.6, limb: true },
    legR: { pivot: [-0.22, 0.3, 0], tip: [-0.24, 0, 0.05], stiff: 0.6, limb: true },
    moon: { pivot: [0, TOP + 0.35, 0], tip: [0, TOP + 0.85, 0], loose: 0 },
    ...Object.fromEntries(THINGS.flatMap((t, i) => [
      [`put${i}`, { pivot: P0, tip: P1, loose: 0 }],
      [`sway${i}`, { pivot: P0, tip: P1, k: 80, c: 3.6, loose: 0.4, parent: `put${i}`, parentWeight: 1 }],
    ])),
    spin: { pivot: [HUB[0], TOP + HUB[1], HUB[2]], tip: [HUB[0], TOP + HUB[1], HUB[2] + 0.5], loose: 0, parent: `put${MILL}`, parentWeight: 1 },
  },
  parts: [
    { name: "body", pal: 0, gloss: 0.8, shape: ball(CENTRE, R) },
    { name: "armL", pal: 2, gloss: 0.8, bone: "armL", shape: blend(0.08, limb([0.5, 0.72, 0.04], [0.78, 0.57, 0.09], 0.115, 0.09), ball([0.84, 0.54, 0.1], 0.115)) },
    { name: "armR", pal: 2, gloss: 0.8, bone: "armR", shape: blend(0.08, limb([-0.46, 0.55, 0.08], [-0.59, 0.31, 0.42], 0.12, 0.1), egg([-0.6, 0.28, 0.5], [0.125, 0.12, 0.14])) },
    { name: "legL", pal: 2, gloss: 0.7, bone: "legL", shape: leg },
    { name: "legR", pal: 2, gloss: 0.7, bone: "legR", shape: flipX(leg) },
    ...THINGS.flatMap((t, i) => t.parts.map((p, j) => ({ cell: 0.03, weight: p.bone ? one : bend, ...p, name: `${t.id}${j}`, only: i + 2, bone: p.bone ?? `sway${i}`, shape: up(p.shape) }))),
  ],
  paint: [ // the land
    ...[[[0.02, 1.37, 0], [0.4, 0.17, 0.38]], [[-0.27, 1.22, 0.2], [0.2, 0.13, 0.2]], [[-0.57, 0.9, -0.14], [0.2, 0.25, 0.27]], [[-0.5, 0.62, -0.34], [0.2, 0.17, 0.2]],
      [[0.57, 0.84, -0.05], [0.2, 0.2, 0.3]], [[0.05, 0.75, -0.6], [0.36, 0.3, 0.2]], [[0.37, 0.4, 0.36], [0.13, 0.09, 0.13]]].map(([oval, size]) => ({ on: "body", oval, size, pal: 1, mirror: false, front: false })),
  ],
  eyes: { at: [0.2, 0.92, 0.5], size: [0.15, 0.17, 0.1], turn: [-10, 20, 0], pupilSize: 0.55, lidPal: 0, lids: 0.16, slant: 0.2 },
  mouth: { on: ["body"], at: [0.07, 0.68], width: 0.17, smile: 0.08, open: 0.2, rest: 0.25, line: 0.018, minZ: 0.25 },
  hand: { at: [-0.6, 0.32, 0.54], bone: "armR", size: 1 },
  pose({ s, B, t, dt }) {
    const W = s.world ?? WORLDS[0], g = (s.dot ??= { size: THINGS.map(() => 0), v: THINGS.map(() => 0), n: THINGS.map(() => [0, 1, 0]), pal: null });
    // the colours follow the world
    const pal = W.lin?.of === W.pal ? W.lin : (W.lin = Object.assign(palette(W.pal), { of: W.pal })); g.pal ??= Float32Array.from(pal); s.pal = g.pal;
    for (let i = 0; i < pal.length; i++) g.pal[i] += (pal[i] - g.pal[i]) * Math.min(1, dt * 7);
    THINGS.forEach((_, i) => {
      const it = W.things[i], n = g.n[i];
      g.v[i] += (((it ? SIZE[it.size - 1] : 0) - g.size[i]) * 260 - g.v[i] * 15) * dt; g.size[i] = Math.max(0, g.size[i] + g.v[i] * dt); // pops in, a little too big first
      if (i === MOON) {
        const q = B.moon, at = this.orbit(t);
        q.move = q.toMove = [at[0], at[1] - TOP - 0.35, at[2]]; q.scale = q.toScale = g.size[i]; return;
      }
      if (it?.n) { // it slides to where the player drags it
        const k = g.size[i] < 0.05 ? 1 : Math.min(1, dt * 24); for (let j = 0; j < 3; j++) n[j] += (it.n[j] - n[j]) * k;
        const l = Math.hypot(...n) || 1; for (let j = 0; j < 3; j++) n[j] /= l;
      }
      const q = B[`put${i}`], w = B[`sway${i}`], m = stand(n, i), ax = Math.hypot(m[2], m[0]), turnBy = Math.acos(Math.max(-1, Math.min(1, m[1])));
      q.rot = q.toRot = ax < 1e-5 ? [0, 0, 0] : [(m[2] / ax) * turnBy, 0, (-m[0] / ax) * turnBy]; q.vel = [0, 0, 0];
      q.move = q.toMove = [R * n[0], R * (n[1] - 1), R * n[2]]; q.scale = q.toScale = g.size[i];
      // every squash of the planet rocks what stands on it
      w.vel[0] += Math.cos(i * 2.4) * 10 * (s.sqV + g.v[i]) * dt; w.vel[2] += Math.sin(i * 2.4) * 10 * (s.sqV + g.v[i]) * dt;
    });
    B.spin.rot = B.spin.toRot = [0, 0, (t * 2.4) % (Math.PI / 2)]; B.spin.vel = [0, 0, 0];
  },
};
