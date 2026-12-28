// The tricks of the bosses of chapters 5 and 6 that need more than a rule for a hit (towerWorld.js TRICKS has the numbers).
// Pure rules on the world's ctx, plus the few meshes of the garden. Each has:
//   tick(dt, active)   once per step     reset(index)   a new round     wakeUp(dt)   the round intro (nobody moves)

// ---------- Crash: the glitch ----------
// The two bridges and the two top ledges of NEON ARCADE that he throws up and down: they fill gaps in the floors, so a
// thrown bridge opens the gap. Drawn and ridden as lifts (worlds/toys.js); `flip` ones move only when he says so.
export const GLITCH_LIFTS = Object.freeze([
  { x: -11.75, w: 4.6, y0: 4.4, y1: 7.1 }, { x: 11.75, w: 4.6, y0: 4.4, y1: 7.1 },
  { x: -6.5, w: 3.6, y0: 13.2, y1: 15.7 }, { x: 6.5, w: 3.6, y0: 13.2, y1: 15.7 },
].map((l) => Object.freeze({ ...l, loop: 0, speed: 7, phase: 0, flip: true })));
export const glitchMap = (map) => (map.lifts?.length || map.shape !== "arcade" ? map : { ...map, lifts: GLITCH_LIFTS });

// Every few seconds a glitch sound warns, then he flips one thing: the light, the bridges, or the way the next shots fly.
// Never the player's own controls. ctx.bend: how fast every shot curves up while it lasts (both sides' shots).
export function createGlitch(ctx, f, T) {
  const FLIPS = ["light", "floor", "curve"];
  let t, turn, warned, bendT, woken, wakeT;
  function flip() {
    const what = FLIPS[turn % FLIPS.length === 1 && !ctx.toys?.lifts?.flip ? 2 : turn % FLIPS.length]; // a map without his bridges bends shots instead
    turn += 1;
    let on = true;
    if (what === "light") {
      on = !ctx.lamps.putOut(); // a lamp burns: he puts it out. Else everything is on for a moment
      if (on) ctx.sun(T.crashLight);
    } else if (what === "floor") ctx.toys.lifts.flip();
    else {
      bendT = T.crashCurveFor;
      ctx.bend = T.crashCurve;
    }
    ctx.onEvent("glitched", { team: f.team, what, on, x: f.x, y: f.y });
  }
  return {
    tick(dt, active) {
      if (bendT > 0 && (bendT -= dt) <= 0) ctx.bend = 0;
      if (!active || f.ko > 0) return;
      t -= dt;
      if (!warned && t <= T.crashWarn) {
        warned = true;
        f.haunt?.hit(); // the smile that glitches
        ctx.onEvent("glitch", { team: f.team, x: f.x, y: f.y });
      }
      if (t <= 0) {
        flip();
        t = T.crashEvery;
        warned = false;
      }
    },
    // The dead arcade wakes one light at a time; the last thing that lights up is his grin.
    wakeUp(dt) {
      const { items } = ctx.lamps;
      if (woken > items.length || (wakeT -= dt) > 0) return;
      wakeT = 0.22;
      if (woken < items.length) ctx.lamps.wake(items[woken]);
      else f.haunt?.hit();
      woken += 1;
    },
    reset(index) {
      ctx.bend = 0;
      t = T.crashEvery * 0.7;
      turn = index; // each round starts with another flip
      warned = false;
      bendT = 0;
      woken = index === 0 ? 0 : Infinity;
      wakeT = 0.5;
    },
  };
}

// ---------- Thorn: the garden of eyes ----------
const EYE_Y = 1.35; // over the floor: a level shot passes through it
const BIG = 1.75; // drawn this much larger than its parts are written, so a child sees where it looks
const SEE_UP = 1.4; // an eye sees only its own floor
// Where the flowers stand: on every wide floor the free places, far apart, never on a crate, a mushroom, a lamp or a ladder.
export function gardenSpots(map, most = 12) {
  const spots = [];
  for (const s of map.floors) {
    const mid = (s.x0 + s.x1) / 2, half = (s.x1 - s.x0) / 2 - 1.2;
    if (half < 2) continue;
    const near = (x) => spots.some((o) => o.y === s.y && Math.abs(o.x - x) < 9);
    for (let k = 0; k <= half; k += 0.5) {
      for (const x of k ? [mid - k, mid + k] : [mid]) {
        const under = (map.pads ?? []).some((p) => Math.abs(p.x - x) < 1.7 && Math.abs(p.y - s.y) < 0.1);
        const onIt = [...(map.crates ?? []), ...(map.lamps ?? [])].some((o) => Math.abs(o.y - s.y) < 0.1 && Math.abs(o.x - x) < 1.7);
        const steps = (map.ladders ?? []).some((l) => Math.abs(l.x - x) < 1.2);
        if (!near(x) && !under && !onIt && !steps) spots.push({ x, y: s.y });
      }
    }
  }
  return spots.slice(0, most);
}

// In light the flowers of the garden are open and harmless. In the dark each one is an eye: it watches its floor, and after
// a moment of staring (it grows red) seed pods fly at the place where it saw the player. A shot shuts an eye for a while;
// the flash of any shot, a lamp or the lights open the flowers near it: light is safe here.
export function createGarden(ctx, f, T) {
  const { THREE, scene, p1 } = ctx;
  const petalGeo = new THREE.SphereGeometry(0.2, 8, 6), ball = new THREE.SphereGeometry(1, 14, 10), stemGeo = new THREE.CylinderGeometry(0.05, 0.08, 1, 6);
  const green = ctx.toon("#4d7a3a"), pink = ctx.toon("#e0578f"), gold = ctx.glow("#ffd36b"), black = ctx.glow("#24060f");
  const flowers = gardenSpots(ctx.map).map(({ x, y }, i) => {
    const group = new THREE.Group();
    group.position.set(x, y, -0.35);
    group.scale.setScalar(BIG);
    const stem = new THREE.Mesh(stemGeo, green);
    stem.scale.y = EYE_Y / BIG;
    stem.position.y = EYE_Y / BIG / 2;
    const head = new THREE.Group();
    head.position.y = EYE_Y / BIG;
    const petals = Array.from({ length: 7 }, (_, k) => {
      const m = new THREE.Mesh(petalGeo, pink);
      m.userData.a = (k / 7) * Math.PI * 2 + i;
      head.add(m);
      return m;
    });
    const middle = new THREE.Mesh(ball, gold);
    middle.scale.set(0.16, 0.16, 0.1);
    middle.position.z = 0.12;
    const white = new THREE.Mesh(ball, ctx.glow("#ffe9b0")); // its own: the stare turns it red
    white.position.z = 0.16;
    const pupil = new THREE.Mesh(ball, black);
    pupil.position.z = 0.4;
    head.add(middle, white, pupil);
    group.add(stem, head);
    scene.add(group);
    return { x, y, i, head, petals, middle, white, pupil, shut: 0, bloom: 0, stare: 0, rest: 0, open: 0, wide: 0, asleep: 0, look: 0 };
  });
  const calm = new THREE.Color("#ffe9b0"), angry = new THREE.Color("#ff4b3a");
  let gap = 0; // seconds until another eye may start to stare: never two at once
  let wakeT = 0;

  const sees = (o) => p1.ko <= 0 && !p1.locker && !p1.door && Math.abs(p1.y - o.y) < SEE_UP && Math.abs(p1.x - o.x) < T.eyeSees;
  function seed(o) {
    const dx = o.aim.x - o.x, dy = o.aim.y + 0.9 - (o.y + EYE_Y), far = Math.max(0.5, Math.hypot(dx, dy));
    const kept = f.weapon;
    f.weapon = "base"; // a pod, whatever blaster he found
    const b = ctx.spawnBullet(f, (dx / far) * T.seedSpeed, (dy / far) * T.seedSpeed, o.x, o.y + EYE_Y);
    f.weapon = kept;
    Object.assign(b, { from: null, sx: o.x, range: T.eyeSees + 2, seed: true, still: false, spray: false });
    ctx.onEvent("seed", { team: f.team, x: o.x, y: o.y });
  }
  function draw(o, dt) {
    const eye = o.shut <= 0 && o.bloom <= 0 && o.asleep <= 0;
    const ease = Math.min(1, dt * 9);
    o.open += ((o.bloom > 0 && o.shut <= 0 ? 1 : 0) - o.open) * ease;
    o.wide += ((eye ? 1 : 0) - o.wide) * ease;
    const r = 0.13 + 0.17 * o.open;
    for (const m of o.petals) {
      m.position.set(Math.cos(m.userData.a) * r * 1.35, Math.sin(m.userData.a) * r * 1.35, 0);
      m.rotation.z = m.userData.a;
      m.scale.set(0.7 + 0.5 * o.open, 0.55 + 0.25 * o.open, 0.4);
    }
    o.middle.visible = o.open > 0.3;
    const big = 1 + 0.35 * (o.stare > 0 ? 1 - o.stare / T.eyeStares : 0);
    o.white.visible = o.pupil.visible = o.wide > 0.06;
    o.white.scale.set(0.3 * big, Math.max(0.02, 0.24 * big * o.wide), 0.2);
    o.white.material.color.copy(calm).lerp(angry, o.stare > 0 ? 1 - o.stare / T.eyeStares : 0);
    const side = Math.max(-1, Math.min(1, (p1.x - o.x) / 5));
    o.look += (side - o.look) * ease;
    o.pupil.scale.set(0.1, Math.max(0.02, 0.17 * o.wide), 0.06);
    o.pupil.position.x = o.look * 0.14;
  }
  return {
    flowers,
    tick(dt, active) {
      gap -= dt;
      for (const o of flowers) {
        o.shut -= dt;
        o.rest -= dt;
        o.bloom = ctx.bright(o.x, o.y) ? Math.max(o.bloom, 0.25) : o.bloom - dt;
        const eye = active && f.ko <= 0 && o.shut <= 0 && o.bloom <= 0 && o.asleep <= 0;
        if (!eye || (o.stare > 0 && !sees(o))) o.stare = 0;
        else if (o.stare > 0) {
          if (o.stare > T.eyeLocks) o.aim = { x: p1.x, y: p1.y }; // then the place is set: whoever moves on is safe
          if ((o.stare -= dt) <= 0) {
            o.stare = 0;
            o.rest = T.eyeRests;
            seed(o);
          }
        } else if (gap <= 0 && o.rest <= 0 && sees(o)) {
          o.stare = T.eyeStares;
          o.aim = { x: p1.x, y: p1.y };
          gap = T.eyeGap;
          ctx.onEvent("stare", { team: f.team, x: o.x, y: o.y });
        }
        draw(o, dt);
      }
    },
    // The flowers close one by one, and each opens again as an eye.
    wakeUp(dt) {
      wakeT += dt;
      for (const o of flowers) if (o.asleep > 0) {
        o.asleep = 1.1 + o.i * 0.13 - wakeT;
        o.bloom = o.asleep > 0.5 ? 1 : 0;
      }
    },
    // The flash of a shot at (x, y) opens the flowers around it.
    flash(x, y) {
      for (const o of flowers) if (Math.abs(o.x - x) < T.flashOpens && Math.abs(o.y - y) < 3) o.bloom = Math.max(o.bloom, T.bloomFor);
    },
    // A shot of the player through a flower shuts it.
    onBullet(b, x0) {
      if (b.owner !== p1) return;
      for (const o of flowers) {
        if (b.y < o.y || b.y > o.y + 2 || Math.max(b.x, x0) < o.x - 0.35 || Math.min(b.x, x0) > o.x + 0.35) continue;
        if (o.shut <= 0) ctx.onEvent("shut", { team: 0, x: o.x, y: o.y });
        Object.assign(o, { shut: T.eyeShut, stare: 0 });
      }
    },
    reset(index) {
      gap = T.eyeGap;
      wakeT = 0;
      for (const o of flowers) Object.assign(o, { shut: 0, bloom: 0, stare: 0, rest: 1, asleep: index === 0 ? 1 : 0, open: index === 0 ? 1 : 0, wide: 0 });
    },
  };
}
