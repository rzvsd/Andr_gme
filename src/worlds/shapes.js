// Shapes: where one can stand on a world map. Each shape is a small builder: dice in, ground out. It writes the left
// half only; the map maker (build.js) mirrors it, so both sides are fair. A shape knows no world (how it looks) and no
// rule (how one goes up): it gives
//   half, top   half width and height of the place
//   ops         solid ground, as with clay: ["add" | "cut" | "dig", box] in order (geometry.js sculpt)
//   decks       thin floors that one jumps through from below: { x0, x1, y, skin }
//   links       { x, y0, y1 } "here one goes up from y0 to y1": the rule makes a ladder, a lift, a mushroom or a door of it
//   noGround    true: below is nothing
//   parts       { kind, x0, x1, y0, y1 }: what the ground is there, for the painters (a ship on the sea floor)
// Places are in world units: a fighter is 1.9 tall, jumps 2.6 high and about 6 wide. Steps of 2.2 are for hopping.

const HOP = 2.2;
const box = (x0, x1, y0, y1) => ({ x0, x1, y0, y1 });
const add = (...r) => ["add", box(...r)];
const cut = (...r) => ["cut", box(...r)]; // a hollow, with a wall behind it
const dig = (...r) => ["dig", box(...r)]; // open to the sky
const deck = (x0, x1, y, skin) => ({ x0, x1, y, skin });
const half5 = (v) => Math.round(v * 2) / 2;
const DEEP = -6; // solid ground goes down to here, below what the camera shows

export const SHAPES = {
  // One big mountain: steps to hop on, cliffs to climb, two caves right through it, chimneys between them, and a long
  // slide from high up to the valley.
  mountain(d) {
    const half = d.int(40, 43);
    const rises = [HOP, 4.6, HOP, 4.6, HOP];
    const ops = [add(-half - 6, half + 6, DEEP, 0)];
    const steps = [];
    let w = half - d.int(13, 15), y = 0;
    for (const rise of rises) {
      ops.push(add(-w, w, y, y + rise));
      steps.push({ w, y, top: y + rise });
      y = half5((y + rise) * 10) / 10;
      w -= d.int(4, 5);
    }
    const [, low, , high, peak] = steps;
    ops.push(cut(-low.w, low.w, low.y, low.y + 3.3), cut(-high.w, high.w, high.y, high.y + 3.3));
    const chimney = -d.int(4, Math.min(8, high.w - 4));
    ops.push(cut(chimney - 1.4, chimney + 1.4, low.y, high.y), cut(-1.4, 1.4, high.y, peak.y));
    ops.push(dig(-1.4, 1.4, peak.y, peak.top)); // the chimney ends in a dip of the peak
    // The cliffs at the ends of the valley.
    ops.push(add(-half - 6, -half + 7, 0, HOP), add(-half - 6, -half + 3.5, HOP, 6.8));
    return {
      half, top: peak.top + 6, ops,
      decks: [deck(chimney - 1.4, chimney + 1.4, high.y, "grate"), deck(-1.4, 1.4, peak.y, "grate"), deck(-half, -half + 6.5, 11.4), deck(-half + 10, -half + 15.5, 9.2)],
      links: [
        { x: -low.w - 0.3, y0: low.y, y1: low.top }, { x: -high.w - 0.3, y0: high.y, y1: high.top }, { x: chimney, y0: low.y, y1: high.y },
        { x: 0, y0: high.y, y1: peak.y }, { x: -half + 3.8, y0: HOP, y1: 6.8 }, { x: -half + 1.8, y0: 6.8, y1: 11.4 },
      ],
      rides: [{ ax: -peak.w + 0.6, ay: peak.top, bx: -steps[0].w - 5, by: 0 }],
    };
  },

  // Wide open ground with bowls in it, and rocks that float over it. Nothing joins them: one flies.
  craters(d) {
    const half = d.int(42, 46);
    const ops = [add(-half - 6, half + 6, DEEP, 2.4)];
    for (const [x, r] of [[-d.int(30, 33), d.pick([5, 5.5, 6])], [-d.int(12, 15), d.pick([4.5, 5, 6])]]) {
      ops.push(dig(x - r, x + r, 0, 9), add(x - r - 1.8, x - r, 2.4, 3.6), add(x + r, x + r + 1.8, 2.4, 3.6));
    }
    ops.push(add(-half - 6, -half + 2.5, 2.4, 4.8));
    const decks = [];
    const rows = [6.4, 10, 13.6, 17.2];
    rows.forEach((y, i) => {
      let x = -half + d.int(1, 4) + (i % 2) * 5;
      while (x < -4) {
        const w = d.int(5, 8);
        if (x + w < -2.5) decks.push(deck(x, x + w, half5(y * 2 + d.int(-1, 1)) / 2, "rock"));
        x += w + d.int(5, 8);
      }
      if (i % 2 === (half % 2)) decks.push(deck(-d.int(3, 4), 0, y + 0.8, "rock"));
    });
    return { half, top: 22, ops, decks: joinMiddle(decks), links: [] };
  },

  // One huge trunk with rooms in it, and caps and branches at all heights on both sides.
  trunk(d) {
    const half = d.int(32, 35), core = 4.5, top = 31;
    const ops = [add(-half - 6, half + 6, DEEP, 0), add(-core, core, 0, top - 5)];
    const rooms = [0, 9.2, 18.4];
    for (const y of rooms) ops.push(cut(-core, core, y, y + 3.6));
    const decks = [], links = [];
    // Two columns of caps on each side: near the trunk and far from it, by turns higher.
    const near = [4.8, 9.2, 13.8, 18.4, 22.8];
    const far = [6.8, 11.6, 16.2, 21];
    let below = 0;
    near.forEach((y, i) => {
      const w = i % 2 ? d.int(8, 10) : d.int(5, 7);
      decks.push(deck(-core - w, -core, y, "branch"));
      links.push({ x: -core - (i % 2 ? 1.6 : 3.4), y0: below, y1: y });
      below = y;
    });
    let last = null;
    far.forEach((y, i) => {
      const x = -d.int(17, 19) - (i % 2) * d.int(4, 7);
      const w = d.int(7, 10);
      decks.push(deck(x - w / 2, x + w / 2, y, "cap"));
      if (last && i % 2) links.push({ x: Math.max(last.x - last.w / 2 + 2, Math.min(last.x + last.w / 2 - 2, x)), y0: last.y, y1: y });
      last = { x, w, y };
    });
    links.push({ x: -d.int(20, 23), y0: 0, y1: far[0] });
    decks.push(deck(-core - 3, 0, top - 5, "crown"));
    links.push({ x: -core - 2, y0: 22.8, y1: 26 });
    decks.push(deck(-half, -half + 6, 9.2, "ledge"));
    return { half, top, ops, decks: joinMiddle(decks), links };
  },

  // Open water with a ship that broke in two, coral towers and sea caves. One swims.
  wreck(d) {
    const half = d.int(40, 44), top = 25;
    const bow = -d.int(30, 32), stern = -d.int(7, 9), hatch = -d.int(17, 20);
    const ops = [
      add(-half - 6, half + 6, DEEP, 0),
      add(bow + 6, stern - 2, 2.4, 3.4), add(bow + 4.4, bow + 7, 3.4, 5.2), // keel, bow
      add(bow + 1.6, bow + 3.4, 7.8, 9.4), add(bow, stern - 3, 9.4, 10.2), // the bow over its hole, deck
      dig(hatch - 2.2, hatch + 2.2, 9, 11), // hatch
      add(hatch + 3, hatch + 3.8, 6.8, 9.4), // half a wall inside
      add(stern - 9, stern - 4, 14, 14.8), add(stern - 9, stern - 8.2, 10.2, 14.8), // cabin
      add(-half - 6, -half + 5, 0, 5), add(-half - 6, -half + 3, 9, 13.5), add(-half - 6, -half + 6, 17.5, 20.5), // sea caves
      add(-2.2, 2.2, 0, d.int(5, 7)), add(-1.4, 1.4, 0, 9.5), add(-4.4, 4.4, 15.5, 17), // coral in the middle
      add(-half + 9, -half + 11, 0, d.int(2, 3)),
    ];
    return { half, top, ops, decks: [], links: [], openTop: true, parts: [{ kind: "ship", ...box(bow - 0.5, stern - 1, 2.3, 15) }] };
  },

  // Floors cut by open shafts that go all the way up. A link is a whole shaft: x0..x1 is its hole.
  shafts(d) {
    const half = d.int(34, 38), gap = 4.6, levels = 5;
    const outer = -d.int(23, 25), inner = -d.int(7, 9), w = 4;
    const ops = [add(-half - 6, half + 6, DEEP, 0)];
    const decks = [], links = [];
    for (let i = 1; i < levels; i += 1) {
      const y = half5(i * gap * 10) / 10;
      const parts = [[-half, outer], [outer + w, inner], [inner + w, 0]];
      const hole = i < levels - 1 ? d.int(0, 5) : 9; // some pieces are missing, so no two storeys are alike
      parts.forEach(([a, b], k) => {
        if (hole === k && k > 0) decks.push(deck(a, a + 3.5, y, "belt")); // a stub is left, to step on
        else decks.push(deck(a, b, y, k === 1 ? "belt" : "floor"));
      });
    }
    for (const x of [outer, inner]) {
      links.push({ x: x + w / 2, y0: 0, y1: half5((levels - 1) * gap * 10) / 10, x0: x, x1: x + w, dir: x === outer ? 1 : -1 });
    }
    return { half, top: levels * gap, ops, decks: joinMiddle(decks), links };
  },

  // A house: storeys with walls between the rooms. One wall of a storey is shut, the others have an open arch.
  rooms(d) {
    const half = d.int(32, 35), storey = 5.4, levels = 4, wall = 0.8, slab = 0.8;
    const top = levels * storey;
    const ops = [add(-half - 6, half + 6, DEEP, 0)];
    const splits = [-d.int(20, 23), -d.int(9, 11), 0];
    for (let i = 0; i < levels; i += 1) {
      const y = half5(i * storey * 10) / 10;
      if (i > 0) ops.push(add(-half - 6, half + 6, y - slab, y));
      // Which wall of this storey stays shut; the others have an open arch. One shut wall only: with two the first kids
      // got lost in a house of 19 rooms and 48 doors (2026-12-28).
      const shut = d.int(0, 2);
      splits.forEach((x, k) => {
        if (k === 2 && i % 2 === 0) return; // every second storey has one big room in the middle
        const [a, b] = x === 0 ? [-wall / 2, wall / 2] : [x - wall / 2, x + wall / 2];
        ops.push(add(a, b, y, y + storey));
        if (k !== shut) ops.push(cut(a, b, y, y + 3.1));
      });
    }
    ops.push(add(-half - 6, half + 6, top, top + 6));
    const links = [];
    for (let i = 0; i + 1 < levels; i += 1) links.push({ x: -half + d.int(3, 6) + (i % 2) * 14, y0: half5(i * storey * 10) / 10, y1: half5((i + 1) * storey * 10) / 10 });
    return { half, top, ops, decks: [], links, closed: true };
  },

  // Pillars of all heights out of the deep, a stepped temple in the middle, bridges high up.
  pillars(d) {
    const half = d.int(36, 40);
    const ops = [add(-half - 6, half + 6, DEEP, 0), add(-half - 6, -half + 4, 0, 11.4)];
    const decks = [], links = [];
    // The temple: a passage below, an altar on top, a way up inside.
    const wide = d.int(11, 13), stair = -d.int(4, 6);
    [[wide, 4.4], [wide - 3, 6.6], [wide - 6, 8.8], [1.4, 10]].forEach(([w, y]) => ops.push(add(-w, w, 0, y)));
    ops.push(cut(-wide, wide, 0, 3.2), cut(stair - 1.3, stair + 1.3, 3.2, stair > -wide + 6 ? 8.8 : 6.6));
    decks.push(deck(stair - 1.3, stair + 1.3, 8.8, "slab"));
    // Two pillars on each side, with an arch through the foot.
    const a = -d.int(18, 19), b = -d.int(26, 28);
    const ha = 8.8, hb = d.pick([5.6, 6.6]);
    ops.push(add(a - 2.4, a + 2.4, 0, ha), cut(a - 1.5, a + 1.5, 0, 3.1), add(b - 2.6, b + 2.6, 0, hb), cut(b - 1.7, b + 1.7, 0, 3.1));
    ops.push(cut(a - 2.4, a + 2.4, 0, 3.1), cut(b - 2.6, b + 2.6, 0, 3.1));
    decks.push(deck(a + 2.4, -wide + 6, ha, "bridge"), deck(-half + 4, b - 1.6, 11.4, "bridge"), deck(b - 1.6, b + 3, 11.4, "slab"));
    decks.push(deck(a - 3.4, a + 2.6, 13.4, "slab"), deck(-6, 0, 13.4, "slab"), deck(a + 5, -7.5, 15.4, "bridge"));
    links.push(
      { x: a - 2.7, y0: 0, y1: ha }, { x: b + 2.9, y0: 0, y1: hb }, { x: -half + 4.3, y0: 0, y1: 11.4 }, { x: b, y0: hb, y1: 11.4 },
      { x: -3.8, y0: 8.8, y1: 13.4 }, { x: -wide - 0.3, y0: 0, y1: 4.4 }, { x: stair, y0: 0, y1: 8.8 }, { x: a, y0: ha, y1: 13.4 },
    );
    return { half, top: 21, ops, decks: joinMiddle(decks), links };
  },

  // A cake for a feast: storeys one on the other, each smaller than the one below, so there are open steps at both sides.
  layers(d) {
    const half = d.int(35, 38), gap = 4.6, levels = 5;
    const ops = [add(-half - 6, half + 6, DEEP, 0)];
    const decks = [], links = [];
    let last = 0, w = half;
    for (let i = 1; i < levels; i += 1) {
      const y = half5(i * gap * 10) / 10;
      w -= d.int(5, 6); // every storey is smaller than the one under it
      decks.push(deck(-w, 0, y, "layer"));
      for (const x of [-d.int(w - 8, w - 3), -d.int(3, 9)]) {
        const at = Math.abs(x - last) < 3 ? x + (x < -w / 2 ? 3 : -3) : x;
        links.push({ x: at, y0: half5((i - 1) * gap * 10) / 10, y1: y });
        last = at;
      }
    }
    return { half, top: levels * gap + 1, ops, decks: joinMiddle(decks), links };
  },

  // Islands in the air. No ground: who falls out below comes in again from above.
  isles(d) {
    const half = d.int(40, 44);
    const decks = [
      deck(-5.5, 0, 5, "isle"), deck(-15, -9, 3, "isle"), deck(-27, -19.5, 4.4, "isle"), deck(-half + 1, -32, 6.4, "isle"),
      deck(-20, -13, 7.2, "isle"), deck(-10.5, -4, 9.2, "isle"), deck(-31, -23.5, 9.4, "isle"), deck(-20.5, -14, 11.6, "isle"),
      deck(-half + 2, -34, 11.4, "isle"), deck(-4.5, 0, 13.6, "isle"), deck(-12.5, -7.5, 13.8, "isle"), deck(-30, -23, 13.8, "isle"),
    ].map((k) => ({ ...k, x0: k.x1 === 0 ? k.x0 : k.x0 + d.int(-1, 1) / 2, y: k.y }));
    return { half, top: 21, ops: [], decks: joinMiddle(decks), links: [], noGround: true };
  },

  // One screen, no way out: rows of ledges with small steps between them.
  arcade(d) {
    const half = 18.6, rows = [0, 4.4, 8.8, 13.2];
    const ops = [add(-half - 6, half + 6, DEEP, 0)];
    const decks = [];
    const gaps = d.shuffle([[-12, -7], [-9, -4], [-14.5, -9]]);
    rows.slice(1).forEach((y, i) => {
      const [a, b] = gaps[i];
      decks.push(deck(-half, a, y, "tile"), deck(b, 0, y, "tile"));
      decks.push(deck(a + 0.8, b - 0.8, y - HOP, "step"));
    });
    return { half, top: 18, ops, decks: joinMiddle(decks), links: [], wrapSides: true };
  },
  // ---------- the six shapes of the story chapters (chapters.js) ----------
  // A valley: the ground climbs in steps to both walls, and terraces hang over the deep middle.
  valley(d) {
    const half = d.int(39, 42);
    const ops = [add(-half - 6, half + 6, DEEP, 0)];
    const rises = [HOP, 4.6, HOP, 4.6, HOP], links = [], steps = [];
    let x = -d.int(8, 10), y = 0;
    for (const rise of rises) {
      ops.push(add(-half - 6, x, y, y + rise));
      if (rise > 3) links.push({ x: x + 0.3, y0: y, y1: half5((y + rise) * 10) / 10 });
      y = half5((y + rise) * 10) / 10;
      steps.push({ x, y });
      x -= steps.length === 4 ? d.int(8, 9) : d.int(4, 6);
    }
    // A cave under the upper terraces, with a way up out of it. Its hole is not right at a wall: a robot hung there.
    const out = steps[4].x + 3, deep = out - 1.8;
    ops.push(cut(deep, steps[1].x, steps[0].y, steps[0].y + 3.3));
    ops.push(cut(out - 1.3, out + 1.3, steps[0].y + 3.3, 20));
    const over = steps[3].y;
    links.push({ x: out, y0: steps[0].y, y1: over });
    return {
      half, top: 22, ops,
      decks: joinMiddle([deck(out - 1.3, out + 1.3, over, "grate"), deck(-d.int(5, 6), 0, 4.6, "bridge"), deck(-13, -5.5, 9.2, "bridge"), deck(-d.int(4, 5), 0, 13.6, "bridge"), deck(-19, -9, 15.8, "bridge")]),
      links: [...links, { x: -3.4, y0: 0, y1: 4.6 }, { x: -11.5, y0: HOP, y1: 9.2 }, { x: -11, y0: 9.2, y1: 15.8 }].filter((l) => l.y1 > l.y0),
      lavaHigh: 4,
    };
  },

  // Two towers full of small rooms, and long bridges between them over open ground.
  towers(d) {
    const half = d.int(34, 38), a = -d.int(26, 27), b = -d.int(12, 13), storey = 4.6;
    const high = half5(storey * 40) / 10;
    const ops = [add(-half - 6, half + 6, DEEP, 0), add(a, b, 0, high)];
    const links = [], decks = [];
    for (let i = 0; i < 4; i += 1) {
      const y = half5(i * storey * 10) / 10;
      ops.push(cut(a, b, y, y + 3.7)); // a room right through the tower
      const x = i % 2 ? a + 2.6 : b - 2.6;
      ops.push(cut(x - 1.3, x + 1.3, y + 3.7, half5((y + storey) * 10) / 10));
      decks.push(deck(x - 1.3, x + 1.3, half5((y + storey) * 10) / 10, "grate"));
      links.push({ x, y0: y, y1: half5((y + storey) * 10) / 10 });
    }
    decks.push(deck(b, 0, storey * 2, "bridge"), deck(-half, a, storey, "bridge"), deck(-half, a - 3, storey * 3, "bridge"));
    decks.push(deck(-d.int(6, 8), 0, 4.6, "bridge"), deck(b + 3, -2.5, half5(storey * 30) / 10, "bridge"));
    links.push({ x: -4.5, y0: 0, y1: 4.6 }, { x: -5, y0: storey * 2, y1: half5(storey * 30) / 10 }, { x: -half + 3, y0: storey, y1: half5(storey * 30) / 10 }, { x: -half + 5, y0: 0, y1: storey });
    return { half, top: high + 5, ops, decks: joinMiddle(decks), links };
  },

  // Deep in the ground: long tunnels one over the other, joined by shafts, and one big hall in the middle.
  caves(d) {
    const half = d.int(35, 39), gap = 5.2, levels = 4, top = half5(gap * levels * 10) / 10;
    const ops = [add(-half - 6, half + 6, DEEP, top + 6)];
    const links = [], decks = [];
    const hall = d.int(7, 9);
    const at = (i) => half5(i * gap * 10) / 10;
    for (let i = 0; i < levels; i += 1) {
      const from = i % 2 ? -half + d.int(6, 9) : -half + 0.5;
      ops.push(cut(from, 0, at(i), at(i) + 3.6));
    }
    ops.push(cut(-hall, 0, at(1), at(2) + 3.6)); // the hall: two storeys high
    decks.push(deck(-hall, -hall + 4.5, at(2), "ledge"), deck(-2.6, 0, at(2) - 1.6, "slab"));
    const xs = [-d.int(24, 26), -d.int(14, 17), -d.int(23, 26)];
    xs.forEach((x, i) => {
      ops.push(cut(x - 1.4, x + 1.4, at(i) + 3.6, at(i + 1)));
      decks.push(deck(x - 1.4, x + 1.4, at(i + 1), "grate"));
      links.push({ x, y0: at(i), y1: at(i + 1) });
    });
    ops.push(cut(-3 - 1.4, -3 + 1.4, at(0) + 3.6, at(1)), cut(-5 - 1.4, -5 + 1.4, at(2) + 3.6, at(3)));
    decks.push(deck(-4.4, -1.6, at(1), "grate"), deck(-6.4, -3.6, at(3), "grate"));
    links.push({ x: -3, y0: at(0), y1: at(1) }, { x: -5, y0: at(2), y1: at(3) }, { x: -hall + 1.2, y0: at(1), y1: at(2) });
    return { half, top, ops, decks: joinMiddle(decks), links, closed: true, lavaHigh: 6 };
  },

  // A net of many small ledges, every one a hop from the next: no long floor but the ground.
  net(d) {
    const half = d.int(28, 31);
    const ops = [add(-half - 6, half + 6, DEEP, 0)];
    const decks = [];
    for (let i = 1; i <= 7; i += 1) {
      const y = half5(i * HOP * 10) / 10, off = i % 2 ? 0 : 5;
      for (let x = -half + 1 + off; x < 0; x += 10) {
        const w = d.int(8, 11) / 2;
        if (i > 1 && i < 7 && d.chance(0.12)) continue;
        if (x + w > -1.8) decks.push(deck(Math.min(x, -2.5), 0, y, "slab"));
        else decks.push(deck(x, x + w, y, "slab"));
      }
    }
    return { half, top: 20, ops, decks: joinMiddle(decks), links: [], lavaHigh: 4 };
  },

  // Three long decks over nothing, hung between masts: who falls comes in from above.
  bridges(d) {
    const half = d.int(38, 42), decks = [], links = [];
    const rows = [3, 7.6, 12.2, 16.8];
    let hole = d.int(26, 29);
    rows.forEach((y, i) => {
      if (i % 2) decks.push(deck(-half + 1, -hole - 4, y, "bridge"), deck(-hole, -d.int(4, 5), y, "bridge"));
      else decks.push(deck(-half + 5, -hole + 4, y, "bridge"), deck(-hole + 8.5, 0, y, "bridge"));
      hole -= d.int(1, 3);
      if (i) links.push({ x: -half + 7, y0: rows[i - 1], y1: y }, { x: -d.int(8, 13), y0: rows[i - 1], y1: y });
    });
    return { half, top: 23, ops: [], decks: joinMiddle(decks), links, noGround: true };
  },

  // A wide open field with trenches and low walls to hide behind, and one high perch on each side.
  field(d) {
    const half = d.int(42, 45), low = 2.4;
    const ops = [add(-half - 6, half + 6, DEEP, low), add(-half - 6, -half + 4, low, 7)];
    const links = [{ x: -half + 4.3, y0: low, y1: 7 }], decks = [];
    let x = -half + d.int(9, 11);
    for (let i = 0; x < -8; i += 1) {
      if (i % 2) ops.push(add(x, x + 1.6, low, low + HOP)); // a wall to jump over
      else ops.push(dig(x, x + 5, 0, low + 1)); // a trench
      x += i % 2 ? d.int(6, 7) : d.int(9, 11);
    }
    ops.push(add(-3, 3, low, low + HOP));
    const perch = -d.int(22, 24);
    decks.push(deck(perch - 5, perch + 5, 7, "slab"), deck(perch - 2.5, perch + 2.5, 11.4, "slab"), deck(-9, 0, 9.2, "bridge"));
    links.push({ x: perch + 3.8, y0: low, y1: 7 }, { x: perch - 1, y0: 7, y1: 11.4 }, { x: -6.5, y0: low, y1: 9.2 });
    return { half, top: 17, ops, decks: joinMiddle(decks), links, lavaHigh: 4.5 };
  },
};

export const SHAPE_IDS = Object.freeze(Object.keys(SHAPES));

// A deck that ends in the middle (x1 = 0) goes on to its mirror image: one deck, not two.
function joinMiddle(decks) {
  return decks.map((k) => (k.x1 === 0 ? { ...k, x1: -k.x0 } : k));
}
