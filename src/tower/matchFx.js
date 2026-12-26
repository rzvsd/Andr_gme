// What makes a match feel strong: stars at the muzzle, tails behind the shots, sparks where they end, pieces and a ring
// from a hit, dust under the feet, and a small kick of the camera. Only looks: nothing here changes a fighter, a shot or
// the round, and the robots never read it.
// One draw call holds all of it: flat shapes drawn by a small shader. A piece lives in a ring of fixed size, so a match
// makes no garbage.

import { EV } from "../hero/lantern/rigState.js";

const MAX = 420;
const SHAPE = Object.freeze({ disc: 0, bit: 1, star: 2, ring: 3, heart: 4, glow: 5, tail: 6, spikes: 7 });
const FLOATS = 12; // x, y, width, height, turn, shape, r, g, b, alpha, form, edge

const VERTEX = `
attribute vec4 box; attribute vec4 kind; attribute vec4 hue;
varying vec2 vP; varying vec4 vHue; varying vec4 vKind; 
void main() {
  vP = position.xy * 2.0; vHue = hue; vKind = kind;
  float c = cos(kind.x), s = sin(kind.x);
  vec2 p = position.xy * box.zw;
  gl_Position = projectionMatrix * viewMatrix * vec4(box.xy + vec2(p.x * c - p.y * s, p.x * s + p.y * c), 0.7, 1.0);
}`;
// kind: turn, shape, form (the hole of a ring, 0 to 1), edge (width of the dark line around it)
const FRAGMENT = `
varying vec2 vP; varying vec4 vHue; varying vec4 vKind;
float star(vec2 p) {
  const vec2 k1 = vec2(0.809017, -0.587785); const vec2 k2 = vec2(-0.809017, -0.587785);
  p.x = abs(p.x); p -= 2.0 * max(dot(k1, p), 0.0) * k1; p -= 2.0 * max(dot(k2, p), 0.0) * k2; p.x = abs(p.x); p.y -= 0.96;
  vec2 ba = 0.52 * vec2(0.587785, 0.809017) - vec2(0.0, 1.0);
  float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, 0.96);
  return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
}
float heart(vec2 p) {
  p = vec2(abs(p.x), p.y) * 0.6 + vec2(0.0, 0.55);
  if (p.x + p.y > 1.0) return length(p - vec2(0.25, 0.75)) - 0.353;
  vec2 a = p - vec2(0.0, 1.0), b = p - 0.5 * max(p.x + p.y, 0.0);
  return sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y);
}
// A flash with nine uneven spikes.
float spikes(vec2 p) {
  float a = atan(p.y, p.x) * 9.0 / 6.283185; float i = floor(a);
  float tooth = abs(fract(a) - 0.5) * 2.0;
  float tip = 0.74 + 0.22 * fract(sin((i + 1.0) * 12.9898) * 43.7);
  return length(p) - mix(tip, 0.42, pow(tooth, 0.75));
}
void main() {
  float shape = vKind.y; float d;
  if (shape < 0.5) d = length(vP) - 0.96;
  else if (shape < 1.5) { vec2 q = abs(vP) - 0.62; d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.3; }
  else if (shape < 2.5) d = star(vP);
  else if (shape < 3.5) d = max(length(vP) - 0.96, vKind.z * 0.96 - length(vP));
  else if (shape < 4.5) d = heart(vP);
  else if (shape < 5.5) { float g = clamp(1.0 - length(vP), 0.0, 1.0); g *= g; gl_FragColor = vec4(vHue.rgb * vHue.a * g, 0.0); return; }
  else if (shape < 6.5) { float u = vP.x * 0.5 + 0.5; float thin = abs(vP.y) / max(u, 0.02); float g = smoothstep(1.0, 0.2, thin) * u * u; vec3 c = mix(vHue.rgb, vec3(1.0), smoothstep(0.55, 0.0, thin) * u * 0.8); gl_FragColor = vec4(c * g * vHue.a, g * vHue.a * 0.35); return; }
  else d = spikes(vP);
  float aa = max(fwidth(d), 0.001);
  float a = smoothstep(aa, -aa, d);
  if (a <= 0.0) discard;
  vec3 c = mix(vec3(0.05, 0.06, 0.12), vHue.rgb, vKind.w > 0.0 ? smoothstep(-vKind.w + aa, -vKind.w - aa, d) : 1.0);
  gl_FragColor = vec4(c, 1.0) * a * vHue.a;
}`;

const rgb = (THREE, cache) => (color) => {
  if (!cache.has(color)) {
    const c = new THREE.Color();
    c.setStyle(color, THREE.LinearSRGBColorSpace); // the shader writes screen colours: no conversion
    cache.set(color, [c.r, c.g, c.b]);
  }
  return cache.get(color);
};

// The kick of the camera. add(0..1) for a blow, (dirX, dirY) the way it pushes. at(k): the push in world units, between
// the last two ticks.
export function createShake(calm) {
  let force = 0, t = 0, pushX = 0, pushY = 0;
  let was = [0, 0], now = [0, 0];
  return {
    add(power, dirX = 0, dirY = 0) {
      if (calm) return;
      force = Math.max(force, Math.min(1, power));
      pushX = dirX * power;
      pushY = dirY * power;
    },
    step(dt) {
      t += dt;
      force = Math.max(0, force - dt * 5.5); // gone after a fifth of a second
      const back = Math.exp(-dt * 20);
      pushX *= back;
      pushY *= back;
      const k = force * force * 0.34;
      was = now;
      now = [pushX * 0.32 + k * Math.sin(t * 91), pushY * 0.32 + k * Math.sin(t * 77 + 1.3)];
    },
    at: (k = 1) => [was[0] + (now[0] - was[0]) * k, was[1] + (now[1] - was[1]) * k],
    clear() {
      force = pushX = pushY = 0;
      was = now = [0, 0];
    },
  };
}

// team: the colour of each team. calm: LESS FLASHING (no kick, no white star, fewer pieces).
export function createMatchFx(THREE, scene, { team, calm = false, random = Math.random } = {}) {
  const hue = rgb(THREE, new Map());
  const pieces = Array.from({ length: MAX - 60 }, () => ({ life: 0 }));
  let next = 0;
  const shake = createShake(calm);
  const data = new Float32Array(MAX * FLOATS);
  const plane = new THREE.PlaneGeometry(1, 1);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = plane.index;
  geometry.setAttribute("position", plane.attributes.position);
  const buffer = new THREE.InstancedInterleavedBuffer(data, FLOATS);
  buffer.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute("box", new THREE.InterleavedBufferAttribute(buffer, 4, 0));
  geometry.setAttribute("kind", new THREE.InterleavedBufferAttribute(buffer, 4, 4));
  geometry.setAttribute("hue", new THREE.InterleavedBufferAttribute(buffer, 4, 8));
  geometry.instanceCount = 0;
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, depthTest: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  scene.add(mesh);

  let count = 0;
  function put(shape, x, y, w, h, turn, [r, g, b], alpha, form = 0, edge = 0) {
    if (count >= MAX) return;
    const o = count * FLOATS;
    count += 1;
    data[o] = x; data[o + 1] = y; data[o + 2] = w; data[o + 3] = h;
    data[o + 4] = turn; data[o + 5] = shape; data[o + 6] = form; data[o + 7] = edge;
    data[o + 8] = r; data[o + 9] = g; data[o + 10] = b; data[o + 11] = alpha;
  }

  const between = (a, b) => a + (b - a) * random();
  // A piece: { shape, x, y, vx, vy, size, life, color, pull (gravity), slow (air), spin, grow (size at the end / at the
  // start), late (seconds before it shows), edge, floor (it bounces there once), alpha }.
  function add(piece) {
    const p = pieces[next];
    next = (next + 1) % pieces.length;
    Object.assign(p, { vx: 0, vy: 0, pull: 0, slow: 0, spin: 0, turn: 0, grow: 0, late: 0, edge: 0, floor: -1e9, alpha: 1, long: 1 }, piece);
    p.life = p.left = piece.life;
    p.px = p.x;
    p.py = p.y;
    p.ink = hue(piece.color);
  }

  function burst(x, y, colors, n, { speed = 7, up = 3, dir = 0, size = 0.24, life = 0.5, shape = SHAPE.bit, spread = Math.PI * 2, pull = 24, edge = 0.16, floor, from = 0.15 } = {}) {
    for (let i = 0; i < n; i += 1) {
      const a = dir + ((i + random()) / n - 0.5) * spread;
      const v = speed * between(0.45, 1.1);
      add({
        shape, x: x + Math.cos(a) * from, y: y + Math.sin(a) * from, vx: Math.cos(a) * v, vy: Math.sin(a) * v + up, pull, slow: 1.6, size: size * between(0.6, 1.25),
        life: life * between(0.7, 1.2), color: colors[i % colors.length], spin: between(-14, 14), turn: between(0, 6), edge, floor,
      });
    }
  }
  const ring = (x, y, color, size, life = 0.28) => add({ shape: SHAPE.ring, x, y, size, grow: 1, life, color });
  const puff = (x, y, vx, vy, size, life, color, alpha = 0.8) => add({ shape: SHAPE.disc, x, y, vx, vy, size, slow: 5, life, color, alpha, grow: 0.25 });

  const INK = Object.freeze({ white: "#ffffff", warm: "#ffe27a", hot: "#ff9a3c", dust: "#cfd6e4" });

  const self = {
    shake,
    dust: INK.dust, // the stage sets the colour of its ground
    // A shot leaves: a star at the muzzle, a cone of sparks, and the camera gives a little.
    muzzle(x, y, dir, color, strong = 1) {
      if (!calm) add({ shape: SHAPE.spikes, x: x + dir * 0.35, y, size: 1.7 * strong, long: 1.15, life: 0.07, color: INK.white, turn: between(-0.4, 0.4), grow: 0.8 });
      add({ shape: SHAPE.spikes, x: x + dir * 0.3, y, size: 1.3 * strong, long: 1.2, life: 0.13, color, turn: between(-0.5, 0.5), grow: 0.1 });
      burst(x + dir * 0.4, y, [INK.warm, color, INK.white], calm ? 2 : 5, { dir: dir > 0 ? 0 : Math.PI, spread: 1.1, speed: 9, up: 0, size: 0.13, life: 0.2, pull: 6, edge: 0, shape: SHAPE.disc });
      puff(x + dir * 0.5, y + 0.1, dir * 1.5, 0.9, 0.42, 0.34, self.dust, 0.45);
      shake.add(0.16 * strong, -dir * 1.5);
    },
    // A shot meets a wall, a crate or the ground.
    impact(x, y, dir, color) {
      add({ shape: SHAPE.spikes, x, y, size: 1.05, life: 0.09, color: INK.white, turn: between(0, 1), grow: 0.6 });
      ring(x, y, color, 0.9, 0.18);
      burst(x, y, [color, INK.white, self.dust], calm ? 3 : 7, { dir: dir > 0 ? Math.PI : 0, spread: 2.6, speed: 6.5, up: 1.5, size: 0.16, life: 0.32, edge: 0 });
      for (const s of [-1, 1]) puff(x - dir * 0.1, y + s * 0.15, -dir * 1.2, s * 1.1, 0.4, 0.38, self.dust, 0.5);
    },
    // A fighter is hit: a star, a ring, pieces of its colour, and a heart that breaks off.
    hit(x, y, dir, color, { heavy = false, own = false } = {}) {
      // The star stands at the side that was hit, so the face stays free.
      add({ shape: SHAPE.spikes, x: x - dir * 0.75, y: y + 0.1, size: heavy ? 2.3 : 1.6, life: heavy ? 0.11 : 0.08, color: INK.white, turn: between(-0.3, 0.3), grow: 0.7, alpha: calm ? 0.35 : 1 });
      ring(x, y, INK.white, heavy ? 5.2 : 3.2, heavy ? 0.36 : 0.26);
      if (heavy) add({ shape: SHAPE.ring, x, y, size: 7.5, grow: 1, life: 0.5, color, late: 0.06 });
      burst(x, y, [color, INK.white, INK.warm], (heavy ? 22 : 11) / (calm ? 2 : 1), { dir: dir ? (dir > 0 ? 0.35 : Math.PI - 0.35) : Math.PI / 2, spread: heavy || !dir ? Math.PI * 2 : 2.4, speed: heavy ? 11 : 8, up: heavy ? 4 : 2.5, size: heavy ? 0.34 : 0.27, life: heavy ? 0.75 : 0.5, from: heavy ? 1.05 : 0.85 }); // round the body: the face stays free
      if (heavy) burst(x, y, [INK.warm, color], calm ? 3 : 7, { shape: SHAPE.star, speed: 7, up: 7, size: 0.6, life: 0.95, pull: 20, from: 0.9 });
      add({ shape: SHAPE.heart, x, y: y + 0.9, vx: dir * 2.4 + between(-0.6, 0.6), vy: 7.5, pull: 19, size: 0.72, life: 0.7, color, spin: -dir * 5, grow: 0.55, edge: 0.14 });
      shake.add(heavy ? 0.95 : own ? 0.62 : 0.45, dir * 1.4);
    },
    jump(x, y) {
      for (const s of [-1, 1]) puff(x + s * 0.3, y + 0.12, s * 2.2, 0.5, 0.42, 0.3, self.dust, 0.6);
    },
    land(x, y, speed) {
      const k = Math.min(1, speed / 20);
      const n = k > 0.6 ? 4 : 3;
      for (let i = 0; i < n; i += 1) for (const s of [-1, 1]) puff(x + s * (0.25 + i * 0.12), y + 0.12, s * (2.5 + i * 2.2) * (0.6 + k), 0.7 + i * 0.35, (0.5 - i * 0.07) * (0.7 + k * 0.6), 0.34 + i * 0.05, self.dust, 0.65);
      if (k > 0.75) shake.add(0.28, 0, -1.4);
    },
    // A step of a run, or a hard turn (`skid`).
    foot(x, y, dir, skid = false) {
      puff(x - dir * 0.35, y + 0.12, -dir * (skid ? -4 : 1.4), 0.8, skid ? 0.46 : 0.3, skid ? 0.32 : 0.26, self.dust, 0.55);
      if (skid) puff(x + dir * 0.1, y + 0.1, dir * 5, 0.4, 0.34, 0.26, self.dust, 0.5);
    },
    // Through the clouds: where one falls out below, and where one comes in again above.
    cloud(x, y, up) {
      for (let i = 0; i < 7; i += 1) puff(x + between(-1, 1), y + between(-0.4, 0.4), between(-3.5, 3.5), up * between(1, 4), between(0.7, 1.2), between(0.45, 0.7), INK.white, 0.75);
      if (up > 0) ring(x, y, INK.white, 2.6, 0.35);
    },
    // Pieces of something that breaks (cake, a crate).
    debris: (x, y, colors, n = 9) => burst(x, y, colors, calm ? n / 2 : n, { speed: 6, up: 3.5, size: 0.34, life: 0.6 }),
    splash(x, y, color) {
      burst(x, y, [color, INK.white], calm ? 4 : 9, { dir: Math.PI / 2, spread: 1.5, speed: 8, up: 1, size: 0.26, life: 0.55, shape: SHAPE.disc, edge: 0 });
      ring(x, y, color, 2, 0.4);
    },
    pick(x, y, color) {
      ring(x, y, color, 3, 0.34);
      burst(x, y, [color, INK.white], calm ? 4 : 9, { shape: SHAPE.star, speed: 6, up: 2.5, size: 0.42, life: 0.5, pull: 12 });
    },
    // The marks of one fighter for one tick, from what it did: the same in a match and in its replay.
    fighter(f, seen, dt) {
      const s = (f.fx ??= { step: 0, vx: 0, vy: 0, y: 0, ground: true, trail: 0 });
      const { ev } = f;
      if (ev & EV.respawn) Object.assign(s, { step: 0, vx: 0, vy: 0, y: f.y, ground: true, trail: 0 });
      if (seen && !(ev & EV.respawn)) {
        if (ev & EV.ko) self.hit(f.x, f.y + 1, f.hitDir, team[f.team], { heavy: true });
        else if (ev & EV.hit) self.hit(f.x, f.y + 1, f.hitDir, team[f.team], { own: f.team === 0 });
        if (ev & EV.jump) self.jump(f.x, f.y);
        else if (f.onGround && !s.ground && s.vy < -7) self.land(f.x, f.y, -s.vy);
        const fast = Math.abs(f.vx) > 4.5 && f.onGround;
        s.step -= dt;
        if (fast && s.step <= 0) {
          s.step = 0.15;
          self.foot(f.x, f.y, Math.sign(f.vx));
        }
        if (f.onGround && s.vx * f.vx < 0 && Math.abs(s.vx) > 0.2 && s.fast) {
          s.fast = false;
          self.foot(f.x, f.y, Math.sign(f.vx), true);
        }
        if (f.y > s.y + 12) { // out below, in above
          self.cloud(f.x, s.y + 6, 1);
          self.cloud(f.x, f.y, -1);
          s.trail = 0.5;
        }
        if (s.trail > 0) {
          s.trail -= dt;
          puff(f.x + between(-0.3, 0.3), f.y + 1.4, 0, 1.5, 0.55, 0.4, INK.white, 0.55);
        }
        if (fast) s.fast = true;
        else if (Math.abs(f.vx) < 0.1) s.fast = false;
      }
      s.vx = f.vx;
      s.vy = f.vy;
      s.ground = f.onGround;
      s.y = f.y;
    },
    step(dt) {
      shake.step(dt);
      for (const p of pieces) {
        if (p.life <= 0) continue;
        p.px = p.x;
        p.py = p.y;
        if (p.late > 0) {
          p.late -= dt;
          continue;
        }
        p.left -= dt;
        if (p.left <= 0) {
          p.life = 0;
          continue;
        }
        p.vy -= p.pull * dt;
        const slow = Math.exp(-p.slow * dt);
        p.vx *= slow;
        p.vy *= slow;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.turn += p.spin * dt;
      }
    },
    // Writes the picture of this frame. k: 0 = the tick before the last one, 1 = the last one.
    // finds: [{ x, y, color }] what lies about and shines by night. shots: [{ x, y, dx, dy (the way it flies, length 1), color, r (size), gone (units flown) }]
    draw(k, shots, finds = []) {
      count = 0;
      for (const f of finds) put(SHAPE.glow, f.x, f.y, 3.2, 2.8, 0, hue(f.color), 0.5);
      for (const p of pieces) {
        if (p.life <= 0 || p.late > 0) continue;
        const u = 1 - p.left / p.life;
        const x = p.px + (p.x - p.px) * k, y = p.py + (p.y - p.py) * k;
        if (p.shape === SHAPE.ring) {
          const out = 1 - (1 - u) ** 3;
          const s = p.size * (0.25 + 0.75 * out);
          put(p.shape, x, y, s, s, 0, p.ink, p.alpha * (1 - u * u * 0.6), 0.86 + 0.12 * out);
          continue;
        }
        const s = p.size * (p.grow ? 1 + (p.grow - 1) * u * u : 1 - u ** 3);
        put(p.shape, x, y, s * p.long, s, p.turn, p.ink, p.shape === SHAPE.disc ? p.alpha * (1 - u * u) : p.alpha, 0, p.edge);
      }
      for (const b of shots) {
        const c = hue(b.color);
        const long = Math.min(b.gone + 0.3, 3.4) * (0.7 + b.r * 3);
        put(SHAPE.glow, b.x, b.y, 2.6, 2.6, 0, c, 0.55);
        put(SHAPE.tail, b.x - (b.dx * long) / 2, b.y - (b.dy * long) / 2, long, b.r * 5, Math.atan2(b.dy, b.dx), c, 0.95);
        put(SHAPE.disc, b.x, b.y, b.r * 5.4, b.r * 3.1, Math.atan2(b.dy, b.dx), c, 1, 0, 0);
        put(SHAPE.disc, b.x + b.dx * 0.06, b.y + b.dy * 0.06, b.r * 3.8, b.r * 1.9, Math.atan2(b.dy, b.dx), hue(INK.white), 1);
      }
      geometry.instanceCount = count;
      buffer.needsUpdate = true;
    },
    clear() {
      for (const p of pieces) p.life = 0;
      shake.clear();
    },
    live: () => pieces.filter((p) => p.life > 0).length,
    dispose() {
      plane.dispose();
    },
  };
  return self;
}
