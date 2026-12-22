import * as THREE from "three";
import { buildDot } from "../src/hero/dots/buildDot.js";
import { getMember } from "../src/hero/dots/family/index.js";
import { createDotMotion } from "../src/hero/dots/motion.js";
import { firstWorld } from "../src/hero/dots/world.js";
import { EV, createRigState } from "../src/hero/lantern/rigState.js";
import { RULES } from "../src/hero/lantern/rules.js";
import { COLORS, TINTS } from "../src/theme/tokens.js";
import { THEMES } from "../src/tower/mapThemes.js";

// The first screen: a slice of the dark tower with the game's own heroes. A tap fires a shot, the shot carries the
// light, and a hero that the light finds keeps its own light on. With all of them found the lights come on.
// Units are the game's units (a hero is 1.9 tall), feet of the ground floor at y = 0.

const TICK = 1 / 60;
const HIDDEN = ["nap", "clunk", "gulp", "hoop", "ray", "nova", "zip"];
const SHOT_GAP = 0.45; // seconds between two shots: under 3 light changes a second (DESIGN.md)
const SPEED = 26;
const FIND = 2.3; // a hero this close to the end of a shot is found
const GLIMPSE = 1.5; // ... and one this close to its path shows for a moment
const BURST = 1.3; // seconds the light at the end of a shot takes to go out

// Where things stand. fx: 0..1 of the width; level: floor. The wide layout keeps its left half free for the text.
const LAYOUTS = {
  wide: {
    gap: 4.3, me: 0.13,
    floors: [[0, 1], [0.5, 1], [0.6, 1]],
    spots: [[0.36, 0], [0.55, 1], [0.6, 0], [0.7, 2], [0.76, 1], [0.84, 0], [0.92, 2]],
    ladders: [[0.67, 0], [0.86, 1]], crates: [[0.47, 0, 1], [0.95, 0, 2], [0.93, 1, 1]], lamps: [[0.62, 1], [0.81, 2]],
  },
  tall: {
    gap: 3.7, me: 0.13,
    floors: [[0, 1], [0.24, 1], [0, 0.8]],
    spots: [[0.44, 0], [0.86, 0], [0.36, 1], [0.6, 1], [0.86, 1], [0.24, 2], [0.62, 2]],
    ladders: [[0.73, 0], [0.45, 1]], crates: [[0.64, 0, 1], [0.08, 2, 1]], lamps: [[0.5, 1], [0.42, 2]],
  },
};

export function startTower({ hero, canvas, hunt, found, shoot, calm }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLORS.bg);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
  camera.position.z = 20;
  const theme = THEMES.tower;

  const hemi = new THREE.HemisphereLight("#fff1d6", "#4a4658", 0);
  const sun = new THREE.DirectionalLight("#ffe9c4", 0);
  sun.position.set(-4, 10, 12);
  const own = new THREE.PointLight("#dfe8ff", 9, 6, 1.4); // the player always sees the own hero
  const shotLight = new THREE.PointLight("#fff2cf", 0, 11, 1.1);
  scene.add(hemi, sun, own, shotLight);

  // ---------- the set, built again when the layout changes ----------
  const set = new THREE.Group();
  scene.add(set);
  const toon = (color) => new THREE.MeshToonMaterial({ color });
  const line = (opacity) => new THREE.MeshBasicMaterial({ color: theme.edge, transparent: true, opacity });
  const mats = {
    wall: toon(theme.wall), pane: toon("#0c1220"), sky: toon("#2b3a5c"), floor: toon("#4a566e"), edge: line(0.4), rail: line(0.24),
    crate: toon("#7a603a"), trim: toon("#a08a5c"), cord: toon("#2b2f36"), shade: toon("#5d6577"),
    bulb: new THREE.MeshBasicMaterial({ color: "#fff2cf" }),
  };
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const box = (w, h, d, material, x, y, z = 0) => {
    const mesh = new THREE.Mesh(cube, material);
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    set.add(mesh);
  };

  let L = LAYOUTS.wide;
  let W = 20; // width of the view in units
  let H = 12;
  let unit = 50; // px per unit
  const BASE = 1.3; // units under the ground floor
  const X = (fx) => (fx - 0.5) * W;

  function buildSet() {
    set.clear();
    const { gap } = L;
    box(W + 2, H + 2, 0.2, mats.wall, 0, H / 2 - BASE, -1.6);
    const top = Math.ceil(H / gap);
    const n = Math.max(3, Math.round(W / 2.6));
    for (let level = 0; level < top; level += 1) {
      for (let i = 0; i < n; i += 1) {
        const x = X((i + 0.5) / n);
        box(1.7, 2.5, 0.05, mats.pane, x, level * gap + 2, -1.47);
        if ((i * 7 + level * 3) % 4 === 0) box(0.34, 0.42, 0.05, mats.sky, x + ((i % 3) - 1) * 0.5, level * gap + 1.5 + (i % 2), -1.43);
      }
    }
    L.floors.forEach(([a, b], level) => {
      const x0 = a === 0 ? -W / 2 - 1 : X(a);
      const x1 = b === 1 ? W / 2 + 1 : X(b);
      const y = level * gap;
      const h = level ? 0.35 : BASE + 1;
      box(x1 - x0, h, 2, mats.floor, (x0 + x1) / 2, y - h / 2);
      box(x1 - x0, 0.05, 2.02, mats.edge, (x0 + x1) / 2, y);
    });
    for (const [fx, level] of L.ladders) {
      for (const side of [-1, 1]) box(0.07, gap, 0.07, mats.rail, X(fx) + side * 0.35, (level + 0.5) * gap, -0.9);
      for (let y = 0.5; y < gap; y += 0.6) box(0.7, 0.06, 0.06, mats.rail, X(fx), level * gap + y, -0.9);
    }
    for (const [fx, level, stack] of L.crates) {
      for (let i = 0; i < stack; i += 1) {
        box(1.1, 1.1, 1.1, mats.crate, X(fx), level * gap + 0.55 + i * 1.1, -0.5);
        box(1.14, 0.08, 1.14, mats.trim, X(fx), level * gap + 1.08 + i * 1.1, -0.5);
      }
    }
    for (const [fx, level] of L.lamps) { // hang under the floor above
      const y = level * gap - 0.35;
      box(0.04, 0.6, 0.04, mats.cord, X(fx), y - 0.3, -0.4);
      box(0.5, 0.14, 0.5, mats.shade, X(fx), y - 0.65, -0.4);
      box(0.2, 0.12, 0.2, mats.bulb, X(fx), y - 0.76, -0.4);
    }
  }

  // ---------- heroes ----------
  const halo = new THREE.CanvasTexture((() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(255,255,255,0.6)");
    r.addColorStop(0.45, "rgba(255,255,255,0.17)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
    return c;
  })());
  function makeHero(id, team, seed) {
    const def = getMember(id);
    const rig = buildDot(def, { size: "small", light: "match" });
    const motion = createDotMotion(def, { menu: true, reduce: calm, seed });
    rig.setWorld(firstWorld(id));
    motion.setWorld(firstWorld(id));
    rig.setTeam(team);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: TINTS[id], blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
    glow.scale.set(6.4, 6.4, 1);
    scene.add(rig.root, glow);
    return { id, rig, glow, motion, state: createRigState(), shown: 0, on: false, light: 0, ready: false };
  }
  const me = makeHero("dot", 0, 3);
  const hidden = HIDDEN.map((id, i) => makeHero(id, 1, 20 + i * 7));
  const all = [me, ...hidden];
  // The shader of a hero is built beside the page, one after the other; until then the hero is not drawn.
  (async () => {
    for (const c of all) {
      await Promise.all([c.rig.loaded, renderer.compileAsync(c.rig.root, camera, scene)]);
      c.ready = true;
      if (calm) draw(1);
    }
  })();

  // ---------- shot and ripples ----------
  const bullet = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), new THREE.MeshBasicMaterial({ color: COLORS.p1 }));
  bullet.scale.x = 2.6;
  const spark = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), new THREE.MeshBasicMaterial({ color: "#fffaf0" }));
  bullet.visible = spark.visible = false;
  scene.add(bullet, spark);
  const rings = Array.from({ length: 4 }, () => {
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 48), new THREE.MeshBasicMaterial({ color: COLORS.p2, transparent: true, opacity: 0, depthTest: false }));
    mesh.position.z = 2;
    mesh.renderOrder = 2;
    scene.add(mesh);
    return { mesh, t: 9 };
  });

  let shot = null; // { x, y, dx, dy, left }
  let wait = 0; // until the next shot may leave
  let next = null; // the last tap while waiting
  let burst = 0;
  let room = calm ? 1 : 0; // light of the room, 0..1
  let rippleT = 0.4;
  let heard = hidden[0]; // the hero that made the last sound
  let auto = calm ? Infinity : 0.35; // seconds to the page's own next shot
  let autoShots = 2;
  let played = false; // the visitor has shot once and needs the hint no more
  let clock = 0;
  const left = () => hidden.filter((c) => !c.on);
  const heart = (c) => ({ x: c.state.x, y: c.state.y + 1.1 });

  function fire(target) {
    if (wait > 0 || shot) {
      next = target;
      return;
    }
    const facing = target.x < me.state.x ? -1 : 1;
    const x = me.state.x + facing * RULES.muzzle.x;
    const y = me.state.y + RULES.muzzle.y;
    const dist = Math.max(0.6, Math.hypot(target.x - x, target.y - y));
    me.state.facing = facing;
    me.state.ev |= EV.shot;
    me.shown = 0.3;
    shot = { x, y, dx: (target.x - x) / dist, dy: (target.y - y) / dist, left: dist };
    bullet.rotation.z = Math.atan2(shot.dy, shot.dx);
    wait = SHOT_GAP;
  }

  function land() {
    burst = 1;
    spark.position.set(shot.x, shot.y, 1.4);
    let hit = false;
    for (const c of left()) {
      if (Math.hypot(c.state.x - shot.x, c.state.y + 1 - shot.y) > FIND) continue;
      c.on = hit = true;
      c.state.hitDir = Math.sign(shot.dx) || 1;
      c.state.ev |= EV.hit;
    }
    shot = null;
    if (hit) report();
  }

  function report() {
    const n = hidden.length - left().length;
    if (n === hidden.length) {
      found.textContent = "You found all seven.";
      shoot.textContent = "Hide again";
      for (const c of all) c.state.ev |= EV.win;
    } else found.textContent = `${n ? `${n} of ${hidden.length} found.` : "Seven are hiding."}${played ? "" : " Tap a ripple."}`;
  }

  function hideAgain() {
    for (const c of hidden) Object.assign(c, { on: false, shown: 0 });
    shoot.textContent = "Shoot";
    rippleT = 0.6;
    report();
  }

  // ---------- one tick ----------
  function step() {
    clock += TICK;
    wait -= TICK;
    const rest = left();
    if (shot) {
      const d = Math.min(SPEED * TICK, shot.left);
      shot.x += shot.dx * d;
      shot.y += shot.dy * d;
      shot.left -= d;
      for (const c of rest) if (Math.hypot(c.state.x - shot.x, c.state.y + 1 - shot.y) < GLIMPSE) c.shown = Math.max(c.shown, 0.35);
      if (shot.left <= 0) land();
    } else if (next && wait <= 0) {
      const target = next;
      next = null;
      fire(target);
    }
    burst = Math.max(0, burst - TICK / BURST);

    // the page shows how it works with its own shots, until the visitor takes over
    if (autoShots > 0 && rest.length && (auto -= TICK) <= 0) {
      autoShots -= 1;
      auto = 2.6;
      fire(heart(rest[Math.min(1, rest.length - 1)]));
    }
    if (rest.length && (rippleT -= TICK) <= 0) {
      rippleT = 0.85;
      heard = rest[Math.floor(clock * 7.3) % rest.length];
      const ring = rings.reduce((a, b) => (a.t > b.t ? a : b));
      ring.t = 0;
      ring.mesh.position.x = heard.state.x;
      ring.mesh.position.y = heard.state.y + 0.5;
    }
    for (const ring of rings) ring.t += TICK;

    const goal = calm || !rest.length ? 1 : (0.3 * (hidden.length - rest.length)) / hidden.length;
    room += (goal - room) * 0.03;
    for (const c of all) {
      c.shown = Math.max(0, c.shown - TICK);
      c.state.reveal = c.on && rest.length ? 1 : c.shown;
      c.motion.step(c.state, TICK);
      c.state.ev = 0;
      const glow = c === me ? 0.35 : c.on ? 0.8 : 0;
      c.light += (glow * (1 - 0.6 * room) - c.light) * 0.12;
    }
  }

  function draw(alpha) {
    hemi.intensity = 2.4 * room;
    sun.intensity = 2.8 * room;
    own.position.set(me.state.x + 0.3, me.state.y + 1.4, 2.4);
    if (shot) {
      bullet.position.set(shot.x, shot.y, 1);
      shotLight.position.set(shot.x, shot.y, 2);
    } else if (burst > 0) shotLight.position.copy(spark.position).setZ(2.4);
    shotLight.intensity = shot ? 24 : 85 * burst * burst;
    bullet.visible = !!shot;
    spark.visible = burst > 0.86;
    for (const ring of rings) {
      const u = ring.t / 1.5;
      ring.mesh.visible = u < 1 && !calm;
      ring.mesh.scale.setScalar(0.3 + 1.5 * u);
      ring.mesh.material.opacity = 0.9 * (1 - u);
    }
    for (const c of all) {
      const visible = c.ready && (c === me || c.on || c.shown > 0 || calm);
      c.rig.root.visible = visible;
      c.glow.material.opacity = c.light;
      if (!visible) continue;
      c.motion.apply(c.rig, alpha);
      c.rig.setRimPx(RULES.rimPx, unit);
    }
    renderer.render(scene, camera);
  }

  // ---------- size ----------
  function resize() {
    const { width, height } = hero.getBoundingClientRect();
    const tall = window.innerWidth < 900; // the breakpoint and the unit of site.css
    L = tall ? LAYOUTS.tall : LAYOUTS.wide;
    unit = tall ? Math.min(width * 0.09, 52) : Math.min(62, Math.max(40, height / 14.4));
    W = width / unit;
    H = height / unit;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(width, height, false);
    Object.assign(camera, { left: -W / 2, right: W / 2, top: H - BASE, bottom: -BASE });
    camera.updateProjectionMatrix();
    buildSet();
    const place = (c, fx, level) => {
      c.state.x = X(fx);
      c.state.y = level * L.gap;
      c.state.facing = c === me || fx < 0.13 ? 1 : -1;
      c.state.ev |= EV.respawn; // no lean and no trail from the old place
      c.glow.position.set(c.state.x, c.state.y + 1.1, -0.9);
    };
    place(me, L.me, 0);
    hidden.forEach((c, i) => place(c, ...L.spots[i]));
    shot = next = null;
    if (calm) still();
  }
  function still() {
    for (let i = 0; i < 40; i += 1) step();
    draw(1);
  }

  // ---------- input ----------
  const takeOver = () => {
    autoShots = 0;
    played = true;
    report();
  };
  canvas.addEventListener("click", (event) => {
    if (calm || !left().length) return;
    takeOver();
    const r = canvas.getBoundingClientRect();
    fire({ x: (event.clientX - r.left) / unit - W / 2, y: Math.max(0.2, H - BASE - (event.clientY - r.top) / unit) });
  });
  shoot.addEventListener("click", () => {
    takeOver();
    if (!left().length) hideAgain();
    else fire(heart(heard.on ? left()[0] : heard));
  });

  // ---------- loop: only while the first screen is in view ----------
  let inView = true;
  let last = 0;
  let owed = 0;
  let raf = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    owed += Math.min(0.1, (now - last) / 1000);
    last = now;
    while (owed >= TICK) {
      step();
      owed -= TICK;
    }
    draw(owed / TICK);
  }
  function run() {
    cancelAnimationFrame(raf);
    if (calm || !inView || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  // The box is measured again only when it really changes: a phone browser that hides its address bar is not a change.
  let size = "";
  const check = () => {
    const { width, height } = hero.getBoundingClientRect();
    const now = `${Math.round(width)} ${Math.round(height / 90)}`;
    if (now === size) return;
    size = now;
    resize();
  };
  hunt.hidden = calm; // before the first measure: it takes room on a narrow screen
  check();
  new ResizeObserver(check).observe(hero);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    run();
  }).observe(hero);
  document.addEventListener("visibilitychange", run);
  canvas.addEventListener("webglcontextlost", () => {
    cancelAnimationFrame(raf);
    hunt.hidden = true;
    hero.classList.add("still");
  });
  if (import.meta.env.DEV) window.__tower = { all, hidden, fire, heart, left, step, draw };
  run();
}
