// The tricks of the bosses from chapter 5 on that need more than a rule for a hit (towerWorld.js TRICKS has the numbers).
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

// ---------- Eclipse: the lie ----------
// His face lies: every few seconds it glows as if he aimed, and no shot comes. Before a real shot it stays dark, and the
// crown tips and shines instead (f.tip: hero/dots/lightsout/eclking.js), with a chime. ctx: the world's.
export function createLie(ctx, f, T) {
  let t, seenGlim;
  return {
    tick(dt, active) {
      const real = active && f.ko <= 0 && Boolean(f.bot.aiming || f.bot.burst);
      f.tip = Math.max(0, Math.min(1, (f.tip ?? 0) + dt * (real ? 1 / T.crownTips : -3)));
      if (!active || f.ko > 0 || real) return;
      if ((t -= dt) > 0) return;
      t = T.lieEvery;
      f.haunt?.glow(T.lieFor);
      ctx.onEvent("glow", { team: f.team });
    },
    // He smiles at the player. Then he sees who floats beside them, and his smile is gone: he steps back.
    wakeUp(dt) {
      if (seenGlim > 2) return;
      if (seenGlim === 0) f.haunt?.hit();
      const before = seenGlim;
      seenGlim += dt;
      if (before < 1 && seenGlim >= 1) {
        f.haunt?.clear();
        ctx.onEvent("glow", { team: f.team });
      }
      if (seenGlim >= 1 && seenGlim < 1.4) f.x = Math.max(-ctx.map.half + 1, Math.min(ctx.map.half - 1, f.x - f.facing * dt * 1.8));
    },
    reset(index) {
      t = T.lieEvery * 0.6;
      f.tip = 0;
      seenGlim = index === 0 ? 0 : Infinity;
    },
  };
}

// ---------- The Hollow King: six plates ----------
// One of his six plates glows, on his left or on his right, and changes sides every few seconds. A shot from the other side
// only rings on the armour (shields()). Each sixth of his hearts is a plate: it flies off, he gets faster, and more of the
// nothing inside shows (hero/dots/lightsout/hollow.js). colours: of the plates, in the order they go.
export function createPlates(ctx, f, T, colours) {
  const { THREE, scene } = ctx;
  const geo = new THREE.SphereGeometry(1, 18, 12);
  const colourOf = colours.map((c) => ctx.glow(c));
  const plate = new THREE.Mesh(geo, colourOf[0]);
  plate.visible = false;
  scene.add(plate);
  let side = 1, t = 0, swing = 1, pulse = 0;
  const left = () => (f.ko > 0 ? 0 : Math.max(1, Math.ceil((f.hp / f.maxHp) * 6)));
  function draw(dt) {
    pulse += dt;
    swing += (side - swing) * Math.min(1, dt * 10); // it slides round him to the other side
    const beat = 1 + 0.08 * Math.sin(pulse * 7);
    plate.visible = f.ko <= 0 && !f.locker && !f.door && f.join >= 1;
    plate.material = colourOf[Math.min(5, 6 - left())];
    plate.position.set(f.x + swing * 0.98, f.y + 1.25, 0.6);
    plate.scale.set(0.13 * beat, 0.62 * beat, 0.34 * beat);
  }
  return {
    tick(dt, active) {
      const now = left();
      if (now < f.left) {
        ctx.fx.pick(f.x + side * 0.8, f.y + 1.2, colours[Math.min(5, 6 - f.left)]);
        ctx.onEvent("plate", { team: f.team, x: f.x, y: f.y });
        t = Math.min(t, 0.5); // a hit that takes a plate makes him turn the next one away soon
      }
      f.left = now;
      f.speed = 1 + (6 - now) * T.plateHurry;
      if (active && f.ko <= 0 && (t -= dt) <= 0) {
        side = -side;
        t = T.plateSwap;
        ctx.onEvent("swap", { team: f.team, x: f.x, y: f.y });
      }
      draw(dt);
    },
    // A shot that flies toward `dir` meets the side he turns to where it came from: only the plate that glows gives way.
    shields: (dir) => dir !== 0 && dir !== -side,
    // The pieces fly together out of the dark from six sides, and only then the lights of his eyes go on.
    wakeUp(dt) {
      if (f.join >= 1) return;
      const before = f.join;
      f.join = Math.min(1, f.join + dt / T.platesJoin);
      for (let i = 1; i <= 6; i += 1) if (before < i / 6 - 0.01 && f.join >= i / 6 - 0.01) ctx.onEvent("clang", { team: f.team, x: f.x, y: f.y });
      if (f.join >= 1) f.haunt?.still();
    },
    reset(index) {
      side = swing = index % 2 ? -1 : 1;
      t = T.plateSwap;
      f.left = 6;
      f.speed = 1;
      f.join = index === 0 ? 0 : 1;
      draw(0);
    },
    hide() { plate.visible = false; },
  };
}

// ---------- The Keeper: the ring of light ----------
// He keeps a ring of light round him, and two lamps of his feed it: each has a thread of light to him. A shot through a
// lamp puts it out (or it burns down by itself after ringBurns). When the last one is out the ring is gone for ringRests
// seconds, and only then a shot reaches him. He never fires while Glim is in the line of the shot: Glim floats on the
// player's floor, and behind him one is safe. The game says that he does it, and never why.
export function createRing(ctx, f, T) {
  const { THREE, scene, p1 } = ctx;
  const gold = ctx.glow("#ffd98a", 0.55), thread = ctx.glow("#ffe6b0", 0.4), spark = ctx.glow("#ffce4a"), dark = ctx.glow("#3a2208");
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.07, 8, 40), gold);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(1.68, 0.03, 6, 40), thread);
  ring.add(halo);
  const bar = new THREE.BoxGeometry(1, 0.05, 0.02);
  const threads = Array.from({ length: T.ringLamps }, () => new THREE.Mesh(bar, thread));
  const glim = new THREE.Group();
  const ball = new THREE.SphereGeometry(1, 14, 10);
  const body = new THREE.Mesh(ball, spark);
  body.scale.setScalar(0.26);
  glim.add(body, ...[-1, 1].map((s) => {
    const eye = new THREE.Mesh(ball, dark);
    eye.scale.set(0.035, 0.055, 0.03);
    eye.position.set(s * 0.09, 0.03, 0.25);
    return eye;
  }));
  scene.add(ring, glim, ...threads);
  ring.visible = glim.visible = false;
  for (const m of threads) m.visible = false;
  let his = [], t = 0, clock = 0, goal = 0, moveT = 0, woken = Infinity, told = false;

  const up = () => his.length > 0;
  function feed() { // the lamps nearest to the player, so that they can be reached
    const all = ctx.lamps.items.filter((l) => l.state !== "burn");
    all.sort((a, b) => Math.abs(a.y - p1.y) * 1.6 + Math.abs(a.x - p1.x) - Math.abs(b.y - p1.y) * 1.6 - Math.abs(b.x - p1.x));
    his = all.slice(0, T.ringLamps);
    for (const l of his) {
      if (l.state === "rest") l.state = "sleep";
      ctx.lamps.wake(l);
      l.t = T.ringBurns;
    }
    if (his.length) ctx.onEvent("feed", { team: f.team, x: f.x, y: f.y });
  }
  function out(l) {
    his = his.filter((o) => o !== l);
    ctx.onEvent("snuff", { team: 0, x: l.x, y: l.y });
    if (his.length) return;
    t = T.ringRests;
    f.haunt?.hit();
    ctx.onEvent("ringoff", { team: f.team, x: f.x, y: f.y });
  }
  function draw(dt) {
    clock += dt;
    const here = f.ko <= 0 && !f.locker && !f.door;
    ring.visible = up() && here;
    ring.position.set(f.x, f.y + 1.05, 0.5);
    ring.rotation.z += dt * 0.8;
    ring.scale.setScalar(1 + 0.03 * Math.sin(clock * 5));
    threads.forEach((m, i) => {
      const l = his[i];
      m.visible = Boolean(l) && here;
      if (!l) return;
      const lx = l.x, ly = l.y + 2.6, dx = f.x - lx, dy = f.y + 1.05 - ly;
      m.position.set(lx + dx / 2, ly + dy / 2, -0.4);
      m.scale.x = Math.hypot(dx, dy);
      m.rotation.z = Math.atan2(dy, dx);
    });
  }
  function float(dt, active) {
    glim.visible = p1.ko <= 0;
    const g = glim.position;
    if ((moveT -= dt) <= 0 && active) { // he rests beside the player's way, on the side of the Keeper
      moveT = T.glimRests;
      goal = Math.max(-ctx.map.half + 1.5, Math.min(ctx.map.half - 1.5, p1.x + Math.sign(f.x - p1.x || 1) * T.glimAhead));
    }
    g.x += (goal - g.x) * Math.min(1, dt * 1.4);
    g.y += (p1.y + 1.25 + 0.12 * Math.sin(clock * 2.3) - g.y) * Math.min(1, dt * 3);
    g.z = 0.9;
  }
  return {
    // Glim is between him and the player, on the line of a level shot.
    spares: () => Math.abs(p1.y - f.y) < 1.4 && Math.abs(glim.position.y - f.y - 1.2) < 1.2 && (glim.position.x - f.x) * (glim.position.x - p1.x) < 0,
    shields: up,
    get lamps() { return his; },
    glim: glim.position,
    tick(dt, active) {
      for (const l of [...his]) if (l.state !== "burn") out(l);
      if (active && f.ko <= 0 && !up() && (t -= dt) <= 0) feed();
      draw(dt);
      float(dt, active);
      if (active && !told && this.spares() && f.bot.lostShot) {
        told = true;
        ctx.onEvent("spared", { team: f.team, x: f.x, y: f.y });
      }
    },
    onBullet(b, x0, y0, hits) { // a shot of the player through one of his lamps
      if (b.owner !== p1) return;
      for (const l of [...his]) if (hits(l, x0, y0, b.x, b.y)) {
        ctx.lamps.snuff(l);
        out(l);
      }
    },
    // He comes with a lantern: the lamps light one after the other on his way, and go out behind him.
    wakeUp(dt) {
      const { items } = ctx.lamps;
      if (woken >= items.length || (t -= dt) > 0) return;
      t = 0.28;
      if (woken > 0) ctx.lamps.snuff(items[woken - 1]);
      ctx.lamps.wake(items[woken]);
      woken += 1;
      if (woken >= items.length) f.haunt?.still();
    },
    reset(index) {
      his = [];
      t = index === 0 ? 0.3 : T.ringFirst;
      woken = index === 0 ? 0 : Infinity;
      told = false;
      moveT = 0;
      goal = p1.x + 2;
      glim.position.set(p1.x + 2, p1.y + 1.25, 0.9);
      f.bot.lostShot = false;
      draw(0);
    },
    hide() { ring.visible = glim.visible = false; for (const m of threads) m.visible = false; },
  };
}

// ---------- Hush: one match in three parts ----------
// The part is the number of rounds the player has won, so a lost round starts the same part again and nothing won is lost.
//   0 THE REFLECTION  he wears the player's own hero, blaster and speed, and does what the player did half a second ago
//   1 THE FORGOTTEN   he shows himself, and plays the bosses he watched: a new trick every hushPlays seconds
//   2 LIGHTS OUT      no lamp, no eyes, no smile. Only a golden spark in his chest, now and then. It is Glim, who helps
//                     to aim: after each hit it is a floor higher, and the last hit is quiet.
export const HUSH_PARTS = Object.freeze(["mirror", "bosses", "dark"]);
export const HUSH_PLAYS = Object.freeze(["swallow", "stone", "glitch", "echo"]);
export function createHush(ctx, f, T) {
  const { THREE, scene, p1 } = ctx;
  const glitch = createGlitch(ctx, f, { ...T, crashEvery: 3, crashCurveFor: 2.4 });
  const gold = ctx.glow("#ffce4a");
  const spark = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), gold);
  spark.visible = false;
  scene.add(spark);
  let part = 0, turn = 0, t = 0, clock = 0, hits = 0, full = f.maxHp, hold = 0;
  const floorsUp = () => ctx.map.floors.filter((s) => s.y > f.y + 1).sort((a, b) => a.y - b.y || Math.abs((a.x0 + a.x1) / 2 - f.x) - Math.abs((b.x0 + b.x1) / 2 - f.x));
  return {
    get part() { return part; },
    // Which trick of the older rivals he plays now (towerWorld.js asks with plays()).
    get now() { return part === 0 ? "echo" : part === 1 && t > T.hushBreath ? HUSH_PLAYS[turn % HUSH_PLAYS.length] : null; },
    tick(dt, active) {
      clock += dt;
      hold = Math.max(0, hold - dt);
      if (part === 1) {
        if (active && f.ko <= 0 && (t -= dt) <= 0) {
          turn += 1;
          t = T.hushPlays;
          ctx.bend = 0;
          f.maw = null;
          f.haunt?.hit();
          ctx.onEvent("play", { team: f.team, what: HUSH_PLAYS[turn % HUSH_PLAYS.length], x: f.x, y: f.y });
        }
        if (this.now === "glitch") glitch.tick(dt, active);
      }
      const beat = (clock % T.sparkEvery) / T.sparkFor; // it glows, and is gone again
      const aims = Boolean(f.bot.aiming) || f.bot.charge > 0; // his shot is never without a sign
      const shown = part === 2 && f.ko <= 0 && !f.locker && (beat < 1 || hold > 0 || aims);
      spark.visible = shown;
      if (shown) {
        const k = hold > 0 || aims ? 1 : Math.sin(Math.PI * beat);
        spark.scale.setScalar(0.4 + 0.7 * k);
        spark.position.set(f.x, f.y + 1.05, 1.1);
      }
    },
    // A hit in the dark: the spark goes a floor up, and Glim says a little (ui/storyWords.js HUSH_WORDS.aim).
    struck() {
      if (part !== 2) return;
      hits += 1;
      hold = T.sparkHold;
      ctx.onEvent("aim", { team: f.team, step: hits, x: f.x, y: f.y });
      const up = floorsUp()[0];
      if (up) Object.assign(f, { x: Math.max(up.x0 + 1, Math.min(up.x1 - 1, f.x)), y: up.y, vy: 0, vx: 0, climbing: null, onGround: true });
      Object.assign(f.bot, { aiming: false, burst: false, charge: 0 });
    },
    wakeUp(dt) {
      if (part === 2 || t <= 0 || (t -= dt) > 0) return;
      f.haunt?.hit(); // the smile first, then the eyes
      f.haunt?.still();
    },
    reset() {
      part = Math.min(2, p1.score);
      clock = 0;
      hits = 0;
      hold = 0;
      turn = f.score; // after a lost round he starts with another trick
      t = part === 1 ? T.hushPlays : 0.8;
      f.part = part;
      f.maxHp = f.hp = part === 0 ? Math.min(full, p1.maxHp) + T.hushHearts[0] : part === 1 ? full + T.hushHearts[1] : T.darkHits;
      f.speed = part === 0 ? p1.speed : part === 2 ? T.darkSpeed : 1;
      glitch.reset(1);
      ctx.lamps?.sleep(part === 2);
      ctx.bend = 0;
      spark.visible = false;
      ctx.onEvent("part", { part, team: f.team });
    },
    hide() { spark.visible = false; },
  };
}

// Level 106, a thousand years alone: only the first part, and no lamp answers.
export function createAlone(ctx, f) {
  return {
    now: "echo",
    tick() {},
    wakeUp() {},
    reset() {
      f.part = 0;
      f.speed = ctx.p1.speed;
      ctx.lamps?.sleep(true);
    },
    hide() {},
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
