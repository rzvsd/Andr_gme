import { segmentHitsBox } from "./lamps.js";

// Map secrets (DD 4, DD 5): two per map, found by player shots only (the bot never finds one). Imports nothing from
// towerWorld.js. A secret gives no power, health or currency: it moves a background prop, makes a sound and reports
// ctx.onEvent("egg", { id, total: 2, line }) once per match; the scene saves it and shows the line.
// A prop never stops or turns a bullet (DD 4: props never collide), so onBullet always returns undefined.
// The trigger logic is in pure functions (exported for the tests); createEggs adds the meshes and the effects.
// Props come from the theme (ctx.theme.props, mapThemes.js); a missing prop gets a small lit stand-in here.

export const EGG_TOTAL = 2;
export const HONK_HITS = 3; // player hits on one forklift in one round
export const CLOCK_RINGS = 2; // player bell rings in one match
export const CHAIR_ROLL = 3; // units
export const CUCKOO_SECONDS = 1.5;

// sound: the event kind passed to ctx.sound (the audio picks a sound by it); loud: both sides hear it.
export const EGGS = Object.freeze({
  tower: Object.freeze([
    Object.freeze({ id: "tower.mug", line: "MUG OF THE NIGHT", sound: "mug", loud: false }),
    Object.freeze({ id: "tower.chair", line: "CHAIR TOOK A RIDE", sound: "chair", loud: true }),
  ]),
  warehouse: Object.freeze([
    Object.freeze({ id: "depot.forklift", line: "HONK RECEIVED", sound: "honk", loud: true }),
    Object.freeze({ id: "depot.chicken", line: "FOUND A RUBBER CHICKEN", sound: "squeak", loud: false }),
  ]),
  spire: Object.freeze([
    Object.freeze({ id: "spire.cuckoo", line: "CUCKOO SAYS HI", sound: "cuckoo", loud: false }),
    Object.freeze({ id: "spire.clock", line: "THE CLOCK GAVE UP", sound: "clock", loud: false }),
  ]),
});

const EGG_BY_ID = new Map(Object.values(EGGS).flat().map((e) => [e.id, e]));
export const eggDef = (id) => EGG_BY_ID.get(id) ?? null;

// Saved secrets of one map: how many of its ids are in the saved list (the "n" of "SECRET n/2").
export function secretCount(eggs, mapId) {
  const ids = (EGGS[mapId] ?? []).map((e) => e.id);
  return ids.filter((id) => Array.isArray(eggs) && eggs.includes(id)).length;
}

// Only the player's own bullets find secrets.
export const isPlayerShot = (b, player) => Boolean(b) && b.owner === player;

// Shot boxes { egg, side, x0, y0, x1, y1 } of the map's secrets at their start places. side: -1 left, 1 right,
// 0 on the centre line. Pairs are mirror images. The tired clock has no box: the bell rings count (DD 4).
export function secretZones(map) {
  const gap = map.floorGap;
  const pair = (egg, x, y0, w, h) => [-1, 1].map((side) => ({ egg, side, x0: side * x - w / 2, y0, x1: side * x + w / 2, y1: y0 + h }));
  if (map.id === "tower") {
    return [...pair("tower.mug", 24, 5 * gap + 0.76, 0.6, 0.6), ...pair("tower.chair", 30, 0, 1, 1.3)];
  }
  if (map.id === "warehouse") {
    return [...pair("depot.forklift", 34, 0, 2.4, 2.4), ...pair("depot.chicken", 28, 2 * gap + 0.6, 1.3, 0.7)];
  }
  if (map.id === "spire") return [{ egg: "spire.cuckoo", side: 0, x0: -2.5, y0: 6 * gap, x1: 2.5, y1: 7 * gap }];
  return [];
}

// True when the bullet segment (x0, y0) -> (x1, y1) touches the box, moved by dx (a rolled chair).
export const zoneTouched = (z, x0, y0, x1, y1, dx = 0) => segmentHitsBox(x0, y0, x1, y1, z.x0 + dx, z.y0, z.x1 + dx, z.y1);

// One more player hit on a forklift this round: the third one honks and the count starts again.
export function forkliftHit(count) {
  const n = count + 1;
  return n >= HONK_HITS ? { count: 0, honk: true } : { count: n, honk: false };
}

// One more player bell ring this match: the second one tires the clock out (once).
export function bellRung(rings) {
  const n = rings + 1;
  return { rings: n, givesUp: n === CLOCK_RINGS };
}

// Where a hit chair rolls: CHAIR_ROLL units along the bullet, kept inside the walls.
export function chairTarget(x, bulletVx, half) {
  const dir = Math.sign(bulletVx) || -Math.sign(x) || 1;
  return Math.max(-half + 1, Math.min(half - 1, x + dir * CHAIR_ROLL));
}

const MUG_SPIN = 1.2, CHAIR_SECONDS = 0.8, HONK_SECONDS = 0.4, DROOP_SECONDS = 1.6, CHICKEN_GRAVITY = 30;
const CHICKEN = { body: "#433a22", beak: "#4a3a1c", comb: "#4a2a26" };
const CUCKOO = { body: "#3b3329", beak: "#4a3a1c", helmet: "#3a3f45" };

export function createEggs(mapId, ctx) {
  const { THREE, scene, map } = ctx;
  const gap = map.floorGap;
  const defs = EGGS[mapId] ?? [];
  const props = ctx.theme?.props ?? {};
  const zones = secretZones(map);
  const found = new Set(); // ids reported this match
  const touched = new WeakMap(); // bullet -> zones it already counted (a bullet counts once per prop)
  let forkHits = [0, 0]; // per forklift, this round
  let rings = 0; // player bell rings, this match

  // Props by side: the theme's pair [left, right], matched by position so the order does not matter.
  const bySide = (list, side) => (list ?? []).find((m) => Math.sign(m.position.x) === side) ?? null;
  // A small lit stand-in: a group at (x, y, z) holding one box with its corner offset (ox, oy).
  function standIn(w, h, x, y, z, color, ox = 0, oy = h / 2) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    ctx.box(w, h, 0.05, ctx.toon(color), ox, oy, 0, group);
    scene.add(group);
    return group;
  }

  // ---------- meshes, built once at world build; secret meshes start hidden (DD 3) ----------
  const items = zones.map((zone) => ({ zone, dx: 0, mesh: null, t: 0, from: 0, to: 0, done: false }));
  const item = (egg, side) => items.find((it) => it.zone.egg === egg && it.zone.side === side);
  let cuckoo = null, door = null, hands = null, handsHome = null, droopT = 0, tired = false;

  if (mapId === "tower") {
    for (const side of [-1, 1]) {
      item("tower.mug", side).mesh = bySide(props.mug, side) ?? standIn(0.28, 0.28, side * 24, 5 * gap + 0.86, -1.08, "#24322f");
      item("tower.chair", side).mesh = bySide(props.chair, side) ?? standIn(0.62, 1.1, side * 30, 0, -1.1, "#1f2430");
    }
    for (const it of items) it.home = it.mesh.position.x;
  } else if (mapId === "warehouse") {
    for (const side of [-1, 1]) {
      item("depot.forklift", side).mesh = bySide(props.forklift, side) ?? standIn(1.7, 2.3, side * 34, 0, -1.05, "#2a2a26");
      const it = item("depot.chicken", side);
      it.pallet = bySide(props.palletTop, side) ?? standIn(1.3, 0.24, side * 28, 2 * gap + 0.72, -1.1, "#3a3122");
      it.mesh = buildChicken(side);
    }
  } else if (mapId === "spire") {
    const top = (map.levels - 1) * gap;
    door = props.cuckooDoor ?? standIn(0.6, 0.72, -0.3, top - 0.8, -1.0, "#2d2a25", 0.3, 0);
    cuckoo = buildCuckoo(top - 0.86);
    const cy = top - 3.3;
    hands = props.clockHands ?? {
      hour: standIn(0.16, 1.1, 0, cy, -1.03, "#3a3328"),
      minute: standIn(0.1, 1.65, 0, cy, -1.02, "#3a3328"),
    };
    handsHome = [hands.hour.rotation.z, hands.minute.rotation.z];
  }

  // The rubber chicken: hidden on its pallet stack until a player shot drops it.
  function buildChicken(side) {
    const group = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), ctx.toon(CHICKEN.body));
    body.scale.set(1.2, 0.9, 0.9);
    body.position.y = 0.18;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), body.material);
    head.position.set(-side * 0.2, 0.42, 0);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 6), ctx.toon(CHICKEN.beak));
    beak.rotation.z = side * Math.PI / 2;
    beak.position.set(-side * 0.34, 0.41, 0);
    group.add(body, head, beak);
    ctx.box(0.05, 0.1, 0.04, ctx.toon(CHICKEN.comb), -side * 0.2, 0.55, 0, group);
    group.position.set(side * 28, 2 * gap + 0.96, -0.95);
    group.visible = false;
    scene.add(group);
    return group;
  }
  // The cuckoo in a tiny helmet: hidden behind the clock door until a player shot opens it.
  function buildCuckoo(y) {
    const group = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), ctx.toon(CUCKOO.body));
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), body.material);
    head.position.set(0, 0.17, 0.04);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.1, 6), ctx.toon(CUCKOO.beak));
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.16, 0.16);
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), ctx.toon(CUCKOO.helmet));
    helmet.position.set(0, 0.2, 0.04);
    group.add(body, head, beak, helmet);
    group.position.set(0, y, -1.15);
    group.visible = false;
    scene.add(group);
    return group;
  }

  // ---------- finds ----------
  function report(id, x, y) {
    const def = eggDef(id);
    ctx.sound(x, y, def.sound, null, def.loud);
    if (found.has(id)) return;
    found.add(id);
    ctx.onEvent("egg", { id, total: EGG_TOTAL, line: def.line });
  }

  function onZone(it, b) {
    const { egg, side } = it.zone;
    const m = it.mesh;
    if (egg === "tower.mug") {
      if (it.t > 0) return;
      it.t = MUG_SPIN;
      report(egg, m.position.x, m.position.y);
    } else if (egg === "tower.chair") {
      if (it.done) return; // it rolls once per round
      it.done = true;
      it.t = CHAIR_SECONDS;
      it.from = m.position.x;
      it.to = chairTarget(m.position.x, b.vx, map.half);
      report(egg, m.position.x, 0.5);
    } else if (egg === "depot.forklift") {
      const k = side < 0 ? 0 : 1;
      const r = forkliftHit(forkHits[k]);
      forkHits[k] = r.count;
      if (!r.honk) return;
      it.t = HONK_SECONDS;
      report(egg, m.position.x, 1.5);
    } else if (egg === "depot.chicken") {
      if (it.done) return; // it drops once per match and stays
      it.done = true;
      Object.assign(it, { vx: -side * 3, vy: 5, y: 2 * gap + 0.96, landed: false });
      m.position.set(side * 28, it.y, -0.95);
      m.visible = true;
      report(egg, m.position.x, 2 * gap + 1);
    } else if (egg === "spire.cuckoo") {
      if (it.t > 0) return;
      it.t = CUCKOO_SECONDS;
      cuckoo.visible = true;
      report(egg, 0, (map.levels - 1) * gap - 0.8);
    }
  }

  // The bell surprise (mapEvents.js) reports its start through ctx.onEvent; a start by the player is a ring.
  if (mapId === "spire") {
    const forward = ctx.onEvent;
    ctx.onEvent = (kind, data) => {
      forward(kind, data);
      if (kind === "surprise" && data?.id === "bell" && data.phase === "start" && data.team === 0) onRing();
    };
  }
  function onRing() {
    const r = bellRung(rings);
    rings = r.rings;
    if (!r.givesUp) return;
    tired = true;
    droopT = DROOP_SECONDS;
    report("spire.clock", 0, (map.levels - 1) * gap - 3.3);
  }

  function onBullet(b, x0, y0) {
    if (!defs.length || !isPlayerShot(b, ctx.p1)) return undefined;
    for (const it of items) {
      if (!zoneTouched(it.zone, x0, y0, b.x, b.y, it.dx)) continue;
      let seen = touched.get(b);
      if (!seen) touched.set(b, (seen = new Set()));
      if (seen.has(it)) continue;
      seen.add(it);
      onZone(it, b);
    }
    return undefined;
  }

  // ---------- animation ----------
  const ease = (u) => 1 - (1 - u) * (1 - u);
  // A clock hand falls on its own side to `off` short of straight down (rotation.z 0 is up, + turns left).
  function droop(home, off, u) {
    const a = Math.atan2(Math.sin(home), Math.cos(home));
    return a + ((a >= 0 ? Math.PI - off : -Math.PI + off) - a) * u;
  }
  function update(dt) {
    for (const it of items) {
      const { egg } = it.zone;
      const m = it.mesh;
      if (egg === "tower.mug" && it.t > 0) {
        it.t = Math.max(0, it.t - dt);
        m.rotation.y = ease(1 - it.t / MUG_SPIN) * Math.PI * 4; // two turns, ends facing front
      } else if (egg === "tower.chair" && it.t > 0) {
        it.t = Math.max(0, it.t - dt);
        const u = 1 - it.t / CHAIR_SECONDS;
        m.position.x = it.from + (it.to - it.from) * ease(u);
        m.rotation.z = Math.sin(u * Math.PI * 3) * 0.08 * (1 - u);
        it.dx = m.position.x - it.home;
      } else if (egg === "depot.forklift" && it.t > 0) {
        it.t = Math.max(0, it.t - dt);
        m.scale.y = 1 + Math.sin((1 - it.t / HONK_SECONDS) * Math.PI) * 0.08;
      } else if (egg === "depot.chicken" && it.done && !it.landed) {
        it.vy -= CHICKEN_GRAVITY * dt;
        it.y += it.vy * dt;
        m.position.x += it.vx * dt;
        m.rotation.z += it.vx * dt * 2;
        if (it.y <= 2 * gap) {
          it.y = 2 * gap;
          it.vy = -it.vy * 0.35;
          it.vx *= 0.5;
          if (Math.abs(it.vy) < 1) Object.assign(it, { landed: true, vy: 0 });
          m.rotation.z = 0;
        }
        m.position.y = it.y;
      } else if (egg === "spire.cuckoo") {
        if (it.t > 0) it.t = Math.max(0, it.t - dt);
        const open = it.t > 0 ? Math.min(1, (CUCKOO_SECONDS - it.t) / 0.2, it.t / 0.2) : 0;
        door.rotation.y = -1.3 * open;
        cuckoo.position.z = -1.15 + 0.3 * open;
        cuckoo.visible = open > 0;
      }
    }
    if (hands && droopT > 0) {
      droopT = Math.max(0, droopT - dt);
      const u = ease(1 - droopT / DROOP_SECONDS);
      hands.hour.rotation.z = droop(handsHome[0], 0.38, u);
      hands.minute.rotation.z = droop(handsHome[1], 0.3, u);
    }
  }

  // A new round: the mug stops, the chair goes home, the forklift counts start again. The chicken and the tired
  // clock stay for the match.
  function resetRound() {
    forkHits = [0, 0];
    for (const it of items) {
      const { egg } = it.zone;
      if (egg === "depot.chicken") continue;
      it.t = 0;
      it.done = false;
      it.dx = 0;
      if (egg === "tower.mug") it.mesh.rotation.y = 0;
      if (egg === "tower.chair") {
        it.mesh.position.x = it.home;
        it.mesh.rotation.z = 0;
      }
      if (egg === "depot.forklift") it.mesh.scale.y = 1;
    }
    if (door) {
      door.rotation.y = 0;
      cuckoo.visible = false;
      cuckoo.position.z = -1.15;
    }
  }

  // A new match: nothing found yet, the chicken back in its stack, the clock awake.
  function resetMatch() {
    found.clear();
    rings = 0;
    for (const it of items) {
      if (it.zone.egg !== "depot.chicken") continue;
      it.done = false;
      it.landed = false;
      it.mesh.visible = false;
    }
    if (hands) {
      tired = false;
      droopT = 0;
      [hands.hour.rotation.z, hands.minute.rotation.z] = handsHome;
    }
  }

  return {
    update,
    onBullet, // -> "stop" | undefined (always undefined: a prop never stops a bullet)
    resetRound,
    resetMatch,
    // Debug and test data: secrets found this match, forklift hits this round, player bell rings this match.
    state: () => ({ found: [...found], forkHits: [...forkHits], rings, tired }),
  };
}
