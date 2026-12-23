import { ball, box, both, cut, disc, egg, flipX, grow, join, limb, blend, meet, move, ring, tube, turn, wavy } from "../sdf.js";

// Chewing gum with somebody's shoe stuck on its head. The gum never changes; a new shoe lands on it every day.
// All shoes sit in one mesh; the bones shoe0..shoe6 show one of them (`s.shoe`).
const PINK = "#ff4fa3", DEEP = "#e02a86";
const one = () => 1;

// --- shoes: toe along +z, sole on y = 0, then turned a little to the side and set down on the head -----------
const HEAD = [0, 1.27, 0], SIZE = 1.1;
const on = (f) => turn((x, y, z) => f((x - HEAD[0]) / SIZE, (y - HEAD[1]) / SIZE, (z - HEAD[2]) / SIZE) * SIZE, HEAD, [-8, 36, -4]);
// a sole: the shape of a footprint from heel (z0, r0) to toe (z1, r1), h half thick
const sole = (z0, r0, z1, r1, y0, h, r = 0.04) => (x, y, z) => {
  const t = Math.max(0, Math.min(1, (z - z0) / (z1 - z0))), a = Math.hypot(x, z - z0 - (z1 - z0) * t) - r0 - (r1 - r0) * t + r, b = Math.abs(y - y0) - h + r;
  return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - r;
};
const below = (h) => (x, y) => y - h;
const boot = (up, z, r0, r1, toe) => blend(0.12, limb([0, 0.2, z], [0, up + 0.1, z - 0.03], r0, r1), ...toe);
const above = (x, y) => 0.05 - y; // nothing shows under the sole
const hollow = (f, up, z, r) => cut(meet(meet(f, below(up), 0.03), above, 0.02), limb([0, up - 0.02, z - 0.03], [0, up + 0.4, z - 0.03], r), 0.03);
// laces lie on the shoe `f`: each bar follows its surface at height y
const face = (f, x, y, from = 0.7) => { let z = from; while (z > -0.4 && f(x, y, z) > 0) z -= 0.004; return z; };
const laces = (f, ys, w = 0.13, r = 0.03) => join(...ys.map((y) => tube([-1, -0.5, 0, 0.5, 1].map((k) => [k * w, y - 0.03 * k * k, face(f, k * w, y - 0.03 * k * k), r]), 0.04, 3)));
const bow = (f, y, from) => { const z = face(f, 0, y, from) + 0.03; return join(ball([0, y, z], 0.05), both(join(egg([0.12, y + 0.05, z], [0.12, 0.065, 0.045], [0, 0, 28]), tube([[0.03, y, z + 0.01, 0.026], [0.09, y - 0.08, z + 0.06, 0.026], [0.12, y - 0.17, z + 0.08, 0.026]])))); };
// gum smeared up the edge of a sole `f`, higher here and lower there
const smear = (f, top = 0.07) => ({ color: PINK, gloss: 0.95, cell: 0.045, shape: meet(grow(f, 0.026), (x, y, z) => y - top - 0.045 * Math.sin(9 * z + 5 * x + 1) - 0.03 * Math.sin(21 * z - 6 * x), 0.02) });
const wheel = (z) => both(disc([0.15, 0.115, z], 0.115, 0.06, 0.035, [0, 0, 90]));

const sneaker = boot(0.62, -0.29, 0.18, 0.195, [egg([0, 0.15, 0.3], [0.215, 0.18, 0.32]), egg([0, 0.22, 0.02], [0.18, 0.2, 0.3])]);
const rain = boot(0.76, -0.2, 0.205, 0.235, [egg([0, 0.18, 0.2], [0.215, 0.19, 0.33])]);
const clown = blend(0.16, limb([0, 0.2, -0.32], [0, 0.56, -0.34], 0.18, 0.19), egg([0, 0.2, -0.02], [0.19, 0.17, 0.36]), egg([0, 0.27, 0.43], [0.34, 0.28, 0.33]));
const knight = boot(0.7, -0.22, 0.17, 0.25, [limb([0, 0.16, 0.02], [0, 0.1, 0.6], 0.18, 0.03)]);
const skate = boot(0.6, -0.24, 0.185, 0.19, [egg([0, 0.17, 0.24], [0.2, 0.19, 0.3]), egg([0, 0.26, 0.0], [0.18, 0.22, 0.26])]);
const sunk = (f) => move(f, [0, -0.1, 0]);
const fin = (f) => (x, y, z) => f(x, y - 0.1 - 0.42 * Math.max(z, 0) ** 2, z) * 0.85;

const SHOES = [
  [ // rain boot
    { color: "#ffd21f", color2: "#ffb300", fade: [1.15, 1.6], gloss: 1, shape: hollow(rain, 0.8, -0.2, 0.175) },
    { color: "#8a5a00", gloss: 0.2, shape: disc([0, 0.68, -0.23], 0.2, 0.03) },
    { color: "#ffffff", gloss: 0.5, shape: join(sole(-0.22, 0.215, 0.29, 0.235, 0.07, 0.05), sole(-0.24, 0.2, -0.16, 0.2, 0.03, 0.05)) },
    smear(sole(-0.22, 0.215, 0.29, 0.235, 0.07, 0.05)),
    { color: "#3f7bff", gloss: 0.9, cell: 0.024, shape: ring([0, 0.79, -0.23], 0.215, 0.045) },
  ],
  [ // high-top
    { color: "#19c7c1", color2: "#12a9ab", fade: [1.15, 1.5], gloss: 0.4, shape: hollow(sneaker, 0.7, -0.29, 0.135) },
    { color: "#0c5f68", gloss: 0.2, shape: disc([0, 0.58, -0.32], 0.16, 0.03) },
    { color: "#ffffff", gloss: 0.5, shape: sole(-0.31, 0.2, 0.37, 0.24, 0.075, 0.085) },
    smear(sole(-0.31, 0.2, 0.37, 0.24, 0.075, 0.085)),
    { color: "#0c5f68", gloss: 0.5, cell: 0.026, shape: sole(-0.31, 0.222, 0.37, 0.262, 0.1, 0.024, 0.02) },
    { color: "#ffffff", gloss: 0.6, cell: 0.024, shape: meet(grow(egg([0, 0.15, 0.3], [0.215, 0.18, 0.32]), 0.024), (x, y, z) => 0.62 - z - y, 0.03) },
    { color: "#ffffff", gloss: 0.5, cell: 0.026, shape: both(disc([0.185, 0.46, -0.31], 0.09, 0.03, 0.02, [0, 0, 90])) },
    { color: "#ffd83a", gloss: 0.5, cell: 0.024, shape: join(laces(sneaker, [0.5, 0.42, 0.355]), bow(sneaker, 0.59)) },
  ],
  [ // swim flipper
    { color: "#ffffff", gloss: 0.5, shape: sole(-0.26, 0.18, 0.2, 0.2, 0.05, 0.055) },
    smear(sole(-0.26, 0.18, 0.2, 0.2, 0.05, 0.055), 0.05),
    { color: "#8fe52e", gloss: 0.8, shape: blend(0.05, fin(sole(0, 0.17, 0.5, 0.36, 0.02, 0.042, 0.03)), egg([0, 0.18, -0.14], [0.2, 0.15, 0.3])) },
    { color: "#2c8f3c", gloss: 0.6, cell: 0.026, shape: join(both(fin(limb([0.1, 0.05, 0.02], [0.22, 0.05, 0.62], 0.035, 0.03))), fin(limb([0, 0.05, 0.1], [0, 0.05, 0.68], 0.03, 0.028))) },
    { color: "#1f4b3a", gloss: 0.2, shape: egg([0, 0.24, -0.22], [0.13, 0.09, 0.16]) },
    { color: "#ffffff", gloss: 0.5, cell: 0.026, shape: ring([0, 0.2, -0.33], 0.17, 0.035, [-50, 0, 0]) },
  ],
  [ // clown shoe
    { color: "#ff3b30", color2: "#d8201f", fade: [1.2, 1.6], gloss: 1, shape: hollow(clown, 0.5, -0.34, 0.135) },
    { color: "#6a1018", gloss: 0.2, shape: disc([0, 0.42, -0.34], 0.15, 0.03) },
    { color: "#ffffff", gloss: 0.5, shape: sole(-0.34, 0.2, 0.43, 0.33, 0.06, 0.065) },
    smear(sole(-0.34, 0.2, 0.43, 0.33, 0.06, 0.065), 0.05),
    { color: "#3f7bff", gloss: 0.8, cell: 0.03, shape: ring([0, 0.5, -0.34], 0.18, 0.05) },
    { color: "#ffd21f", gloss: 0.7, cell: 0.03, shape: grow(bow(clown, 0.47, 0.04), 0.014) },
  ],
  [ // knight's boot
    { color: "#c3cde2", color2: "#8f9cbc", fade: [1.15, 1.6], gloss: 1, shape: hollow(knight, 0.76, -0.22, 0.17) },
    { color: "#3a4364", gloss: 0.2, shape: disc([0, 0.66, -0.25], 0.19, 0.03) },
    { color: "#ffc83a", gloss: 1, cell: 0.026, shape: join(ring([0, 0.74, -0.25], 0.225, 0.04), ring([0, 0.46, -0.235], 0.205, 0.028), limb([0, 0.24, -0.38], [0, 0.28, -0.56], 0.03), disc([0, 0.28, -0.6], 0.1, 0.03, 0.02, [0, 0, 90]), both(ball([0.17, 0.3, -0.12], 0.045))) },
    { color: "#f3f6ff", gloss: 0.6, shape: sole(-0.24, 0.18, 0.5, 0.07, 0.05, 0.05) },
    smear(sole(-0.24, 0.18, 0.5, 0.07, 0.05, 0.05), 0.05),
  ],
  [ // bunny slipper
    { color: "#b9a0ff", color2: "#9a7cf0", fade: [1.12, 1.4], gloss: 0.15, shape: cut(meet(blend(0.12, egg([0, 0.2, 0.16], [0.3, 0.24, 0.36]), egg([0, 0.16, -0.2], [0.24, 0.16, 0.26])), above), egg([0, 0.36, -0.26], [0.16, 0.2, 0.2]), 0.05) },
    { color: "#b9a0ff", gloss: 0.15, shape: both(limb([0.12, 0.36, 0.16], [0.19, 0.8, 0.02], 0.085, 0.065)) },
    { color: "#ff8fc4", gloss: 0.2, cell: 0.026, shape: both(limb([0.125, 0.42, 0.21], [0.185, 0.76, 0.065], 0.042, 0.03)) },
    { color: "#ffffff", gloss: 0.3, shape: join(sole(-0.24, 0.24, 0.24, 0.29, 0.05, 0.055), ball([0, 0.24, -0.46], 0.12)) },
    smear(sole(-0.24, 0.24, 0.24, 0.29, 0.05, 0.055), 0.05),
    { color: "#2a2140", gloss: 1, cell: 0.016, shape: both(ball([0.13, 0.3, 0.45], 0.042)) },
    { color: "#ff5c9a", gloss: 0.8, cell: 0.016, shape: egg([0, 0.24, 0.52], [0.05, 0.036, 0.036]) },
  ],
  [ // roller skate
    { color: "#ffffff", color2: "#dfe6f5", fade: [1.3, 1.6], gloss: 0.6, shape: sunk(move(hollow(skate, 0.66, -0.24, 0.13), [0, 0.2, 0])) },
    { color: "#6a7390", gloss: 0.2, shape: sunk(disc([0, 0.76, -0.27], 0.15, 0.03)) },
    { color: "#2b3a8f", gloss: 0.6, shape: sunk(join(box([0, 0.2, 0.02], [0.13, 0.045, 0.42], 0.035), ball([0, 0.16, 0.48], 0.07))) },
    { color: "#ffb020", gloss: 0.9, shape: sunk(join(wheel(0.27), wheel(-0.25))) },
    smear(sunk(join(wheel(0.27), wheel(-0.25))), 0.01),
    { color: "#19c7c1", gloss: 0.5, cell: 0.024, shape: sunk(move(join(laces(skate, [0.52, 0.44, 0.36]), bow(skate, 0.59)), [0, 0.2, 0])) },
  ],
];

const leg = blend(0.14, limb([0.24, 0.32, 0.0], [0.28, 0.1, 0.03], 0.17, 0.11), egg([0.3, 0.045, 0.07], [0.25, 0.055, 0.29]));
const FLOOR = 0.09; // the soles stick: the lowest ring of each foot stays behind and the gum pulls long

export default {
  id: "gum", name: "Gumbo", what: "Chewing gum with a shoe stuck on its head",
  days: ["Rain boot", "High-top", "Flipper", "Clown shoe", "Knight's boot", "Bunny slipper", "Roller skate"],
  height: 2.0, gait: "walk", ownWin: true, hard: 1.23,
  feel: { k: 130, c: 5, stride: 10, lean: 0.14, waddle: 0.13, bounce: 1.35, lagK: 95, lagC: 4.8 },
  bones: {
    armR: { pivot: [-0.48, 0.56, 0.1], tip: [-0.6, 0.32, 0.5], stiff: 0.4, limb: true },
    armL: { pivot: [0.5, 0.66, 0.08], tip: [0.86, 0.6, 0.2], stiff: 0.6, limb: true },
    legL: { pivot: [0.27, 0.36, 0], tip: [0.28, 0, 0.05], stiff: 0.6, limb: true },
    legR: { pivot: [-0.27, 0.36, 0], tip: [-0.28, 0, 0.05], stiff: 0.6, limb: true },
    shoe: { pivot: [0, 1.1, 0], tip: [0, 1.6, 0], k: 85, c: 4.2, loose: 0.42 },
    goo: { pivot: [0, 1.1, 0], tip: [0, 1.6, 0], k: 85, c: 4.2, loose: 0.42 },
    bubble: { pivot: [0.08, 0.66, 0.46], tip: [0.04, 0.8, 1], loose: 0 },
    ...Object.fromEntries(SHOES.map((_, i) => [`shoe${i}`, { pivot: [0, 1.12, 0], tip: [0, 1.6, 0], loose: 0, parent: "shoe", parentWeight: 1 }])),
  },
  parts: [
    { name: "body", color: PINK, color2: DEEP, fade: [0.12, 0.75], gloss: 0.95, shape: wavy(blend(0.2, egg([0, 0.42, 0], [0.6, 0.33, 0.54]), egg([0, 0.75, 0.01], [0.52, 0.36, 0.47])), (x, y, z) => 0.022 * Math.sin(6 * x + 5 * y) * Math.sin(5 * z - 4 * y + 1)) },
    // strings of gum from the head up to the sole
    { name: "goo", color: PINK, gloss: 0.95, bone: "goo", cell: 0.024, weight: (x, y) => Math.max(0, Math.min(1, (y - 1) / 0.24)), shape: meet(blend(0.03,
      tube([[0.2, 0.9, 0.2, 0.2], [0.23, 1.05, 0.29, 0.07], [0.235, 1.14, 0.33, 0.028], [0.235, 1.22, 0.35, 0.045], [0.23, 1.32, 0.35, 0.1]]),
      tube([[-0.05, 0.92, 0.1, 0.24], [-0.07, 1.07, 0.12, 0.12], [-0.07, 1.17, 0.11, 0.065], [-0.05, 1.31, 0.1, 0.15]]),
      tube([[-0.3, 0.88, -0.1, 0.18], [-0.29, 1.02, -0.18, 0.055], [-0.25, 1.13, -0.25, 0.022], [-0.2, 1.22, -0.29, 0.035], [-0.18, 1.32, -0.3, 0.09]]),
      tube([[-0.24, 0.96, 0.2, 0.13], [-0.31, 1.06, 0.24, 0.035], [-0.28, 1.1, 0.27, 0.02], [-0.16, 1.18, 0.31, 0.024], [-0.04, 1.3, 0.34, 0.07]]),
      tube([[-0.32, 1.32, -0.1, 0.04], [-0.365, 1.23, -0.09, 0.03], [-0.385, 1.14, -0.08, 0.022], [-0.385, 1.09, -0.08, 0.042]])), (x, y, z) => y - 1.29 - 0.1 * z, 0.02) },
    { name: "armL", color: PINK, gloss: 0.95, bone: "armL", shape: blend(0.08, limb([0.46, 0.66, 0.06], [0.76, 0.62, 0.16], 0.13, 0.1), ball([0.84, 0.6, 0.19], 0.125)) },
    { name: "armR", color: DEEP, gloss: 0.95, bone: "armR", shape: blend(0.08, limb([-0.46, 0.58, 0.08], [-0.59, 0.32, 0.42], 0.13, 0.11), egg([-0.6, 0.3, 0.5], [0.135, 0.13, 0.15])) },
    { name: "legL", color: DEEP, gloss: 0.95, bone: "legL", weight: (x, y) => Math.min(1, Math.max(0, (0.36 - y) / 0.2)) * Math.min(1, 0.25 + y / FLOOR), shape: leg },
    { name: "legR", color: DEEP, gloss: 0.95, bone: "legR", weight: (x, y) => Math.min(1, Math.max(0, (0.36 - y) / 0.2)) * Math.min(1, 0.25 + y / FLOOR), shape: flipX(leg) },
    { name: "bubble", color: "#ff9ccd", gloss: 1, bone: "bubble", weight: one, cell: 0.05, noShade: true, shape: ball([0.3, 0.68, 0.98], 0.56) },
    ...SHOES.flatMap((parts, i) => parts.map((p, j) => ({ cell: 0.04, ...p, name: `shoe${i}_${j}`, only: i + 1, bone: `shoe${i}`, weight: one, shape: on(p.shape) }))),
  ],
  paint: [],
  eyes: { at: [0.215, 0.87, 0.4], size: [0.17, 0.19, 0.1], turn: [-10, 22, 0], pupilSize: 0.52, lid: PINK, lids: [0, 0.1], odd: [1.06, 0.94] },
  mouth: { on: ["body"], at: [0.08, 0.63], width: 0.19, smile: 0.07, open: 0.2, rest: 0.36, line: 0.018, teeth: 2, minZ: 0.1 },
  hand: { at: [-0.6, 0.35, 0.54], bone: "armR", size: 1 },
  pose({ s, B, act, at, dt, t, add, set, ease }) {
    const g = (s.gum ??= { y: 0, v: 0, blow: 0, wait: 2.5 + (t % 1) });
    s.shoe ??= 0; s.flat = 0.55;
    let bubble = 0, free = false;
    // the shoe hangs on its strings: it floats up at the top of a jump and slaps back on landing
    const to = s.air && act !== "out" ? 0.32 * Math.max(0, 1 - Math.abs(s.vy) / 8) : 0;
    if (act === "shoot" && at <= dt * 1.5) g.v = 3.4;
    if (act === "hit" && at <= dt * 1.5) g.v = 4.4;
    g.v += ((to - g.y) * 280 - g.v * 11) * dt; g.y += g.v * dt;
    if (g.y < -0.03) { g.y = -0.03; g.v *= -0.35; }

    if (act === "idle") { // left alone it blows a small bubble
      g.wait -= dt;
      if (g.wait < 0 && s.run < 0.1) { g.blow += dt; bubble = 0.38 * ease(g.blow / 1.3); set({ open: 0.2 }); if (g.blow > 2) { g.blow = 0; g.wait = 1.6 + (t % 1) * 2; g.v = 1.2; s.events.push("pop"); } }
    } else { g.blow = 0; g.wait = Math.max(g.wait, 1.5); }

    if (act === "swap" || act === "out") s.flat = 0.36;
    if (act === "swap") { // a new day: the old shoe is pulled off, the next one lands, splat
      const up = 0.32, hit = 0.62;
      if (at < up) { free = true; g.y = 3.6 * (at / up) ** 2; s.sqV += (1.28 - s.sq) * 260 * dt; }
      else if (at < hit) { free = true; if (at - dt < up) s.shoe = (s.shoe + 1) % SHOES.length; g.y = 3.8 * (1 - ((at - up) / (hit - up)) ** 2); s.wide += dt * 2; }
      else if (at - dt < hit) { g.y = 0; g.v = 0; s.sq = 0.62; s.sqV = -9; s.ripple = 1.7; s.ripT = 0; s.events.push("land"); }
      set({ eye: at < hit ? 0 : at < 1.05 ? 4 : 1, open: at < hit ? 0.5 : at < 1.05 ? 0.2 : 0.8, smile: at > 1.05 ? 1 : 0.3 });
    }
    if (act === "out") { // the shoe stamps it flat; two eyes look out of the puddle, then it peels itself up
      set({ roll: 0, bob: 0, eye: at < 1.1 ? 2 : (at * 3.4) % 1 < 0.25 ? 3 : 0 });
      B.armR.toRot = [0, 0, 0]; B.armL.toRot = [0, 0, 0];
      if (at < 2.05 && !s.air) s.sqV += (0.2 - s.sq) * 420 * dt;
    }
    if (act === "win") { // a bubble bigger than itself lifts it off the ground, and pops
      const pop = 1.62;
      bubble = at < pop ? ease((at - 0.05) / 0.85) * (1 + Math.sin(t * 9) * 0.03) : 0;
      if (at > 0.55 && at < pop) { s.air = true; s.vy = 0; s.y = 0.62 * ease((at - 0.55) / 0.75); }
      if (at >= pop && at - dt < pop) { s.events.push("pop", "pop"); g.v = 5; s.ripple = 1; s.ripT = 0; }
      set({ eye: at < pop ? 1 : 0, open: at < pop ? 0.2 : 1, roll: Math.sin(at * 5) * 0.07 });
    }
    const L = act === "shoot" || act === "hit" ? [0.26, 0.02] : s.run > 0.5 ? [0.2, 0.12] : [0.12, 0.62], w = Math.min(1, dt * 10);
    s.look = [s.look[0] + (L[0] - s.look[0]) * w, s.look[1] + (L[1] - s.look[1]) * w];

    B.shoe.move[1] = B.shoe.toMove[1] = g.y;
    const str = free ? Math.min(g.y, 0.55) * (g.y < 0.55 && at < 0.32 ? 1 : 0) : g.y;
    B.goo.toMove[1] = str; B.goo.move[1] += (str - B.goo.move[1]) * Math.min(1, dt * 60);
    if (!free) { B.goo.rot = B.shoe.rot; B.goo.vel = B.shoe.vel; }
    for (let i = 0; i < SHOES.length; i++) B[`shoe${i}`].scale = B[`shoe${i}`].toScale = i === s.shoe ? 1 : 0;
    B.bubble.scale = B.bubble.toScale = bubble;
  },
};
