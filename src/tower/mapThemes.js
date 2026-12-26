import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { COLORS } from "../theme/tokens.js";
import { ARENA_COLORS } from "./towerData.js";
import { getMap } from "./towerMaps.js";

// Map themes (DD 4): the wall, edge, floor, trim and background set of each map. Imports nothing from towerWorld.js.
// trim(level, x): the trim colour under an edge line at x; build(ctx) draws the bands.
// build(ctx): adds the background set and the props; returns { props, update(dt, lit) }. It runs before ctx.lamps exists.
// All theme meshes are lit (one toon material with vertex colours), so they are black in the dark (DD 1).
// Static set: one merged mesh in the z band -1.3..-0.9, plus one merged trim mesh on the floor fronts.
// theme.props (also ctx.theme.props after build): named meshes the surprises and secrets move.
//   Pairs are [left, right]: mug, chair (TOWER), forklift, palletTop (DEPOT).
//   Single: valve (TOWER), cuckooDoor, rope, bell, pendulum (SPIRE); clockHands is { hour, minute } (SPIRE).
//   Origins: mug and chair at their foot, valve at the wheel centre, forklift at its foot, palletTop at its foot,
//   cuckooDoor at its hinge (left edge), rope and bell at their top, pendulum at its pivot, clock hands at the dial
//   centre (rotation.z 0 points up, Math.PI points down). Only the pendulum moves here (lit phases only).

// Value rule (DD 4): props HSL lightness 10..20 %, saturation <= 35 %; floors 25..32 %; trims <= 35 %, <= 45 %.
// `given` colours are fixed by DD 4 (wall, valve, rope). The DEPOT yellow is DD #6b5a22 (saturation 52 %) brought
// to saturation 45 % with the same hue and lightness, so it meets the trim rule.
export const THEMES = Object.freeze({
  tower: {
    wall: "#16203a", edge: "#8fa3bf", floor: ["#394459", "#4b4337"],
    colors: {
      prop: {
        glass: "#202a40", skyline: "#131926", skyWindow: "#252c3a", frame: "#1a2234", desk: "#2c2f38",
        chair: "#1f2430", mug: "#24322f", liftFrame: "#161b27", liftDoor: "#1e2433", digit: "#28303e", pipe: "#2b2f36",
      },
      trim: { low: "#34445e", high: "#5e4a32" },
      given: { wall: "#16203a", valve: "#6a3a30" },
    },
  },
  warehouse: {
    wall: "#241e15", edge: "#a89c80", floor: ["#4a463d", "#4a463d"],
    colors: {
      prop: {
        rust: "#3a2b24", rustRib: "#2e221c", teal: "#24302e", tealRib: "#1c2624", olive: "#33321f", oliveRib: "#292818",
        door: "#2d2a25", slat: "#211f1b", doorFrame: "#1f1b15", pallet: "#3a3122", palletGap: "#221c14",
        forkBody: "#3d3420", forkDark: "#1d1c1a", mast: "#2a2824",
      },
      trim: { yellow: "#665827", black: "#141414" },
      given: { wall: "#241e15" },
    },
  },
  spire: {
    wall: "#211a2b", edge: "#a493a8", floor: ["#4b3f47", "#4b3f47"],
    colors: {
      prop: {
        gear: "#2e2836", gearDark: "#1c1724", beam: "#2a2230", clockBack: "#2c2633", clockRim: "#1d1824",
        tick: "#322b39", hand: "#1a1520", shaft: "#2a2433", bob: "#3b3222", bell: "#423524", yoke: "#241d2a",
        door: "#2f2632", doorFrame: "#1b1620",
      },
      trim: { brass: "#6e5a32" },
      given: { wall: "#211a2b", rope: "#4a3524" },
    },
  },
});

const PENDULUM_MAX = (8 * Math.PI) / 180, PENDULUM_PERIOD = 4;

// Hex colour between a and b.
function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  let out = 0;
  for (const s of [16, 8, 0]) out |= Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t) << s;
  return `#${out.toString(16).padStart(6, "0")}`;
}
// The colour with its hue turned by `deg`; lightness and saturation stay, so the value rule above still holds.
function turnHue(hex, deg) {
  const [r, g, b] = [16, 8, 0].map((s) => ((parseInt(hex.slice(1), 16) >> s) & 255) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), c = max - min;
  if (c === 0) return hex;
  const h = max === r ? ((g - b) / c + 6) % 6 : max === g ? (b - r) / c + 2 : (r - g) / c + 4;
  const turned = (h + deg / 60) % 6;
  const x = c * (1 - Math.abs((turned % 2) - 1));
  const rgb = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(turned)];
  return `#${rgb.map((v) => Math.round((v + min) * 255).toString(16).padStart(2, "0")).join("")}`;
}
// Every colour of a theme, turned.
function turnColors(value, deg) {
  if (typeof value === "string") return turnHue(value, deg);
  if (Array.isArray(value)) return value.map((v) => turnColors(v, deg));
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, turnColors(v, deg)]));
}
// A fixed pseudo-random number in 0..1 for n (the same set every match).
function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// Collects flat parts, each with a colour, and merges them into one lit mesh (vertex colours, one material).
function createKit(THREE, material) {
  let parts = [];
  const tint = new THREE.Color();
  function add(geometry, color, x, y, z, rz = 0) {
    if (rz) geometry.rotateZ(rz);
    geometry.translate(x, y, z);
    tint.set(color);
    const rgb = new Float32Array(geometry.attributes.position.count * 3);
    for (let i = 0; i < rgb.length; i += 3) rgb.set([tint.r, tint.g, tint.b], i);
    geometry.setAttribute("color", new THREE.BufferAttribute(rgb, 3));
    parts.push(geometry);
  }
  return {
    rect: (w, h, x, y, z, color, rz) => add(new THREE.PlaneGeometry(w, h), color, x, y, z, rz),
    disc: (r, x, y, z, color, segments = 16) => add(new THREE.CircleGeometry(r, segments), color, x, y, z),
    shape: (points, x, y, z, color) =>
      add(new THREE.ShapeGeometry(new THREE.Shape(points.map(([px, py]) => new THREE.Vector2(px, py)))), color, x, y, z),
    cylinder: (r, h, x, y, z, color) => add(new THREE.CylinderGeometry(r, r, h, 12), color, x, y, z),
    box: (w, h, d, x, y, z, color) => add(new THREE.BoxGeometry(w, h, d), color, x, y, z),
    torus: (r, tube, x, y, z, color) => add(new THREE.TorusGeometry(r, tube, 6, 16), color, x, y, z),
    // Merges the parts so far into one mesh at (x, y, z). part: "static", "trim" or "moving" (the DD 4 budget).
    mesh(part, x = 0, y = 0, z = 0) {
      const geometry = mergeGeometries(parts);
      for (const p of parts) p.dispose();
      parts = [];
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.userData.themePart = part;
      return mesh;
    },
  };
}

// True when a piece of half width `half` at x on `level` stands on a floor (unless `wall`), clear of ladders,
// and (unless `loose`) of lockers, crates and pickups; never in a reserved span.
function clearSpot(map, level, x, half, reserved, { loose = false, wall = false } = {}) {
  const y = level * map.floorGap;
  const near = (items, pad) => items.some((i) => Math.abs(i.y - y) < 0.01 && Math.abs(i.x - x) < half + pad);
  return (wall || map.floors.some((f) => f.level === level && f.x0 <= x - half && f.x1 >= x + half)) &&
    !map.ladders.some((l) => Math.abs(l.y0 - y) < 0.01 && Math.abs(l.x - x) < half + 0.5) &&
    (loose || (!near(map.lockers, 0.8) && !near(map.crates, 0.7) && !near(map.pickups, 0.7))) &&
    !reserved.some((r) => r.level === level && Math.abs(r.x - x) < half + r.half);
}
// Clear spots on the left half of a level, outside in, `gap` apart; callers mirror them.
function spots(map, level, half, gap, reserved, opts) {
  const xs = [];
  for (let x = -map.half + half + 0.6; x <= -half - 0.2; x += 0.5) {
    if (xs.length && x - xs[xs.length - 1] < 2 * half + gap) continue;
    if (clearSpot(map, level, x, half, reserved, opts)) xs.push(x);
  }
  return xs;
}

// ---------- shared shapes ----------
const DIGIT = { 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg" };
function digit(kit, n, x, y, z, w, h, color) {
  const t = 0.09;
  const seg = {
    a: [0, h / 2, w, t], g: [0, 0, w, t], d: [0, -h / 2, w, t],
    f: [-w / 2, h / 4, t, h / 2], b: [w / 2, h / 4, t, h / 2], e: [-w / 2, -h / 4, t, h / 2], c: [w / 2, -h / 4, t, h / 2],
  };
  for (const s of DIGIT[n]) {
    const [sx, sy, sw, sh] = seg[s];
    kit.rect(sw, sh, x + sx, y + sy, z, color);
  }
}
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
// A roman numeral made of strokes, centred at (x, y).
function numeral(kit, text, x, y, z, h, color) {
  const t = 0.06, gap = 0.06, width = { I: t, V: 0.3 };
  const total = [...text].reduce((sum, c) => sum + width[c], 0) + gap * (text.length - 1);
  let cx = x - total / 2;
  for (const c of text) {
    const w = width[c], mid = cx + w / 2;
    if (c === "I") kit.rect(t, h, mid, y, z, color);
    if (c === "V") {
      const len = Math.hypot(w / 2, h), a = Math.atan2(w / 2, h);
      kit.rect(t, len, mid - w / 4, y, z, color, a);
      kit.rect(t, len, mid + w / 4, y, z, color, -a);
    }
    cx += w + gap;
  }
}
function chairShape(kit, x, y, dir, z, color) {
  kit.rect(0.62, 0.1, x, y + 0.5, z, color); // seat
  kit.rect(0.1, 0.62, x + dir * 0.3, y + 0.82, z, color); // back, away from the desk
  kit.rect(0.08, 0.42, x, y + 0.27, z, color); // post
  kit.rect(0.6, 0.07, x, y + 0.06, z, color); // base
}
function desk(kit, x, y, dir, P, chair = true) {
  kit.rect(2.2, 0.12, x, y + 0.8, -1.12, P.desk);
  for (const s of [-1, 1]) kit.rect(0.1, 0.74, x + s * 0.98, y + 0.37, -1.125, P.desk);
  kit.rect(0.62, 0.42, x - dir * 0.35, y + 1.1, -1.15, P.frame); // a dark monitor, no text
  kit.rect(0.08, 0.14, x - dir * 0.35, y + 0.88, -1.15, P.frame);
  if (chair) chairShape(kit, x + dir * 1.45, y, dir, -1.1, P.chair);
}
function pallet(kit, x, y, z, P) {
  kit.rect(1.3, 0.14, x, y + 0.12, z - 0.005, P.palletGap);
  kit.rect(1.3, 0.06, x, y + 0.21, z, P.pallet);
  kit.rect(1.3, 0.05, x, y + 0.025, z, P.pallet);
  for (const s of [-0.55, 0, 0.55]) kit.rect(0.2, 0.14, x + s, y + 0.12, z, P.pallet);
}
function gear(kit, x, y, r, teeth, turn, z, P) {
  for (let i = 0; i < teeth; i += 1) {
    const a = turn + (i / teeth) * Math.PI * 2;
    kit.rect(0.26, 0.3, x + Math.cos(a) * (r + 0.1), y + Math.sin(a) * (r + 0.1), z, P.gear, a - Math.PI / 2);
  }
  kit.disc(r, x, y, z + 0.003, P.gear);
  kit.disc(r * 0.62, x, y, z + 0.006, P.gearDark);
  kit.disc(r * 0.22, x, y, z + 0.009, P.gear, 12);
}

// ---------- the three sets ----------
// A made map (map.made, mapMaker.js) gets the same sets on its own floors, without the props of the map secrets.
const BUILD = {
  // Night shift: window grid with a skyline, desk rows, lifts with floor numbers, a sprinkler pipe and its valve.
  tower(set, part, map, P, G, add) {
    const gap = map.floorGap;
    // Repeating motif: a full-height grid of tall panes; a flat skyline shows through the lower ones.
    const pitch = 2.05, cols = Math.floor((map.half * 2) / pitch), left = -(cols * pitch) / 2 + pitch / 2;
    for (let level = 0; level < map.levels; level += 1) {
      const y0 = level * gap + 0.9, y1 = level * gap + 3.9;
      for (let i = 0; i < cols; i += 1) {
        const x = left + i * pitch;
        set.rect(1.7, y1 - y0, x, (y0 + y1) / 2, -1.29, P.glass);
        const top = Math.min(y1, 3.5 + hash(Math.floor(i / 3)) * 9.5);
        if (top <= y0) continue;
        set.rect(1.7, top - y0, x, (y0 + top) / 2, -1.285, P.skyline);
        if (top - y0 > 1.1) set.rect(0.22, 0.3, x + (hash(i + level * 13) - 0.5), y0 + 0.4 + hash(i * 3 + level) * (top - y0 - 0.9), -1.28, P.skyWindow);
      }
    }
    // The secrets' places stay free: the mug desk (L5) and the chair's roll (L0).
    const reserved = map.made ? [] : [{ level: 5, x: -24.5, half: 2.2 }, { level: 0, x: -30, half: 3.5 }];
    for (let level = 0; level < map.levels; level += 1) {
      const [x] = spots(map, level, 1.4, 0, reserved);
      if (x === undefined) continue;
      reserved.push({ level, x, half: 1.6 });
      for (const sx of [x, -x]) {
        const y = level * gap;
        set.rect(2.4, 3.0, sx, y + 1.5, -1.24, P.liftFrame);
        for (const s of [-1, 1]) set.rect(0.98, 2.75, sx + s * 0.51, y + 1.375, -1.235, P.liftDoor);
        set.rect(1.0, 1.0, sx, y + 3.6, -1.24, P.liftFrame);
        digit(set, level + 1, sx, y + 3.6, -1.235, 0.42, 0.7, P.digit);
      }
    }
    for (let level = 0; level < map.levels; level += 1) {
      for (const x of spots(map, level, 2.0, 2.5, reserved)) for (const sx of [x, -x]) desk(set, sx, level * gap, -Math.sign(sx), P);
    }
    // Sprinkler pipe under the level 3 floor, the valve's riser at the centre (SPRINKLERS, mapEvents.js).
    const pipeY = 3 * gap - 0.55;
    set.rect(map.half * 2 - 10, 0.14, 0, pipeY, -1.2, P.pipe);
    for (let x = -map.half + 6; x <= map.half - 6; x += 3.5) set.rect(0.1, 0.2, x, pipeY - 0.15, -1.195, P.pipe);
    set.rect(0.2, pipeY - (2 * gap + 1.4), 0, (pipeY + 2 * gap + 1.4) / 2, -1.2, P.pipe);
    for (const s of map.made ? [] : [-1, 1]) {
      desk(set, s * 24.5, 5 * gap, s, P); // the mug's desk; its chair sits on the inner side
      part.cylinder(0.15, 0.28, 0, 0.14, 0, P.mug);
      part.box(0.07, 0.17, 0.05, 0.19, 0.15, 0, P.mug);
      add("mug", part.mesh("moving", s * 24, 5 * gap + 0.86, -1.08));
      chairShape(part, 0, 0, s, 0, P.chair);
      for (const w of [-0.25, 0.25]) part.disc(0.08, w, 0.05, 0.005, P.frame, 10);
      add("chair", part.mesh("moving", s * 30, 0, -1.1));
    }
    part.torus(0.42, 0.06, 0, 0, 0, G.valve);
    part.rect(0.84, 0.07, 0, 0, 0, G.valve);
    part.rect(0.07, 0.84, 0, 0, 0.002, G.valve);
    part.disc(0.11, 0, 0, 0.004, G.valve, 10);
    add("valve", part.mesh("moving", 0, 2 * gap + 1.4, -1.0));
  },

  // Last delivery: container rows, roller doors, pallet stacks, a parked forklift.
  warehouse(set, part, map, P, G, add) {
    const gap = map.floorGap;
    const reserved = map.made ? [] : [{ level: 0, x: -34, half: 2.4 }, { level: 2, x: -28, half: 1.0 }];
    const forkX = map.made ? -(spots(map, 0, 2.4, 0, reserved)[0] ?? 0) : 34; // 0: no room for it
    if (map.made && forkX) reserved.push({ level: 0, x: -forkX, half: 2.4 });
    const firstSpot = (level, half) => [level, spots(map, level, half, 0, reserved)[0] ?? 0]; // 0: no room
    for (const [level, x] of map.made ? [firstSpot(0, 2.0), firstSpot(1, 2.0)] : [[0, -12.5], [1, -41]]) {
      if (!x || !clearSpot(map, level, x, 2.0, reserved)) continue;
      reserved.push({ level, x, half: 2.0 });
      for (const sx of [x, -x]) {
        const y = level * gap;
        set.rect(3.9, 3.6, sx, y + 1.8, -1.25, P.doorFrame);
        set.rect(3.5, 3.3, sx, y + 1.65, -1.245, P.door);
        for (let i = 0; i < 11; i += 1) set.rect(3.5, 0.05, sx, y + 0.3 + i * 0.3, -1.24, P.slat);
      }
    }
    for (const [level, x] of map.made ? [firstSpot(1, 0.8), firstSpot(map.levels - 1, 0.8)] : [[1, -20], [3, -32]]) {
      if (!x || !clearSpot(map, level, x, 0.8, reserved)) continue;
      reserved.push({ level, x, half: 0.8 });
      for (const sx of [x, -x]) for (let i = 0; i < 2; i += 1) pallet(set, sx, level * gap + i * 0.24, -1.1, P);
    }
    // Repeating motif: one row of containers (6 long, 2.6 high) per level.
    const kinds = [[P.rust, P.rustRib], [P.teal, P.tealRib], [P.olive, P.oliveRib]];
    for (let level = 0; level < map.levels; level += 1) {
      spots(map, level, 3.0, 1.2, reserved, { loose: true }).forEach((x, i) => {
        const [body, rib] = kinds[Math.floor(hash(level * 10 + i) * 3)];
        for (const sx of [x, -x]) {
          const y = level * gap;
          set.rect(6, 2.6, sx, y + 1.3, -1.27, body);
          for (let r = 0; r < 11; r += 1) set.rect(0.07, 2.3, sx - 2.5 + r * 0.5, y + 1.3, -1.265, rib);
          for (const ry of [0.07, 2.53]) set.rect(6, 0.14, sx, y + ry, -1.265, rib);
          for (const bar of [2.68, 2.84]) set.rect(0.05, 2.3, sx + Math.sign(sx) * bar, y + 1.3, -1.265, rib);
        }
      });
    }
    for (const s of [-1, 1]) {
      // THE CHICKEN's pallet stack: three static pallets and the top one as a prop.
      if (!map.made) {
        for (let i = 0; i < 3; i += 1) pallet(set, s * 28, 2 * gap + i * 0.24, -1.1, P);
        pallet(part, 0, 0, 0, P);
        add("palletTop", part.mesh("moving", s * 28, 2 * gap + 0.72, -1.1));
      }
      if (!forkX) continue;
      // THE FORKLIFT, forks toward the centre.
      const d = -s;
      part.rect(0.85, 0.07, 1.55 * d, 0.12, 0, P.forkDark);
      for (const m of [0.95, 1.08]) part.rect(0.12, 2.4, m * d, 1.25, 0, P.mast);
      part.rect(0.18, 0.5, 1.12 * d, 0.45, 0.002, P.forkDark);
      part.rect(1.7, 0.75, 0, 0.62, 0, P.forkBody);
      part.rect(0.45, 0.95, -0.8 * d, 0.72, 0.002, P.mast);
      part.rect(0.4, 0.12, -0.25 * d, 1.1, 0.002, P.forkDark);
      part.rect(0.1, 0.4, -0.45 * d, 1.3, 0.002, P.forkDark);
      for (const px of [-0.6, 0.35]) part.rect(0.07, 1.3, px * d, 1.65, -0.002, P.forkDark);
      part.rect(1.1, 0.08, -0.12 * d, 2.3, -0.002, P.forkDark);
      for (const wx of [-0.55, 0.6]) {
        part.disc(0.32, wx * d, 0.32, 0.004, P.forkDark, 14);
        part.disc(0.12, wx * d, 0.32, 0.006, P.mast, 10);
      }
      add("forklift", part.mesh("moving", s * forkX, 0, -1.05));
    }
  },

  // The late clock: gear pairs, numbered beams, the back of the clock face, a pendulum, the bell and its rope.
  spire(set, part, map, P, G, add) {
    const gap = map.floorGap, top = (map.levels - 1) * gap;
    // Repeating motif: a gear pair every 2 levels.
    for (let level = 0; level < map.levels; level += 2) {
      const [x] = spots(map, level, 2.1, 0, [], { loose: true, wall: true });
      if (x === undefined) continue;
      for (const s of [-1, 1]) {
        const bx = s * (Math.abs(x) + 0.6), y = level * gap + 2.4, d = 1.2 + 0.7 + 0.12;
        gear(set, bx, y, 1.2, 10, 0, -1.27, P);
        gear(set, bx - s * d * Math.cos(0.35), y + d * Math.sin(0.35), 0.7, 8, Math.PI / 8, -1.27, P);
      }
    }
    // A short wall beam per level with its roman numeral in brass (the trim scheme).
    for (let level = 0; level < map.levels; level += 1) {
      for (const s of [-1, 1]) {
        const x = s * (map.half - 1.9), y = level * gap + 3.55;
        set.rect(2.8, 0.55, x, y, -1.2, P.beam);
        numeral(set, ROMAN[level], x, y, -1.195, 0.36, G.brass);
      }
    }
    // The back of the clock face at the top centre (the cuckoo's box: |x| <= 2.5, levels 6 to 7).
    const cy = top - 3.3;
    set.disc(2.25, 0, cy, -1.27, P.clockRim);
    set.disc(2.1, 0, cy, -1.265, P.clockBack);
    for (const a of [Math.PI / 4, -Math.PI / 4]) set.rect(0.14, 3.9, 0, cy, -1.26, P.clockRim, a);
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      set.rect(0.1, 0.32, Math.sin(a) * 1.8, cy + Math.cos(a) * 1.8, -1.255, P.tick, -a);
    }
    set.rect(0.8, 0.9, 0, top - 0.8, -1.25, P.doorFrame);
    part.rect(0.6, 0.72, 0.3, 0, 0, P.door);
    add("cuckooDoor", part.mesh("moving", -0.3, top - 0.8, -1.0));
    // Hands at a wrong time; the tired clock droops them (eggs.js).
    part.rect(0.16, 1.1, 0, 0.45, 0, P.hand);
    const hour = part.mesh("moving", 0, cy, -1.03);
    hour.rotation.z = -(3.3 / 12) * Math.PI * 2;
    part.rect(0.1, 1.65, 0, 0.72, 0, P.hand);
    part.disc(0.13, 0, 0, 0.002, P.hand, 12);
    const minute = part.mesh("moving", 0, cy, -1.02);
    minute.rotation.z = -(50 / 60) * Math.PI * 2;
    add("clockHands", { hour, minute }, [hour, minute]);
    // The pendulum hangs from the clock through levels 5 to 2.
    const swing = Math.min(14, cy - 2.3 - gap - 1);
    part.rect(0.12, swing, 0, -swing / 2, 0, P.shaft);
    part.disc(0.6, 0, -swing - 0.4, 0.002, P.bob);
    add("pendulum", part.mesh("moving", 0, cy - 2.3, -1.2));
    // The bell on its yoke at the top, the rope from it down the centre to level 1 (THE BELL, mapEvents.js).
    const pivot = top + 3.2;
    set.rect(2.2, 0.22, 0, pivot + 0.1, -1.2, P.yoke);
    for (const s of [-1, 1]) set.rect(0.12, map.top - pivot, s * 0.9, (pivot + map.top) / 2, -1.205, P.yoke);
    part.shape([[-0.32, -0.12], [0.32, -0.12], [0.42, -0.5], [0.52, -1.0], [0.7, -1.3], [0.7, -1.42], [-0.7, -1.42],
      [-0.7, -1.3], [-0.52, -1.0], [-0.42, -0.5]], 0, 0, 0, P.bell);
    part.rect(0.25, 0.15, 0, -0.06, 0, P.bell);
    part.disc(0.12, 0, -1.5, -0.002, P.yoke, 10);
    add("bell", part.mesh("moving", 0, pivot, -1.0));
    const ropeTop = pivot - 1.45, ropeLen = ropeTop - (gap + 1.1);
    part.rect(0.12, ropeLen, 0, -ropeLen / 2, 0, G.rope);
    part.disc(0.15, 0, -ropeLen, 0.004, G.rope, 12);
    part.rect(0.08, 0.25, 0, -ropeLen - 0.25, 0.002, G.rope);
    add("rope", part.mesh("moving", 0, ropeTop, -0.95));
  },
};

export function getTheme(mapId) {
  const { look: id, hue, levels } = getMap(mapId);
  const def = hue ? turnColors(THEMES[id], hue) : THEMES[id];
  const { trim: T, prop: P, given: G } = def.colors;
  const trim = {
    tower: (level) => mix(T.low, T.high, Math.min(1, Math.max(0, level / (levels - 1)))),
    // Blocks 0.8 long, centred on x = 0, so both halves match.
    warehouse: (level, x) => (Math.abs(Math.floor((x + 0.4) / 0.8)) % 2 === 0 ? T.yellow : T.black),
    spire: () => T.brass,
  }[id];
  const theme = {
    id,
    bg: COLORS.bg,
    wall: def.wall,
    edge: def.edge,
    floorColor: (level) => mix(def.floor[0], def.floor[1], Math.min(1, Math.max(0, level / levels))),
    trim,
    crate: ARENA_COLORS.crate,
    locker: ARENA_COLORS.locker,
    props: {},
    // propsOnly: the place is painted (src/worlds/stage.js), so only what the secrets and surprises move is made here.
    build(ctx, { propsOnly = false } = {}) {
      const { THREE, scene, map } = ctx;
      const material = new THREE.MeshToonMaterial({ vertexColors: true });
      const set = createKit(THREE, material);
      const part = createKit(THREE, material);
      const props = {};
      const add = (name, prop, meshes = [prop]) => {
        for (const mesh of meshes) scene.add(mesh);
        if (name === "clockHands" || ["valve", "cuckooDoor", "pendulum", "bell", "rope"].includes(name)) props[name] = prop;
        else (props[name] ??= []).push(prop);
      };
      BUILD[id](set, part, map, P, { ...G, ...T }, add);
      const still = set.mesh("static");
      if (propsOnly) still.geometry.dispose();
      else scene.add(still);
      // Trim band: 0.12 high under each edge line, on the floor front.
      for (const f of propsOnly ? [] : map.floors) {
        if (id !== "warehouse") {
          part.rect(f.x1 - f.x0, 0.12, (f.x0 + f.x1) / 2, f.y - 0.085, 0.806, trim(f.level, 0));
          continue;
        }
        for (let k = Math.ceil((f.x0 - 0.4) / 0.8); k * 0.8 - 0.4 < f.x1; k += 1) {
          const x0 = Math.max(f.x0, k * 0.8 - 0.4), x1 = Math.min(f.x1, k * 0.8 + 0.4);
          if (x1 - x0 > 0.01) part.rect(x1 - x0, 0.12, (x0 + x1) / 2, f.y - 0.085, 0.806, trim(f.level, k * 0.8));
        }
      }
      if (!propsOnly) scene.add(part.mesh("trim"));
      theme.props = props;
      ctx.theme = theme;
      let t = 0, amp = 0;
      return {
        props,
        // The pendulum swings in lit phases only and settles in the dark.
        update(dt, lit) {
          if (!props.pendulum) return;
          t += dt;
          amp += ((lit ? PENDULUM_MAX : 0) - amp) * Math.min(1, dt * 2);
          props.pendulum.rotation.z = amp * Math.sin((t * Math.PI * 2) / PENDULUM_PERIOD);
        },
      };
    },
  };
  return theme;
}
