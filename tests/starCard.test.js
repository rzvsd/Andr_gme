import { afterEach, describe, expect, it, vi } from "vitest";
import { ROAD, createProgress } from "../src/config/progress.js";
import { POWERS, UPGRADES } from "../src/config/powers.js";
import { THINGS } from "../src/hero/dots/things.js";
import { ROSTER } from "../src/hero/roster.js";
import { MAP_IDS, getMap } from "../src/tower/towerMaps.js";
import { MARK_MAX, WEAPONS, weaponName } from "../src/tower/towerData.js";
import { biomeOf } from "../src/ui/islandWorld.js";
import { FAMILY } from "../src/hero/dots/family/index.js";
import { loadMesh } from "../src/hero/dots/load.js";
import { COLOURS, DESIGNS, EMPTY_WORLD, encodeWorld, firstWorld } from "../src/hero/dots/world.js";
import { EV } from "../src/hero/lantern/rigState.js";
import { RULES } from "../src/hero/lantern/rules.js";
import { CARD_COLORS, COLORS, MOTION, TINTS, TYPE, designBoxTransform, withAlpha } from "../src/theme/tokens.js";
import { CARDS, CARD_PROPS, RANK_NAMES, ROAD_CARDS, cardDef, cardRule } from "../src/hero/lantern/cards.js";
import { STILL_BOX, getHeroDef, heroLayer, heroLookId } from "../src/scenes/versus/versusHeroLayer.js";
import { busy, menusEnd } from "../src/ui/placeCache.js";
import { DETAIL_CARD_W, FACE_W, GLOW_WIDTHS, GRID_CARD_W, StillCache, cardPath, cardRect, cardRig, cardStills, drawCard, drawShade, edgeOf, menuStills } from "../src/ui/lanternCard.js";
import { PROPS, buildProp } from "../src/ui/cardProps.js";
import * as THREE from "three";
import { readFileSync } from "node:fs";
import { FULL, contrast, menuPoints, useBakedMeshes } from "./helpers/menuScreens.js";

useBakedMeshes();

// Draws a card (an id or a card row) on a recording context: every text with its font, every stroke colour with its line width, the gradient
// stops and the pictures.
function paint(id, over = {}, { width = DETAIL_CARD_W, ...opts } = {}) {
  const state = { ...createProgress(), ...over };
  const log = { texts: [], strokes: [], stops: [], lines: [], images: [], fills: [] };
  const gradient = { addColorStop: (at, color) => log.stops.push(color) };
  const own = {
    createRadialGradient: () => gradient,
    createLinearGradient: (...at) => { log.lines.push(at); return gradient; },
    // 0.62 em a letter is about the width of the caps of both fonts
    measureText: (t) => ({ width: t.length * (parseInt(own.font.split(" ")[1], 10) * 0.62 + parseFloat(own.letterSpacing)) }),
    fillText: (text, x, y) => log.texts.push({ text, y, color: own.fillStyle, px: parseInt(own.font.split(" ")[1], 10), width: own.measureText(text).width }),
    stroke: () => log.strokes.push(own.strokeStyle === gradient ? "light" : `${own.strokeStyle} ${own.lineWidth}`),
    fillRect: (x, y, w, h) => log.fills.push({ x, y, w, h, color: own.fillStyle }),
    drawImage: (image, x, y, w, h) => log.images.push({ image, x, y, w, h }),
  };
  const ctx = new Proxy(own, { get: (o, k) => o[k] ?? (() => {}) });
  const r = cardRect(100, 20, width);
  const card = typeof id === "string" ? cardDef(id) : id;
  drawCard(ctx, card, state, r, { px: 2, ...opts });
  return { ...log, r, words: log.texts.map((t) => t.text), rig: cardRig(ctx, card, state, r) };
}
// Every point that is drawn of a prop, as [x, y, rim].
function propPoints(root, out = []) {
  const v = new THREE.Vector3();
  root.updateMatrixWorld(true);
  root.traverseVisible((m) => {
    if (!m.isMesh) return;
    const at = m.geometry.attributes.position;
    for (let j = 0; j < at.count; j += 1) {
      v.fromBufferAttribute(at, j).applyMatrix4(m.matrixWorld);
      out.push([v.x, v.y, 0]);
    }
  });
  return out;
}
const winPoints = (member, ticks) => menuPoints(member, Math.max(...ticks), (t) => ticks.includes(t), EV.win);
// How far the points go over the inside of the gold edge of card `r`, in px; 0 or less is inside.
function overEdge(r, { x, feetY, unit }, points) {
  let most = -Infinity;
  for (const [px, py, rim] of points) {
    const dx = x + px * unit - (r.x + r.width / 2);
    const dy = Math.min(0, feetY - py * unit - (r.y + r.width / 2)); // under the arch only the sides count
    const under = feetY - py * unit + rim - (r.y + r.height - edgeOf(r.width));
    most = Math.max(most, Math.hypot(dx, dy) + rim - (r.width / 2 - edgeOf(r.width)), under);
  }
  return most;
}
const HINTED = { met: ["nap", "zip", "hoop"], mapMatches: { tower: 15, warehouse: 15, spire: 15 }, stars: 5, wins: 0, levels: "22" };

describe("star card", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    cardStills.clear();
  });

  it.each([48, GRID_CARD_W, 225, DETAIL_CARD_W])("is a 3 : 4 lantern window with a round top and a flat base at %i px", (width) => {
    const r = cardRect(10, 20, width);
    expect(r.width / r.height).toBeCloseTo(3 / 4, 6);
    const calls = [];
    cardPath(new Proxy({}, { get: (_o, k) => (...a) => calls.push([k, ...a]) }), r);
    const bottom = 20 + r.height;
    expect(calls).toEqual([
      ["beginPath"], ["moveTo", 10, bottom], ["lineTo", 10, 20 + width / 2],
      ["arc", 10 + width / 2, 20 + width / 2, width / 2, Math.PI, 0], ["lineTo", 10 + width, bottom], ["closePath"],
    ]);
  });

  // The Result names no scale: then the words are as large as the smallest screen needs them.
  it.each([[891, 411], [844, 390], [800, 360], [800, 360, "no"]])("keeps every text of every card at 12 real px or more and inside the card, on both sides, at %i x %i, %s scale given", (width, height, no) => {
    const { scale } = designBoxTransform(width, height);
    for (const over of [{}, HINTED, FULL]) {
      for (const { id } of CARDS) {
        for (const opts of [{ width: GRID_CARD_W }, { width: 225 }, { width: 225, turn: 1 }, { turn: 1 }]) {
          const { texts, words, r } = paint(id, over, no ? opts : { ...opts, scale });
          expect(texts.length, id).toBeGreaterThan(0);
          for (const t of texts) {
            expect(t.px * scale, `${id}: ${t.text}`).toBeGreaterThanOrEqual(TYPE.floorReal);
            expect(t.width, `${id}: ${t.text}`).toBeLessThanOrEqual(r.width - 2 * edgeOf(r.width));
            expect(t.y, `${id}: ${t.text}`).toBeGreaterThan(r.y + r.width / 4);
            expect(t.y + t.px / 2, `${id}: ${t.text}`).toBeLessThan(r.y + r.height - 5);
          }
          for (let i = 1; i < texts.length; i += 1) expect(texts[i].y - texts[i - 1].y, `${id}: ${texts[i].text}`).toBeGreaterThanOrEqual(12);
          expect(words.join(" "), id).not.toMatch(/undefined|NaN|null|\?/);
        }
      }
    }
    expect(paint("creature.dot", {}, { width: FACE_W - 1 }).texts).toEqual([]);
  });

  it.each([[891, 411], [844, 390], [800, 360]])("keeps the tag of the count clear of a name in two lines at %i x %i", (width, height) => {
    const { scale } = designBoxTransform(width, height);
    let two = 0;
    for (const { id } of CARDS) {
      const { texts } = paint(id, {}, { width: GRID_CARD_W, scale });
      const count = texts.find((t) => / \/ /.test(t.text));
      const name = texts.filter((t) => t !== count);
      if (!count || name.length < 2) continue;
      two += 1;
      const foot = count.y - 0.5 + (count.px + 5) / 2; // of the tag
      expect(name[0].y - name[0].px * 0.36 - foot, id).toBeGreaterThanOrEqual(5); // to the top of the capitals
    }
    expect(two).toBeGreaterThan(8); // the heroes at night, and more
  });

  it("gives no two things of the game one name", () => {
    const names = new Map(); // name -> what is called so
    const add = (name, what) => names.set(name, [...(names.get(name) ?? []), what]);
    for (const t of THINGS) add(t.name, `toy ${t.id}`);
    for (const [id, c] of Object.entries(COLOURS)) add(c.name, `colour ${id}`);
    for (const [id, d] of Object.entries(DESIGNS)) add(d.name, `design ${id}`);
    for (const id of MAP_IDS) add(getMap(id).name, `map ${id}`);
    for (let n = 0; n < 7; n += 1) add(biomeOf(n).name, `island ${n}`);
    for (const c of ROSTER) add(c.name.toUpperCase(), `hero ${c.id}`);
    for (const name of RANK_NAMES) add(name, `robot ${name}`);
    for (const [id, p] of Object.entries(POWERS)) add(p.name, `power ${id}`);
    for (const u of UPGRADES) add(u.name, `upgrade ${u.id}`);
    for (const id of Object.keys(WEAPONS)) for (let mark = 1; mark <= MARK_MAX; mark += 1) if (mark === 1 || weaponName(id, mark) !== weaponName(id)) add(weaponName(id, mark), `blaster ${id} ${mark}`);
    for (const c of CARDS) add(c.title, `card ${c.id}`);
    const twice = [...names].filter(([, list]) => list.length > 1).map(([name, list]) => [name, ...list]).sort();
    // The card of a hero, of a robot and of a map bears the name of what it is the card of. CLASSIC is how a hero looks at
    // the start: its first colour and its first design.
    const maps = [["DEPOT", "warehouse", "road.depot"], ["SPIRE", "spire", "road.spire"]];
    expect(twice).toEqual([
      ...ROSTER.map((c) => [c.name.toUpperCase(), `hero ${c.id}`, `card creature.${c.id}`]),
      ...RANK_NAMES.slice(1).map((name, i) => [name, `robot ${name}`, `card moment.rank${i + 2}`]),
      ...maps.map(([name, map, card]) => [name, `map ${map}`, `card ${card}`]),
      ["CLASSIC", "colour default", "design 0"],
    ].sort());
    // and the map comes at the stars its card names
    for (const [, map, card] of maps) expect(cardDef(card).target).toBe(ROAD.find((g) => g.id === map).stars);
  });

  it("names a road card by what its stars bring: the last of them is the gift of that very step", () => {
    for (const { id, stars, items } of ROAD_CARDS) {
      const gift = ROAD.find((g) => g.stars === stars);
      expect(items, id).toContain(`${gift.kind}:${gift.id}`);
      expect(cardDef(`road.${id}`).rule).toBe(`REACH ${stars} STARS`);
    }
    // HONEY comes at 134 stars to a hero that has the ROCKET, GALAXY at 180 to one that has the VOLCANO
    for (const [id, title] of [["fezNight", "HONEY ROCKET"], ["fullBucket", "GALAXY VOLCANO"]]) {
      const { items } = ROAD_CARDS.find((r) => r.id === id);
      const [toy, colour] = items.map((key) => key.split(":")[1]);
      expect(cardDef(`road.${id}`).title).toBe(title);
      expect(title).toBe(`${COLOURS[colour].name} ${THINGS.find((t) => t.id === toy).name}`);
    }
  });

  it("keeps every word readable on the plate, in the colour of every card", () => {
    const seen = new Set();
    for (const over of [{}, FULL]) {
      for (const { id } of CARDS) {
        for (const opts of [{ width: GRID_CARD_W }, { width: 225, turn: 1 }]) {
          const { texts, fills, r } = paint(id, over, opts);
          // The plate is the colour of the card under a dark of the screen colour, both over its whole width.
          const dark = fills.findIndex((f, i) => i > 0 && f.w === r.width && f.y === fills[i - 1].y && /^#/.test(fills[i - 1].color) && f.y > r.y + r.width / 2);
          const [own, shade] = [fills[dark - 1].color, Number(fills[dark].color.match(/([\d.]+)\)$/)[1])];
          expect(fills[dark].color).toBe(withAlpha(COLORS.bg, shade));
          const plate = `#${[1, 3, 5].map((i) => Math.round(parseInt(own.slice(i, i + 2), 16) * (1 - shade) + parseInt(COLORS.bg.slice(i, i + 2), 16) * shade).toString(16).padStart(2, "0")).join("")}`;
          seen.add(plate);
          for (const t of texts.filter((x) => x.y > fills[dark].y)) expect(contrast(t.color, plate), `${id}: ${t.text}`).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
    expect(seen.size).toBeGreaterThan(8); // every hero has its own
  });

  it("shows the name and the kind on the front, the bio, wins and date on the detail side", () => {
    expect(paint("creature.dot", FULL).words).toEqual(["DOT", "PLANET"]);
    expect(paint("creature.dot", FULL, { width: GRID_CARD_W }).words).toEqual(["DOT"]); // the kind waits on the open card
    expect(paint("creature.dot", FULL, { turn: 1 }).words).toEqual([
      "DOT", "PLANET", "LIKES: new friends", "HIDES FROM: loud noises", "ALWAYS: hugs its tree", "GLOW · 1234 WINS · 12 DEC",
    ]);
    expect(paint("creature.hoop", FULL, { turn: 1 }).words.at(-1)).toBe("1 WIN · 12 DEC");
    expect(paint("creature.clunk", {}, { turn: 1 }).words.at(-1)).toBe("0 WINS"); // a card from the start has no date
    expect(paint("moment.wins10", FULL, { turn: 1 }).words).toEqual(["10 WINS", "WIN 10 MATCHES", "GOLD · 12 DEC"]);
    expect(paint("creature.dot", FULL, { turn: 1, width: 225 }).words.at(-1)).toBe("1234 WINS · 12 DEC"); // no room for GLOW: the edge says it
  });

  it("shows a card that is not won yet with its one rule, the count, that the hero was seen, and the hints it has earned", () => {
    expect(paint("creature.zip", {}, { turn: 1 }).words).toEqual(["ZIP", "COMET", "TO GET IT: BEAT LEVEL 3", "0 / 3"]);
    expect(paint("creature.hoop", HINTED, { turn: 1 }).words).toEqual(["HOOP", "RING WORLD", "TO GET IT: BEAT LEVEL 6", "2 / 6", "SEEN IN A MATCH"]);
    expect(paint("creature.hoop", HINTED, { width: GRID_CARD_W }).words.sort()).toEqual(["2 / 6", "HOOP"]);
    const hints = (n) => paint("secret.tower.mug", { mapMatches: { tower: n } }, { turn: 1 }).words.join(" ");
    expect(hints(4)).toMatch(/^NIGHT MUG TO GET IT: FIND THIS SECRET IN TOWER$/);
    expect(hints(5)).toMatch(/LOOK ON THE TOP FLOOR$/);
    expect(hints(15)).toMatch(/SHOOT THE MUG ON THE TOP FLOOR$/);
  });

  it("names on a family card the heroes that are missing", () => {
    const words = (levels) => paint("moment.shelf.rocky", { levels }, { turn: 1 }).words.join(" ");
    expect(words("")).toMatch(/TO GET IT: OPEN HOOP AND NAP 2 \/ 4$/);
    expect(words("222222")).toMatch(/TO GET IT: OPEN NAP 3 \/ 4$/);
    expect(cardRule(createProgress(), cardDef("moment.shelf.shiny"))).toBe("OPEN ZIP, NOVA, RAY AND GULP");
    expect(cardRule({ ...createProgress(), levels: "2".repeat(10) }, cardDef("moment.shelf.rocky"))).toBe("OPEN ALL HEROES OF THE ROCKY FAMILY");
    expect(cardRule(createProgress(), cardDef("moment.flawless"))).toBe("WIN A MATCH 3-0"); // any other card has one rule
  });

  it("draws a hero of the family on its card: the one in use when it is of it, else the first; every other card the one in use", () => {
    const asked = vi.spyOn(heroLayer, "snapshot").mockReturnValue(null);
    const drawn = (id, hero) => {
      cardStills.clear();
      asked.mockClear();
      paint(id, { levels: "3".repeat(30), equipped: { ...createProgress().equipped, hero } });
      return asked.mock.calls[0][0].member.id;
    };
    const families = CARDS.filter((c) => c.heroes);
    expect(families.map((c) => c.title)).toEqual(["ROCKY FAMILY", "SHINY FAMILY"]);
    for (const { id, heroes } of families) for (const { id: hero } of ROSTER) expect(drawn(id, hero), `${id} as ${hero}`).toBe(heroes.includes(hero) ? hero : heroes[0]);
    for (const { id: hero } of ROSTER) expect(drawn("moment.firstWin", hero)).toBe(hero);
    expect(CARDS.filter((c) => !c.creature && !c.heroes && ROSTER.some((h) => new RegExp(`\\b${h.name.toUpperCase()}\\b`).test(`${c.title} ${c.rule}`)))).toEqual([]); // no other card names a hero it does not draw
  });

  it("is lit as soon as the hero is, also when the save does not list the card yet", () => {
    expect(paint("creature.zip", { levels: "111" }, { turn: 1 }).words).toContain("LIKES: races");
  });

  it("gives a hero without a def no bio and no tint of another hero", () => {
    const planned = (id) => ({ ...cardDef(id), ready: false });
    const words = (state) => paint(planned("creature.zip"), state, { turn: 1 }).words;
    expect(words(FULL)).toEqual(["ZIP", "COMET", "TO GET IT: BEAT LEVEL 3", "3 / 3"]);
    const { texts } = paint(planned("creature.hoop"), HINTED, { turn: 1 });
    expect(texts.find((t) => t.text === "SEEN IN A MATCH").color).toBe(TINTS.hoop);
  });

  it("has one brass frame, and the gold edge only on a lit GOLD or GLOW card", () => {
    const frame = `${CARD_COLORS.frame} 6`;
    const edge = `${CARD_COLORS.edge} 2`;
    const strokes = (id, over, opts) => paint(id, over, opts).strokes;
    expect(strokes("creature.hoop", FULL)).toEqual([frame]);
    expect(strokes("moment.flawless", {}, { turn: 1 })).toEqual([`${CARD_COLORS.frameOff} 6`]); // the same frame, fainter until it is won
    expect(strokes("creature.clunk", FULL)).toEqual([frame, edge]);
    expect(strokes("creature.dot", FULL)).toEqual([frame, edge]);
    expect(strokes("creature.dot", FULL, { open: true })).toEqual([...GLOW_WIDTHS.map(() => "light"), frame, edge]);
    expect(strokes("creature.clunk", FULL, { open: true })).toEqual([frame, edge]);
  });

  it("moves the light of an opened GLOW card slowly, and not at all with reduceFlashing", () => {
    expect(MOTION.glowTurnMs).toBeGreaterThanOrEqual(3000);
    const all = (color) => 1 - (1 - Number(color.match(/([\d.]+)\)$/)[1])) ** GLOW_WIDTHS.length; // the strokes lie over each other
    expect(all(CARD_COLORS.glowHigh) - all(CARD_COLORS.glowLow)).toBeGreaterThan(0);
    expect(all(CARD_COLORS.glowHigh) - all(CARD_COLORS.glowLow)).toBeLessThanOrEqual(0.15);
    const light = (nowMs, reduceFlashing) => paint("creature.dot", FULL, { open: true, nowMs, reduceFlashing }).lines.slice(0, -1); // the last one is the light in the window
    expect(light(1000, false)).not.toEqual(light(0, false));
    expect(light(MOTION.glowTurnMs, false)).toEqual(light(0, false));
    expect(light(1000, true)).toEqual(light(0, true));
    expect(light(0, false)).toHaveLength(1);
    expect(paint("creature.dot", FULL, { nowMs: 1000 }).lines).toHaveLength(1);
  });

  it("asks the hero layer for a still in whole px, with the prop beside the hero only for that call", () => {
    const asked = [];
    const inScene = () => heroLayer.scene.children.some((o) => o.name.startsWith("prop-"));
    vi.spyOn(heroLayer, "isAvailable").mockReturnValue(true);
    vi.spyOn(heroLayer, "snapshot").mockImplementation((def, pose, w, h) => {
      asked.push([def.id, def.world.colour, pose, inScene(), Number.isInteger(w) && Number.isInteger(h)]);
      return { width: w, height: h, close() {} };
    });
    const mine = { equipped: { hero: "clunk", map: "tower" }, worlds: { clunk: encodeWorld({ ...EMPTY_WORLD, colour: "mint" }) } };
    const { images, r, rig } = paint("creature.dot", mine, { width: GRID_CARD_W });
    expect(images).toHaveLength(1);
    expect(images[0].y).toBeGreaterThanOrEqual(r.y);
    expect(rig).toMatchObject({ heroId: heroLookId("dot", firstWorld("dot")) });
    paint("creature.dot", mine, { width: GRID_CARD_W }); // from the cache
    paint("road.depot", { ...mine, cards: ["road.depot"] });
    paint("creature.zip", mine);
    paint("moment.glowup.hoop", mine);
    paint("road.freshPaint", mine); // what it gives, on the hero in use
    expect(asked).toEqual([
      ["dot", "default", "win", false, true], ["clunk", "mint", "win", true, true], ["zip", "default", "idle", false, true], ["hoop", "default", "idle", true, true],
      ["clunk", "sky", "idle", false, true],
    ]);
    expect(inScene()).toBe(false);
    expect(paint("creature.dot", {}, { turn: 1, live: true }).images).toEqual([]);
    expect(paint({ ...cardDef("creature.zip"), ready: false }).images).toEqual([]); // no def yet
    expect(paint("creature.zip").rig).toBe(null);
    expect(paint("road.depot", { cards: ["road.depot"] }).rig).toBe(null);
  });

  it.each(FAMILY.map((c) => [c.id, c]))("keeps the whole live win of %s inside the glass of the opened card", (id, def) => {
    const points = winPoints(def, Array.from({ length: 75 }, (_, i) => 2 * i + 1)); // the menu win is 138 ticks
    for (const width of [225, DETAIL_CARD_W]) {
      const { r, rig, texts } = paint(`creature.${id}`, FULL, { turn: 1, width });
      expect(rig.rig).toBeGreaterThanOrEqual(90);
      expect(rig.feetY).toBeLessThan(texts[0].y - 8);
      expect(overEdge(r, { ...rig, unit: rig.rig / RULES.hitH }, points), `${width} px`).toBeLessThanOrEqual(0);
    }
  });

  it.each(FAMILY.map((c) => [c.id, c]))("keeps the still of %s inside the gold edge, alone and beside every prop", (id, def) => {
    const creature = winPoints(def, [55]); // the tick of the "win" still
    let prop = [];
    vi.spyOn(heroLayer, "isAvailable").mockReturnValue(true);
    vi.spyOn(heroLayer, "snapshot").mockImplementation((_def, _pose, width, height) => {
      const root = heroLayer.scene.children.find((o) => o.name.startsWith("prop-"));
      prop = root ? propPoints(root) : [];
      return { width, height, close() {} };
    });
    const cards = [cardDef(`creature.${id}`), ...CARD_PROPS.map((p) => CARDS.find((c) => c.prop === p && !c.creature && FULL.cards.includes(c.id)))];
    for (const card of cards) {
      for (const [width, turn] of [[48, 0], [GRID_CARD_W, 0], [225, 0], [225, 1], [DETAIL_CARD_W, 0], [DETAIL_CARD_W, 1]]) {
        cardStills.clear();
        const { r, images } = paint(card, { ...FULL, equipped: { hero: id, map: "tower" }, worlds: { [id]: encodeWorld(EMPTY_WORLD) } }, { width, turn });
        const unit = images[0].h / STILL_BOX.h;
        const half = images[0].w / 2;
        const at = { x: images[0].x + half, feetY: images[0].y + images[0].h - STILL_BOX.floor * unit, unit };
        const shown = [...creature, ...prop].filter(([x]) => Math.abs(x * unit) <= half);
        expect(overEdge(r, at, shown), `${card.id} ${width} px, side ${turn}`).toBeLessThanOrEqual(0);
      }
    }
  });

  it("has one prop per id of the card table, of the size of a hero and cheap to draw", () => {
    expect(Object.keys(PROPS).sort()).toEqual([...CARD_PROPS].sort());
    for (const id of CARD_PROPS) {
      const rig = buildProp(id, 0.02);
      const box = new THREE.Box3().setFromObject(rig.root, true);
      const size = box.getSize(new THREE.Vector3());
      expect(box.min.y, id).toBeGreaterThanOrEqual(-0.02);
      expect(size.y, id).toBeGreaterThan(0.6);
      expect(size.y, id).toBeLessThanOrEqual(1.35);
      expect(Math.max(box.max.x, -box.min.x), id).toBeLessThanOrEqual(0.66); // the room beside the hero
      let tris = 0;
      rig.root.traverse((o) => { if (o.isMesh) tris += (o.geometry.index ?? o.geometry.attributes.position).count / 3; });
      expect(tris, id).toBeLessThanOrEqual(6000);
      rig.dispose();
    }
  });

  it("keeps 24 stills and 24 MB at most, drops the oldest and closes it, and takes an error once", () => {
    const closed = [];
    const still = (key, width, height) => () => ({ width, height, close: () => closed.push(key) });
    const few = new StillCache();
    for (let i = 0; i < 24; i += 1) few.get(i, still(i, 10, 10));
    few.get(0, () => { throw new Error("made again"); });
    few.get(24, still(24, 10, 10));
    expect([closed, few.map.size, few.bytes]).toEqual([[1], 24, 24 * 400]);
    expect(few.get("none", () => null)).toBe(null);
    expect(few.map.size).toBe(24);

    const big = new StillCache();
    for (let i = 0; i < 40; i += 1) {
      big.get(i, still(i, 1024, 512)); // 2 MB each
      expect(big.bytes).toBeLessThanOrEqual(24 * 1024 * 1024);
    }
    expect(big.map.size).toBe(12);
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const broken = vi.fn(() => { throw new Error("no picture"); });
    expect([big.get("a", broken), big.get("a", broken)]).toEqual([null, null]); // the game loop goes on
    expect([broken.mock.calls.length, log.mock.calls.length, big.get(39, broken).width]).toEqual([1, 1, 1024]);
    big.clear();
    expect([big.map.size, big.bytes]).toEqual([0, 0]);
    expect(closed).toHaveLength(41);
  });
});

// The stills live across the menu places (harness/design/lobby.md 5): a place that is entered again makes none, no
// still is made while a place travels, and all of them are given back when a match starts.
describe("the stills of the menus", () => {
  const still = (w = 10, h = 10) => ({ width: w, height: h, close() {} });
  afterEach(() => {
    busy.travel = false;
    menusEnd();
  });

  // Black says "not yours" (the hero that waits in the bubble), so the stand-in of a picture is the hero's own light colour.
  it("stands in for a picture with the shape of the hero in its own light colour, at about a third", async () => {
    const paints = [];
    const canvas = () => {
      const own = {};
      const c = new Proxy(own, { get: (o, k) => o[k] ?? (k === "fill" || k === "stroke" ? () => paints.push(k === "fill" ? own.fillStyle : own.strokeStyle) : () => {}) });
      return { width: 0, height: 0, getContext: () => c };
    };
    vi.stubGlobal("document", { createElement: canvas });
    vi.stubGlobal("fetch", async (url) => { // the baked meshes from the disk
      const file = readFileSync(new URL(`../src/hero/dots/baked/${String(url).split("/").at(-1)}`, import.meta.url));
      return { ok: true, arrayBuffer: async () => file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) };
    });
    try {
      const blank = { drawImage: () => { throw new Error("nothing is there to draw"); } };
      for (const { id } of FAMILY) expect(drawShade(blank, getHeroDef(id), 50, 100, 80), id).toBe(false); // not loaded yet: it asks for the mesh
      await Promise.all(FAMILY.map(({ id }) => loadMesh(id, "big")));
      for (const { id } of FAMILY) {
        const alphas = [];
        const ctx = { globalAlpha: 0.5, drawImage: () => alphas.push(ctx.globalAlpha) };
        paints.length = 0;
        expect(drawShade(ctx, getHeroDef(id), 50, 100, 80), id).toBe(true);
        expect(paints, id).toEqual([TINTS[id], TINTS[id]]);
        expect(alphas[0], id).toBeCloseTo(0.5 * 0.35, 6);
        expect(ctx.globalAlpha, id).toBe(0.5); // as the caller had it
      }
    } finally {
      vi.unstubAllGlobals();
      menusEnd(); // the canvases of this test go
    }
  });

  it("makes no still while a place travels, and hands out the ones it has", () => {
    const cache = new StillCache();
    let made = 0;
    const make = () => { made += 1; return still(); };
    const first = cache.get("dot", make);
    busy.travel = true;
    expect(cache.get("dot", make)).toBe(first);
    expect(cache.get("zip", make)).toBeNull(); // the caller draws its stand-in for these frames
    expect([made, cache.made]).toEqual([1, 1]);
    busy.travel = false;
    expect(cache.get("zip", make)).not.toBeNull();
    expect(cache.made).toBe(2);
  });

  it("tries again after a scene is left when a still failed, and keeps what it has", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const cache = new StillCache();
    cache.get("dot", () => still());
    expect(cache.get("zip", () => { throw new Error("no picture"); })).toBeNull();
    expect(cache.get("nap", () => still())).toBeNull(); // nothing new until the scene is left
    cache.again();
    expect(cache.get("nap", () => still())).not.toBeNull();
    expect([...cache.map.keys()]).toEqual(["dot", "nap"]);
    vi.restoreAllMocks();
  });

  it("the menu places share one cache of 240 stills, and it is emptied with the cards' when the menus end", () => {
    expect(menuStills.limit.count).toBe(240);
    const closed = [];
    menuStills.get("look|dot|false|false|101", () => ({ width: 84, height: 101, close: () => closed.push("menu") }));
    cardStills.get("c dot", () => ({ width: 88, height: 117, close: () => closed.push("card") }));
    menusEnd();
    expect([menuStills.map.size, cardStills.map.size, closed.sort()]).toEqual([0, 0, ["card", "menu"]]);
  });

  it("reads a look once: the same look gives the same hero, and 64 looks are kept", () => {
    const a = getHeroDef("dot");
    expect(getHeroDef("dot")).toBe(a);
    const look = heroLookId("zip", firstWorld("zip"));
    expect(getHeroDef(look)).toBe(getHeroDef(look));
    expect(getHeroDef(look).id).toBe("zip");
    expect(getHeroDef("clunk")).not.toBe(getHeroDef(look));
    for (let i = 0; i < 70; i += 1) getHeroDef(`nobody${i}`); // unknown ids fall back to Dot, each under its own key
    expect(getHeroDef("dot")).not.toBe(a); // pushed out by 64 newer ones, and read again
    expect(getHeroDef("dot").id).toBe("dot");
  });
});
