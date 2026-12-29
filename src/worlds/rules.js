// Rules: what a world map does. A rule takes the ground of a shape (shapes.js) and puts its toys on it: how one goes up
// (every `link` of the shape becomes a ladder, a lift, a mushroom, a door or nothing) and what is special about the place.
// It only writes numbers into the map; toys.js plays them. A map can have more than one rule.
//   tip      what the player reads when the map is new (short, for a child of 8); tips: other words in one world
//   goUp     what a link becomes: "ladder" | "pad" | "lift" | "door" | "none"
//   place(geo, d)   puts the toys on the left half of the ground: geo has the lists of shapes.js and the lists below
//   floor(f, d)     says something about one floor (ice, a belt); called for a floor of the left half, its image gets the same
//   finish(map, d)  after the whole map stands

const JUMP_PULL = 30; // RISE_GRAVITY of movement.js
const throwTo = (rise) => Math.sqrt(2 * JUMP_PULL * rise); // the speed that throws a fighter this high

export const RULES = {
  // Feet slide on blue ice. Snow holds.
  ice: {
    tip: "BLUE ICE IS SLIPPERY",
    goUp: "ladder",
    env: { grip: 0.2 },
    floor: (f, d) => (f.x1 - f.x0 > 5 && d.chance(0.7) ? { icy: true } : {}),
  },

  // Everybody is light: a jump goes three times as high.
  moon: {
    tip: "HERE YOU JUMP VERY HIGH",
    goUp: "none",
    env: { gravity: 0.37 },
  },

  // Mushrooms throw everybody up who lands on them.
  bounce: {
    tip: "JUMP ON A MUSHROOM",
    goUp: "pad",
    env: {},
  },

  // Water everywhere: up and down with the stick.
  swim: {
    tip: "SWIM UP AND DOWN",
    goUp: "none",
    env: {},
    place: (geo) => { geo.swim = true; },
  },

  // Lifts that never stop, and floors that run.
  lifts: {
    tip: "HOP ON THE LIFTS",
    goUp: "lift",
    env: {},
    floor: (f, d) => (f.skin === "belt" && f.x1 - f.x0 > 6 ? { belt: d.pick([-2.6, 2.6]) } : {}),
  },

  // Every door leads to another door.
  doors: {
    tip: "HOLD UP AT A DOOR",
    goUp: "door",
    env: {},
  },

  // The deep fills up with lava, again and again.
  lava: {
    tip: "THE LAVA RISES. GO UP!",
    goUp: "ladder",
    env: {},
    place: (geo) => { geo.lava = { low: -1.6, high: geo.lavaHigh ?? 5, calm: 12, warn: 2.5, rise: 3.5, stay: 6, fall: 3 }; },
  },

  // The rooms are full of cake. Walk into it and it is eaten; a shot makes a hole.
  cake: {
    tip: "RUN THROUGH THE BLOCKS",
    tips: { candy: "RUN TO EAT THE CAKE" }, // in one world
    goUp: "ladder",
    env: {},
    place: (geo) => { geo.cake = true; },
  },

  // Gusts push everybody in the air, and the shots too. Who falls out below comes in from above.
  wind: {
    tip: "THE WIND PUSHES YOU",
    goUp: "ladder",
    env: {},
    place: (geo) => { geo.wind = { speed: 4.2, calm: 5.5, blow: 2.8 }; },
  },

  // The left side is joined to the right one, and floors light up under feet.
  loop: {
    tip: "LEAVE LEFT, COME BACK RIGHT",
    goUp: "ladder",
    env: { wrap: true },
    place: (geo) => { geo.tiles = true; },
  },
};

// What only the story uses (chapters.js), not the thousand mixed maps.
export const STORY_RULES = {
  // Nothing special: ladders, lamps and whoever waits there.
  calm: { tip: "TAKE THE LADDERS", goUp: "ladder", env: {} },
};

export const RULE_IDS = Object.freeze(Object.keys(RULES));

// ---------- links ----------
// Each writes the toys for one link { x, y0, y1, x0?, x1? } of the left half. With x0..x1 the link is an open shaft.
export const GO_UP = {
  none() {},
  ladder(geo, l) {
    if (l.x0 === undefined) {
      geo.ladders.push({ x: l.x, y0: l.y0, y1: l.y1 });
      return;
    }
    // In a shaft the ladders stand at its side, one from each floor to the next.
    for (const x of [l.x0 - 0.5, l.x1 + 0.5]) {
      const ys = [l.y0, ...geo.decks.filter((k) => k.x0 <= x - 0.4 && k.x1 >= x + 0.4 && k.y > l.y0 && k.y <= l.y1).map((k) => k.y)].sort((a, b) => a - b);
      for (let i = 0; i + 1 < ys.length; i += 1) geo.ladders.push({ x, y0: ys[i], y1: ys[i + 1] });
    }
  },
  // A mushroom: one lands on its cap and flies up through the floor above.
  pad(geo, l) {
    const cap = l.y0 + 1;
    geo.pads.push({ x: l.x, y: l.y0, x0: l.x - 1.2, x1: l.x + 1.2, cap, bounce: throwTo(l.y1 - cap + 1.3) });
  },
  lift(geo, l, d) {
    if (l.x0 === undefined) {
      geo.lifts.push({ x: l.x, w: 2.6, y0: l.y0, y1: l.y1, loop: 0, speed: 2.6, phase: d.next() });
      return;
    }
    geo.lifts.push({ x: l.x, w: l.x1 - l.x0 - 0.5, y0: l.y0, y1: l.y1, loop: l.dir, speed: 2.9, gap: 6.2 });
  },
  // Doors are set for the whole map at once (setDoors).
  door() {},
};
