import { ARENA_COLORS } from "./towerData.js";
import { PRIORITY } from "./lightPool.js";

// Ceiling lamps (DD 2). In play a lamp sleeps: only a faint ring shows where its bulb is. A bullet that enters
// the lamp box wakes it: it burns for `burnSeconds` (fades in the last second), then rests 1 s and sleeps again.
// While it burns it shows the bulb, borrows a pool light if one is free, and reveals fighters near it.
// In lit phases every bulb looks on and no lamp holds a light. Imports nothing from towerWorld.js.

const ZONE_HALF = 0.6, ZONE_HEIGHT = 2.9;
const FADE = 1, REST = 1, REVEAL = 3;
const RING_OPACITY = 0.12;

// True when the segment (x0, y0) -> (x1, y1) touches the box bx0 <= x <= bx1, by0 <= y <= by1.
// Liang-Barsky clip, so a fast bullet cannot step over a thin box.
export function segmentHitsBox(x0, y0, x1, y1, bx0, by0, bx1, by1) {
  let t0 = 0, t1 = 1;
  const dx = x1 - x0, dy = y1 - y0;
  for (const [p, q] of [[-dx, x0 - bx0], [dx, bx1 - x0], [-dy, y0 - by0], [dy, by1 - y0]]) {
    if (p === 0) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) t0 = Math.max(t0, r);
      else t1 = Math.min(t1, r);
      if (t0 > t1) return false;
    }
  }
  return true;
}

// The lamp box: |x - lamp.x| <= 0.6, lamp.y <= y <= lamp.y + 2.9 (kept under the floor above).
export function lampZoneHit(lamp, x0, y0, x1, y1, floorGap = 4.5) {
  const top = lamp.y + Math.min(ZONE_HEIGHT, floorGap);
  return segmentHitsBox(x0, y0, x1, y1, lamp.x - ZONE_HALF, lamp.y, lamp.x + ZONE_HALF, top);
}

// defs: map lamps ({ x, y }). opts: { burnSeconds, edge: guide-line colour of the sleeping ring }.
// stage: the painted stage of a world map draws the lamps of its own kind (src/worlds/stage.js).
export function createLamps(ctx, defs, { burnSeconds = 4, edge = "#8fa3bf", stage = null } = {}) {
  const { THREE, scene, map } = ctx;
  const glowColor = new THREE.Color(ARENA_COLORS.lampGlow);
  const metal = ctx.toon(ARENA_COLORS.gunMetal);
  const shadeGeo = new THREE.ConeGeometry(0.42, 0.3, 16, 1, true);
  const bulbGeo = new THREE.SphereGeometry(0.17, 12, 12);
  const ringGeo = new THREE.RingGeometry(0.15, 0.2, 16);
  const ringMat = new THREE.MeshBasicMaterial({ color: edge, transparent: true, opacity: RING_OPACITY });
  let litPhase = false;

  const items = defs.map((l) => {
    const pivot = new THREE.Group();
    pivot.position.set(l.x, l.y + map.floorGap - 0.35, 0.3);
    scene.add(pivot);
    const parts = [];
    if (stage) stage.addLamp(pivot, l);
    else {
      ctx.box(0.04, 1.1, 0.04, metal, 0, -0.55, 0, pivot);
      const shade = new THREE.Mesh(shadeGeo, metal);
      shade.position.y = -1.15;
      parts.push(shade);
    }
    // Each bulb has its own material: the burn fades its colour.
    const bulbMat = new THREE.MeshBasicMaterial({ color: glowColor });
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.y = -1.3;
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(0, -1.3, 0.2);
    pivot.add(...parts, bulb, ring);
    return { x: l.x, y: l.y, post: Boolean(stage) && !l.hang, pivot, bulb, bulbMat, ring, angle: 0, vel: 0, state: "sleep", t: 0, light: null };
  });

  function dropLight(l) {
    l.light?.release();
    l.light = null;
  }
  let dead = false; // the last dark of level 100: no lamp answers
  function wake(l, seconds = burnSeconds) { // its light in the pool lasts as long as it burns
    if (dead) return;
    l.state = "burn";
    l.t = seconds;
    if (!litPhase) {
      l.light = ctx.lights.claim({
        color: ARENA_COLORS.lampGlow, intensity: 26, range: 8.5, decay: 1.6, life: seconds, fade: FADE,
        priority: PRIORITY.lamp, follow: l.bulb, z: 1.5,
      });
    }
    ctx.onEvent("lamp", { x: l.x, y: l.y });
  }
  function show(l) {
    const on = litPhase || l.state === "burn";
    l.bulb.visible = on;
    l.ring.visible = !on;
    const k = litPhase || l.state !== "burn" ? 1 : Math.min(1, l.t / FADE);
    l.bulbMat.color.copy(glowColor).multiplyScalar(k);
  }

  function update(dt, active) {
    for (const l of items) {
      // A fighter running under a lamp sets it swinging.
      for (const f of ctx.fighters) {
        if (Math.abs(f.x - l.x) < 1 && Math.abs(f.y - l.y) < 0.6 && Math.abs(f.vx) > 1 && !l.post) l.vel += Math.sign(f.vx) * dt * 9;
      }
      l.vel += (-l.angle * 16 - l.vel * 0.9) * dt;
      l.angle += l.vel * dt;
      l.pivot.rotation.z = l.angle;
      if (active && l.state !== "sleep") {
        l.t -= dt;
        if (l.t <= 0 && l.state === "burn") {
          dropLight(l);
          l.state = "rest";
          l.t = REST;
        } else if (l.t <= 0) {
          l.state = "sleep";
        }
      }
      show(l);
    }
  }

  function onBullet(b, x0, y0) {
    for (const l of items) if (l.state === "sleep" && lampZoneHit(l, x0, y0, b.x, b.y, map.floorGap)) wake(l);
  }

  // Lamp state only, never pool ownership: a lamp with no light still reveals.
  const isLitAt = (x, y) => items.some((l) => l.state === "burn" && Math.abs(x - l.x) < REVEAL && Math.abs(y - l.y) < 0.6);

  function setLitPhase(on) {
    litPhase = on;
    if (on) items.forEach(dropLight);
    items.forEach(show);
  }

  // Every burning lamp goes out at once (Ruby blows them out): it rests, then sleeps. True when one was burning.
  function putOut() {
    const out = items.filter((l) => l.state === "burn");
    for (const l of out) {
      dropLight(l);
      Object.assign(l, { state: "rest", t: REST });
      show(l);
    }
    return out.length > 0;
  }

  // One burning lamp goes out (the lamps that feed the Keeper's ring).
  function snuff(l) {
    if (l.state !== "burn") return;
    dropLight(l);
    Object.assign(l, { state: "rest", t: REST });
    show(l);
  }

  function reset() {
    for (const l of items) {
      dropLight(l);
      Object.assign(l, { angle: 0, vel: 0, state: "sleep", t: 0 });
      l.pivot.rotation.z = 0;
      show(l);
    }
  }

  reset();
  return { items, update, onBullet, isLitAt, setLitPhase, putOut, snuff, reset, sleep: (on) => { dead = on; }, wake: (l, seconds) => l.state === "sleep" && wake(l, seconds) };
}
