// The stage of a world map: the painted place in which a match is played. It paints the layers once (look/*.js holds the
// brushwork of each world), lights them with the lights of the match, and moves what the toys move.
// Layers, back to front: sky, far, mid (they follow the camera more slowly), back (walls behind the hollows), play (ground,
// floors), glow (what shines by itself, added on top), then props and air. All are flat pictures; one small shader
// lights them: picture x (night light of the place + the lights near it) + a bright edge where a light meets a border.
// In the dark the place stays a dim night painting. Rivals are never shown by it: towerWorld.js hides them.

import { createDice, hashString } from "../utils/seeded.js";
import { designBoxTransform } from "../theme/tokens.js";
import { glowIce, paintIce } from "./look/common.js";
import { LOOKS } from "./look/index.js";
import { board } from "./paint.js";
import { TILE } from "./toys.js";

const LIGHTS = 7; // the lights of the match (5), and two places for a light that is going out
const EXTRA = 8; // units painted beyond the walls and above the top
const BELOW = 5;
const WIDE = 50; // the widest view, in units
const VIEW_H = 22;
const BEHIND = -0.75;
const TILE_HUES = ["#35f0ff", "#ff4fae"]; // the tiles that the two teams light

const VERTEX = `
varying vec2 vUv; varying vec2 vW;
void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }`;

// near: 1 with the lights, 0 without (sky, far).
const paintShader = (near) => `
uniform sampler2D map; uniform vec3 ambient; uniform float opacity; uniform float gain;
varying vec2 vUv; varying vec2 vW;
${near ? `uniform vec4 spots[${LIGHTS}]; uniform vec3 hues[${LIGHTS}]; uniform float reach; uniform vec2 texel; uniform vec4 pool; uniform vec3 poolHue; uniform vec4 water;
uniform float time;` : ""}
void main() {
  vec4 t = texture2D(map, vUv);
  if (t.a < 0.004) discard;
  vec3 light = ambient;
  vec3 edge = vec3(0.0);
  ${near ? `
  for (int i = 0; i < ${LIGHTS}; i++) {
    if (spots[i].w <= 0.0) continue;
    vec2 to = spots[i].xy - vW;
    float k = clamp(1.0 - dot(to, to) / (spots[i].z * spots[i].z), 0.0, 1.0);
    k *= k * spots[i].w;
    light += hues[i] * k * reach;
    #ifdef EDGES
    vec2 dir = to / max(length(to), 0.001);
    float open = t.a - texture2D(map, vUv + dir * texel).a;
    edge += hues[i] * max(open, 0.0) * k * 0.3;
    #endif
  }
  // Light from below (lava): strongest just over its surface.
  if (pool.z > 0.0) { float h = (vW.y - pool.x) / pool.y; light += poolHue * pool.z * exp(-max(h, 0.0) * 2.2); }
  // Water: light nets that wander over everything, brighter toward the surface.
  if (water.x > 0.0) {
    vec2 p = vW * 0.55; float n = 0.0;
    for (int i = 0; i < 3; i++) { p += vec2(sin(p.y * 1.3 + time * 0.5), cos(p.x * 1.1 - time * 0.4)); n += abs(sin(p.x + p.y)); }
    float net = pow(1.0 - n / 3.0, 3.0);
    light += ambient * net * water.x * smoothstep(water.y, water.z, vW.y);
  }` : ""}
  vec3 c = t.rgb * (light / (1.0 + max(max(light.r, max(light.g, light.b)) - 0.86, 0.0) * 0.9)) * gain + edge * t.a;
  gl_FragColor = vec4(c, t.a) * opacity;
}`;

// Snow, bubbles, sparks: small discs that drift and come round again. One draw call; the shader moves them.
const AIR_VERTEX = `
attribute vec4 seed; uniform float time; uniform vec2 eye; uniform vec2 room; uniform vec2 drift; uniform float sway; uniform float size; uniform float blow; uniform float blown;
varying vec2 vP; varying float vA; varying float vS;
void main() {
  vec2 p = seed.xy * room + drift * (0.6 + 0.8 * seed.z) * time + vec2(blown * (0.5 + seed.w), 0.0) + vec2(sin(time * (0.5 + seed.w) + seed.z * 40.0), cos(time * 0.4 + seed.w * 30.0)) * sway;
  float depth = 0.7 + 0.6 * seed.w;
  p = mod(p - eye * depth + room * 0.5, room) - room * 0.5 + eye;
  float s = size * (0.45 + seed.z * seed.z);
  vP = position.xy * 2.0; vS = seed.w; vA = 0.55 + 0.45 * sin(time * (0.7 + seed.z) + seed.x * 50.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(p + position.xy * s * vec2(1.0 + min(abs(blow) * 0.16, 2.0), 1.0), 1.6, 1.0);
}`;
const AIR_FRAGMENT = `
uniform vec3 hue; uniform float opacity; uniform float twinkle; uniform float ring;
varying vec2 vP; varying float vA; varying float vS;
void main() {
  float r = length(vP); float a = ring > 0.5 ? smoothstep(1.0, 0.86, r) * (0.18 + smoothstep(0.62, 0.92, r) * 0.8) : smoothstep(1.0, 0.25, r);
  gl_FragColor = vec4(hue, 1.0) * a * opacity * mix(1.0, vA, twinkle);
}`;

// Lava: a glowing body with a crust that moves and a bright line on top.
const LAVA_FRAGMENT = `
uniform float time; uniform float top; varying vec2 vW;
float n2(vec2 p) { return sin(p.x + sin(p.y * 1.7 + time * 0.3)) * sin(p.y * 1.2 + sin(p.x * 0.8 - time * 0.21)); }
void main() {
  float wave = sin(vW.x * 0.9 + time * 1.3) * 0.12 + sin(vW.x * 2.1 - time * 1.9) * 0.06;
  float d = top + wave - vW.y;
  if (d < 0.0) discard;
  float n = n2(vW * vec2(0.55, 0.9) + vec2(time * 0.12, -time * 0.1)) * 0.6 + n2(vW * vec2(1.5, 2.2) - vec2(time * 0.2, 0.0)) * 0.4;
  float hot = exp(-d * 0.55);
  vec3 c = mix(vec3(0.42, 0.05, 0.02), vec3(0.98, 0.36, 0.06), clamp(hot * 0.9 + n * 0.35, 0.0, 1.0));
  c = mix(c, vec3(1.0, 0.72, 0.22), smoothstep(0.55, 0.95, n) * 0.55 * (0.35 + hot));
  c = mix(c, vec3(1.0, 0.93, 0.62), smoothstep(0.22, 0.0, d));
  gl_FragColor = vec4(c, 1.0);
}`;

// The hour of the day. An island is ten levels on one map: the sky turns while one climbs, and the champion has a red one.
// Factors on the light of the far layers; the near ones take a part of it.
export const HOURS = Object.freeze([[1, 1, 1], [1.24, 0.86, 0.74], [0.68, 1.0, 1.06], [1.3, 0.66, 0.78]]);
// Every level of the story has a map of its own, and in the dark the lips of the floors are what one sees of it: so each
// level of a chapter has its own colour of light too. Never the orange of the ends, which says "here the floor stops".
export const LIPS = Object.freeze(["190, 214, 255", "120, 235, 200", "214, 160, 255", "120, 205, 255", "255, 160, 196", "176, 236, 120", "150, 160, 255", "240, 236, 200", "90, 226, 236", "255, 128, 128"]);
export const lipOf = (id) => LIPS[(Number(/^s(\d+)$/.exec(id)?.[1] ?? 1) - 1) % 10]; // "s42" is the map of level 42; the maps that every player knows keep theirs
export const hourOf = (n) => (n % 10 === 0 ? 3 : Math.floor(((n - 1) % 10) / 3));
// By night the near layers keep at least this much light: a phone is played in the sun too.
const NIGHT_FLOOR = { back: 0.34, play: 0.42, things: 0.42 };
const atLeast = (rgb, least) => rgb.map((v) => v * Math.max(1, least / Math.max(...rgb)));
// T-460 (owner verdict 2026-12-26: "the first levels are fully lit, the lamps never matter"): the whole night painting
// is this much darker, so a lamp, a shot and the light around the hero make the pools one plays in. The lips of the
// floors (the glow layers) keep their light: they are what one steers by.
const NIGHT_DIM = 0.08; // the first kids, 2026-12-28: "even more dark" (0.14 after Razvan, 2026-12-27: "even darker in the room, spooky"; 0.5 since T-462, 0.35 in T-460)

// A light goes out in two steps: fast to a glow, and the glow stays for about two seconds. Shot after shot the room then
// does not pump from dark to bright.
const fading = (w, dt) => (w > GLOW ? GLOW + (w - GLOW) * Math.max(0, 1 - dt * 6) : Math.max(0, w - dt * GLOW * 0.5));
const GLOW = 0.3;
const LAVA_SEEN = -0.5; // the lake shows under the feet before it rises: one knows from the start what is there
const nothing = Object.freeze({ addHide() {}, addCrate: () => [], addLamp() {}, attach() {}, step() {}, draw() {}, setLit() {} });

// A hand-made map has none of these: its picture is painted from its floors, ladders and things.
const PLAIN = Object.freeze({ solids: [], hollows: [], pads: [], lifts: [], doors: [], rides: [], blocks: [], parts: [], links: [], seed: 0 });

export function createStage(THREE, scene, theMap, { renderer, reduceFlashing = false, hour = 0 } = {}) {
  if (typeof document === "undefined" || typeof Path2D === "undefined") return nothing;
  const map = theMap.world ? theMap : { ...PLAIN, ...theMap };
  const look = LOOKS[map.world ?? map.paint] ?? LOOKS.snow;
  const dice = (name) => createDice(hashString(`${map.id}:${name}:${map.seed}`));
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const screenPx = 21 * designBoxTransform(window.innerWidth || 844, window.innerHeight || 390).scale * dpr;
  const most = Math.min(4096, renderer?.capabilities?.maxTextureSize ?? 4096);
  const fine = Math.min(44, Math.max(24, screenPx));

  // What all pictures share: one object each, so one write reaches every material.
  const shared = {
    spots: { value: Array.from({ length: LIGHTS }, () => new THREE.Vector4()) },
    hues: { value: Array.from({ length: LIGHTS }, () => new THREE.Vector3()) },
    time: { value: 0 },
    pool: { value: new THREE.Vector4() },
    poolHue: { value: new THREE.Vector3(1, 0.42, 0.12) },
    water: { value: new THREE.Vector4(...(map.swim ? [1.5, 0, map.top, 0] : [0, 0, 1, 0])) },
  };
  const plane = new THREE.PlaneGeometry(1, 1);
  const own = []; // what moves by itself: (cam) => void, called before each draw
  const ambients = []; // { uniform, night, day }
  const textureOf = (canvas) => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.NoColorSpace;
    t.generateMipmaps = false;
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.premultiplyAlpha = true;
    return t;
  };

  // A picture in the world. kind: "far" (no lights) | "near" | "edge" (near, with bright borders) | "glow" (added).
  function picture(texture, w, h, kind, { night = [0.2, 0.22, 0.3], day = [1, 1, 1], reach = 1, z = 0, gain = 1 } = {}) {
    const near = kind === "near" || kind === "edge";
    const ambient = { value: new THREE.Vector3(...night) };
    const uniforms = { map: { value: texture }, ambient, opacity: { value: 1 }, gain: { value: gain } };
    if (near) Object.assign(uniforms, shared, { reach: { value: reach }, texel: { value: new THREE.Vector2(0.14 / w, 0.14 / h) } });
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX, fragmentShader: paintShader(near), uniforms, defines: kind === "edge" ? { EDGES: 1 } : {},
      // What is always behind the fighters is painted before them, in the order of renderOrder; the rest after them, by depth.
      transparent: z > BEHIND, depthWrite: false, depthTest: z > BEHIND, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor, blendDst: kind === "glow" ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor,
    });
    const mesh = new THREE.Mesh(plane, material);
    mesh.scale.set(w, h, 1);
    mesh.position.z = z;
    mesh.renderOrder = z;
    ambients.push({ to: ambient.value, night: new THREE.Vector3(...night), day: new THREE.Vector3(...day) });
    return mesh;
  }

  // ---------- layers ----------
  // `expose` brings the night of every world to the same light on the screen (about a quarter), whatever its colours are.
  const exposed = (rgb) => rgb.map((v, i) => v * (look.expose?.[i] ?? 1));
  const tint = (rgb, part) => rgb.map((v, i) => v * (1 + (HOURS[hour][i] - 1) * part));
  const night = Object.fromEntries(Object.entries(look.night).map(([name, rgb]) => [name, exposed(tint(NIGHT_FLOOR[name] ? atLeast(rgb, NIGHT_FLOOR[name]) : rgb, NIGHT_FLOOR[name] ? 0.3 : 1)).map((v) => v * NIGHT_DIM)]));
  const span = { left: -map.half - EXTRA, bottom: -BELOW, w: 2 * (map.half + EXTRA), h: map.top + BELOW + EXTRA };
  const day = { sky: [1, 1, 1], far: [0.95, 0.95, 0.95], mid: [0.86, 0.86, 0.88], back: [0.74, 0.74, 0.78], ...look.day }; // by day what is far stays quiet
  for (const name of ["sky", "far", "mid"]) day[name] = tint(day[name], 0.7);
  const layers = [];
  const shut = map.closed && look.house; // a house hides what is outside
  // follow: 0 stands with the world, 1 with the camera.
  function layer(name, kind, follow, z, scale, options) {
    if (!look[name] || (shut && follow)) return null;
    const room = follow ? { w: WIDE + (span.w - WIDE) * (1 - follow), h: VIEW_H + 4 + Math.max(0, span.h - VIEW_H - 4) * (1 - follow) } : span;
    const left = follow ? -room.w / 2 : span.left, bottom = follow ? -room.h / 2 : span.bottom;
    const ppu = Math.min(fine * scale, most / room.w, most / room.h);
    const b = board(left, bottom, room.w, room.h, ppu);
    if (name === "glow") glowLips(b.g);
    const o = { map, d: dice(name), hour, left, bottom, right: left + room.w, top: bottom + room.h, w: room.w, h: room.h, ppu };
    const extra = look[name](b.g, o);
    if (name === "play" && !look.ownIce) paintIce(b.g, o);
    if (name === "glow") glowIce(b.g, o);
    const mesh = picture(textureOf(b.canvas), room.w, room.h, kind, { z, ...options });
    const base = follow ? { x: 0, y: 0 } : { x: 0, y: span.bottom + span.h / 2 };
    mesh.position.set(base.x, base.y, z);
    scene.add(mesh);
    const one = { name, mesh, follow, base, ...extra };
    layers.push(one);
    return one;
  }
  // By night the lip of every floor still shines a little: it is what one steers by.
  // T-468: the rooms are nearly black (Razvan's wish), so the ways through them shine: the lips, a warm end where a floor
  // stops over a hole (the ninth owner walked off edges it could not see), and the ladders.
  function glowLips(g) {
    const lip = lipOf(map.id);
    const line = (x0, y0, x1, y1, ink, width) => {
      g.strokeStyle = ink;
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
    };
    for (const l of map.ladders ?? []) {
      for (const side of [-0.42, 0.42]) line(l.x + side, l.y0, l.x + side, l.y1, "rgba(255, 196, 120, 0.3)", 0.08);
      for (let y = l.y0 + 0.4; y < l.y1; y += 0.6) line(l.x - 0.42, y, l.x + 0.42, y, "rgba(255, 196, 120, 0.22)", 0.07);
    }
    for (const f of map.floors) {
      line(f.x0 + 0.1, f.y - 0.05, f.x1 - 0.1, f.y - 0.05, `rgba(${lip}, 0.6)`, 0.11);
      const end = Math.min(1.1, (f.x1 - f.x0) / 4);
      for (const [x, way] of [[f.x0, 1], [f.x1, -1]]) {
        const goesOn = map.floors.some((o) => o !== f && Math.abs(o.y - f.y) < 0.05 && o.x0 - 0.05 <= x && o.x1 + 0.05 >= x);
        if (Math.abs(x) < map.half - 1 && !goesOn) line(x + way * 0.05, f.y - 0.05, x + way * end, f.y - 0.05, "rgba(255, 170, 70, 0.95)", 0.17);
      }
    }
  }
  layer("sky", "far", 0.97, -30, 0.45, { night: night.sky, day: day.sky });
  layer("far", "far", 0.82, -25, 0.55, { night: night.far, day: day.far });
  layer("mid", "near", 0.55, -20, 0.6, { night: night.mid, day: day.mid, reach: 0.4 });
  layer("back", "near", 0, -10, 0.6, { night: night.back, day: day.back, reach: 0.8 });
  layer("play", "edge", 0, -1.2, 1, { night: night.play, reach: 1 });
  const glowLayer = layer("glow", "glow", 0, -1.1, 0.5, { night: [1, 1, 1], day: [0.6, 0.6, 0.6] });

  // What stands between the player and the fight, at the sides of a one-screen map.
  layer("front", "near", 0, 4, 0.7, { night: night.front ?? night.play, reach: 0.6 });
  layer("frontGlow", "glow", 0, 4.1, 0.5, { night: [1, 1, 1], day: [0.8, 0.8, 0.8] });

  // ---------- cards: things painted once and put in many places ----------
  const cards = new Map();
  // Paints a thing of w x h units that stands on y = 0, x from -w/2.
  function card(name, w, h, draw, variant = 0) {
    const key = `${name}:${variant}`;
    if (!cards.has(key)) {
      const b = board(-w / 2, 0, w, h, fine * 1.1);
      draw(b.g, { map, d: dice(key), w, h, variant });
      cards.set(key, textureOf(b.canvas));
    }
    return cards.get(key);
  }
  function put(name, { variant = 0, z = -0.9, kind = "edge", parent = scene, x = 0, y = 0, foot = 0 } = {}) {
    const thing = look.things[name];
    const [w, h] = thing.size;
    const mesh = picture(card(name, w, h, thing.draw, variant), w, h, kind, { night: thing.night ?? night.things, z, reach: 1.1 });
    mesh.position.set(x, y + h / 2 - foot, z);
    parent.add(mesh);
    return mesh;
  }

  // ---------- things that move by themselves: gears, jellyfish, balloons, windmills ----------
  // look.movers(o) gives { thing, x, y, z, follow, scale, turn (rounds a second), bob, drift: [x, y], glow, variant }.
  for (const m of look.movers?.({ map, d: dice("movers"), half: map.half, top: map.top }) ?? []) {
    const mesh = put(m.thing, { variant: m.variant ?? 0, z: m.z ?? -9, kind: m.kind ?? "near" });
    const [w, h] = look.things[m.thing].size;
    const s = m.scale ?? 1, p = (m.x * 7.3 + m.y * 3.1) % 6.28;
    if (m.night) ambients.at(-1).night.set(...m.night);
    mesh.scale.set(w * s * (m.flip ? -1 : 1), h * s, 1);
    if (m.flip) mesh.material.side = THREE.DoubleSide;
    const room = map.half * 2 + 24;
    own.push((cam) => {
      const t = shared.time.value, f = m.follow ?? 0;
      let x = m.x + (m.drift?.[0] ?? 0) * t, y = m.y;
      if (m.drift) x = ((((x + room / 2) % room) + room) % room) - room / 2;
      if (m.bob) y += Math.sin(t * (m.pace ?? 0.8) + p) * m.bob;
      if (m.sway) mesh.rotation.z = Math.sin(t * (m.pace ?? 0.8) + p) * m.sway;
      if (m.turn) mesh.rotation.z = -t * m.turn * Math.PI * 2;
      if (m.breathe) mesh.scale.y = h * s * (1 + m.breathe * Math.sin(t * (m.pace ?? 0.8) * 2 + p));
      mesh.position.set(x + cam.x * f, y + cam.y * f, m.z ?? -9);
    });
  }

  // ---------- the air ----------
  let air = null;
  if (look.air) {
    const { count, hue, size, drift = [0, 0], sway = 0.4, opacity = 0.8, twinkle = 0, ring = 0, add = false } = look.air;
    const d = dice("air");
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.index = plane.index;
    geometry.setAttribute("position", plane.attributes.position);
    geometry.setAttribute("seed", new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: count * 4 }, () => d.next())), 4));
    geometry.instanceCount = count;
    const material = new THREE.ShaderMaterial({
      vertexShader: AIR_VERTEX, fragmentShader: AIR_FRAGMENT, transparent: true, depthWrite: false, depthTest: false,
      uniforms: {
        time: shared.time, eye: { value: new THREE.Vector2() }, room: { value: new THREE.Vector2(WIDE + 4, 26) }, drift: { value: new THREE.Vector2(...drift) },
        sway: { value: sway }, size: { value: size }, blow: { value: 0 }, blown: { value: 0 }, hue: { value: new THREE.Vector3(...hue) }, opacity: { value: opacity },
        twinkle: { value: twinkle }, ring: { value: ring },
      },
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: add ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor,
    });
    air = new THREE.Mesh(geometry, material);
    air.frustumCulled = false;
    air.renderOrder = 5;
    scene.add(air);
  }

  // ---------- what the toys move ----------
  let ctx = null, toys = null;
  const moving = []; // (k, dt) => void, called before each draw
  const lights = [];

  function attach(context, theToys) {
    ctx = context;
    toys = theToys;
    scene.traverse((node) => { if (node.isPointLight) lights.push(node); });
    if (!toys) return;
    if (toys.lifts) {
      for (const m of toys.lifts.movers) {
        const mesh = put("lift", { z: -0.8 });
        const [, h] = look.things.lift.size;
        moving.push((k) => {
          mesh.position.set(m.lift.x, m.py + (m.y - m.py) * k - (look.things.lift.top ?? h) + h / 2, -0.8);
          mesh.scale.x = m.lift.w;
          mesh.visible = m.y > m.lift.y0 - 0.7 && m.y < m.lift.y1 + 3.4;
        });
      }
    }
    if (toys.pads) {
      toys.pads.list.forEach((p, i) => {
        const mesh = put("pad", { x: p.x, y: p.cap - look.things.pad.top, z: 0.55 });
        const [w, h] = look.things.pad.size;
        moving.push(() => {
          // Pressed flat, then it overshoots and settles.
          const u = 1 - p.squash;
          const s = p.squash > 0 ? 1 + 0.42 * Math.exp(-u * 5) * Math.cos(u * 17 + Math.PI) : 1 + 0.02 * Math.sin(shared.time.value * 2 + i);
          mesh.scale.set(w * (2 - s) ** 0.6, h * s, 1);
          mesh.position.y = p.cap - look.things.pad.top + (h * s) / 2;
        });
      });
    }
    if (toys.doors) {
      for (const door of toys.doors.list) {
        put("door", { x: door.x, y: door.y, variant: door.hue, z: -0.95 });
        const shine = put("doorOpen", { x: door.x, y: door.y, variant: door.hue, z: -0.9, kind: "glow" });
        moving.push(() => { shine.material.uniforms.opacity.value = Math.max(0.16 + 0.05 * Math.sin(shared.time.value * 1.6 + door.x), Math.min(1, door.open * 1.4)); });
      }
    }
    if (look.belt) for (const f of map.floors) if (f.belt) addBelt(f);
    if (toys.lava) addLava();
    if (toys.cake) addCake();
    if (toys.tiles) addTiles();
  }

  // A belt that runs: a short picture, repeated, that slides along with the speed of the belt.
  function addBelt(f) {
    const { size: [w, h], draw } = look.belt;
    const texture = card("belt", w, h, draw);
    texture.wrapS = THREE.RepeatWrapping;
    const wide = f.x1 - f.x0;
    const mesh = picture(texture, wide, h, "near", { night: night.things, z: -1, reach: 1.1 });
    const shift = { value: 0 };
    mesh.material.uniforms.shift = shift;
    mesh.material.vertexShader = VERTEX.replace("void main() { vUv = uv;", `uniform float shift; void main() { vUv = vec2((uv.x * ${(wide / w).toFixed(3)} - shift) * ${f.belt < 0 ? "-1.0" : "1.0"}, uv.y);`);
    mesh.position.set((f.x0 + f.x1) / 2, f.y - h / 2, -1);
    scene.add(mesh);
    moving.push(() => { shift.value = ((shared.time.value * f.belt) / w) % 1; });
  }

  function addLava() {
    const material = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: LAVA_FRAGMENT, uniforms: { time: shared.time, top: { value: -9 } }, depthWrite: false });
    const mesh = new THREE.Mesh(plane, material);
    mesh.scale.set(span.w, 24, 1);
    mesh.position.z = 2.2; // before the fighters: who stands in it is in it
    mesh.renderOrder = 3;
    scene.add(mesh);
    moving.push(() => {
      const { warn } = toys.lava;
      const y = Math.max(toys.lava.y, LAVA_SEEN);
      const boil = warn > 0 && warn < 1 && !reduceFlashing ? Math.sin(shared.time.value * 14) * 0.08 * warn : 0;
      material.uniforms.top.value = y + boil;
      mesh.position.y = y - 11.5;
      shared.pool.value.set(y, 7, 0.55 + warn * 0.35, 0);
    });
  }

  function addCake() {
    const { list, crumbs } = toys.cake;
    const [w, h] = look.things.block.size;
    const b0 = list[0];
    const sx = w * ((b0.x1 - b0.x0) / (look.things.block.solid ?? w)), sy = h;
    const tastes = [0, 1, 2].map((taste) => {
      const mine = list.filter((b) => b.taste === taste);
      const flat = picture(card("block", w, h, look.things.block.draw, taste), 1, 1, "edge", { night: night.things, z: 0.1, reach: 1.1 });
      const mesh = new THREE.InstancedMesh(plane, flat.material, mine.length);
      flat.material.vertexShader = VERTEX.replace("modelMatrix * vec4", "modelMatrix * instanceMatrix * vec4");
      flat.material.uniforms.texel.value.set(0.14 / w, 0.14 / h);
      mesh.frustumCulled = false;
      mesh.renderOrder = 0.1;
      scene.add(mesh);
      return { mine, mesh };
    });
    const at = new THREE.Matrix4();
    moving.push(() => {
      for (const { mine, mesh } of tastes) {
        mine.forEach((b, i) => {
          if (b.gone) at.makeScale(0, 0, 0);
          else {
            const s = 1 - b.bite * 0.12;
            const shake = b.bite > 0 ? Math.sin(shared.time.value * 60) * 0.05 : 0;
            at.makeScale(sx * s, sy * s, 1).setPosition((b.x0 + b.x1) / 2 + shake, b.y0 + sy / 2, 0.1);
          }
          mesh.setMatrixAt(i, at);
        });
        mesh.instanceMatrix.needsUpdate = true;
      }
      for (const { b } of crumbs.splice(0)) ctx.debris?.((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, [look.things.block.crumbs[b.taste], "#ffffff"], 9);
    });
  }

  function addTiles() {
    const pool = Array.from({ length: 40 }, () => {
      const mesh = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      mesh.visible = false;
      mesh.position.z = 0.9;
      scene.add(mesh);
      return mesh;
    });
    const hues = TILE_HUES.map((c) => new THREE.Color(c));
    moving.push(() => {
      let i = 0;
      for (const k of toys.tiles.lit.values()) {
        const mesh = pool[i];
        if (!mesh) break;
        i += 1;
        mesh.visible = true;
        mesh.position.set(k.x, k.y - 0.2, 0.9);
        mesh.scale.set(k.w - 0.08, 0.36, 1);
        mesh.material.color.copy(hues[k.team]);
        mesh.material.opacity = Math.min(1, k.t / 0.9);
      }
      for (; i < pool.length; i += 1) pool[i].visible = false;
    });
  }

  // ---------- light ----------
  let dayNow = 0, dayGoal = 0;
  function setLit(on, now = false) {
    dayGoal = on ? 1 : 0;
    if (now) dayNow = dayGoal;
  }

  // Into the emptier of the two places behind the lights of the match.
  function goOut(spot, hue) {
    if (lights.length >= LIGHTS) return;
    let to = lights.length;
    for (let i = to + 1; i < LIGHTS; i += 1) if (shared.spots.value[i].w < shared.spots.value[to].w) to = i;
    shared.spots.value[to].copy(spot);
    shared.hues.value[to].copy(hue);
    spot.w = 0;
  }

  let last = 0;
  function draw(k, cam, now = performance.now()) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    shared.time.value += dt;
    dayNow += Math.sign(dayGoal - dayNow) * Math.min(Math.abs(dayGoal - dayNow), dt * 5);
    const lit = dayNow * dayNow * (3 - 2 * dayNow);
    for (const a of ambients) a.to.lerpVectors(a.night, a.day, lit);
    lights.forEach((light, i) => {
      if (i >= LIGHTS) return;
      const { self } = light.userData;
      const on = light.intensity > 0.01;
      const goal = !on ? 0 : self ? 0.6 : 0.3 * Math.sqrt(light.intensity);
      const spot = shared.spots.value[i], hue = shared.hues.value[i];
      // Another shot has taken this light: the old one goes out where it was, softly.
      if (on && !self && spot.w > 0.12 && Math.hypot(light.position.x - spot.x, light.position.y - spot.y) > 2.5) goOut(spot, hue);
      if (on) {
        spot.set(light.position.x, light.position.y, self ? 8.5 : (light.distance || 8) * 1.45, spot.w);
        const c = light.color; // on the painting a coloured light is half white, else a whole floor turns red
        hue.set(0.5 + c.r * 0.5, 0.5 + c.g * 0.5, 0.5 + c.b * 0.5);
      }
      spot.w = goal > spot.w ? spot.w + (goal - spot.w) * Math.min(1, dt * 26) : Math.max(goal, fading(spot.w, dt));
      if (spot.w < 0.004) spot.w = 0;
    });
    for (let i = lights.length; i < LIGHTS; i += 1) shared.spots.value[i].w = fading(shared.spots.value[i].w, dt);
    const midY = VIEW_H / 2 - 1.4;
    for (const l of layers) {
      if (l.follow) l.mesh.position.set(cam.x * l.follow, midY + (cam.y - midY) * l.follow, l.mesh.position.z);
      l.move?.(l.mesh, shared.time.value);
    }
    if (glowLayer && look.pulse) glowLayer.mesh.material.uniforms.gain.value = look.pulse(shared.time.value, reduceFlashing);
    for (const move of own) move(cam);
    if (air) {
      air.material.uniforms.eye.value.set(cam.x, cam.y);
      air.material.uniforms.blow.value += ((toys?.wind?.now ?? 0) * 15 - air.material.uniforms.blow.value) * Math.min(1, dt * 4);
      air.material.uniforms.blown.value += air.material.uniforms.blow.value * dt;
    }
    for (const move of moving) move(k, dt);
  }

  return {
    look, TILE,
    addHide: (group) => put("hide", { parent: group, z: 0.3 }),
    addCrate: (c) => Array.from({ length: c.stack ?? 1 }, (_, i) => put("crate", { x: c.x, y: c.y + i * 1.1, z: 0.3 })),
    // A lamp: its body, and its light when it burns. hang: how far the ceiling is; 0: it stands on a post.
    addLamp(pivot, lamp) {
      const body = put(lamp.hang ? "lamp" : "post", { parent: pivot, z: -0.5 });
      const [, h] = look.things[lamp.hang ? "lamp" : "post"].size;
      body.position.y = lamp.hang ? h / 2 - 1.3 - (look.things.lamp.bulb ?? 0.5) : h / 2 - (map.floorGap - 0.35);
    },
    attach, setLit, draw,
    layers,
  };
}
