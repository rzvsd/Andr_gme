// What a round is about, when it is more than a duel (T-470, eleventh owner: "every level is the same duel"). A level
// names its goal (config/levels.js `goal`); a level without one is the duel: a knockout wins the round.
//
//   stars  A star shines somewhere in the dark. Who has STARS.wins of them wins the round. A knockout gives one too.
//   light  One spot of light. LIGHT.wins seconds alone in it win the round; it moves on. A knockout gives LIGHT.knock.
//   rush   More robots than two, two at a time: as soon as one falls, the next one drops in. The hero has one life.
//
// In stars and light nobody stays down: who is knocked out comes back at a start point. towerWorld.js owns the fighters
// and asks this module: tick, fell (a knockout), errand (where a robot wants to go), lightsAt (who stands in the light).

import { PRIORITY } from "./lightPool.js";

export const STARS = { wins: 3, next: 0.9, stays: 15, reach: 1.15 };
export const LIGHT = { wins: 8, knock: 2, stays: 10, half: 2.6, late: 60 }; // late: after so long in a round it moves no more
export const BACK_SECONDS = 1.6; // from a knockout to the way back in, stars and light
const RUSH_BACK = 0.9;
const GRAB = 9; // units to a star or the light at which a robot runs for it and does not stop to shoot
const GOLD = "#ffd23f";
const AWAY = 5; // units a new star or light is away from everybody, when the map has room
const LONG_WAY = 2.5; // a unit up counts as this many along a floor

// The seconds that a robot needs to see that a new star or light is there: a TRAINEE is slow, a LEGEND quick.
const NOTICE = { least: 0, more: 1.5 };
const HERO_NOTICE = 1; // the automatic player of the checks: a child needs a second to see where the star is
const noticeOf = (f, p1) => (f === p1 ? HERO_NOTICE : NOTICE.least + NOTICE.more * f.skill.reaction);

export function createMatchGoal(id, ctx, { size = 4, random, wet = () => false, twist = null }) {
  const { THREE, scene, map, fighters, p1, lights } = ctx;
  const bots = fighters.slice(1);
  const got = [0, 0]; // stars, or seconds in the light, of the two sides
  let mark = null; // { x, y, age }: the star or the light that is there now
  let gap = 0; // seconds until the next one
  let played = 0; // seconds of this round
  let winner = -1;
  let holder = -1; // who is in the light: 0, 1, or -1 (nobody, or both)
  let coming = 0, beaten = 0; // rush: robots that still wait outside, robots that are down
  let light = null;

  // Every place of the map where a weapon can lie: all of them can be reached.
  const places = [...map.pickups, ...map.more].map(({ x, y }) => ({ x, y }));

  const group = new THREE.Group();
  const glow = (color, opacity, extra = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, ...extra });
  const STAR_Y = twist === "smile" ? 2.3 : 1.5; // his smile floats over what lies there
  let star = null, disc = null, beam = null;
  if (id !== "rush") {
    const width = id === "light" ? LIGHT.half : 0.55;
    // A beam from above, wide at the foot: it is seen from the next floor too.
    const shape = new THREE.Shape([[-width, 0], [width, 0], [width * 0.45, 7], [-width * 0.45, 7]].map(([x, y]) => new THREE.Vector2(x, y)));
    beam = new THREE.Mesh(new THREE.ShapeGeometry(shape), glow(GOLD, 0.13, { blending: THREE.AdditiveBlending }));
    beam.position.z = 0.9;
    group.add(beam);
    disc = new THREE.Mesh(new THREE.PlaneGeometry(width * 2, 0.14), glow(GOLD, 0.95));
    disc.position.set(0, 0.07, 0.95);
    group.add(disc);
    if (id === "stars" && twist === "smile") star = smile(); // level 107: his smile goes ahead
    else if (id === "stars") {
      const points = Array.from({ length: 10 }, (_, i) => {
        const r = i % 2 ? 0.34 : 0.78, a = Math.PI / 2 + (i * Math.PI) / 5;
        return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);
      });
      star = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(points), { depth: 0.2, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }), new THREE.MeshToonMaterial({ color: GOLD, emissive: GOLD, emissiveIntensity: 0.75 }));
    }
    if (star) {
      star.position.set(0, STAR_Y, twist === "smile" ? 1.4 : 0.8);
      group.add(star);
    }
    scene.add(group);
  }

  // Two eyes and a wide grin without a body.
  function smile() {
    const g = new THREE.Group();
    const grin = new THREE.Shape();
    grin.moveTo(-0.75, 0.05);
    grin.quadraticCurveTo(0, -0.35, 0.75, 0.05);
    grin.quadraticCurveTo(0, -1.15, -0.75, 0.05);
    const bright = new THREE.MeshBasicMaterial({ color: "#fff1d6" }), eye = new THREE.CircleGeometry(0.2, 18);
    g.add(new THREE.Mesh(new THREE.ShapeGeometry(grin, 16), bright));
    for (const s of [-1, 1]) {
      const m = new THREE.Mesh(eye, bright);
      m.position.set(s * 0.32, 0.42, 0);
      g.add(m);
    }
    return g;
  }

  const wayTo = (f, p) => Math.abs(f.x - p.x) + Math.abs(f.y - p.y) * LONG_WAY;
  // The next place: away from everybody and about as far for both sides, never where it was, never under lava.
  function place(old) {
    const rate = (p) => {
      const [mine, theirs] = [wayTo(p1, p), Math.min(...bots.map((b) => wayTo(b, p)))];
      return Math.abs(mine - theirs) + (Math.min(mine, theirs) < AWAY ? 30 : 0) + random() * 14;
    };
    const free = places.filter((p) => !wet(p.y) && !(old && Math.abs(p.x - old.x) < 3 && Math.abs(p.y - old.y) < 1));
    const list = free.length ? free : places;
    const best = list.map((p) => ({ p, r: rate(p) })).reduce((a, b) => (b.r < a.r ? b : a)).p;
    mark = { ...best, age: 0 };
    group.position.set(best.x, best.y, 0);
    group.visible = true;
    light?.release();
    light = null;
  }
  function clear() {
    mark = null;
    group.visible = false;
    light?.release();
    light = null;
  }
  const standsIn = (f, reach) => mark && f.ko <= 0 && !f.locker && !f.door && Math.abs(f.x - mark.x) < reach && Math.abs(f.y - mark.y) < (map.swim ? 2.2 : 1.7);
  function add(team, n) {
    got[team] += n;
    if (winner < 0 && got[team] >= (id === "stars" ? STARS.wins : LIGHT.wins)) winner = team;
  }

  return {
    id, got, size,
    mark: () => mark,
    winner: () => winner,
    // For the HUD: what each side has, who is in the light, how many robots are left.
    hud: () => ({ id, twist, got, wins: id === "stars" ? STARS.wins : LIGHT.wins, holder, left: size - beaten, size, mark }),
    // Who stands at the star or in the light is seen.
    lightsAt: (x, y) => Boolean(mark) && Math.abs(x - mark.x) < (id === "light" ? LIGHT.half + 0.4 : 2) && Math.abs(y - mark.y) < 2,
    // Where a fighter goes for it: null when there is nothing, when it has not seen it yet, or when it is there.
    errand(f) {
      if (!mark || winner >= 0 || mark.age < noticeOf(f, p1)) return null;
      if (id === "light" && standsIn(f, LIGHT.half * 0.7)) return null;
      return mark;
    },
    // So near that it runs for it and does not stop to glow and shoot.
    rushes: (f) => Boolean(mark) && Math.abs(f.y - mark.y) < 2 && Math.abs(f.x - mark.x) < GRAB && (id === "stars" || !standsIn(f, LIGHT.half)),
    // A fighter is knocked out. "back": it returns after `back` seconds. "out": it stays down, others fight on. "end":
    // that decides the round.
    fell(f) {
      if (id === "rush") {
        if (f === p1) return "end";
        beaten += 1;
        if (beaten >= size) return "end";
        if (coming <= 0) return "out";
        coming -= 1;
        return "back";
      }
      add(f === p1 ? 1 : 0, id === "stars" ? 1 : LIGHT.knock);
      return winner >= 0 ? "end" : "back";
    },
    back: id === "rush" ? RUSH_BACK : BACK_SECONDS,
    tick(dt, active) {
      if (id === "rush") return;
      if (mark) {
        mark.age += active ? dt : 0;
        if (star) {
          star.rotation.y = Math.sin(mark.age * 2.2) * 0.6;
          star.position.y = STAR_Y + Math.sin(mark.age * 3) * 0.12;
        }
        if (!light?.alive) light = lights.claim({ x: mark.x, y: mark.y + 2, z: 1.8, color: "#ffe9a8", intensity: id === "light" ? 46 : 30, range: id === "light" ? 9 : 7, decay: 1.2, priority: PRIORITY.surprise });
      }
      if (!active || winner >= 0) return;
      played += dt;
      if (!mark) {
        if ((gap -= dt) <= 0) place(null);
        return;
      }
      if (wet(mark.y)) return place(mark); // lava comes: it moves on
      if (id === "stars") {
        // Both at once: who is nearer has it.
        const taker = fighters.filter((f) => standsIn(f, STARS.reach)).sort((a, b) => Math.abs(a.x - mark.x) - Math.abs(b.x - mark.x))[0];
        if (taker) {
          const at = { x: mark.x, y: mark.y };
          ctx.fx.pick(at.x, at.y + 1.4, GOLD);
          clear();
          gap = STARS.next;
          add(taker.team, 1);
          ctx.onEvent("goal", { what: "star", team: taker.team, ...at });
        } else if (mark.age > STARS.stays) place(mark);
        return;
      }
      const inside = new Set(fighters.filter((f) => standsIn(f, LIGHT.half)).map((f) => f.team));
      const was = holder;
      holder = inside.size === 1 ? [...inside][0] : -1;
      if (holder >= 0) add(holder, dt);
      if (holder !== was && holder >= 0) ctx.onEvent("goal", { what: "light", team: holder, x: mark.x, y: mark.y });
      const color = holder === 0 ? ctx.teamColors[0] : holder === 1 ? ctx.teamColors[1] : GOLD;
      if (color !== disc.userData.color) {
        disc.userData.color = color;
        disc.material.color.set(color);
        beam.material.color.set(color);
      }
      // Two who run after a light that always moves far away made a round without an end: the last one stays.
      if (twist !== "still" && mark.age > LIGHT.stays && played < LIGHT.late) {
        place(mark);
        ctx.onEvent("goal", { what: "moved", team: -1, x: mark.x, y: mark.y });
      }
    },
    reset() {
      got[0] = got[1] = 0;
      winner = holder = -1;
      played = 0;
      beaten = 0;
      coming = size - bots.length;
      gap = 0;
      clear();
      if (id !== "rush") place(null);
    },
    // The replay and the end of a round show no star.
    hide: clear,
  };
}
