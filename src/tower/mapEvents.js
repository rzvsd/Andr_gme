import { segmentHitsBox } from "./lamps.js";
import { PRIORITY } from "./lightPool.js";
import { rivals } from "../config/rivalWord.js";

// Map surprises (DD 4, DD 5): SPRINKLERS (TOWER), FIREWORK CRATE (DEPOT), THE BELL (SPIRE). Imports nothing from
// towerWorld.js. A surprise changes information, never health: nothing here calls `hit`, pushes or moves a fighter.
// Any fighter's bullet that enters the trigger box starts it (the bullet flies on; the firework crate stops it as
// any crate does). Order: 0.6 s wind-up, then the effect, then a cooldown, then ready again. Each round starts ready.
// The logic is in pure functions (exported for the tests); createMapEvents adds the meshes, sounds and lights.

export const WIND_UP = 0.6;
const ZONE_HEIGHT = 2.9;
const LINE_MAX = 4; // the "who started it" line shows for the wind-up and the effect, at most 4 s

// on: effect seconds; cool: seconds after the effect before it can start again; level: the floor it acts on.
export const SURPRISES = Object.freeze({
  tower: Object.freeze({ id: "sprinklers", verb: "OPENED THE VALVE", on: 10, cool: 20, level: 2 }),
  warehouse: Object.freeze({ id: "firework", verb: "POPPED FIREWORKS", on: 2, cool: 25, level: 0 }),
  spire: Object.freeze({ id: "bell", verb: "RANG THE BELL", on: 3, cool: 25, level: 1 }),
});

// Trigger boxes { x0, y0, x1, y1 } of the map's surprise. map: a built map (towerMaps.js getMap).
export function surpriseZones(map) {
  const gap = map.floorGap;
  if (map.quiet) return [];
  if (map.look === "tower") return [{ x0: -0.6, y0: 2 * gap, x1: 0.6, y1: 2 * gap + ZONE_HEIGHT }];
  if (map.look === "warehouse") {
    return map.crates.filter((c) => c.kind === "firework")
      .map((c) => ({ x0: c.x - 0.55, y0: c.y, x1: c.x + 0.55, y1: c.y + c.stack * 1.1 }));
  }
  if (map.look === "spire") {
    const top = (map.levels - 1) * gap;
    return [
      { x0: -0.6, y0: gap, x1: 0.6, y1: gap + ZONE_HEIGHT }, // the rope end
      { x0: -0.8, y0: top, x1: 0.8, y1: top + ZONE_HEIGHT }, // the bell
    ];
  }
  return [];
}

// True when the bullet segment (x0, y0) -> (x1, y1) touches one of the boxes.
export const zoneHit = (zones, x0, y0, x1, y1) => zones.some((z) => segmentHitsBox(x0, y0, x1, y1, z.x0, z.y0, z.x1, z.y1));

// State: { phase: "ready" | "wind" | "on" | "cool", t: seconds left in the phase, team: who started it, lineT }.
export const readyState = () => ({ phase: "ready", t: 0, team: -1, lineT: 0 });

// A start by `team` (0 the player, 1 the rival). Only a ready surprise starts.
export function startSurprise(st, team, def) {
  if (st.phase !== "ready") return st;
  return { phase: "wind", t: WIND_UP, team, lineT: Math.min(LINE_MAX, WIND_UP + def.on) };
}

// `dt` seconds later: wind -> on -> cool -> ready. Time left over carries into the next phase.
export function advanceSurprise(st, dt, def) {
  if (st.phase === "ready") return st;
  const next = { ...st, t: st.t - dt, lineT: Math.max(0, st.lineT - dt) };
  while (next.phase !== "ready" && next.t <= 0) {
    if (next.phase === "wind") Object.assign(next, { phase: "on", t: next.t + def.on });
    else if (next.phase === "on") Object.assign(next, { phase: "cool", t: next.t + def.cool });
    else Object.assign(next, { phase: "ready", t: 0, team: -1, lineT: 0 });
  }
  return next;
}

// The sound filter: the ringing bell drops every sound but its own; on a wet floor a step or landing is loud.
// Returns the event, a loud copy, or null.
export function filterSoundFor(mapId, st, e, floorGap) {
  if (st.phase !== "on") return e;
  if (mapId === "spire") return e.kind === "bell" ? e : null;
  if (mapId === "tower" && !e.loud && (e.kind === "step" || e.kind === "land") &&
    Math.abs(e.y - SURPRISES.tower.level * floorGap) < 0.05) return { ...e, loud: true };
  return e;
}

// HUD data: line (who started it), wetLevel (a level index or null), bellT (seconds left of 3).
export function hudFor(mapId, st) {
  const def = SURPRISES[mapId];
  const on = st.phase === "on";
  return {
    line: def && st.lineT > 0 ? `${st.team === 0 ? "YOU" : rivals("ROBOT")} ${def.verb}` : null,
    wetLevel: mapId === "tower" && on ? def.level : null,
    bellT: mapId === "spire" && on ? st.t : 0,
  };
}

// Small replay data: null while ready.
export const replayOf = (st) => (st.phase === "ready" ? null : { phase: st.phase, t: Math.round(st.t * 100) / 100 });

const DROP_COLOR = "#8ea7c0", LIME = "#a6e05a", WARM = "#fff2cf", SPENT = "#2a2f22";
const DROPS = 24, SPARKS = 10, BURST = 0.5, STEP_EVERY = 0.3;

export function createMapEvents(mapId, ctx) {
  const def = SURPRISES[mapId];
  const { THREE, scene, map } = ctx;
  const gap = map.floorGap;
  const zones = def ? surpriseZones(map) : [];
  const props = ctx.theme?.props ?? {};
  const dummy = new THREE.Object3D();
  let st = readyState();
  let lights = [];
  let fizzT = 0, burstIndex = -1;
  const stepT = ctx.fighters.map(() => 0);

  // ---------- meshes, built once at world build; surprise meshes start hidden (DD 3) ----------
  let valve = null, drops = null, dropXs = [];
  let band = null, bursts = [], crate = null;
  let rope = null, bell = null, ropeY = 0;
  const wetY = def ? def.level * gap : 0;
  const bellTop = (map.levels - 1) * gap;

  if (mapId === "tower") {
    valve = props.valve ?? fallbackValve();
    // Drops over the level 2 floors, mirrored: they fall from the pipe under level 3 to the floor.
    const spans = map.floors.filter((f) => f.level === def.level);
    for (let x = -map.half + 1.5; x < 0 && dropXs.length < DROPS / 2; x += 2.6) {
      if (spans.some((f) => x > f.x0 + 0.3 && x < f.x1 - 0.3)) dropXs.push(x, -x);
    }
    drops = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.4, 0.035), ctx.toon(DROP_COLOR), dropXs.length);
    drops.visible = false;
    drops.frustumCulled = false; // its bounds would be taken while every instance sits at the origin
    scene.add(drops);
  } else if (mapId === "warehouse") {
    crate = ctx.crates.find((c) => c.kind === "firework") ?? null;
    if (crate) {
      // A lime band and a star on the front: lit, so it shows in lit phases and in shot light.
      const bandMat = ctx.toon(LIME);
      const cx = (crate.x0 + crate.x1) / 2;
      band = new THREE.Group();
      band.position.set(cx, crate.y0 + 0.55, -0.2);
      band.rotation.y = 0.12;
      band.add(new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.2, 1.14), bandMat));
      const star = new THREE.Mesh(new THREE.ShapeGeometry(starShape(THREE, 0.26, 0.11)), bandMat);
      star.position.set(0, 0.26, 0.565);
      band.add(star);
      band.userData.mat = bandMat;
      scene.add(band);
    }
    const sparkGeo = new THREE.SphereGeometry(0.12, 8, 8);
    bursts = [WARM, LIME].map((color) => {
      const mesh = new THREE.InstancedMesh(sparkGeo, new THREE.MeshBasicMaterial({ color }), SPARKS);
      mesh.visible = false;
      mesh.frustumCulled = false;
      scene.add(mesh);
      return mesh;
    });
  } else if (mapId === "spire") {
    rope = props.rope ?? fallbackRope();
    bell = props.bell ?? fallbackBell();
    ropeY = rope.position.y;
  }

  // Theme props (mapThemes.js) are used when they exist; else these small lit stand-ins.
  function fallbackValve() {
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 6, 16), ctx.toon("#6a3a30"));
    mesh.add(new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.07, 0.05), mesh.material));
    mesh.position.set(0, wetY + 1.4, -1.0);
    scene.add(mesh);
    return mesh;
  }
  function fallbackRope() {
    const top = bellTop + 3.2 - 1.45, len = top - (gap + 1.1);
    const group = new THREE.Group();
    group.position.set(0, top, -0.95);
    ctx.box(0.12, len, 0.05, ctx.toon("#4a3524"), 0, -len / 2, 0, group);
    scene.add(group);
    return group;
  }
  function fallbackBell() {
    const group = new THREE.Group();
    group.position.set(0, bellTop + 3.2, -1.0);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.7, 1.3, 16), ctx.toon("#423524"));
    mesh.position.y = -0.75;
    group.add(mesh);
    scene.add(group);
    return group;
  }

  // ---------- visuals from a state (play and replay) ----------
  // `e`: seconds since the phase began.
  function show(phase, t) {
    if (!def) return;
    const e = phase === "wind" ? WIND_UP - t : phase === "on" ? def.on - t : 0;
    if (valve) {
      if (phase === "wind") valve.rotation.z = -e * 14;
      else if (phase === "on") valve.rotation.z = -(WIND_UP * 14 + e * 3);
    }
    if (drops) {
      drops.visible = phase === "on";
      if (drops.visible) {
        const h = gap - 0.6;
        dropXs.forEach((x, i) => {
          const y = wetY + h - (((i * 0.37) % 1) * h + e * 9) % h;
          dummy.position.set(x + (i % 3) * 0.3, y, -0.3);
          dummy.updateMatrix();
          drops.setMatrixAt(i, dummy.matrix);
        });
        drops.instanceMatrix.needsUpdate = true;
      }
    }
    if (band) band.userData.mat.color.set(phase === "on" || phase === "cool" ? SPENT : LIME);
    if (bursts.length) {
      const on = phase === "on" && !ctx.reduceFlashing; // reduce flashing: no bursts
      bursts.forEach((mesh, j) => {
        mesh.visible = on;
        if (!on) return;
        const [cx, cy] = burstCenter(j, e);
        const k = (e % BURST) / BURST;
        for (let i = 0; i < SPARKS; i += 1) {
          const a = (i / SPARKS) * Math.PI * 2 + j * 0.3;
          const r = 0.3 + k * 1.6;
          dummy.position.set(cx + Math.cos(a) * r, cy + Math.sin(a) * r - k * k * 0.5, 0.5);
          dummy.scale.setScalar(1 - k * 0.7);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
      });
      dummy.scale.setScalar(1);
    }
    if (rope) {
      const jerk = phase === "wind" ? 0.3 * Math.abs(Math.sin(e * Math.PI * 5)) :
        phase === "on" ? 0.12 * Math.abs(Math.sin(e * Math.PI * 3)) * (t / def.on) : 0;
      rope.position.y = ropeY - jerk;
    }
    if (bell) {
      bell.rotation.z = phase === "wind" ? 0.08 * Math.sin(e * Math.PI * 8) :
        phase === "on" ? 0.32 * Math.sin(e * Math.PI * 2.4) * Math.min(1, t / 0.8) : 0;
    }
  }
  // The two firework lights sweep level 0 from both ends, so both halves get the same light.
  function burstCenter(j, e) {
    const u = Math.min(1, e / def.on);
    const x = (j === 0 ? -1 : 1) * map.half * (1 - 2 * u) * 0.9;
    return [x, 3.4];
  }

  // ---------- phase changes ----------
  function onStart(team) {
    ctx.onEvent("surprise", { id: def.id, phase: "start", team });
    fizzT = 0;
    burstIndex = -1;
    if (mapId === "tower") ctx.sound(0, wetY + 1.4, "sprinkler", null, true);
    else if (mapId === "warehouse" && crate) ctx.sound((crate.x0 + crate.x1) / 2, crate.y1, "fizz", null, true);
  }
  function onGo() {
    ctx.onEvent("surprise", { id: def.id, phase: "go", team: st.team });
    if (mapId === "spire") ctx.sound(0, bellTop + 2, "bell", null, true); // the one big bell ripple
    if (mapId === "warehouse") {
      // Reduce flashing: the two lights stay still at half power (they still light level 0; the reveal is the same).
      lights = [WARM, LIME].map((color, j) => {
        const [x, y] = ctx.reduceFlashing ? [(j === 0 ? -1 : 1) * map.half * 0.5, 3.4] : burstCenter(j, 0);
        return ctx.lights.claim({ x, y, z: 1.6, color, intensity: ctx.reduceFlashing ? 16 : 32, range: 13, decay: 1.2, life: def.on, fade: 0.4, priority: PRIORITY.surprise });
      });
    }
  }
  function onEnd() {
    ctx.onEvent("surprise", { id: def.id, phase: "end", team: st.team });
    dropLights();
  }
  function dropLights() {
    for (const l of lights) l?.release();
    lights = [];
  }

  function update(dt, active) {
    if (!def || !active || st.phase === "ready") return;
    const before = st.phase;
    st = advanceSurprise(st, dt, def);
    if (before === "wind" && st.phase !== "wind") onGo();
    if (before !== "cool" && before !== st.phase && (st.phase === "cool" || st.phase === "ready")) onEnd();
    if (st.phase === "wind" && mapId === "warehouse" && crate) {
      // The fizz: lime sparks hop off the crate top.
      fizzT -= dt;
      if (fizzT <= 0 && !ctx.reduceFlashing) {
        fizzT = 0.08;
        ctx.spark?.(crate.x0 + Math.random() * (crate.x1 - crate.x0), crate.y1 + 0.1, LIME, 0.15);
      }
    }
    if (st.phase === "on") effect(dt);
    show(st.phase, st.t);
  }

  function effect(dt) {
    const e = def.on - st.t;
    if (mapId === "tower") {
      // A walk on the wet floor squeaks too (a run already makes steps; the filter makes them loud).
      ctx.fighters.forEach((f, i) => {
        const wet = f.ko <= 0 && !f.locker && f.onGround && Math.abs(f.y - wetY) < 0.05 && Math.abs(f.vx) > 0.5 && Math.abs(f.vx) <= 4;
        stepT[i] = wet ? stepT[i] - dt : 0;
        if (wet && stepT[i] <= 0) {
          stepT[i] = STEP_EVERY;
          ctx.sound(f.x, f.y, "step", f, true);
        }
      });
    } else if (mapId === "warehouse") {
      if (!ctx.reduceFlashing) {
        lights.forEach((l, j) => {
          const [x, y] = burstCenter(j, e);
          l?.move(x, y);
        });
      }
      const n = Math.floor(e / BURST);
      if (n !== burstIndex) {
        burstIndex = n;
        for (let j = 0; j < 2; j += 1) ctx.sound(...burstCenter(j, e), "pop", null, true);
      }
      // Both fighters on level 0 show while the fireworks burn.
      for (const f of ctx.fighters) if (f.y < gap - 0.5) ctx.reveal(f, 0.2);
    }
  }

  function onBullet(b, x0, y0) {
    if (!def || st.phase !== "ready" || !zoneHit(zones, x0, y0, b.x, b.y)) return undefined;
    st = startSurprise(st, b.owner?.team ?? 1, def);
    onStart(st.team);
    show(st.phase, st.t);
    return undefined;
  }

  function reset() {
    dropLights();
    st = readyState();
    stepT.fill(0);
    if (valve) valve.rotation.z = 0;
    show("ready", 0);
  }

  reset();
  return {
    update,
    onBullet, // -> "stop" | "keep" | undefined (always undefined: the bullet goes on)
    filterSound: (e) => (def ? filterSoundFor(mapId, st, e, gap) : e),
    // line: text or null; wetLevel: a level index (the scene multiplies it by floorGap) or null; bellT: seconds left of 3.
    hud: () => hudFor(mapId, st),
    resetRound: reset,
    resetMatch: reset,
    replayState: () => replayOf(st),
    // Replay frames show the surprise as it was; no light is claimed (the replay is lit).
    applyReplay(s) {
      show(s?.phase ?? "ready", s?.t ?? 0);
    },
  };
}

// A five-point star outline, centred on the origin.
function starShape(THREE, outer, inner) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 ? inner : outer;
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  return shape;
}
