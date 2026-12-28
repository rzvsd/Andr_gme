// What a round is about in Hush's memories (levels 101-110, story/memories.js). The same shape as matchGoals.js, so
// towerWorld.js plays both alike.
//
//   build  Dark lamps stand all over the map. Who touches one lights it in their colour. BUILD.wins of them win the round.
//   last   The lamps of the map go out one by one. Whoever is still up after LAST.seconds has won; one life.
//   climb  The dark comes up from below. Reach the way out at the top before it does; one life.
//   six    Six lamps, one for each family. The hero lights them, the rivals blow them out. All six at once win the
//          round; SIX.falls knockouts lose it.
//
// In build and six nobody stays down.

import { PRIORITY } from "./lightPool.js";
import { BACK_SECONDS } from "./matchGoals.js";
import { LENS_COLORS, STORY_COLORS } from "../theme/storyTokens.js";

export const BUILD = Object.freeze({ lamps: 7, wins: 4, reach: 1.1 });
export const LAST = Object.freeze({ seconds: 30, dark: 24 }); // dark: when the last lamp goes out
export const CLIMB = Object.freeze({ wait: 3, seconds: 40, reach: 1.6, below: 7 }); // the dark starts so far under the floor, and is at the top after so long
export const SIX = Object.freeze({ lamps: 6, falls: 3, reach: 1.1, blow: 2.2, tired: 60 }); // blow: seconds a rival stands at a lamp to blow it out; tired: after so long he stops
export const MEMORY_GOALS = Object.freeze(["build", "last", "climb", "six"]);
const LONG_WAY = 2.5;
const NOTICE = 0.6;
const OFF = "#3a3550";

export function createMemoryGoal(id, ctx, { random }) {
  const { THREE, scene, map, fighters, p1, lights } = ctx;
  const got = [0, 0];
  let winner = -1, played = 0, mark = null, lamps = [], holder = -1;
  const far = (f, p) => Math.abs(f.x - p.x) + Math.abs(f.y - p.y) * LONG_WAY;
  const places = [...map.pickups, ...map.more].map(({ x, y }) => ({ x, y }));
  const group = new THREE.Group();
  scene.add(group);
  const glow = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
  const wins = id === "build" ? BUILD.wins : id === "six" ? SIX.lamps : 1;
  const stands = (f, p, reach) => f.ko <= 0 && !f.locker && !f.door && Math.abs(f.x - p.x) < reach && Math.abs(f.y - p.y) < 1.7;

  // ---------- the lamps of build and six ----------
  const many = id === "build" ? BUILD.lamps : id === "six" ? SIX.lamps : 0;
  const bulbGeo = new THREE.SphereGeometry(0.34, 16, 12), postGeo = new THREE.BoxGeometry(0.1, 1.2, 0.1), haloGeo = new THREE.CircleGeometry(1.1, 28);
  const posts = Array.from({ length: many }, () => {
    const g = new THREE.Group();
    const post = new THREE.Mesh(postGeo, glow("#8d86ad", 1)), bulb = new THREE.Mesh(bulbGeo, glow(OFF, 1)), halo = new THREE.Mesh(haloGeo, glow("#ffffff", 0));
    post.position.y = 0.6;
    bulb.position.y = halo.position.y = 1.45;
    halo.position.z = -0.1;
    g.add(halo, post, bulb);
    g.position.z = -0.35;
    group.add(g);
    return { g, bulb, halo };
  });
  // Places as far from each other as the map allows, a few by chance, so two rounds are not the same.
  function spread(count) {
    const left = [...places], out = [left.splice(Math.floor(random() * left.length), 1)[0]];
    while (out.length < count && left.length) {
      const rate = (p) => Math.min(...out.map((o) => far(p, o))) + random() * 3;
      const i = left.reduce((best, p, k) => (rate(p) > rate(left[best]) ? k : best), 0);
      out.push(left.splice(i, 1)[0]);
    }
    return out;
  }
  const colorOf = (l, i) => (l.team < 0 ? OFF : id === "six" ? LENS_COLORS[i] : ctx.teamColors[l.team]);
  function paint(l, i) {
    const { bulb, halo } = posts[i];
    bulb.material.color.set(colorOf(l, i));
    halo.material.color.set(id === "six" ? LENS_COLORS[i] : colorOf(l, i));
    halo.material.opacity = l.team < 0 ? (id === "six" ? 0.1 : 0.04) : 0.3;
    l.light?.release();
    l.light = l.team < 0 ? null : lights.claim({ x: l.x, y: l.y + 1.5, z: 1.6, color: colorOf(l, i), intensity: 22, range: 6.5, decay: 1.3, priority: PRIORITY.lamp });
  }
  const nextFor = (f) => {
    const wanted = lamps.filter((l) => (id === "six" && f !== p1 ? l.team === 0 : l.team < 0));
    return wanted.length ? wanted.reduce((a, b) => (far(f, b) < far(f, a) ? b : a)) : null;
  };
  function tickLamps(dt) {
    for (const [i, l] of lamps.entries()) {
      if (l.team < 0) {
        const taker = fighters.filter((f) => (id === "build" || f === p1) && stands(f, l, BUILD.reach)).sort((a, b) => Math.abs(a.x - l.x) - Math.abs(b.x - l.x))[0];
        if (!taker) continue;
        l.team = taker.team;
        l.blow = 0;
        got[taker.team] += 1;
        paint(l, i);
        ctx.fx.pick(l.x, l.y + 1.4, colorOf(l, i));
        ctx.onEvent("goal", { what: "lit", team: taker.team, x: l.x, y: l.y });
        if (winner < 0 && got[taker.team] >= wins) winner = taker.team;
      } else if (id === "six" && played < SIX.tired) {
        const by = fighters.find((f) => f !== p1 && stands(f, l, SIX.reach));
        l.blow = by ? l.blow + dt : 0;
        if (l.blow < SIX.blow) continue;
        l.team = -1;
        got[0] -= 1;
        paint(l, i);
        ctx.onEvent("goal", { what: "blown", team: 1, x: l.x, y: l.y });
      }
    }
    mark = nextFor(p1);
  }

  // ---------- last: the lamps of the map ----------
  let burning = [];
  function tickLast() {
    if (!burning.length && played <= 0.1 && ctx.lamps) {
      const all = ctx.lamps.items.filter((l) => !l.gone);
      burning = [...all].sort(() => random() - 0.5);
      burning.forEach((l, i) => {
        ctx.lamps.wake(l);
        l.t = 3 + ((LAST.dark - 3) * i) / Math.max(1, burning.length - 1);
      });
    }
    got[0] = Math.min(LAST.seconds, played);
    if (played >= LAST.seconds) winner = 0;
  }

  // ---------- climb: the dark from below ----------
  const low = Math.min(...map.floors.map((s) => s.y)), top = Math.max(...places.map((p) => p.y));
  let dark = low - CLIMB.below, sea = null, edge = null, door = null;
  if (id === "climb") {
    const w = map.half * 2 + 60;
    sea = new THREE.Mesh(new THREE.PlaneGeometry(w, 80), glow("#05030d", 0.96));
    edge = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.16), glow(STORY_COLORS.hush, 0.9));
    sea.position.z = 2.2;
    edge.position.z = 2.25;
    door = new THREE.Group();
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5), glow("#ffe9a8", 0.35)), foot = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.16), glow("#ffe9a8", 1));
    beam.position.y = 2.5;
    foot.position.y = 0.08;
    door.add(beam, foot);
    door.position.z = 0.7;
    group.add(sea, edge, door);
  }
  function tickClimb(dt) {
    if (played > CLIMB.wait) dark += ((top - low + CLIMB.below) / CLIMB.seconds) * dt;
    showClimb();
    got[0] = Math.max(0, Math.min(1, (p1.y - low) / Math.max(1, top - low)));
    if (stands(p1, mark, CLIMB.reach)) winner = 0;
    else if (p1.y + 1 < dark) winner = 1;
  }
  function showClimb() {
    sea.position.set(0, dark - 40, 2.2);
    edge.position.set(0, dark, 2.25);
    door.position.set(mark.x, mark.y, 0.7);
  }

  function clear() {
    for (const l of lamps) l.light?.release();
    lamps = [];
    burning = [];
    mark = null;
    group.visible = false;
  }
  return {
    id, got, size: many,
    mark: () => mark,
    winner: () => winner,
    hud: () => ({ id, got, wins: id === "last" ? LAST.seconds : wins, holder, left: 0, size: many, mark, falls: SIX.falls, lamps: lamps.map((l) => l.team), late: id === "climb" ? Math.max(0, Math.min(1, (dark - low) / Math.max(1, top - low))) : 0 }),
    lightsAt: (x, y) => lamps.some((l) => l.team >= 0 && Math.abs(x - l.x) < 3 && Math.abs(y - l.y) < 2) || (id === "climb" && Boolean(mark) && Math.abs(x - mark.x) < 2 && Math.abs(y - mark.y) < 2),
    errand(f) {
      if (winner >= 0 || played < NOTICE) return null;
      if (id === "build" || id === "six") return id === "six" && f !== p1 && played >= SIX.tired ? null : nextFor(f);
      return id === "climb" && f === p1 ? mark : null;
    },
    rushes(f) {
      const to = this.errand(f);
      return Boolean(to) && Math.abs(f.y - to.y) < 2 && Math.abs(f.x - to.x) < 7;
    },
    fell(f) {
      if (id === "last" || id === "climb") return f === p1 ? "end" : "back";
      if (id === "six" && f === p1) {
        got[1] += 1;
        if (got[1] >= SIX.falls) winner = 1;
      }
      return winner >= 0 ? "end" : "back";
    },
    back: BACK_SECONDS,
    tick(dt, active) {
      if (!active || winner >= 0) return;
      if (id === "last") tickLast();
      played += dt;
      if (many) tickLamps(dt);
      else if (id === "climb") tickClimb(dt);
    },
    reset() {
      clear();
      got[0] = got[1] = 0;
      winner = -1;
      played = 0;
      group.visible = true;
      if (many) {
        lamps = spread(many).map(({ x, y }) => ({ x, y, team: -1, blow: 0, light: null }));
        lamps.forEach((l, i) => {
          posts[i].g.position.x = l.x;
          posts[i].g.position.y = l.y;
          paint(l, i);
        });
        mark = nextFor(p1);
      }
      if (id === "climb") {
        dark = low - CLIMB.below;
        const ups = places.filter((p) => p.y > top - 0.5);
        mark = ups.reduce((a, b) => (Math.abs(b.x - p1.x) > Math.abs(a.x - p1.x) ? b : a)); // the far side of the top floor
        showClimb();
      }
    },
    hide: clear,
  };
}
