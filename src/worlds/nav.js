// How a robot finds its way on a world map: it walks the ways of ways.js. One brain part for all maps; the plan of who to
// hunt and when to shoot stays in towerWorld.js.

import { BODY_H, RUN } from "../tower/movement.js";
import { airStick, findWays, floorAtOf, shortWay } from "./ways.js";

const LATE = 5; // seconds for one way: longer, and the robot thinks again

export function createNav(map, surfaces, toys, random = Math.random) {
  if (map.swim) return createSwimNav(map);
  const ways = findWays(map);
  const floorAt = floorAtOf(map);
  const wet = (floor, ahead) => Boolean(toys.lava?.floods(floor.y, ahead));

  // Dijkstra over the floors, as nextWay in towerWorld.js. Floors that the lava takes are left out.
  // `goalX`: the walk from the landing to the goal counts too. Without it a robot that a mushroom threw onto a branch came
  // down on the near side, met the mushroom again, and never reached the rival (T-467).
  function route(from, to, x, goalX = null) {
    const best = new Map([[from, { cost: 0, x, first: null }]]);
    const open = new Set([from]);
    while (open.size) {
      let at = null;
      for (const s of open) if (!at || best.get(s).cost < best.get(at).cost) at = s;
      if (to(at)) return best.get(at).first;
      open.delete(at);
      const here = best.get(at);
      for (const w of ways.get(at)) {
        if (wet(w.to, 3) && !to(w.to)) continue;
        const cost = here.cost + Math.abs(shortWay(w.x - here.x, map)) + w.cost + (goalX !== null && to(w.to) ? Math.abs(shortWay(goalX - (w.land ?? w.x), map)) : 0);
        if (cost >= (best.get(w.to)?.cost ?? Infinity)) continue;
        best.set(w.to, { cost, x: w.land ?? w.x, first: here.first ?? w });
        open.add(w.to);
      }
    }
    return null;
  }

  const beltAt = (f) => map.floors.some((s) => s.belt && Math.abs(s.y - f.y) < 0.02 && f.x > s.x0 && f.x < s.x1);
  // Walk to x and stand there: on ice one lets go early.
  function walkTo(f, x, input, slow = 1) {
    const dx = shortWay(x - f.x, map);
    const icy = surfaces.env.grip < 1 && map.floors.some((s) => s.icy && Math.abs(s.y - f.y) < 0.02 && f.x > s.x0 && f.x < s.x1);
    const stop = icy ? (f.vx * f.vx) / (2 * 90 * surfaces.env.grip) : 0;
    if (f.vx * dx > 0 && Math.abs(dx) < stop) input.moveX = Math.abs(dx) < stop * 0.7 ? -Math.sign(dx) : 0;
    else input.moveX = Math.sign(dx) * (Math.abs(dx) < 0.5 && !beltAt(f) ? 0.5 : slow);
    return Math.abs(dx);
  }

  // Over a crate: up, and on in the same direction.
  function overIt(f, input) {
    input.jumpEdge = true;
    f.bot.next = { kind: "hop", land: f.x + Math.sign(input.moveX || f.facing) * 2.8 };
    return input;
  }

  function steer(f, goal, input, dt) {
    const { bot } = f;
    if (f.door) bot.wasIn = true;
    if (f.ride || f.door) return input;
    if (!f.onGround) {
      // In the air it steers to where its jump goes; a fall without a plan goes to the nearest floor below.
      const go = bot.flight;
      if (go && !f.climbing) {
        if (go.via !== undefined && f.vy > JUMP_OVER) go.thrown = true;
        input.moveX = airStick(f, go.via !== undefined && !go.thrown ? go.via : go.land ?? go.x, map);
        return input;
      }
      const below = map.floors.filter((s) => s.y < f.y && !wet(s, 1)).map((s) => ({ s, dx: Math.max(s.x0 + 0.6 - f.x, f.x - s.x1 + 0.6, 0) }))
        .sort((a, b) => a.dx * 2 + (f.y - a.s.y) * 0.4 - (b.dx * 2 + (f.y - b.s.y) * 0.4))[0];
      if (below) input.moveX = airStick(f, Math.max(below.s.x0 + 0.8, Math.min(below.s.x1 - 0.8, f.x)), map);
      return input;
    }
    if (bot.flight && bot.flight.kind !== "lift") {
      bot.flight = null;
      // Now and then it stops where it lands and looks round. Without this, two that hunt each other round one mushroom
      // and down one edge can keep the same distance for ever.
      if (random() < 0.12 && !wet(floorAt(f.x, f.y) ?? { y: f.y }, 4)) bot.hold = 0.4 + random() * 0.9;
    }
    // Out of a door it looks round before it goes on.
    if (bot.wasIn) {
      bot.wasIn = false;
      bot.hold = 0.5 + f.skill.reaction * (0.5 + random());
    }
    if ((bot.hold = (bot.hold ?? 0) - dt) > 0) return input;

    // On a lift: stay until the floor it wants, then walk off.
    if (f.mount && bot.flight?.kind === "lift") {
      const { to, up } = bot.flight;
      const there = up ? f.y >= to.y - 0.02 && f.y < to.y + 1.2 : f.y <= to.y + 0.7 && f.y > to.y - 0.1;
      if (there) walkTo(f, to.x0 > f.x ? to.x0 + 1 : to.x1 < f.x ? to.x1 - 1 : goal.x, input);
      else if (up ? f.y > to.y + 1.2 : f.y < to.y - 0.2) bot.flight = null;
      else if (Math.abs(f.x - bot.flight.x) > 0.4) walkTo(f, bot.flight.x, input, 0.5);
      return input;
    }
    bot.flight = null;
    const from = floorAt(f.x, f.y);
    if (!from) return input;
    const to = floorAt(goal.x, goal.y);
    // Out of the lava first.
    const flee = wet(from, 2.6);
    bot.lateT = (bot.lateT ?? 0) - dt;
    if (bot.from !== from || bot.to !== to || bot.lateT <= 0 || flee !== bot.flee) {
      Object.assign(bot, { from, to, flee, lateT: 1 });
      bot.way = flee ? route(from, (s) => !wet(s, 4), f.x) : from === to || !to || wet(to, 1) ? null : route(from, (s) => s === to, f.x, goal.x);
    }
    const { way } = bot;
    if (!way) {
      if (from !== to && !flee) {
        bot.goal = null;
        return input;
      }
      if (walkTo(f, goal.x, input, bot.slow ? 0.5 : 1) < 0.7) bot.goal = null;
      return f.blocked && !f.eating ? overIt(f, input) : input;
    }
    if (way.kind === "ride") {
      input.moveX = Math.abs(f.x - way.x) < 1 ? way.dir : Math.sign(way.x - f.x);
      return input;
    }
    if (way.kind === "lift") return hop(f, way, input);
    const off = walkTo(f, way.x, input);
    if (f.blocked && !f.eating) return overIt(f, input);
    const slowed = Math.abs(f.vx) < 3 || way.kind === "jump";
    const near = off < (way.kind === "climb" || way.kind === "door" ? 0.5 : 0.35);
    if (way.kind === "drop" || way.kind === "fall") {
      if (off < 0.6) {
        input.moveX = Math.sign(shortWay(way.land - way.x, map)) || Math.sign(way.x - (from.x0 + from.x1) / 2);
        if (way.kind === "fall") input.moveX = Math.sign(way.x - (from.x0 + from.x1) / 2);
        bot.flight = way;
        if (f.onGround) bot.next = way;
      }
      return input;
    }
    if (!near || !slowed) return input;
    if (way.kind === "climb" && Math.abs(f.y - from.y) < 0.1) {
      bot.climbDir = way.climb;
      input.up = way.climb > 0;
      input.down = way.climb < 0;
      input.moveX = 0;
    } else if (way.kind === "door") {
      input.moveX = 0;
      input.up = !f.prevUp;
    } else if (way.kind === "through") {
      input.moveX = 0;
      input.down = !f.prevDown;
      bot.next = way;
    } else if (way.kind === "jump" || way.kind === "pad") {
      input.jumpEdge = true;
      bot.next = { ...way };
    }
    return input;
  }

  // Onto a lift: wait at the edge until a platform is at the feet.
  function hop(f, way, input) {
    const { lift } = way;
    const side = f.x < lift.x ? -1 : 1;
    const edge = lift.x + side * (lift.w / 2 + 0.75);
    const m = toys.lifts.movers.find((k) => k.lift === lift && k.y < f.y + 0.12 && k.y > f.y - (way.up ? 0.25 : 0.7) && (lift.loop || (way.up ? f.y < lift.y0 + 0.5 : f.y > lift.y1 - 0.5)));
    if (f.mount || Math.abs(f.x - lift.x) < lift.w / 2 + 0.2) {
      walkTo(f, lift.x, input);
      f.bot.flight = f.mount ? way : null;
    } else if (m && Math.abs(f.x - edge) < 1.4) {
      input.moveX = -side;
      f.bot.next = way;
    } else if (walkTo(f, edge, input) < 0.3) input.moveX = 0;
    else if (f.blocked && !f.eating) return overIt(f, input); // a crate on the way to the lift (T-469)
    return input;
  }

  return {
    ways, floorAt,
    // Fills the stick for one tick: on toward goal { x, y }.
    steer(f, goal, input, dt) {
      const { bot } = f;
      // The plan of the jump becomes the flight when the feet leave the ground.
      if (!f.onGround && bot.next) [bot.flight, bot.next] = [bot.next, null];
      else if (f.onGround && bot.next && (bot.nextT = (bot.nextT ?? 0) + dt) > 0.3) [bot.next, bot.nextT] = [null, 0];
      return steer(f, goal, input, dt);
    },
  };
}
const JUMP_OVER = 13; // faster up than any jump: a mushroom threw it

// ---------- water ----------
// A grid of one unit; a way is found from the goal outward, so all robots with one goal share it.
function createSwimNav(map) {
  const W = Math.ceil(map.half * 2), H = Math.ceil(map.top);
  const free = new Uint8Array(W * H);
  const cx = (i) => i - map.half + 0.5;
  for (let j = 0; j < H; j += 1) {
    for (let i = 0; i < W; i += 1) {
      const x = cx(i), y = j + 0.02;
      free[j * W + i] = map.solids.some((b) => x + 0.5 > b.x0 && x - 0.5 < b.x1 && y + BODY_H > b.y0 && y < b.y1) || y + BODY_H > map.top ? 0 : 1;
    }
  }
  const cell = (x, y) => {
    const i = Math.max(0, Math.min(W - 1, Math.round(x + map.half - 0.5))), j = Math.max(0, Math.min(H - 1, Math.round(y)));
    if (free[j * W + i]) return j * W + i;
    // The nearest free one.
    for (let r = 1; r < 5; r += 1) {
      for (let dj = -r; dj <= r; dj += 1) {
        for (let di = -r; di <= r; di += 1) {
          const [a, b] = [i + di, j + dj];
          if (a >= 0 && a < W && b >= 0 && b < H && free[b * W + a]) return b * W + a;
        }
      }
    }
    return j * W + i;
  };
  const fields = new Map(); // goal cell -> distances
  function field(goal) {
    if (fields.has(goal)) return fields.get(goal);
    const dist = new Int16Array(W * H).fill(-1);
    const todo = [goal];
    dist[goal] = 0;
    for (let k = 0; k < todo.length; k += 1) {
      const c = todo[k], i = c % W;
      for (const n of [i > 0 ? c - 1 : -1, i < W - 1 ? c + 1 : -1, c - W, c + W]) {
        if (n < 0 || n >= W * H || !free[n] || dist[n] >= 0) continue;
        dist[n] = dist[c] + 1;
        todo.push(n);
      }
    }
    if (fields.size > 24) fields.delete(fields.keys().next().value);
    fields.set(goal, dist);
    return dist;
  }
  return {
    ways: new Map(map.floors.map((f) => [f, []])),
    floorAt: floorAtOf(map),
    // All free water is one piece: the check of the map maker.
    whole() {
      const start = free.indexOf(1);
      const dist = field(start);
      return free.every((ok, i) => !ok || dist[i] >= 0);
    },
    steer(f, goal, input) {
      const dist = field(cell(goal.x, goal.y));
      let c = cell(f.x, f.y);
      if (dist[c] <= 0) {
        const dx = goal.x - f.x, dy = goal.y - f.y;
        if (Math.abs(dx) < 0.7 && Math.abs(dy) < 0.8) f.bot.goal = null;
        input.moveX = Math.abs(dx) > 0.3 ? Math.sign(dx) : 0;
        input.up = dy > 0.4;
        input.down = dy < -0.4;
        return input;
      }
      // Three cells ahead, so it swims round corners in a curve.
      for (let k = 0; k < 2; k += 1) {
        const i = c % W;
        const next = [i > 0 ? c - 1 : -1, i < W - 1 ? c + 1 : -1, c - W, c + W].filter((n) => n >= 0 && n < W * H && dist[n] >= 0 && dist[n] < dist[c]);
        if (!next.length) break;
        // Where two are as good, the one that leads more straight to the goal.
        c = next.sort((a, b) => Math.hypot(cx(a % W) - goal.x, Math.floor(a / W) - goal.y) - Math.hypot(cx(b % W) - goal.x, Math.floor(b / W) - goal.y))[0];
      }
      const dx = cx(c % W) - f.x, dy = Math.floor(c / W) + 0.1 - f.y;
      input.moveX = Math.abs(dx) > 0.2 ? Math.sign(dx) : 0;
      input.up = dy > 0.2;
      input.down = dy < -0.2;
      return input;
    },
  };
}

export { LATE, RUN };
