import * as THREE from "three";
import { COLORS, designBoxTransform } from "../theme/tokens.js";
import { FIGHTER, markedWeapons } from "./towerData.js";
import { getMap, placeArms } from "./towerMaps.js";
import { createAlone, createGarden, createGlitch, createHush, createLie, createPlates, createRing, glitchMap } from "./bossTricks.js";
import { botParams, powerParams } from "./botRanks.js";
import { ROW, SHOT_SIZE, addShot, createRecorder } from "./towerReplay.js";
import { createLightPool, PRIORITY } from "./lightPool.js";
import { createLamps, lampZoneHit } from "./lamps.js";
import { getTheme } from "./mapThemes.js";
import { ARMS as MAP_ARMS, bodyHit } from "./mapArms.js";
import { LEVEL_ARMS } from "./levelArms.js";
import { createMapEvents } from "./mapEvents.js";
import { createEggs } from "./eggs.js";
import { MEMORY_GOALS, createMemoryGoal } from "./memoryGoals.js";
import { createMatchGoal } from "./matchGoals.js";
import { createFighterView } from "./fighterView.js";
import { createPower } from "./powerMoves.js";
import { createRelics } from "./relicPowers.js";
import { createMatchFx } from "./matchFx.js";
import { PLATES } from "../hero/dots/lightsout/hollow.js";
import { armModel } from "../hero/dots/armModel.js";
import { letGo } from "../hero/dots/load.js";
import { BODY_H, EDGE_HELP, JUMP, RUN, WALK, floorUnder, keepOut, landing, stepMove, surfacesOf } from "./movement.js";
import { EV } from "../hero/lantern/rigState.js";
import { RULES } from "../hero/lantern/rules.js";
import { createToys } from "../worlds/toys.js";
import { createNav } from "../worlds/nav.js";
import { createStage, hourOf } from "../worlds/stage.js";
import { shortWay } from "../worlds/ways.js";
import { HAUNT, createHaunt, createStillWatch } from "../hero/haunt.js";

// Tower world: the arena, the fighters, the weapons and the bots of one match, drawn with WebGL
// on its own canvas. The scene (src/scenes/TowerScene.js) owns the match rules, the HUD and the
// input. Fighter 0 is the player (team 0); every other fighter is a bot (team 1). heroDefs has one look per fighter.
// A round ends when the player is out, or when every bot is out.
// options: { map: map id, botRank: 0..5, pickup: weapon id that replaces every pickup, lampsOff: bool (lamps burn 2 s),
//            progress: { eggs, seenTips } saved data the map modules may read,
//            reduceFlashing: bool (no flare flicker, no firework bursts or sweep),
//            glowUp: bool (the player's creature wears its glow-up look; the look only, DDC 7.9),
//            kit: what the player's hero brings (kitOf in config/powers.js): its superpower, more hearts, more speed,
//            level: a level of the ladder (config/levels.js): { arms, spots, marks, rivals: [{ power, hp }], hp, goal },
//            makeRenderer: () -> a WebGLRenderer or a stub with the same calls (tests), random: () -> 0..1 for the bot }
// The fighters' rigs live in fighterView.js; this file keeps their state and the rules.
// The map modules (lamps, theme, map weapons, surprises, secrets) get one `ctx` object (DD 5).

// Screen px per world unit at the 891 x 411 design box: a fighter is about 40 px tall.
const UNIT_PX = 21;
const CLIMB = 5;
const BODY_HALF = 0.55;
const KO_SECONDS = 1.7;
const DOWN_SECONDS = 0.8;
const GOAL_SECONDS = 1.5; // the end of a round that a star or the light decided (T-470)
const WON_BY_GOAL = Object.freeze({ goal: true }); // what `decidedBy` holds then
const BACK_SAFE = { hero: 1.5, robot: 0.4 }; // seconds nothing hurts one who has just come back
const BOT_NEAR = 5; // the bot walks at a rival it shoots at until it is this near
const BOT_AWAY = 6; // with an empty clip it goes this far away
const BOT_STEP = { least: 0.3, more: 0.45 }; // seconds of one step of a bot that fights: nobody stands like a post
// T-460: a robot plays the clip, as a good player does (owner verdict 2026-12-26: standing still and tapping SHOOT won
// every level). While the rival has shots it keeps KEEP units away and jumps over shots that come from far; when the
// rival's clip is empty it runs in (PRESS) and fires, and it goes back before the clip is full again. A rival that
// stands still is locked on: the robot shoots at once and never hesitates. So a player who stands and taps loses,
// and a child who comes close, jumps the robot's shots and keeps a shot or two wins.
const KEEP = 6.5, PRESS = 3.6, MIN_GAP = 2.6;
const RUSH_WHILE = 1.7; // seconds of the rival's reload that must be left for a run in: time to come, shoot and go
const FAR_SHOT = 3, FAR_DODGE = 0.8, FAR_SPAN = 5; // a shot fired from further than FAR_SHOT is jumped more often, up to FAR_DODGE at FAR_SPAN units more
const STILL_AFTER = 0.9; // seconds without moving: the robots lock on, and they jump its shots (STILL_SPRAY_DODGE)
// Who jumps and taps on one spot stands as well (T-467: the eighth owner won three levels so): SPOT units, SPOT_AFTER seconds.
const SPOT = 0.8, SPOT_AFTER = 2.5;
const stays = (f) => f.stillT > STILL_AFTER || f.spotT > SPOT_AFTER;
// T-461 (second owner verdict: random mashing won levels 3 to 9, the robot hardly shot). A robot shoots as a boss of a
// children's game does: it stops, glows for CHARGE seconds (a light that also shows it in the dark), then fires its whole
// clip in one burst along the floor. A jump at the end of the glow lets the burst pass; then it is empty and runs, and
// that is the moment to hit it. Lower ranks glow longer.
const charge = (skill, locked) => Math.min(0.8, Math.max(0.35, 0.3 + 0.45 * skill.reaction)) * (locked ? 0.6 : 1);
const CHARGE_HUE = "#ff6a3d";
// A rival in a jump is still seen up to JUMP_SEEN above its floor, and a rival lost from sight stays known for SAW_FOR s.
// On a floaty map (gravity below 1) jumps go higher and last longer: JUMP_SEEN and HOLD grow with them.
const JUMP_SEEN = 3, SAW_FOR = 1.2, HOLD = 1.2;
// Shots fired less than SPRAY_GAP s apart are a spray: robots jump them with at least SPRAY_DODGE (tap, wait, tap wins).
const SPRAY_GAP = 0.45, SPRAY_DODGE = 0.75;
// One who stands still and sprays is read like a book: never moving must not win, also not after losses (T-466).
const STILL_SPRAY_DODGE = 0.97;
const STAND_OFF = 7, STAND_SEEN = 4; // how far a robot stays from such a hero, and for how long a flash gives it away
const LANCE_SEEN = 0.16, SWIM_LOOK = 0.55, FIREFLY_SEEN = 3, FIREFLY_LOST = 0.6, SLOW_JUMP = 0.22, LATE_JUMP = 0.16; // T-469: seconds of a LANCE's glow a robot has to jump it; how far ahead a swimmer looks
const AIM_HELP = 12, AIM_STOPPED = 1.5;
const STUCK_AFTER = 4, STUCK_GO = 0.9, LOST_AFTER = 14, ROAM = { x: 5, y: 8 };
const CRATE_HOP = 0.6; // seconds of running into a crate before the player hops onto it (T-465)
const HUD_BAND = 7.1; // T-469: units from the feet of the hero to the top of the view, at least: 2.5 for the body and its hearts, the rest for the minimap and the clock
const EDGE_ROOM = 0.14; // share of the view the camera may look past a side of the map (T-465, sixth owner) // a rival on the floor nearer than this turns the player when it shoots (T-464)
const LINE_WAIT = 0.6, BURST_GAP = 0.42;
// The bosses' tricks (the ten-chapter story): the seconds Dark Gulp's copy of the player comes late, the seconds a copy of
// Boo stays away, and the colour of the puff it leaves. Maw (swallow): the seconds his mouth is open and eats shots, the
// seconds he chews with it shut (then a hit counts), the most shots he keeps, the seconds between the ones he spits back.
// Ruby (stone): the seconds between two puffs that blow every lamp out, and how fast she moves while a lamp burns.
// Eclipse (lie): the seconds between two false glows, how long one lasts, how fast the crown tips. The Hollow King (plates):
// how long the glowing plate stays on one side, how much faster he gets with each lost plate, how long he takes to come together.
// Crash (glitch) and Thorn (eyes): bossTricks.js. Crash: the seconds between two glitches, how long before one he warns, how
// long the lights stay on, how long and how hard shots curve up. Thorn: how far an eye sees, how long it stares before the
// pods fly and when the place is set, how long it rests, the seconds between two eyes, how long a shot shuts one, the speed
// of a pod, and how far and how long a flash opens the flowers.
// The tricks with a life of their own (bossTricks.js); the others are rules of a hit or of the input, below.
const TRICK_OF = Object.freeze({ glitch: createGlitch, eyes: createGarden, lie: createLie, plates: (ctx, f, T) => createPlates(ctx, f, T, PLATES), ring: createRing, hush: createHush, alone: createAlone });
const WEARS = Object.freeze(["hush", "alone"]); // they can wear the player's own hero
export const TRICKS = Object.freeze({
  echo: 0.5, decoyBack: 6, decoyPuff: "#d9c8ff",
  mawOpen: 2.6, mawChew: 2.2, mawHolds: 3, mawSpit: 0.3, mawCrumb: "#ffd23a",
  rubyBlow: 5, rubySlow: 0.6, rubyClink: "#ff9a3c",
  crashEvery: 5.5, crashWarn: 0.9, crashLight: 1.8, crashCurveFor: 3.6, crashCurve: 34,
  eyeSees: 7.5, eyeStares: 1.1, eyeLocks: 0.4, eyeRests: 3, eyeGap: 1.7, eyeShut: 7, seedSpeed: 11, flashOpens: 7, bloomFor: 1.2,
  lieEvery: 2.8, lieFor: 0.6, crownTips: 0.22,
  ringLamps: 2, ringBurns: 7, ringRests: 5, ringFirst: 1.5, glimRests: 5, glimAhead: 3.2,
  hushPlays: 7, hushBreath: 0.6, hushHearts: Object.freeze([3, 5]), darkHits: 5, darkSpeed: 0.7, sparkEvery: 2.6, sparkFor: 1.1, sparkHold: 1.2,
  plateSwap: 4, plateHurry: 0.05, platesJoin: 1.5, plateClang: "#cfe4ff",
});
// T-469 (owners 3, 9 and 10 lost their first match): the first robot of all fires two shots, not three.
const FIRST_CLIP = 2;
// An aimed hit (not a spray, not from one who stands) makes the player's next reload shorter: skill gives the pace that
// a shorter reload for everybody gave to whoever only stood and tapped (Try 6).
const QUICK = 0.6;
const FIRST_BURST_GAP = 0.8; // on level 1 there is time to jump each shot: the ninth owner lost 3 hearts in 2 s and its first match 0-3 (T-468)
const STALK_AFTER = 4, STALK_SPEED = 0.5, OVERTIME = 60;
const STRANGER_SMILE = 0.7; // how wide the stranger's smile is on its black shape (story/foes.js)
const CALM = [8, 4];
// Robot styles (T-462, levels.js TOUR_STYLES): how far it keeps from a hero with shots (in the light too, for a SNIPER),
// how long it glows, how much further it shoots, how often it hops, and whether it runs in on an empty hero.
export const STYLES = Object.freeze({
  sniper: { keep: 10, glow: 1.35, range: 5, hop: 0, press: false, name: "SNIPER", tip: "SNIPER: SHOOTS FROM FAR. GET CLOSE!" },
  rusher: { keep: 3.8, glow: 0.75, range: 0, hop: 0, press: true, name: "RUSHER", tip: "RUSHER: RUNS AT YOU. JUMP ITS SHOTS!" },
  hopper: { keep: 6, glow: 1, range: 0, hop: 1.1, press: true, name: "HOPPER", tip: "HOPPER: JUMPS ALL THE TIME. SHOOT IT AS IT LANDS!" },
});
// Shared muzzle: every shot starts here, x in front of the feet and y above them, whatever the drawn hand does.
const MUZZLE = RULES.muzzle;
const muzzleX = (f) => f.x + f.facing * MUZZLE.x;
// World units the camera may show above the ceiling: keeps a fighter on the top floor below the HUD band.
const HUD_HEADROOM = 3.6;
const BODY_GAP = 2, SLIDE_APART = 9; // T-462: firmer (the fourth owner saw two blobs inside each other)
const _OLD_SLIDE = 4.5; // units, and units per second when two stand on one point
const TEAM = [COLORS.p1, COLORS.p2];
const ARMS = { ...MAP_ARMS, ...LEVEL_ARMS };
const TAKE_TURNS = 0.5; // seconds between the shots of two bots, so two never fire as one
// Guide lines (DD 2): the only unlit structure in the dark.
const EDGE_OPACITY = 0.35, RAIL_OPACITY = 0.25, RUNG_OPACITY = 0.18;
// Sound kinds that also play a map SFX (src/audio, "tower:sfx"); steps, shots and landings keep their own sounds.
const MAP_SFX = new Set(["pierce", "sprinkler", "fizz", "pop", "bell", "honk", "squeak", "cuckoo", "mug", "chair", "clock", "boing", "door", "munch", "sizzle", "fall"]);

export const EMPTY_INPUT = Object.freeze({ moveX: 0, up: false, down: false, jumpEdge: false, shootEdge: false, powerEdge: false });
// upClimbs: true in the input of a person (TowerScene): there up never jumps, and a door wants up held (worlds/toys.js DOOR_HOLD, DOOR_LEAN).

export function createTowerWorld(heroDefs, onEvent = () => {}, options = {}) {
  const tricks = options.haunt?.map((d) => d.trick) ?? [];
  const map = tricks.includes("glitch") ? glitchMap(getMap(options.map ?? "tower")) : getMap(options.map ?? "tower");
  const theme = map.world ? { bg: COLORS.bg, edge: "#8fa3bf", crate: "#8a6a4a", locker: "#4a5a7a", wall: COLORS.bg, floorColor: () => COLORS.bg } : getTheme(map.id);
  const TOWER = { half: map.half, top: map.top, floorGap: map.floorGap };
  const { floors: FLOORS, ladders: LADDERS, lockers: LOCKERS, crates: CRATES, spawns: SPAWNS } = map;
  const LAMPS = map.world ? map.lamps : map.lamps.map((l) => ({ ...l, hang: map.floorGap })); // the hand-made maps have ceilings
  const { level, kit = null } = options;
  // Seconds a round of the first levels stays calm (T-462): level 1, then level 2 a little.
  const calmFor = level?.chapter === 0 ? CALM[level.n - 1] ?? 0 : 0;
  const WEAPONS = markedWeapons(level?.marks);
  const PICKUPS = level ? placeArms(map, level.arms, level.spots)
    : options.pickup ? map.pickups.map((p) => ({ ...p, weapon: options.pickup })) : map.pickups;
  const random = options.random ?? (() => Math.random());
  const makeRenderer = options.makeRenderer ?? (() => new THREE.WebGLRenderer({
    canvas: document.createElement("canvas"), antialias: (window.devicePixelRatio || 1) < 2, alpha: false,
  }));
  const renderer = makeRenderer();
  const canvas = renderer.domElement;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(theme.bg);
  const view = { w: 42, h: 20, px: UNIT_PX, width: 1, height: 1, zoom: 1 };
  const zoomTick = { now: 1, prev: 1, goal: 1 };
  const camera = new THREE.OrthographicCamera(-21, 21, 10, -10, 0.1, 100);
  const cam = { x: 0, y: 6 }; // the camera drawn now, between its last two ticks
  const camTick = { x: 0, y: 6, prevX: 0, prevY: 6 };

  // A fixed light set (DD 3): hemi, sun, selfLight and the pool. Nothing adds, removes or hides a light later.
  const hemi = new THREE.HemisphereLight("#dfe8ff", "#3a3f4a", 0);
  const sun = new THREE.DirectionalLight("#ffffff", 0);
  sun.position.set(4, 10, 12);
  // In the dark the player still sees the own fighter and the floor at its feet.
  const selfLight = new THREE.PointLight("#dfe8ff", 0, 5.5, 1.4);
  selfLight.userData.self = true;
  scene.add(hemi, sun, selfLight);
  const pool = createLightPool(THREE, scene, 4);
  const fx = createMatchFx(THREE, scene, { team: TEAM, calm: Boolean(options.reduceFlashing) });
  let lit = false;
  let lamps = null;
  // The scene turns the lights on and off; SUNRISE (a power) keeps them on for its seconds.
  let litByScene = false;
  let sunT = 0;
  function setLit(on) {
    on ||= Boolean(level?.memory?.lit); // level 101: the only match in full light
    litByScene = on;
    lit = on || sunT > 0;
    // In a painted place the dark is a dim night: what is not painted (weapons, props) keeps its form in it.
    hemi.intensity = lit ? 0.9 : stage?.look ? 0.07 : 0;
    sun.intensity = lit ? 1.2 : stage?.look ? 0.07 : 0;
    lamps?.setLitPhase(lit);
    stage?.setLit(lit);
  }

  const toon = (color) => new THREE.MeshToonMaterial({ color });
  const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity });
  // Shared materials and geometry, made once (DD 3): never change their colour or opacity.
  const cache = new Map();
  const cached = (key, make) => {
    if (!cache.has(key)) cache.set(key, make());
    return cache.get(key);
  };
  const sharedToon = (color) => cached(`toon:${color}`, () => toon(color));
  const sharedGlow = (color, opacity = 1) => cached(`glow:${color}:${opacity}`, () => glow(color, opacity));
  const sphere = (radius, segments = 10) => cached(`sphere:${radius}:${segments}`, () => new THREE.SphereGeometry(radius, segments, segments));
  function box(w, h, d, material, x, y, z = 0, parent = scene) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  // ---------- arena ----------
  // A world map (src/worlds) and a map with a `paint` have a painted stage; the others are built here of boxes.
  const stage = map.world || map.paint ? createStage(THREE, scene, map, { renderer, reduceFlashing: Boolean(options.reduceFlashing), hour: level ? hourOf(level.n) : 0 }) : null;
  const floorMat = (level) => sharedToon(theme.floorColor(level));
  const edgeMat = glow(theme.edge, EDGE_OPACITY);
  const railMat = glow(theme.edge, RAIL_OPACITY);
  const rungMat = glow(theme.edge, RUNG_OPACITY);
  const trimMat = toon(theme.edge); // locker vents and crate top edges: lit, black in the dark
  if (!stage) {
  box(TOWER.half * 2 + 2, TOWER.top + 1, 0.2, toon(theme.wall), 0, TOWER.top / 2 - 0.5, -1.4);
  for (const side of [-1, 1]) box(1, TOWER.top + 1, 1.6, floorMat(0), side * (TOWER.half + 0.5), TOWER.top / 2 - 0.5);
  box(TOWER.half * 2 + 2, 0.5, 1.6, floorMat(map.levels), 0, TOWER.top + 0.25);
  for (const f of FLOORS) {
    const len = f.x1 - f.x0;
    box(len, 0.35, 1.6, floorMat(f.level), (f.x0 + f.x1) / 2, f.y - 0.175);
    box(len, 0.05, 1.62, edgeMat, (f.x0 + f.x1) / 2, f.y);
  }
  for (const l of LADDERS) {
    const h = l.y1 - l.y0;
    for (const side of [-1, 1]) box(0.07, h, 0.07, railMat, l.x + side * 0.35, l.y0 + h / 2, -0.55);
    for (let y = l.y0 + 0.5; y < l.y1; y += 0.6) box(0.7, 0.06, 0.06, rungMat, l.x, y, -0.55);
  }
  }
  const lockerMat = toon(theme.locker);
  const lockers = LOCKERS.map((l) => {
    const group = new THREE.Group();
    group.position.set(l.x, l.y, -0.5);
    scene.add(group);
    if (stage) stage.addHide(group, l);
    else {
      box(1.3, 2.5, 0.9, lockerMat, 0, 1.25, 0, group);
      for (const y of [1.95, 2.1, 2.25]) box(0.7, 0.05, 0.02, trimMat, 0, y, 0.46, group);
      box(0.04, 2.3, 0.02, trimMat, 0.55, 1.25, 0.46, group);
    }
    return { ...l, group, occupant: null, shake: 0 };
  });
  const surfaces = surfacesOf(map); // floors and crate tops to stand on, crate boxes: what movement.js meets
  // Crate stacks: id (index), kind ("crate" or a surprise kind) and meshes, so map modules can find and move them.
  const crateMat = toon(theme.crate);
  const crateBoxes = CRATES.map((c, id) => {
    const meshes = stage ? stage.addCrate(c) : [];
    for (let i = 0; i < c.stack && !stage; i += 1) {
      const mesh = box(1.1, 1.1, 1.1, crateMat, c.x, c.y + 0.55 + i * 1.1, -0.2);
      mesh.rotation.y = 0.12;
      meshes.push(mesh, box(1.12, 0.06, 1.12, trimMat, c.x, c.y + 1.1 + i * 1.1, -0.2));
    }
    return { id, kind: c.kind ?? "crate", ...surfaces.crates[id], meshes };
  });

  // The crates as shots meet them: up to the trim top (0.03) plus the half height of the thinnest bullet (0.06). A
  // single crate (1.1) so still covers a fighter from a standing shot, which flies 1.15 above the feet.
  // `top` is the crate's real top.
  const shotCrates = crateBoxes.map((c) => ({ ...c, y1: c.y1 + 0.09, top: c.y1 }));
  // Solid ground of a world map stops shots too. No weapon goes through it (rock).
  for (const r of map.solids ?? []) shotCrates.push({ id: shotCrates.length, kind: "rock", rock: true, ...r, top: r.y1, meshes: [] });

  // ---------- weapons ----------
  const buildWeapon = (id) => armModel(id, sharedToon);
  // What lies about shines by itself a little: a child has to see it on any ground, by night too.
  const findToon = (color) => cached(`find:${color}`, () => new THREE.MeshToonMaterial({ color, emissive: color, emissiveIntensity: 0.55 }));
  const pickups = PICKUPS.map((p) => {
    const group = new THREE.Group();
    group.position.set(p.x, p.y, 0.25);
    scene.add(group);
    // Pads are lit (DD 2): seen in shot light, learned in lit phases.
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 20), findToon(WEAPONS[p.weapon].color));
    pad.position.y = 0.04;
    const model = armModel(p.weapon, findToon);
    model.scale.setScalar(2.4);
    model.position.y = 1.15;
    group.add(pad, model);
    return { ...p, group, model, wait: 0 };
  });

  // ---------- fighters ----------
  const freshBot = () => ({ lostT: 0, charge: 0, aiming: false, burst: false, chargeFx: 0, goal: null, goalT: 0, slow: false, shootT: 0, saw: false, climbDir: 0, aside: 0, trackT: 0, dodged: 0, step: 0, stepT: 0, way: null, tx: null, leap: false, flight: null, next: null, from: null });
  // The start of fighter `index` in a round: the player left, its rival at the mirror point, a second rival at the
  // right side of the next start.
  const spawnOf = (round, index) => SPAWNS[(round + Math.max(0, index - 1)) % SPAWNS.length][index === 0 ? 0 : 1];
  function makeFighter(def, index) {
    const team = index === 0 ? 0 : 1;
    const spawn = spawnOf(0, index);
    // A level's rivals and a Daily (options.botPower, T-460) have a power (botRanks.powerParams); a free duel a rank.
    const power = level?.rivals[index - 1]?.power ?? options.botPower ?? null;
    const rank = power ?? options.botRank ?? 0;
    const f = {
      index, team, spawn, def, x: spawn.x, y: spawn.y, vx: 0, vy: 0, onGround: true, facing: spawn.facing, coyote: 0, turn: 0,
      climbing: null, locker: null, hp: FIGHTER.hp, shots: FIGHTER.shots, refill: 0, weapon: "base", uses: Infinity,
      reveal: 0, ko: 0, score: 0, stepT: 0, cool: 0, prevUp: false, blocked: false, lit: false,
      maxHp: ((index === 0 ? level?.hp : level?.rivals[index - 1]?.hp) ?? FIGHTER.hp) + (index === 0 ? kit?.hearts ?? 0 : 0), maxShots: level?.n === 1 && index > 0 ? FIRST_CLIP : FIGHTER.shots, reloadSeconds: FIGHTER.reloadSeconds,
      // What happened to the fighter in this step (EV bits, DDC 8.1 item 4), what the next step starts with, and the
      // way the last shot that hit it flew.
      ev: 0, evNext: 0, hitDir: 0,
      speed: index === 0 ? kit?.speed ?? 1 : 1,
      glimpse: 0, // seconds left that a passing shot shows it to the player
      linger: 0, // seconds left that it stays in the picture after it was seen
      safe: 0, asleep: 0, blind: 0, gone: 0, // seconds left, set by a power: nothing hurts it, it does nothing, it cannot shoot, only a smile is left of it
      mount: null, ride: null, door: null, hot: 0, prevDown: false, // toys of a world map (src/worlds/toys.js)
      out: false, // a bot that is down for the rest of the round, while another one still stands
      rank, skill: power !== null ? powerParams(power) : botParams(rank), bot: freshBot(),
      style: STYLES[level?.rivals[index - 1]?.style] ?? null, // T-462: SNIPER, RUSHER, HOPPER or the plain robot
      // The place one tick ago, and the one drawn now, between the two (DDC 4.5). The rules never read them.
      prevX: spawn.x, prevY: spawn.y, drawX: spawn.x, drawY: spawn.y,
    };
    // The player's creature wears its glow-up when the switch is on (options.glowUp, DDC 7.9); the bot always plays plain.
    f.view = createFighterView(scene, def, { reduceFlashing: options.reduceFlashing, glowUp: team === 0 && Boolean(options.glowUp) });
    f.rig = f.view.rig; // TowerScene reads f.rig.root.visible
    if (f.rig.state) f.rig.state.front = index === 0 ? 0.5 : -0.4; // the player's hero stands before the others
    if (f.style?.range) f.skill = { ...f.skill, range: f.skill.range + f.style.range, sight: f.skill.sight + f.style.range / 2 };
    // LIGHTS OUT! (T-489): a rival in options.haunt shows only its eyes and its grin in the dark, at three moments
    // (hero/haunt.js), until light falls on it; a shadow (the Hush hint at level 20) is a black shape with eyes even then.
    const dress = index > 0 ? options.haunt?.[index - 1] : null;
    if (dress?.faded) f.view.rig.setFaded?.(true); // a figure of a memory
    if (dress) {
      f.haunt = createHaunt();
      f.look = { eyes: 0, grin: 0, shade: false, size: def.member.haunt?.size ?? HAUNT.size, tint: dress.tint }; // what rig.setHaunt gets
      f.shadow = Boolean(dress.shadow);
      f.smile = Boolean(dress.smile); // the stranger of levels 1-9: its smile shows on the black shape too
      f.trick = dress.trick ?? null; // a boss of the story: "echo" (Dark Gulp), "decoy" (a copy of Boo), "swallow" (Maw), "stone" (Ruby), "glitch" (Crash), "eyes" (Thorn), "lie" (Eclipse), "plates" (the Hollow King), "ring" (the Keeper), "hush" (Hush), see TRICKS
    }
    if (WEARS.includes(f.trick)) { // in the first part he wears the player's own hero
      f.own1 = createFighterView(scene, heroDefs[0], { reduceFlashing: options.reduceFlashing });
      f.self = f.view;
      f.own1.setVisible(false);
    }
    return f;
  }
  // Which body Hush wears: the player's hero as a dark copy in part 0, his own after it.
  function wear(f) {
    const view = f.part === 0 ? f.own1 : f.self;
    f.shadow = f.smile = f.part === 0;
    if (f.view === view) return;
    f.view.rig.setHaunt?.(null);
    f.view.setVisible(false);
    f.view = view;
    f.rig = view.rig;
    f.view.setWeapon(f.weapon);
  }
  // own: the weapon the player keeps (options.arm, config/armoury.js), not a find of the map.
  function equip(f, id, own = false) {
    f.own = own;
    f.view.setWeapon(id);
    f.weapon = id;
    f.uses = WEAPONS[id].uses;
  }
  const fighters = heroDefs.map(makeFighter);
  const stillWatch = options.haunt ? createStillWatch() : null; // the player who stands too long meets the eyes
  const [p1, p2] = fighters;
  const bots = fighters.slice(1);
  const echoing = bots.some((b) => b.trick === "echo" || WEARS.includes(b.trick));
  const plays = (f, what) => f.trick === what || (WEARS.includes(f.trick) && trick.now === what);
  const rivalsOf = (f) => fighters.filter((g) => g.team !== f.team && g.ko <= 0);
  // The one a fighter fights: the player, or the nearest bot that stands.
  const rival = (f) => {
    if (f !== p1) return relics?.lure() ?? p1; // the copy of the Dream Jar
    const standing = rivalsOf(f);
    return standing.sort((g, h) => Math.hypot(g.x - f.x, g.y - f.y) - Math.hypot(h.x - f.x, h.y - f.y))[0] ?? p2;
  };

  // Two eyes without a body, hidden until show(): what the copy of the Dream Jar shows.
  function jarEyes() {
    const group = new THREE.Group();
    for (const side of [-1, 1]) {
      const white = new THREE.Mesh(sphere(0.2, 14), sharedGlow("#fffbe8"));
      white.scale.set(0.8, 1.15, 0.5);
      white.position.set(side * 0.24, 0, 0);
      const pupil = new THREE.Mesh(sphere(0.1, 10), sharedGlow("#1c1530"));
      pupil.position.set(side * 0.24, -0.02, 0.12);
      group.add(white, pupil);
    }
    group.visible = false;
    scene.add(group);
    return {
      show(x, y, facing) {
        group.position.set(x + facing * 0.12, y + 1.2, 0.5);
        group.visible = true;
      },
      hide() {
        group.visible = false;
      },
    };
  }

  // ---------- effects ----------
  const bullets = [];
  let shotId = 0; // the replay finds a shot again by its id
  const flares = [];
  const traps = [];
  const flashes = [];
  const events = []; // sounds: the HUD draws them as ripples and as marks on the mini map; the bot hears them
  let mapEvents = null;
  function sound(x, y, kind, who, loud) {
    const e = { x, y, kind, who, loud, t: 0, fx: who ? who.x : x, fy: who ? who.y : y, heard: 0 }; // heard: a bit per fighter
    const kept = mapEvents ? mapEvents.filterSound(e) : e;
    if (!kept) return;
    events.push(kept);
    if (MAP_SFX.has(kind)) onEvent("sfx", { name: kind, x, y });
  }

  // An unlit spark (shared geometry and material); no light of its own.
  function spark(x, y, color = COLORS.impact, life = 0.11) {
    const mesh = new THREE.Mesh(sphere(0.14, 8), sharedGlow(color));
    mesh.position.set(x, y, 0.6);
    scene.add(mesh);
    flashes.push({ spark: mesh, t: life, life });
    return mesh;
  }
  // The light of a shot or a hit: bright at once, gone a moment later, but never cut off.
  function flash(x, y, power, life = 0.2) {
    pool.claim({ x, y, z: 1.5, color: "#fff3d6", intensity: power, range: 8, decay: 1.4, life, fade: life * 0.8, priority: PRIORITY.flash });
  }
  // A shot lights the place it flies through. The rival it passes shows for a blink: for the player's eyes only, the
  // robots learn nothing from it (their rules read f.reveal).
  const SHOT_LIGHT = { intensity: 16, range: 6.5, decay: 1.3, z: 0.9 };
  const GLIMPSE = 3; // units from a flying shot to a rival it shows
  const CLOSE = 4.2; // units: a rival on the same floor that is this near is seen, dim, also in the dark
  const EYES = 7.5; // and a little further away only its eyes, that look out of the dark
  const LINGER = 0.4; // seconds that a rival stays in the picture after the light has left it
  // What the player's eyes can make out besides the rules above. The robots learn nothing from it.
  function madeOut(f) {
    if (f.team === p1.team || p1.ko > 0) return false;
    return nearer(f, CLOSE) || pool.shinesOn(f.x, f.y + 1);
  }
  function nearer(f, far) {
    const dx = Math.abs(nav ? shortWay(f.x - p1.x, map) : f.x - p1.x);
    return dx < far && Math.abs(f.y - p1.y) < 1.7 && !covered(p1, f);
  }

  // A bullet of the fighter's weapon at (x, y); map weapons (ARMS.fire) use it too.
  function spawnBullet(f, vx, vy, x, y) {
    const w = WEAPONS[f.weapon];
    const isFlare = f.weapon === "flare";
    const quiet = f.weapon === "quiet";
    const mesh = new THREE.Mesh(
      sphere(isFlare ? 0.17 : quiet ? 0.09 : 0.17),
      sharedGlow(f.weapon === "base" ? TEAM[f.team] : w.color, quiet ? 0.6 : 1)
    );
    mesh.scale.x = isFlare ? 1 : quiet ? 4 : 2.4;
    mesh.position.set(x, y, 0.4);
    scene.add(mesh);
    const b = {
      mesh, id: (shotId += 1), owner: f, weapon: f.weapon, flare: isFlare, x, y, prevX: x, prevY: y, vx, vy,
      range: w.range, gone: 0, light: null, color: f.weapon === "base" ? TEAM[f.team] : w.color,
      from: vx ? f.x : null, // the first step starts at the shooter's middle, so it also meets a rival inside the shooter
      sx: f.x, // where it was fired: a robot sees a shot from far coming (T-460)
      camps: stays(f), // T-467: also with jumps on the spot; its sprays are read
      still: f.stillT > STILL_AFTER, // fired by one who stands still: a robot sees it coming (T-460)
      spray: Boolean(f.spray), // fired hard after the shot before (T-461)
    };
    // A flare in flight never steals a lamp's light: only the burning flare gets PRIORITY.flare (DD 3).
    if (isFlare) b.light = pool.claim({ color: w.color, intensity: 14, range: 6, decay: 1.4, priority: PRIORITY.surprise, follow: mesh, z: 0.4 });
    else if (!quiet) b.light = pool.claim({ ...SHOT_LIGHT, x, y, color: b.color, priority: PRIORITY.shot });
    bullets.push(b);
    return b;
  }

  // Aim help (T-464, fifth owner: "fired the wrong way"): a press of SHOOT turns the player to a rival on its floor nearby.
  function faceFoe(f) {
    let best = AIM_HELP;
    for (const g of fighters) {
      if (g.team === f.team || g.ko > 0 || g.locker || Math.abs(g.y - f.y) > 1.2) continue;
      const dx = nav ? shortWay(g.x - f.x, map) : g.x - f.x;
      if (Math.abs(dx) < best && Math.abs(dx) > 0.3) {
        best = Math.abs(dx);
        f.facing = Math.sign(dx);
      }
    }
  }
  function fire(f) {
    const w = WEAPONS[f.weapon];
    if (f.shots <= 0) return;
    f.shots -= 1;
    f.refill = f.reloadSeconds - (f.quick ?? 0);
    f.uses -= 1; // the base gun has no end of uses
    if (f === p1 && f.shots <= 0) relics?.emptied();
    f.cool = 0.25;
    // A shot hard after the last one is a spray: a robot hears it coming and jumps it more often (T-461).
    f.spray = playT - (f.lastShot ?? -9) < SPRAY_GAP;
    f.lastShot = playT;
    f.reveal = Math.max(f.reveal, w.revealMs / 1000);
    f.ev |= EV.shot;
    const muzzle = { x: muzzleX(f), y: f.y + MUZZLE.y };
    onEvent("shot", { team: f.team, weapon: f.weapon, voice: f.def.id, x: f.x, y: f.y });
    if (f.weapon === "trap") {
      const mesh = buildWeapon("trap");
      mesh.rotation.x = -Math.PI / 2 + 0.25;
      mesh.position.set(f.x + f.facing * 0.7, f.y + 0.08, 0.5);
      scene.add(mesh);
      traps.push({ x: mesh.position.x, y: f.y, owner: f, mesh });
      sound(f.x, f.y, "step", f, false);
    } else {
      const handled = ARMS[f.weapon]?.fire?.(ctx, f, w, muzzle);
      if (!handled) {
        const volley = new Set(); // whom this shot hit: one shot is one hit on a fighter, also with more pellets
        for (let i = 0; i < w.pellets; i += 1) {
          const vy = f.weapon === "flare" ? 6.5 : (i - (w.pellets - 1) / 2) * w.spread;
          Object.assign(spawnBullet(f, f.facing * w.speed, vy, muzzle.x, muzzle.y), { volley });
        }
      }
      garden?.flash(muzzle.x, muzzle.y);
      flash(muzzle.x, muzzle.y, w.revealMs >= 500 ? 60 : w.revealMs >= 200 ? 34 : 5);
      fx.muzzle(muzzle.x, muzzle.y, f.facing, f.weapon === "base" ? TEAM[f.team] : w.color, w.revealMs >= 500 ? 1.35 : w.revealMs >= 200 ? 1 : 0.5);
      sound(f.x, f.y + 1, "shot", f, w.revealMs >= 200);
    }
    if (f.weapon !== "base" && f.uses <= 0) equip(f, "base");
  }

  let decidedBy = null; // the fighter whose knockout ended the round: after it, nobody is hurt
  // A hit of a robot takes one heart, a hit of the player as many as its weapon says; the SNARE takes one from everybody.
  const damage = options.arm?.damage ?? 1;
  function hit(g, dir, weapon = "base", aimed = false, camped = false, by = null) {
    if (g.ko > 0 || decidedBy || g.safe > 0) return;
    if (g.trick === "decoy") return vanish(g); // a copy of Boo has no hearts: a hit only makes it go
    if (g !== p1 && weapon !== "power" && weapon !== "trap" && shrugs(g, dir)) return; // Maw eats it, Ruby is stone, the Hollow King has a plate there
    if (g === p1 && relics?.swallows(weapon)) return; // the Brass Latch
    if (g === p1) by?.haunt?.hit(); // only the grin of the one that hit stays a moment
    if (g !== p1 && weapon !== "power") power?.landed();
    g.asleep = 0; // a hit wakes it
    // An aimed shot (not a spray, not from one who stands) breaks a robot's glow: no burst (T-461).
    if (aimed && g !== p1 && weapon !== "power" && p1.shots < p1.maxShots) {
      p1.quick = (p1.quick ?? 0) + QUICK;
      p1.refill = Math.max(0.05, p1.refill - QUICK);
      onEvent("quick", {});
    }
    if (aimed && g.bot?.aiming) {
      Object.assign(g.bot, { aiming: false, charge: 0 });
      g.haunt?.clear();
    }
    g.hp = Math.max(0, g.hp - (g === p1 ? 1 + (relics?.chills() ?? 0) : weapon === "trap" || camped || g.part === 2 ? 1 : damage)); // T-469: what a weapon was upgraded for goes to who moves. Hush's last part is five hits, one line of Glim for each
    if (g === p1) relics?.struck();
    g.reveal = Math.max(g.reveal, 0.5);
    g.vx += dir * 3;
    g.hitDir = dir;
    g.ev |= EV.hit;
    flash(g.x, g.y + 1, g.hp <= 0 ? 70 : 44, g.hp <= 0 ? 0.5 : 0.24);
    sound(g.x, g.y + 1, "hit", g, true);
    if (g.locker) leaveLocker(g);
    if (g.hp <= 0) {
      g.ko = KO_SECONDS;
      g.ev |= EV.ko;
      g.climbing = null;
      const fate = goal?.fell(g); // T-470: in some matches who falls comes back
      if (goal?.id === "rush" && g !== p1 && p1.ko <= 0 && p1.hp < p1.maxHp) { // a robot less gives a heart back
        p1.hp = Math.min(p1.maxHp, p1.hp + 1);
        onEvent("heal", { team: 0, x: p1.x, y: p1.y });
      }
      if (fate === "back") {
        g.ko = goal.back;
        g.back = true;
        onEvent("fell", { team: g.team, weapon, voice: g.def.id, x: g.x, y: g.y, dir });
        return;
      }
      if (fate === "end") return endRound(g === p1 ? 1 : 0, g, { weapon, voice: g.def.id, x: g.x, y: g.y, dir });
      if (g !== p1 && (fate === "out" || bots.some((b) => b.ko <= 0 && b.trick !== "decoy"))) { // in a RUSH the last one may still be on its way in
        g.ko = DOWN_SECONDS; // the other one fights on: this one makes room soon
        onEvent("down", { team: g.team, weapon, voice: g.def.id, x: g.x, y: g.y, dir });
        return;
      }
      endRound(g === p1 ? 1 : 0, g, { weapon, voice: g.def.id, x: g.x, y: g.y, dir });
    } else {
      onEvent("hit", { team: g.team, weapon, voice: g.def.id, x: g.x, y: g.y, dir });
      if (g.trick === "hush") trick.struck();
    }
  }
  // The round has a winner: `loser` lies there, or null when a star or the light decided it (T-470).
  let endT = 0;
  function endRound(team, loser, data) {
    decidedBy = loser ?? WON_BY_GOAL;
    if (!loser) endT = GOAL_SECONDS;
    (team === 0 ? p1 : p2).score += 1; // p2 keeps the score of all bots
    onEvent("ko", { winner: team, ...data });
  }
  function respawn(f) {
    Object.assign(f, {
      x: f.spawn.x, y: f.spawn.y, vx: 0, vy: 0, onGround: true, facing: f.spawn.facing, climbing: null, locker: null,
      hp: f.maxHp, shots: f.maxShots, refill: 0, cool: 0, quick: 0, ko: 0, out: false, back: false, reveal: 0, linger: 0, blocked: false, lit: false, coyote: 0, turn: 0,
      ev: 0, evNext: EV.respawn, hitDir: 0, stillT: 0, spotT: 0, spotX: f.spawn.x, spotY: f.spawn.y, lastShot: -9, spray: false, safe: 0, asleep: 0, blind: 0, gone: 0, mount: null, ride: null, door: null, hot: 0,
    });
    f.view.respawn(f);
    if (f === p1) relics?.warm();
    // A NEW BLASTERS level hands everybody its new weapon; else the player starts with its own.
    if (level?.start) equip(f, level.start);
    else takeOwn(f);
  }
  // The tricks of the story's bosses (the ten-chapter plan). Dark Gulp, the copy made from Gulp's reflection, does what
  // the player did TRICKS.echo seconds ago: the same jump, the same shot, the same step as in a mirror. The copies of Boo
  // have eyes and no smile, glow as if they aimed and never shoot; the flash of a shot or a hit makes one go, and it comes
  // back beside Boo TRICKS.decoyBack seconds later. Only the real Boo hurts, and when he falls the round is his.
  const echoes = []; // what the player did: { due, moveX, jump, shoot }
  function echoInput(f, input) {
    let moveX = null, jump = false, shoot = false;
    while (echoes.length && echoes[0].due <= playT) {
      const e = echoes.shift();
      moveX = e.moveX;
      jump ||= e.jump;
      shoot ||= e.shoot;
    }
    if (f.bot.aiming || f.bot.burst) return input; // its own attack is the plain one
    const out = { ...input };
    if (moveX !== null && Math.abs(moveX) > 0.15) out.moveX = -moveX; // a mirror: you come, it comes
    if (jump) out.jumpEdge = true;
    if (shoot && f.shots > 0) {
      out.face = Math.sign(p1.x - f.x) || f.facing;
      out.shootEdge = true;
      f.haunt?.hit(); // its blue grin shows with the copied shot
    }
    return out;
  }
  // Maw opens wide for TRICKS.mawOpen seconds and eats every shot that hits him, then chews TRICKS.mawChew seconds with his
  // mouth shut (only then a hit counts) and spits what he ate back at the player, one shot at a time. Ruby is stone while
  // the arena is dark: only every second hit counts, the other one chips and clinks. While a shot's lamp burns (or the lights
  // are on) she is soft, every hit counts, and slow. Every TRICKS.rubyBlow seconds she blows every lamp out. A POWER and a
  // SNARE always count.
  const burning = () => lit || lamps.items.some((l) => l.state === "burn");
  function shrugs(g, dir) {
    if (g.trick === "plates" && trick.shields(Math.sign(dir))) {
      fx.pick(g.x - Math.sign(dir) * 0.8, g.y + 1.1, TRICKS.plateClang);
      onEvent("clang", { team: g.team, x: g.x, y: g.y });
      return true;
    }
    if (g.trick === "ring" && trick.shields()) {
      fx.pick(g.x - Math.sign(dir) * 1.5, g.y + 1.1, TRICKS.mawCrumb);
      onEvent("clang", { team: g.team, x: g.x, y: g.y });
      return true;
    }
    if (plays(g, "swallow") && g.maw?.open) {
      g.maw.held = Math.min(TRICKS.mawHolds, g.maw.held + 1);
      fx.pick(g.x, g.y + 1.1, TRICKS.mawCrumb);
      onEvent("swallow", { team: g.team, x: g.x, y: g.y });
      return true;
    }
    if (plays(g, "stone") && !burning() && (g.chipped = !g.chipped)) { // the first hit only chips the stone
      fx.pick(g.x, g.y + 1, TRICKS.rubyClink);
      onEvent("clink", { team: g.team, x: g.x, y: g.y });
      return true;
    }
    return false;
  }
  const mawFresh = () => ({ open: true, t: TRICKS.mawOpen, held: 0, spit: 0, gap: 0, show: 0 });
  function mawInput(f, input, dt) {
    const m = (f.maw ??= mawFresh());
    if ((m.t -= dt) <= 0) {
      if (m.open) Object.assign(m, { open: false, t: TRICKS.mawChew });
      else Object.assign(m, { open: true, t: TRICKS.mawOpen, spit: m.held, held: 0, gap: 0, show: 0 });
      onEvent(m.open ? "spit" : "chew", { team: f.team, x: f.x, y: f.y });
    }
    if (m.open && (m.show -= dt) <= 0) { // the open mouth: row after row of teeth in the dark
      f.haunt?.hit();
      m.show = HAUNT.hitFor;
    }
    const out = m.open ? { ...input, shootEdge: false } : input; // a full mouth does not shoot
    if (m.spit > 0 && (m.gap -= dt) <= 0) {
      m.spit -= 1;
      m.gap = TRICKS.mawSpit;
      Object.assign(f, { shots: Math.max(f.shots, 1), cool: 0 });
      return { ...out, face: Math.sign(p1.x - f.x) || f.facing, shootEdge: true };
    }
    return out;
  }
  let rubyT = TRICKS.rubyBlow;
  function rubyInput(f, input, dt) {
    if ((rubyT -= dt) <= 0) {
      rubyT = TRICKS.rubyBlow;
      if (lamps.putOut()) onEvent("blow", { team: f.team, x: f.x, y: f.y });
    }
    return burning() ? { ...input, moveX: (input.moveX ?? 0) * TRICKS.rubySlow } : input;
  }
  // The Keeper lowers his arm while Glim is in the line of his shot.
  function sparesGlim(f, input) {
    if (!trick.spares()) return input;
    if (f.bot.aiming || f.bot.burst || input.shootEdge) f.bot.lostShot = true;
    Object.assign(f.bot, { aiming: false, burst: false, charge: 0 });
    return { ...input, shootEdge: false };
  }
  function vanish(g) {
    if (g.out) return;
    Object.assign(g, { out: true, ko: 0.001, hp: 0, vanishT: TRICKS.decoyBack });
    Object.assign(g.bot, { aiming: false, burst: false, charge: 0 });
    g.haunt?.clear();
    fx.pick(g.x, g.y + 0.9, TRICKS.decoyPuff);
    onEvent("vanish", { team: g.team, x: g.x, y: g.y });
  }
  function decoyBack(g, dt) {
    const boss = bots.find((b) => b.trick !== "decoy" && b.ko <= 0 && !b.out);
    if (!boss || decidedBy || (g.vanishT -= dt) > 0) return;
    respawn(g);
    Object.assign(g, { x: boss.x - boss.facing * 1.2, y: boss.y, facing: boss.facing, evNext: 0 });
    g.view.respawn(g);
  }
  const takeOwn = (f) => (f.index === 0 && options.arm ? equip(f, options.arm.id, true) : equip(f, "base"));
  function leaveLocker(f) {
    f.locker.occupant = null;
    f.locker.shake = 0.25;
    f.locker = null;
  }
  function igniteFlare(x, y) {
    const w = WEAPONS.flare;
    const mesh = new THREE.Mesh(sphere(0.22), sharedGlow(w.color));
    mesh.position.set(x, y + 0.25, 0.5);
    scene.add(mesh);
    pool.claim({
      x, y: y + 0.8, z: 1.6, color: w.color, intensity: 70, range: w.lightRadius, decay: 1.2,
      life: w.lightSeconds, fade: 1, flicker: !options.reduceFlashing, priority: PRIORITY.flare,
    });
    flares.push({ x, y, t: w.lightSeconds, mesh });
    sound(x, y, "shot", null, true);
  }
  function endBullet(i) {
    const b = bullets[i];
    scene.remove(b.mesh);
    b.light?.release();
    bullets.splice(i, 1);
  }

  // ---------- map modules (DD 5) ----------
  let playT = 0; // seconds of active play this round
  const ctx = {
    THREE, scene, map, mapId: map.id, fighters, p1, p2, bullets, lockers, pickups, crates: shotCrates, surfaces, lamps: null,
    lights: pool, progress: options.progress ?? { eggs: [], seenTips: [] }, reduceFlashing: Boolean(options.reduceFlashing),
    sound, onEvent, toon, glow, box, spawnBullet, spark, flash, rivalsOf, hit, leaveLocker,
    // Light shows this fighter now: the lights are on, a lamp or a flash is on it, or it glows.
    bright: (x, y) => lit || litAt(x, y),
    bend: 0, // how fast shots curve up (Crash)
    shows: (g) => lit || g.reveal > 0 || Boolean(g.bot?.aiming) || litAt(g.x, g.y),
    sun: (s) => {
      sunT = s;
      setLit(litByScene);
    },
    teamColors: TEAM,
    kick: (y) => {
      if (!options.reduceFlashing) camTick.y -= y;
    },
    fx, debris: fx.debris,
    blast: (b, radius) => {
      for (const g of rivalsOf(b.owner)) if (Math.hypot(g.x - b.x, g.y + BODY_H / 2 - b.y) < radius) hit(g, Math.sign(g.x - b.x), b.weapon, false, b.camps, b.owner);
    },
    reveal: (f, s) => {
      f.reveal = Math.max(f.reveal, s);
    },
    clock: () => playT,
  };
  const themeFx = map.world || (map.quiet && stage) ? { update() {} } : theme.build(ctx, { propsOnly: Boolean(stage) });
  lamps = createLamps(ctx, LAMPS, { burnSeconds: options.lampsOff ? 2 : 4, edge: theme.edge, stage });
  ctx.lamps = lamps;
  // Lit by a lamp, by the star or by the light of a goal (T-470).
  const litAt = (x, y) => lamps.isLitAt(x, y) || Boolean(goal?.lightsAt(x, y));
  mapEvents = createMapEvents(map.quiet ? null : map.look, ctx);
  const eggs = createEggs(map.id, ctx);
  const power = kit ? createPower(ctx, p1, kit) : null; // the superpower of the player's hero
  // The relics the player wears (options.relics, story/relics.js). The copy of the Dream Jar is two eyes in the dark.
  const relics = options.relics?.length ? createRelics({ ...ctx, stays }, options.relics, jarEyes()) : null;
  const toys = map.world ? createToys(map, surfaces, ctx) : null; // lifts, lava, wind ... of a world map
  const nav = toys ? createNav(map, surfaces, toys, random) : null; // the robots' way through it
  stage?.attach(ctx, toys);
  ctx.toys = toys;
  const boss = fighters.find((f) => TRICK_OF[f.trick]) ?? null;
  const trick = boss ? TRICK_OF[boss.trick](ctx, boss, TRICKS) : null;
  const garden = boss?.trick === "eyes" ? trick : null;
  // What a round is about besides the duel (matchGoals.js).
  const goal = MEMORY_GOALS.includes(level?.goal) ? createMemoryGoal(level.goal, ctx, { random }) : level?.goal ? createMatchGoal(level.goal, ctx, { size: level.rush, random, twist: level.memory?.twist ?? null, wet: (y) => Boolean(toys?.lava?.floods(y, 3)) }) : null;

  // ---------- bot ----------
  // It hunts: it walks to the last sound of the player it heard or to about where the player is, and sometimes to a weapon.
  // Only a player in a locker makes it search at random.
  // Each fighter has its own `bot` memory (freshBot) and `skill` (botRanks.js); the player's is used by autoInput only.
  // Room to walk to x, 0.3 ahead: over this level's floor (a crate top is over it too), and up to the arena wall,
  // where a fighter stops 0.6 from it.
  const hasRoom = (f, x) => Math.abs(x) <= TOWER.half - 0.35 &&
    FLOORS.some((s) => s.y < f.y + 0.02 && f.y - s.y < TOWER.floorGap - 0.1 && x >= s.x0 - EDGE_HELP && x <= s.x1 + EDGE_HELP);
  // A crate that stops a level shot of this bot before it meets the rival's body (BUG-046). FLARE flies over it, PUNCH
  // goes through the first stack. A level weapon may hop over (`over`) or go through all of them (`through`).
  function covered(f, foe) {
    const hint = ARMS[f.weapon]?.bot;
    if (f.weapon === "flare" || hint?.over || hint?.through) return false;
    const y = f.y + MUZZLE.y;
    const foeX = nav ? f.x + shortWay(foe.x - f.x, map) : foe.x;
    const dir = Math.sign(foeX - f.x);
    const between = shotCrates.filter((c) => {
      const face = dir > 0 ? c.x0 : c.x1;
      const near = c.rock ? 0.25 : 0; // a shot along an edge is no shot
      return y > c.y0 - near && y < c.y1 + near && (face - f.x) * dir > 0 && (foeX - face) * dir > BODY_HALF;
    });
    return between.length > (WEAPONS[f.weapon].pierce ?? 0);
  }
  // The floor a point belongs to: the highest one under it. A crate top and a jump belong to the floor below them.
  const floorAt = (x, y) => FLOORS.filter((s) => s.y < y + 0.1 && x >= s.x0 - EDGE_HELP && x <= s.x1 + EDGE_HELP)
    .reduce((a, b) => (!a || b.y > a.y ? b : a), null);
  // The ways off each floor: { to, x: where to walk, climb: 1 up, -1 down, jump: over a hole }. A way without climb and
  // jump is a drop through a hole.
  const ways = new Map(FLOORS.map((s) => [s, []]));
  for (const l of nav ? [] : LADDERS) {
    const low = floorAt(l.x, l.y0);
    const high = floorAt(l.x, l.y1);
    ways.get(low).push({ to: high, x: l.x, climb: 1 });
    ways.get(high).push({ to: low, x: l.x, climb: -1 });
  }
  for (const s of nav ? [] : FLOORS) {
    for (const [edge, side] of [[s.x0, -1], [s.x1, 1]]) {
      const x = edge + side;
      if (Math.abs(x) >= TOWER.half - 1) continue;
      const below = floorAt(x, s.y - 1);
      if (below) ways.get(s).push({ to: below, x });
      const over = FLOORS.find((o) => o.y === s.y && o !== s && (side > 0 ? o.x0 - s.x1 : s.x0 - o.x1) > 0 && (side > 0 ? o.x0 - s.x1 : s.x0 - o.x1) <= 6);
      if (over) ways.get(s).push({ to: over, x: side > 0 ? over.x0 + 1 : over.x1 - 1, jump: true });
    }
  }
  // The first way on the shortest walk from one floor to another, starting at x (Dijkstra; a map has at most 24 floors).
  function nextWay(from, to, x) {
    const best = new Map([[from, { cost: 0, x, first: null }]]);
    const open = new Set([from]);
    while (open.size) {
      const at = [...open].reduce((a, b) => (best.get(b).cost < best.get(a).cost ? b : a));
      if (at === to) return best.get(at).first;
      open.delete(at);
      const here = best.get(at);
      for (const w of ways.get(at)) {
        const cost = here.cost + Math.abs(w.x - here.x) + (w.climb ? TOWER.floorGap * (RUN / CLIMB) : 2);
        if (cost >= (best.get(w.to)?.cost ?? Infinity)) continue;
        best.set(w.to, { cost, x: w.x, first: here.first ?? w });
        open.add(w.to);
      }
    }
    return null;
  }
  // A second bot stops short of a place, on its own side, so two do not come as one. Not when that is another floor.
  function apart(f, x, y) {
    const by = f.index > 1 ? 5 * Math.sign(f.x - x) : 0;
    return floorAt(x + by, y) === floorAt(x, y) ? by : 0;
  }
  // About where the rival is.
  function trackGoal(f, foe) {
    const x = foe.x + (random() * 2 - 1) * f.skill.fuzz + apart(f, foe.x, foe.y);
    return { x: THREE.MathUtils.clamp(x, 1 - TOWER.half, TOWER.half - 1), y: foe.y };
  }
  // A shot of the rival that comes at the body of a bot on the ground: it jumps over some of them, chosen once per shot.
  // Stands, or swims: in water a fighter that keeps its place floats (T-469: the robots' rules for the ground hold there too).
  const planted = (f) => f.onGround || Boolean(map.swim);
  function dodges(f) {
    if (!planted(f)) return false;
    const ear = 1 << f.index; // each robot decides once for each shot, also when a faster one overtakes it (T-469)
    // On a map whose sides join, a shot from across the seam comes the short way (T-461).
    const gap = (k) => (nav ? shortWay(f.x - k.x, map) : f.x - k.x);
    // A LANCE that loads is seen by its glow, before it flies (T-469). In water a body moves slower, so it looks further.
    // Under a low roof a jump is short: it has to come late.
    const lowRoof = (surfaces.solids ?? []).some((c) => f.x > c.x0 - BODY_HALF && f.x < c.x1 + BODY_HALF && c.y0 > f.y && c.y0 < f.y + BODY_H + 2.2);
    // A FIREFLY that has found it comes from any side.
    const finds = (k) => k.turn > 0 && Math.hypot(gap(k), f.y + BODY_H / 2 - k.y) < FIREFLY_SEEN;
    const b = bullets.find((k) => k.owner.team !== f.team && !(k.read & ear) && !k.flare && (finds(k) || !(k.wait > (k.loads ? (map.swim ? 1 : LANCE_SEEN) : 0)) && gap(k) * k.vx > 0 &&
      Math.abs(gap(k)) < Math.abs(k.vx) * (map.swim ? SWIM_LOOK : k.weapon === "firefly" ? SLOW_JUMP : lowRoof ? LATE_JUMP : 0.3) && k.y > f.y && k.y < f.y + BODY_H));
    if (!b) return false;
    b.read |= ear;
    f.bot.lineY = b.y - f.y;
    // A robot sees a shot from far coming: the further, the likelier it jumps it (T-460). Close shots: its own skill.
    const far = f === p1 ? 0 : Math.max(0, Math.min(1, (Math.abs((nav ? shortWay(f.x - b.sx, map) : f.x - b.sx)) - FAR_SHOT) / FAR_SPAN));
    const chance = Math.max(f.skill.dodge, f.skill.dodge + (FAR_DODGE - f.skill.dodge) * far);
    if (b.turn > 0) {
      if (random() >= Math.max(chance, FIREFLY_LOST)) return false;
      b.turn = 0; // whom it followed jumps, and it flies straight on
      return true;
    }
    if (f !== p1 && b.spray) {
      const jumps = random() < Math.max(chance, b.camps ? STILL_SPRAY_DODGE : SPRAY_DODGE);
      if (jumps) onEvent("dodged", { x: f.x, y: f.y }); // the player sees why a spray misses (T-464)
      return jumps;
    }
    return random() < (f !== p1 && b.still ? STILL_SPRAY_DODGE : chance);
  }
  function randomGoal(f, foe) {
    if (f.weapon === "base" && random() < f.skill.pickupChance) {
      const p = pickups[Math.floor(random() * pickups.length)];
      if (p.wait <= 0) return { x: p.x, y: p.y, pickup: true };
    }
    if (foe && !foe.locker) return trackGoal(f, foe);
    const s = FLOORS[Math.floor(random() * FLOORS.length)];
    return { x: s.x0 + 1 + random() * (s.x1 - s.x0 - 2), y: s.y };
  }
  // The feet of a bot in a fight: it comes near, then steps to and fro; with an empty clip it runs from the rival, and
  // dances there until the clip is full. A shot flies level, so this makes a bot alive and no harder to hit.
  // A rival with an empty clip and time left before it is full: the moment for a robot to run in (T-460).
  const reloading = (g) => g.shots <= 0 && g.refill > RUSH_WHILE;
  // A level shot of f would meet g: g's body is at f's muzzle height (a little more, a shot is not a point), in range.
  const inLine = (f, g) => g.ko <= 0 && !g.locker && !g.door && Math.abs(g.y + BODY_H / 2 - (f.y + MUZZLE.y)) < BODY_H / 2 + 0.3 &&
    Math.abs(nav ? shortWay(g.x - f.x, map) : g.x - f.x) < f.skill.range + 2;
  // How far a robot keeps from a rival that has shots (T-460): KEEP in the dark. A rival it has not seen for STALK_AFTER s
  // and has not shot for as long is stalked: it creeps in by STALK_SPEED a second, to its sight, so a hero who hides and
  // waits is found (T-461). In
  // the light, and after OVERTIME s of play, it keeps no distance: it comes to fight, and a round always ends.
  function keepFrom(f) {
    if (f.style?.keep > KEEP && playT < OVERTIME) return Math.min(f.style.keep, f.skill.range - 1.5); // a SNIPER keeps far, lit or not
    if (lit || playT > OVERTIME) return 0;
    const foe = rival(f); // a rival that shoots is no hider: it is heard and waited for
    const lost = Math.max(0, Math.min(f.bot.lostT ?? 0, playT - (foe.lastShot ?? -9)) - STALK_AFTER);
    return Math.max(f.skill.sight - 1.5, Math.min(f.style?.keep ?? KEEP, f.skill.range - 1.5) - lost * STALK_SPEED);
  }
  // A hero who stands on one spot and shoots: its flashes show it in the dark.
  const shootsStanding = (foe) => stays(foe) && playT - (foe.lastShot ?? -9) < STAND_SEEN;
  function footwork(f, far, dt) {
    const { bot, facing } = f;
    const empty = f.shots <= 0;
    const foe = rival(f);
    const robot = f !== p1;
    // Never so far that it loses the rival in the dark.
    let near = Math.min(BOT_NEAR, f.skill.sight - 1.5), away = Math.min(BOT_AWAY, f.skill.sight - 1);
    const free = (way) => !f.blocked && (Boolean(map.swim) || hasRoom(f, f.x + way * (0.4 + Math.abs(f.vx) * 0.08)));
    // A robot never fights touching (T-462, third owner verdict: "a scrum"): closer than MIN_GAP it steps back.
    if (robot && far < MIN_GAP && free(-facing)) return -facing * 0.8;
    if (robot && !empty) {
      if (reloading(foe) && f.style?.press !== false) near = PRESS; // in, while the rival cannot answer
      else if (keepFrom(f) > 0) {
        near = keepFrom(f);
        // Too near a rival that can shoot: a step back, unless that is off the floor or into a wall.
        if (far < near - 1.5 && free(-facing)) return -facing * 0.7;
      }
    }
    // Who stands still is shot from where its own shots can be jumped, never face to face: there the hero with more
    // hearts won by standing and tapping (T-466, seventh owner).
    if (robot && shootsStanding(foe) && !lit && playT < OVERTIME) {
      near = Math.min(STAND_OFF, f.skill.range - 1.5);
      if (far < near - 0.5 && free(-facing)) return -facing;
      if (far <= near + 1) return 0;
    }
    if (!empty && far > near + 1) return free(facing) ? facing * (robot && near === PRESS ? 1 : 0.8) : 0;
    if (empty && far < away - 0.8 && f.refill > 0.7 && free(-facing)) return -facing;
    bot.stepT -= dt;
    if (bot.stepT <= 0 || !free(bot.step)) {
      bot.stepT = BOT_STEP.least + random() * BOT_STEP.more;
      const tight = far < near - 1.5;
      bot.step = tight ? -facing : bot.step ? 0 : random() < 0.5 ? 1 : -1; // a step, a stop, a step
      if (!free(bot.step)) bot.step = free(-bot.step) && !tight ? -bot.step : 0;
    }
    return far > away && bot.step === -facing ? 0 : bot.step * 0.5;
  }
  // T-469: a robot that has not left its place for STUCK_AFTER s and fights nobody hangs on something. It lets go: for
  // STUCK_GO s it goes another way, then thinks anew. No map may hold a robot for ever, nor make a round without an end.
  function unstick(f, input, dt) {
    const { bot } = f;
    if (!(Math.abs(f.x - bot.hereX) < 0.6 && Math.abs(f.y - bot.hereY) < 0.6)) Object.assign(bot, { hereX: f.x, hereY: f.y, hereT: 0 });
    bot.hereT += dt;
    const wanted = goal?.mark(); // it waits in the light, or it is on its way to a star (T-470): not lost
    if (bot.aiming || bot.burst || (wanted && !goal.errand(f)) || (bot.saw && playT < OVERTIME && !map.swim && inLine(f, rival(f)))) bot.hereT = 0;
    // One that goes round and round (a mushroom throws it back each time) has not seen the hero for LOST_AFTER s, or has
    // come no nearer to the star or the light it goes for: it is still in the corner where it was.
    const far = !(Math.abs(f.x - bot.roamX) < ROAM.x && Math.abs(f.y - bot.roamY) < ROAM.y);
    if (far) Object.assign(bot, { roamX: f.x, roamY: f.y });
    const race = goal && goal.id !== "rush";
    const round = race ? !far && !goal.lightsAt(f.x, f.y) && !bot.aiming && !bot.burst : !bot.saw;
    bot.roamT = !round || bot.goT > 0 ? 0 : (bot.roamT ?? 0) + dt;
    const lost = bot.roamT > LOST_AFTER;
    if (!(bot.goT > 0) && (bot.hereT > STUCK_AFTER || lost)) Object.assign(bot, { goT: lost ? STUCK_GO * 2.5 : STUCK_GO, goX: random() < 0.5 ? -1 : 1, goUp: random() < 0.5, hereT: 0, goal: null, way: null, from: null });
    if (!(bot.goT > 0)) return input;
    bot.goT -= dt;
    return { ...input, moveX: bot.goX, up: bot.goUp, down: !bot.goUp && Boolean(map.swim), jumpEdge: f.onGround && bot.goUp };
  }
  function botInput(f, dt) {
    const input = { moveX: 0, up: false, down: false, jumpEdge: false, shootEdge: false };
    const foe = rival(f);
    const { bot, skill: BOT, rank } = f;
    // T-469: in water nobody jumps, so a robot dives or rises out of the line of a shot (before, it took every hit there).
    if (map.swim) {
      const comes = playT < OVERTIME && dodges(f); // late in a round it comes and fights, so every round ends
      if (comes) Object.assign(bot, { duckT: 0.5, duckUp: f.y < 1 || (bot.lineY < BODY_H / 2 + 0.3 && f.y < map.top - 5) }); // the short way out of the line
      if (bot.duckT > 0) {
        input.jumpEdge = comes;
        input[bot.duckUp ? "up" : "down"] = true;
        if (Math.abs(foe.x - f.x) > STAND_OFF) input.moveX = Math.sign(foe.x - f.x); // and it goes on toward the hero
        input.face = f.facing;
        bot.duckT -= dt;
        bot.shootT -= dt;
        return input;
      }
    }
    // T-461: a robot that glows stands and aims; then it fires its clip and runs.
    if (bot.aiming || bot.burst) {
      input.face = f.facing;
      if (bot.aiming) {
        input.jumpEdge = dodges(f) && (surfaces.env?.gravity ?? 1) >= 1; // it still hops over a shot (not where a hop floats)
        bot.charge -= dt;
        // A rival in the air is waited for: the glow holds (up to HOLD s more) until it comes down to the shot.
        const high = !planted(foe) && !foe.climbing && foe.y > f.y + MUZZLE.y && bot.charge > -HOLD / (surfaces.env?.gravity ?? 1);
        // At the end it fires if the rival is in line; a rival gone to another floor (or still in the air) is let go.
        if (bot.charge <= 0 && !high) Object.assign(bot, { aiming: false, burst: inLine(f, foe), lineT: 0 });
        if ((bot.chargeFx -= dt) <= 0) {
          bot.chargeFx = 0.09;
          if (!f.haunt) fx.muzzle(muzzleX(f), f.y + MUZZLE.y, f.facing, CHARGE_HUE, 0.45);
        }
      }
      if (bot.burst) {
        // No shot into a shield, nor past a rival out of line: the burst waits, and ends after LINE_WAIT s out of line.
        // A hero who stands and shoots does not get a trade: the robot jumps its shots also between its own (T-466).
        if (shootsStanding(foe) && (surfaces.env?.gravity ?? 1) >= 1) input.jumpEdge = dodges(f);
        const line = inLine(f, foe);
        bot.lineT = line ? 0 : bot.lineT + dt;
        input.shootEdge = line && !(foe.safe > 0);
        if (f.shots <= 0 || foe.ko > 0 || bot.lineT > LINE_WAIT) bot.burst = false;
      }
      return input;
    }
    const ear = 1 << f.index;
    for (const e of events) {
      if (!e.who || e.who.team === f.team || e.heard & ear) continue;
      e.heard |= ear;
      if (e.loud || Math.hypot(e.fx - f.x, e.fy - f.y) < BOT.hear) {
        bot.goal = { x: e.fx + apart(f, e.fx, e.fy), y: e.fy };
        bot.goalT = 7;
        bot.slow = false;
      }
    }
    bot.shootT -= dt;
    bot.goalT -= dt;
    bot.trackT -= dt;
    if (bot.trackT <= 0 && !foe.locker && foe.ko <= 0 && !(bot.goal?.pickup && f.weapon === "base")) {
      Object.assign(bot, { goal: trackGoal(f, foe), goalT: 9, slow: false, trackT: BOT.track });
    }
    input.jumpEdge = dodges(f) || (f.style?.hop > 0 && f.onGround && !f.climbing && random() < dt * f.style.hop);
    const dx = nav ? shortWay(foe.x - f.x, map) : foe.x - f.x;
    const dyFoe = foe.y - f.y;
    const errand = goal?.errand(f) ?? null; // the star or the light it goes for (T-470)
    // Map weapon hints (mapArms.js `bot`): "aim" caps the range; "vertical" (PLUMB) fires at a rival straight above or
    // below, from its min rank up. Below that rank the bot treats it as a level weapon.
    const hint = ARMS[f.weapon]?.bot;
    const vertical = hint?.mode === "vertical" && rank >= hint.minRank;
    const range = hint?.mode === "aim" ? Math.min(BOT.range, hint.maxRange) : BOT.range;
    const known = !foe.locker && !foe.door && foe.ko <= 0 && (lit || foe.reveal > 0 || litAt(foe.x, foe.y));
    // A PLUMB target: a known rival above or below. The bot turns to it on the spot; closer than 0.4 no turn helps.
    const column = vertical && known && !f.climbing && Math.abs(dyFoe) > 1.5 && Math.abs(dyFoe) <= hint.maxRange;
    const tooClose = Math.abs(dx) < 0.4;
    if (vertical && !tooClose) bot.aside = 0;
    if (column && !tooClose) f.facing = Math.sign(dx);
    // PLUMB bolts start at the shared muzzle: the bot lines up that column, not its feet.
    const colDx = nav ? shortWay(foe.x - muzzleX(f), map) : foe.x - muzzleX(f);
    // Every other weapon shoots level: only when the muzzle height is inside the rival's body. A rival that hangs on a
    // ladder above or below that height is no target: the bot goes on.
    const muzzleY = f.y + MUZZLE.y;
    const level = foe.y < muzzleY && muzzleY < foe.y + BODY_H;
    const sees = vertical
      ? column && Math.abs(colDx) < 0.4
      : !f.climbing && Math.abs(dyFoe) < (foe.onGround || foe.climbing ? 1.5 : JUMP_SEEN / (surfaces.env?.gravity ?? 1)) && Math.abs(dx) < range && !foe.locker && !foe.door && foe.ko <= 0 && (level || !foe.climbing) &&
        (lit || foe.reveal > 0 || Math.abs(dx) < BOT.sight || (f !== p1 && shootsStanding(foe)) || litAt(foe.x, foe.y));
    // With PLUMB, a known rival off the column draws the bot to stand under or over it (its own level, the rival's x).
    if (column && !sees) {
      if (tooClose || Math.abs(colDx) < 1) {
        // The last step at a slow walk, so it stops inside the column. Too close: it steps aside, one way until a
        // crate stops it: to the arena middle, or the other way at a floor end.
        if (tooClose && !bot.aside) {
          bot.aside = foe.x > 0 ? -1 : 1;
          if (!floorUnder(surfaces, f.x + bot.aside, f.y)) bot.aside *= -1;
        } else if (tooClose && f.blocked) bot.aside *= -1;
        input.moveX = (tooClose ? bot.aside : Math.sign(colDx)) * 0.3;
        return input;
      }
      bot.goal = { x: f.x + colDx, y: f.y };
      bot.goalT = 1;
    }
    // Behind a crate: no shot. It goes to the rival as to a sound, over the crate.
    // (A swimmer goes on round it for a moment, else two of them hang behind one rock.)
    if (map.swim) bot.round = covered(f, foe) ? 0.8 : (bot.round ?? 0) - dt;
    const cover = sees && !vertical && (covered(f, foe) || bot.round > 0);
    // A jump over a hole is never broken off, and a run too fast to stop at the hole becomes one, also when it sees the
    // rival on the way.
    if (f.onGround) bot.leap = false;
    const slips = f.onGround && bot.way?.jump && Math.abs(f.vx) > 3 && !hasRoom(f, f.x + f.vx * 0.06);
    if (sees && !cover && slips) {
      input.moveX = Math.sign(f.vx);
      input.jumpEdge = bot.leap = !hasRoom(f, f.x + f.vx * dt);
      return input;
    }
    if (cover) Object.assign(bot, { goal: { x: foe.x, y: foe.y }, goalT: 5, slow: false });
    if (sees && !cover) {
      if (!bot.saw) bot.shootT = Math.max(bot.shootT, BOT.reaction);
      bot.saw = true;
      bot.lostT = 0;
      if (!vertical) f.facing = Math.sign(dx) || 1; // turning would swing the PLUMB muzzle off the column
      // From a crate top the shot flies over a rival on the floor, so the bot steps off on the rival's side first. It
      // shoots at every distance: a shot also meets a rival inside the shooter (spawnBullet `from`).
      const aimed = vertical || level;
      if (!vertical) {
        bot.aside = 0;
        if (!aimed && dyFoe < 0) input.moveX = f.facing * 0.5;
        // It closes in while it fights, but does not walk off its floor.
        else if (aimed) {
          input.moveX = footwork(f, Math.abs(dx), dt);
          if (Math.abs(input.moveX) < 1) input.face = f.facing; // small steps go sideways: it keeps its eyes on the rival
        }
      }
      // T-470: a star or a light is worth more than the fight: it goes there, and shoots at the rival on its way.
      if (errand && !bot.leap) {
        Object.assign(bot, { goal: { x: errand.x, y: errand.y }, goalT: 1, slow: false });
        const { moveX, up, down, jumpEdge } = travel(f, { moveX: 0, up: false, down: false, jumpEdge: false, shootEdge: false }, dt);
        Object.assign(input, { moveX, up, down, jumpEdge: jumpEdge || input.jumpEdge, face: f.facing });
      }
      if (bot.leap) input.moveX = Math.sign(bot.tx - f.x);
      // On a world map a jump goes on to where it leads, and a swimmer comes to the rival's height.
      if (errand) { /* its way is the way to the star */ } else if (map.swim) {
        input.up = dyFoe > 0.35;
        input.down = dyFoe < -0.35;
      } else if (nav && !f.onGround) input.moveX = nav.steer(f, { x: foe.x, y: foe.y }, { ...input }, dt).moveX;
      // A rival that stands still is locked on (T-460): no wait, no doubt.
      const locked = f !== p1 && stays(foe);
      if (locked && bot.shootT > BOT.shootEvery * 0.5) bot.shootT = BOT.shootEvery * 0.5;
      // The player's own brain (autoplay, the sims' child) knows the robots' rule: a glowing robot is shot at once.
      if (f === p1 && foe.bot?.aiming && bot.shootT > 0.1 && (f.lastShot ?? -9) < playT - SPRAY_GAP) bot.shootT = 0.1;
      // T-461: a rival that jumps on its floor comes down again: a robot on the ground glows for it as well.
      const landing = !vertical && f !== p1 && f.onGround && !foe.onGround && !foe.climbing && dyFoe > 0;
      // Where a hop floats (gravity below 1) a rival in the air is met in the air: the robot hops up and shoots level.
      if (landing && !aimed && (surfaces.env?.gravity ?? 1) < 1 && foe.y > f.y + 1.5 && bot.shootT <= BOT.shootEvery * 0.5) input.jumpEdge = true;
      else if ((aimed || landing) && bot.shootT <= 0) {
        // A lower rank sometimes hesitates and lets the moment pass.
        const goes = locked || random() >= BOT.hesitate;
        bot.shootT = BOT.shootEvery;
        if (goes && f !== p1 && playT < calmFor && !(foe.lastShot >= 0)) {
          // T-462: the first levels start calm: the robot shows itself but holds its fire until the hero has shot once,
          // or CALM seconds of the round have gone (the third owner lost level 1 0-3 while it read the words).
          input.face = f.facing;
        } else if (errand && f !== p1 && goal.rushes(f)) {
          bot.shootT = 0.3; // first the star
        } else if (goes && f !== p1 && planted(f) && f.shots > 0 && !vertical && f.weapon !== "trap" && !(foe.safe > 0)) {
          // T-461: on the ground it glows, then fires the clip (see charge); in a jump it shoots at once (a rival on a crate
          // top is level only in the jump). The glow is a light: the player sees it in the dark.
          bot.charge = bot.chargeAll = charge(BOT, locked) * (f.style?.glow ?? 1);
          bot.aiming = true;
          onEvent("glow", { team: f.team });
          if (f.trick === "lie") { // his face stays dark: only the crown tells (bossTricks.js)
            f.haunt?.clear();
            onEvent("crown", { team: f.team, x: f.x, y: f.y });
          } else f.haunt?.glow(bot.charge);
          bot.chargeFx = 0;
          if (!f.haunt) pool.claim({ x: f.x, y: f.y + 1, z: 0.9, color: CHARGE_HUE, intensity: 9, range: 4, decay: 1.4, life: bot.charge + 0.3, fade: 0.2, priority: PRIORITY.shot });
          for (const g of fighters) if (g !== f && g.team === f.team) g.bot.shootT = Math.max(g.bot.shootT, bot.charge + TAKE_TURNS);
          input.face = f.facing;
          input.moveX = 0;
          return input;
        }
        input.shootEdge = goes && !(errand && f !== p1 && goal.rushes(f)) && (f === p1 || !(foe.safe > 0)); // a robot keeps its clip while the rival is shielded
        if (input.shootEdge && f.shots > 0) for (const g of fighters) if (g !== f && g.team === f.team) g.bot.shootT = Math.max(g.bot.shootT, TAKE_TURNS);
      }
      if (!errand) Object.assign(bot, { goal: { x: foe.x, y: foe.y }, goalT: 5 });
      return input;
    }
    // T-461: a rival out of sight for a moment (a jump, a step into the dark) is not new: no fresh reaction time.
    bot.lostT = (bot.lostT ?? 0) + dt;
    if (bot.lostT > SAW_FOR) bot.saw = false;
    bot.aside = 0;
    if (f.weapon === "trap") input.shootEdge = true;
    // PLUMB hits nobody on its own floor: beside the rival the bot shoots it empty and goes on with the BLASTER.
    if (vertical && !foe.locker && Math.abs(dyFoe) <= 1.5 && Math.abs(dx) < BOT.sight) input.shootEdge = true;
    if (f.climbing) {
      input.up = bot.climbDir > 0;
      input.down = bot.climbDir < 0;
      return input;
    }
    if (errand) Object.assign(bot, { goal: { x: errand.x, y: errand.y }, goalT: 1, slow: false });
    else if (!bot.goal || bot.goalT <= 0) {
      bot.goal = randomGoal(f, foe);
      bot.goalT = 9;
      bot.slow = Boolean(foe.locker) && random() < 0.35;
    }
    const to = bot.goal;
    // In the dark it comes no nearer than KEEP to a rival that has shots: it waits there for a shot or a step to show
    // the rival, and runs in when the rival's clip is empty (T-460). Behind a crate it goes on, over it.
    if (f !== p1 && !errand && !to.pickup && !foe.locker && !reloading(foe) && Math.abs(to.y - f.y) < 0.6 && Math.abs(foe.y - f.y) < 1.5 && !covered(f, foe)) {
      const gap = Math.abs(nav ? shortWay(foe.x - f.x, map) : foe.x - f.x);
      if (gap < keepFrom(f)) {
        input.moveX = footwork(f, gap, dt);
        return input;
      }
    }
    return travel(f, input, dt);
  }
  // One step on the way to bot.goal: along the floors, up and down the ladders, over the holes.
  function travel(f, input, dt) {
    const { bot } = f;
    const to = bot.goal;
    if (nav) return nav.steer(f, to, input, dt);
    const seg = floorUnder(surfaces, f.x, f.y);
    if (f.onGround) { // in the air it keeps its way
      const from = floorAt(f.x, f.y);
      const over = floorAt(to.x, to.y);
      bot.way = from === over ? null : nextWay(from, over, f.x);
      bot.tx = bot.way ? bot.way.x : to.x;
      if (!bot.way && (from !== over || Math.abs(to.x - f.x) < 0.6)) {
        bot.goal = null;
        return input;
      }
      const climb = bot.way?.climb;
      if (climb && Math.abs(f.x - bot.tx) < 0.5 && Math.abs(f.y - from.y) < 0.1) {
        bot.climbDir = climb;
        input.up = climb > 0;
        input.down = climb < 0;
        return input;
      }
    }
    const tx = bot.tx ?? to.x;
    const dir = Math.sign(tx - f.x);
    input.moveX = dir * (bot.slow ? 0.5 : 1);
    // The last tick on the floor: a jump from further back falls short of a 6 u gap.
    const lead = EDGE_HELP - RUN * dt;
    const atEdge = seg && FLOORS.includes(seg) && (dir > 0 ? f.x > seg.x1 + lead : f.x < seg.x0 - lead);
    // Jump over a crate, and over a hole when its way leads to the other side.
    if (f.onGround && atEdge && bot.way?.jump) input.jumpEdge = bot.leap = true;
    else if (f.onGround && f.blocked) input.jumpEdge = true;
    // A jump over a crate comes down before the hole, not in it: the next jump starts at the edge.
    else if (!f.onGround && !bot.leap && bot.way?.jump && !hasRoom(f, f.x + dir)) input.moveX = 0;
    return input;
  }

  // ---------- simulation ----------
  let roundOver = false;
  // Who is knocked out falls to the floor and slides to a stop: nobody hangs in the air.
  function fallDown(f, dt) {
    if (f.onGround && !f.mount && f.vx === 0) return;
    f.climbing = f.ride = f.door = null;
    if (map.swim) f.y = Math.max(0, f.y - dt * 0.8);
    else stepMove(f, { moveX: 0, jumpEdge: false }, surfaces, dt);
    if (map.fall && f.y < -8) f.y = -8;
  }
  function hide(f, locker) {
    locker.occupant = f;
    locker.shake = 0.25;
    f.locker = locker;
    onEvent("locker", { team: f.team });
    f.x = locker.x;
    f.vx = 0;
  }
  // Back in (T-470): at the start point that is furthest from its rivals and dry, with a moment in which nothing hurts it.
  function comeBack(f) {
    const free = SPAWNS.flat().filter((p) => !toys?.lava?.floods(p.y, 3));
    const far = (p) => Math.min(...rivalsOf(f).map((g) => Math.hypot(g.x - p.x, (g.y - p.y) * 2)), 99);
    f.spawn = (free.length ? free : SPAWNS.flat()).reduce((a, b) => (far(b) > far(a) ? b : a));
    respawn(f);
    Object.assign(f, { prevX: f.x, prevY: f.y, safe: f === p1 ? BACK_SAFE.hero : BACK_SAFE.robot });
    if (f.team === 1) Object.assign(f.bot, freshBot());
    fx.pick(f.x, f.y + 0.9, TEAM[f.team]);
    onEvent("back", { team: f.team, x: f.x, y: f.y });
  }
  function updateFighter(f, input, dt) {
    // A player who runs into a crate hops onto it, as the robots do (T-465, sixth owner: "small crates stop you dead").
    // Only after a moment of pushing: a stick that turns back and forth does not hop.
    f.pushT = f === p1 && f.blocked && f.onGround && !f.climbing && Math.abs(input.moveX) > 0.5 ? (f.pushT ?? 0) + dt : 0;
    if (f.pushT > CRATE_HOP) {
      input = { ...input, jumpEdge: true };
      f.pushT = 0;
    }
    // How long it has stood on one spot (T-460: the robots lock on to a still rival).
    // How long it has not left one spot, jumps and small steps included (T-467).
    if (!(Math.abs(f.x - f.spotX) < SPOT) || !(Math.abs(f.y - f.spotY) < 4)) Object.assign(f, { spotX: f.x, spotY: f.y, spotT: 0 });
    f.spotT += dt;
    f.stillT = Math.abs(input.moveX) < 0.15 && !input.jumpEdge && !input.up && !input.down && planted(f) ? (f.stillT ?? 0) + dt : 0;
    f.cool -= dt;
    f.reveal -= dt;
    if (f.shots < f.maxShots) {
      f.refill -= dt;
      if (f.refill <= 0) {
        f.shots = f.maxShots;
        f.quick = 0;
        if (f === p1) onEvent("reloaded", {});
        if (f.index === 0 && options.arm && (f.own || f.weapon === "base")) takeOwn(f); // its own weapon fills up too
      }
    }
    if (f.ko > 0) {
      f.ko -= dt;
      fallDown(f, dt);
      if (f.ko <= 0) {
        f.ko = 0.001; // stays down until the scene starts the next round
        if (f === decidedBy) roundOver = true;
        else if (f.back && !decidedBy) comeBack(f);
        else if (!f.out) {
          f.out = true; // the others fight on: this one is gone
          fx.pick(f.x, f.y + 0.9, TEAM[f.team]);
        }
      }
      return;
    }
    if (f === p1 && power) {
      if (input.powerEdge) power.press();
      if (power.steer(input, dt)) {
        if (surfaces.solids) keepOut(f, surfaces);
        toys?.after(f, input, dt);
        f.prevUp = input.up;
        return;
      }
    }
    if (f.locker) {
      if (input.moveX !== 0 || input.jumpEdge || input.up) leaveLocker(f);
      toys?.lava?.after(f, input, dt); // lava finds a hidden one too
      return;
    }
    // The toys of a world map come first: in water, on a slide or in a door the feet do not walk.
    const carried = toys?.steer(f, input, dt);
    if (carried?.busy) {
      f.prevUp = input.up;
      return;
    }
    const near = (l) => Math.abs(f.x - l.x) < 0.8;
    const upLadder = LADDERS.find((l) => near(l) && f.y >= l.y0 - 0.1 && f.y < l.y1 - 0.1);
    const downLadder = LADDERS.find((l) => near(l) && f.y > l.y0 + 0.1 && f.y <= l.y1 + 0.1);
    if (!f.climbing && !f.ride) {
      if (input.up && upLadder) f.climbing = upLadder;
      else if (input.down && f.onGround && downLadder) f.climbing = downLadder;
      else if (input.down && f.onGround) {
        // Only the player hides: a robot that wanted to drop through a floor in front of a locker went in and out of it for ever (T-469).
        const locker = f === p1 && lockers.find((l) => !l.occupant && Math.abs(l.x - f.x) < 0.9 && Math.abs(l.y - f.y) < 0.1);
        if (locker) {
          hide(f, locker);
          return;
        }
        // Stick down on a thin floor of a world map: through it.
        if (toys && !f.prevDown && !f.mount && !map.swim && floorUnder(surfaces, f.x, f.y)?.thin) Object.assign(f, { onGround: false, y: f.y - 0.06, vy: -3, coyote: 0 });
      }
    }
    if (carried) {
      if (carried.jumped) {
        f.ev |= EV.jump;
        onEvent(map.swim ? "stroke" : "jump", { team: f.team, voice: f.def.id });
      }
    } else if (f.climbing) {
      const l = f.climbing;
      f.coyote = f.turn = 0;
      const dir = (input.up ? 1 : 0) - (input.down ? 1 : 0);
      f.x += (l.x - f.x) * Math.min(1, dt * 14);
      f.vx = 0;
      f.vy = 0;
      f.y += dir * CLIMB * dt;
      f.onGround = false;
      if (f.y >= l.y1 || f.y <= l.y0) {
        f.y = f.y >= l.y1 ? l.y1 : l.y0;
        f.climbing = null;
        f.onGround = true;
      } else if (input.jumpEdge || (dir === 0 && input.moveX !== 0)) {
        f.climbing = null;
        f.vy = input.jumpEdge ? JUMP * 0.75 : 0;
        f.vx = Math.sign(input.moveX) * WALK;
      }
    } else {
      // Up on the stick jumps only for the robots and the automatic player. A child's thumb slides up while it runs, so for
      // a person (input.upClimbs) up climbs ladders and opens doors, and only the JUMP button jumps (Razvan, 2026-12-28).
      const upTap = input.up && !input.upClimbs && !f.prevUp && !upLadder;
      const { jumped, landVy, threw } = stepMove(f, { moveX: input.moveX, jumpEdge: input.jumpEdge || upTap }, surfaces, dt);
      if (input.face) f.facing = input.face;
      if (threw) {
        f.ev |= EV.jump;
        toys.threw(f, threw);
      }
      if (jumped) {
        f.ev |= EV.jump;
        onEvent("jump", { team: f.team, voice: f.def.id });
      }
      if (landVy < -7) {
        if (!jumped) f.ev |= EV.land; // a jump on the landing tick: the creature stretches, the landing is only heard
        sound(f.x, f.y, "land", f, true);
        onEvent("land", { team: f.team, voice: f.def.id });
      }
      if (f.onGround && Math.abs(f.vx) > 4) {
        f.stepT -= dt;
        if (f.stepT <= 0) {
          f.stepT = 0.3;
          sound(f.x, f.y, "step", f, false);
        }
      }
    }
    toys?.after(f, input, dt);
    if (input.shootEdge && f.cool <= 0) {
      if (f === p1 && f.shots <= 0) onEvent("dry", {}); // a press on an empty clip answers too
      // Aim help only for one who has just stopped to shoot: not for a spray, a run or one who stands all round.
      if (f === p1 && f.shots > 0 && !input.moveX && f.stillT < AIM_STOPPED && playT - (f.lastShot ?? -9) >= SPRAY_GAP) faceFoe(f);
      fire(f);
      if (f.bot?.burst) f.cool = level?.n === 1 ? FIRST_BURST_GAP : BURST_GAP; // the shots of a robot's burst come one by one: each can be jumped
    }
    f.prevUp = input.up;
    f.prevDown = input.down;
  }

  // The camera follows the player, or for a while another fighter (setCameraFocus: a champion on its entrance). It shows
  // more of the side the player looks at and runs to: that is where the shots go.
  let camFocus = null;
  let camSpot = null; // a place that the camera goes to instead: the middle of a knockout
  let ahead = 0;
  const AHEAD = 3.2;
  // How high the camera goes. On a painted map there is something to see above the top floor, so who stands up there is
  // not pushed under the score and the clock.
  const highest = Math.max(...FLOORS.map((s) => s.y));
  const camTop = () => Math.max(view.h / 2 - 1.2, TOWER.top + HUD_HEADROOM - view.h / 2, stage?.look ? Math.min(highest + view.h * 0.1, TOWER.top + 4.8 - view.h / 2) : 0);
  // A painted map goes on behind its walls, so the camera may look a little over the side: who fights there is not under
  // the thumbs of the player.
  const overSide = stage?.look && !map.env?.wrap ? 6 : 1;
  // The lowest camera that keeps this fighter under the score, the minimap and the clock, on every map and in every jump
  // (T-469, tenth owner: on the moon and the isles the hero went behind them).
  const underHud = (f) => f.y + HUD_BAND - view.h / 2;
  function cameraTarget() {
    // At a side the camera goes a little further out, so the hero never stands under the stick or the buttons (T-465).
    const maxX = Math.max(0, TOWER.half + overSide - view.w / 2 + view.w * EDGE_ROOM);
    const f = camFocus ?? p1;
    // Closer means a smaller picture, so it may go nearer to the sides.
    const nearX = Math.max(0, TOWER.half + overSide - view.w / 2 / zoomTick.now);
    if (camSpot) return [THREE.MathUtils.clamp(camSpot.x, -nearX, nearX), camSpot.y + view.h * 0.13];
    return [
      THREE.MathUtils.clamp(f.x + (f === p1 ? ahead : 0), -maxX, maxX),
      Math.max(THREE.MathUtils.clamp(f.y + view.h * 0.16, view.h / 2 - 1.2, camTop()), underHud(f)),
    ];
  }

  // The camera eases to its target once per tick; at a round start and a resize it jumps there.
  function followCamera([x, y], dt) {
    camTick.prevX = camTick.x;
    camTick.prevY = camTick.y;
    zoomTick.prev = zoomTick.now;
    zoomTick.now += (zoomTick.goal - zoomTick.now) * Math.min(1, dt * (zoomTick.goal > zoomTick.now ? 9 : 4));
    camTick.x += (x - camTick.x) * Math.min(1, dt * 6);
    camTick.y += (y - camTick.y) * Math.min(1, dt * 6);
    if (!camSpot && !camFocus) camTick.y = Math.max(camTick.y, underHud(p1)); // a fast jump does not outrun it
  }
  const jumpCamera = ([x, y]) => Object.assign(camTick, { x, y, prevX: x, prevY: y });

  // One bullet for one frame, in the DD 5 order: move, map weapon step, lamps, surprises, secrets, fighter hit,
  // then the default crate, wall and range tests (skipped this frame on "keep"). Returns false while the bullet
  // flies, else true, or the surface a flare landed on.
  function stepBullet(b, dt) {
    let x0 = b.x;
    const y0 = b.y;
    b.prevX = x0;
    b.prevY = y0;
    if (b.flare) b.vy -= 14 * dt;
    else if (ctx.bend && !b.seed) b.vy += ctx.bend * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.gone += Math.hypot(b.vx, b.vy) * dt;
    b.mesh.position.set(b.x, b.y, 0.4);
    if (toys?.shot(b, dt, x0) === "stop") {
      spark(b.x, b.y, COLORS.impact, 0.16);
      return true;
    }
    x0 = b.prevX; // through the joined sides its way starts anew: it did not cross the map
    const arm = ARMS[b.weapon];
    let rule = arm?.step?.(ctx, b, dt, x0, y0);
    if (power?.stops(b, x0, y0)) {
      spark(b.x, b.y, COLORS.impact, 0.16);
      return true;
    }
    if (rule !== "stop") lamps.onBullet(b, x0, y0);
    garden?.onBullet(b, x0);
    if (boss?.trick === "ring") trick.onBullet(b, x0, y0, (l, ax, ay, bx, by) => lampZoneHit(l, ax, ay, bx, by, map.floorGap));
    if (rule !== "stop") {
      // A shot that skims a crate's top meets the crate (shotCrates), so the surprises see it at the real top: the
      // firework crate starts. The box edges count: a BOUNCER shot is back on the side it met.
      const met = shotCrates.find((c) => b.x >= c.x0 && b.x <= c.x1 && b.y > c.top && b.y < c.y1);
      rule = mapEvents.onBullet(met ? { owner: b.owner, x: b.x, y: met.top } : b, x0, y0) ?? rule;
    }
    if (rule !== "stop") rule = eggs.onBullet(b, x0, y0) ?? rule;
    if (rule === "stop") return true;
    const target = fighters.find((g) => g.team !== b.owner.team && g.ko <= 0 && !(g.safe > 0) && meets(arm?.hits ?? bodyHit, b, g));
    b.from = null;
    if (!target && relics?.stops(b)) return "hit";
    if (target) {
      if (b.volley?.has(target)) return "hit";
      b.volley?.add(target);
      hit(target, Math.sign(b.vx), b.weapon, !b.spray && !b.still, b.camps, b.owner);
      return "hit";
    }
    if (rule === "keep") return false;
    const blocked = shotCrates.some((c) => b.x > c.x0 && b.x < c.x1 && b.y > c.y0 && b.y < c.y1);
    const landed = b.flare && b.vy < 0 ? landing(surfaces, b.x, y0, b.y) : null;
    if (landed) return landed;
    return blocked || b.gone > b.range || Math.abs(b.x) > TOWER.half || b.y < -1 || b.y > TOWER.top + 1;
  }

  // Does the shot meet this fighter? Where the sides of the map join, one who stands at a side is also just past the other.
  const seam = map.env?.wrap ? 2 * map.half : 0;
  const meets = (test, b, g) => test(b, g) || (seam > 0 && Math.abs(g.x) > map.half - 2 && test(b, { index: g.index, x: g.x - Math.sign(g.x) * seam, y: g.y }));

  // Two bodies on one place slide apart, softly: one can still run or jump through a rival, but nobody stands in it.
  const solidBody = (f) => f.ko <= 0 && !f.out && !f.locker && !f.door && !f.climbing && !f.ride && !f.mount;
  function slideApart() {
    for (const f of fighters) f.push = 0;
    for (let i = 0; i < fighters.length; i += 1) {
      for (let j = i + 1; j < fighters.length; j += 1) {
        const [a, b] = [fighters[i], fighters[j]];
        const dx = nav ? shortWay(b.x - a.x, map) : b.x - a.x;
        if (Math.abs(dx) >= BODY_GAP || Math.abs(b.y - a.y) > BODY_H * 0.6 || !solidBody(a) || !solidBody(b)) continue;
        const push = Math.sign(dx || a.index - b.index) * SLIDE_APART * (1 - Math.abs(dx) / BODY_GAP);
        a.push -= push;
        b.push += push;
      }
    }
    // Never over the end of a floor.
    for (const f of fighters) if (f.push && f.onGround && !floorUnder(surfaces, f.x + Math.sign(f.push) * 0.15, f.y)) f.push = 0;
  }

  // `active` false: the fighters stand still (round intro).
  function step(dt, input, active = true) {
    for (const l of lamps.items) l.prevAngle = l.angle;
    for (const f of fighters) {
      f.prevX = f.x;
      f.prevY = f.y;
      f.ev = f.evNext;
      f.evNext = 0;
      for (const key of ["safe", "asleep", "blind", "gone"]) if (f[key] > 0) f[key] -= dt;
    }
    if (sunT > 0 && (sunT -= dt) <= 0) setLit(litByScene);
    if (active) playT += dt;
    toys?.tick(dt, active);
    slideApart();
    updateFighter(p1, active ? input : EMPTY_INPUT, dt);
    if (echoing && active) {
      echoes.push({ due: playT + TRICKS.echo, moveX: input?.moveX ?? 0, jump: Boolean(input?.jumpEdge), shoot: Boolean(input?.shootEdge) });
      if (echoes.length > 600) echoes.shift();
    }
    // A bot that knocked the player out stands still, so its win shows.
    for (const f of bots) {
      const acts = active && (p1.ko <= 0 || p1.back) && !decidedBy?.goal && f.ko <= 0 && !(f.asleep > 0);
      if (f.trick === "decoy" && f.out) decoyBack(f, dt);
      let does = acts ? unstick(f, botInput(f, dt), dt) : EMPTY_INPUT;
      if (plays(f, "echo") && acts && !f.climbing) does = echoInput(f, does); // not on a ladder: a copied jump threw it off, again and again
      if (plays(f, "swallow") && acts) does = mawInput(f, does, dt);
      if (plays(f, "stone") && acts) does = rubyInput(f, does, dt);
      if (f.trick === "ring" && acts) does = sparesGlim(f, does);
      if (f.trick === "decoy") does = { ...does, shootEdge: false };
      updateFighter(f, f.blind > 0 ? { ...does, shootEdge: false } : does, dt);
    }
    if (trick && !active && playT === 0) trick.wakeUp(dt);
    trick?.tick(dt, active && !decidedBy && p1.ko <= 0);
    power?.tick(dt, active && !decidedBy, relics?.hurries()); // the Power Cartridge
    relics?.tick(dt, bots);
    if (goal && !decidedBy) {
      goal.tick(dt, active);
      if (goal.winner() >= 0) endRound(goal.winner(), null, { goal: goal.id, x: p1.x, y: p1.y });
    }
    if (endT > 0 && (endT -= dt) <= 0) roundOver = true;

    for (let i = bullets.length - 1; i >= 0; i -= 1) {
      const b = bullets[i];
      if (b.wait > 0) {
        // A shot that leaves a moment after the press (the second TWIN shot): it starts from the gun where the gun is then.
        if ((b.wait -= dt) > 0) continue;
        const o = b.owner;
        Object.assign(b, { x: muzzleX(o), y: o.y + MUZZLE.y, from: o.x, sx: o.x });
        Object.assign(b, { prevX: b.x, prevY: b.y });
        b.mesh.position.set(b.x, b.y, b.mesh.position.z);
        b.mesh.visible = true;
        sound(o.x, o.y + 1, "shot", o, false);
      }
      const end = stepBullet(b, dt);
      if (!end) continue;
      if (b.flare) igniteFlare(b.x, end.y ?? b.y);
      else if (end !== "hit" && b.gone < b.range) fx.impact(THREE.MathUtils.lerp(b.prevX, b.x, 0.6), b.y, Math.sign(b.vx), b.color);
      endBullet(i);
    }
    for (let i = flares.length - 1; i >= 0; i -= 1) {
      const fl = flares[i];
      fl.t -= dt;
      for (const g of fighters) if (Math.hypot(g.x - fl.x, g.y - fl.y) < WEAPONS.flare.lightRadius * 0.7) g.reveal = Math.max(g.reveal, 0.1);
      if (fl.t <= 0) {
        scene.remove(fl.mesh);
        flares.splice(i, 1);
      }
    }
    for (const g of fighters) {
      if (g.ko > 0 || g.climbing) continue;
      const sprung = traps.filter((t) => t.owner.team !== g.team && Math.abs(g.x - t.x) < 0.7 && Math.abs(g.y - t.y) < 0.2);
      if (!sprung.length) continue; // traps on one place go off together, as one
      // A trap never finishes a fighter: it reveals, and it takes one hit only above 1 hp.
      if (g.hp > 1) hit(g, 0, "trap");
      else sound(g.x, g.y + 1, "hit", g, true);
      g.reveal = Math.max(g.reveal, WEAPONS.trap.revealSeconds);
      for (const t of sprung) {
        scene.remove(t.mesh);
        traps.splice(traps.indexOf(t), 1);
      }
    }
    pool.update(dt);
    for (let i = flashes.length - 1; i >= 0; i -= 1) {
      const fl = flashes[i];
      fl.t -= dt;
      fl.spark.scale.setScalar(1 + (fl.life - fl.t) * 22);
      if (fl.t <= 0) {
        scene.remove(fl.spark);
        flashes.splice(i, 1);
      }
    }
    for (const p of pickups) {
      p.swing = (p.swing ?? p.x) + dt * 1.6; // it sways and never turns its thin side
      p.model.rotation.y = Math.sin(p.swing) * 0.4;
      p.model.position.y = 1.2 + Math.sin(p.swing * 1.7) * 0.14;
      if (p.wait > 0) {
        p.wait -= dt;
        p.group.visible = p.wait <= 0;
        continue;
      }
      const taker = fighters.find((f) => (f.weapon === "base" || f.own) && f.ko <= 0 && !f.locker && Math.abs(f.x - p.x) < 0.8 && Math.abs(f.y - p.y) < 0.4);
      if (taker) {
        equip(taker, p.weapon);
        p.wait = 8;
        p.group.visible = false;
        onEvent("pickup", { team: taker.team, weapon: p.weapon });
      }
    }
    lamps.update(dt, active);
    themeFx.update(dt, lit);
    mapEvents.update(dt, active);
    eggs.update(dt, active);
    for (const l of lockers) {
      l.shake = Math.max(0, l.shake - dt);
      l.group.rotation.z = Math.sin(l.shake * 60) * l.shake * 0.25;
    }
    for (let i = events.length - 1; i >= 0; i -= 1) {
      events[i].t += dt;
      if (events[i].t > 2.5) events.splice(i, 1);
    }
    if (stillWatch?.step(dt, p1.onGround && Math.abs(p1.vx) < 0.3 && p1.ko <= 0)) for (const f of fighters) f.haunt?.still();
    // In the dark the rival shows only for a reason: a shot, a hit, a flare, a burning lamp overhead, a shot that passes.
    for (const f of fighters) {
      f.lit = litAt(f.x, f.y);
      if (f.trick === "decoy" && active && !f.out && f.ko <= 0 && (f.lit || f.glimpse > 0 || lit)) vanish(f); // light makes a copy go
      f.glimpse = bullets.some((b) => b.light && b.owner.team !== f.team && Math.abs(b.x - f.x) < GLIMPSE && Math.abs(b.y - f.y - 1) < 2) ? 0.1 : Math.max(0, f.glimpse - dt);
      const found = lit || f === p1 || f.reveal > 0 || f.ko > 0 || f.lit || f.glimpse > 0 || madeOut(f);
      f.linger = found ? LINGER : f.linger - dt;
      const eyes = !f.haunt && f.linger <= 0 && f !== p1 && p1.ko <= 0 && nearer(f, EYES);
      let seen = !f.locker && !f.door && !f.out && (f.linger > 0 || eyes);
      f.face = false; // only its eyes and its grin are in the picture
      if (f.haunt) {
        // Its body shows only in a light: a lit place, a shot (its own flash too), a hit. In the dark a moment shows the
        // face alone, also near the player. The grin after a hit waits until the flash of the shot is gone.
        const flashed = f.reveal > 0 || f.glimpse > 0;
        const bare = lit || flashed || f.lit || f.ko > 0;
        let moment = f.haunt.kind === "hit" && flashed ? null : f.haunt.step(dt, Boolean(f.bot.aiming));
        if (f.tip > 0.05) moment = { eyes: 0, grin: 0, crown: f.tip }; // Eclipse: the crown alone
        const here = !f.locker && !f.door && !f.out;
        if (moment && !bare && here) {
          f.linger = 0;
          f.face = seen = moment.eyes > 0.02 || moment.grin > 0.02 || moment.crown > 0;
        }
        Object.assign(f.look, { eyes: 1, grin: 0, crown: 0, shade: false }, f.face ? moment : { shade: f.shadow, grin: f.shadow && f.smile ? STRANGER_SMILE : 0 });
        f.view.rig.setHaunt(f.face || f.shadow ? f.look : null);
      }
      if (f.part === 2 && !lit && f.ko <= 0) seen = f.face = false; // the last part of the last fight: only the spark in his chest
      if (f.gone > 0) seen = false; // Hush's power: only his smile is left (powerMoves.js)
      f.view.setVisible(seen);
      f.view.endStep(f, dt, eyes || (f === p1 && !stage?.look && !lit && !f.lit)); // in a painted place the own hero keeps its colours
      fx.fighter(f, seen && !eyes && !f.face, dt);
    }
    fx.step(dt);
    selfLight.intensity = lit ? 0 : 10;
    if (p1.ko <= 0) ahead += (THREE.MathUtils.clamp(p1.facing * 0.45 + p1.vx / RUN * 0.55, -1, 1) * AHEAD - ahead) * Math.min(1, dt * 2.2);
    followCamera(cameraTarget(), dt);
    const frame = recorder.push(dt);
    for (const f of fighters) f.view.replayRow(f, frame.fighters[f.index]);
    for (const b of bullets) if (!(b.wait > 0)) addShot(frame, b.x, b.y, b.mesh.material.color.getHex(), b.mesh.scale.x, b.mesh.geometry.parameters.radius, b.id);
    frame.extra = mapEvents.replayState();
    frame.power = power?.replayState() ?? null;
    frame.toys = toys?.state() ?? null;
    if (roundOver) {
      roundOver = false;
      onEvent("round_end", {});
    }
  }

  // The scene names the winner of a round or match: its creature plays the win from the next step on.
  function setWinner(team) {
    for (const f of fighters) if (f.team === team && f.ko <= 0) f.evNext |= EV.win;
  }

  // ---------- replay ----------
  // After a knockout the last seconds play again with the lights on and both fighters visible.
  const recorder = createRecorder(undefined, fighters.length);
  const ghostShots = []; // { mesh, from, to }: a shot of the replay, at the frame before `index` and at `index`
  // end: the time at which frame `index` ends. step: the seconds that the last tick played.
  const replay = { frames: [], t: 0, index: -1, end: 0, step: 0 };
  // trimEnd: seconds cut from the end (the fighter lying still after the knockout).
  // focus: the team that scored; the camera keeps both fighters of the last knockout in view when it can, else the scorer.
  function startReplay(trimEnd = 1.1, focus = 0) {
    replay.focus = focus;
    const frames = recorder.frames();
    let cut = 0;
    while (frames.length > 1 && cut < trimEnd) cut += frames.pop().dt;
    replay.frames = frames;
    replay.t = replay.end = replay.step = 0;
    replay.index = -1;
    for (const f of fighters) f.view.rig.setHaunt?.(f.shadow ? { eyes: 1, grin: f.smile ? STRANGER_SMILE : 0, shade: true } : null); // the lights are on: a shadow stays one
    for (const b of bullets) b.mesh.visible = false;
    relics?.hide();
    trick?.hide?.();
    for (const f of fighters) f.view.startReplay();
    zoomTick.goal = 1;
    camSpot = null;
    pool.releaseAll();
    fx.clear();
    setLit(true);
    return recorder.duration();
  }
  function applyFrame(frame, first) {
    for (const f of fighters) {
      const row = frame.fighters[f.index];
      f.prevX = first ? row[ROW.x] : f.x;
      f.prevY = first ? row[ROW.y] : f.y;
      f.x = row[ROW.x];
      f.y = row[ROW.y];
      f.facing = row[ROW.facing];
      f.view.applyReplayRow(row, frame.dt);
      // The same marks as in the match (matchFx.js).
      const past = pastRows[f.index];
      Object.assign(past, { team: f.team, x: f.x, y: f.y, vx: row[ROW.vx], vy: row[ROW.vy], onGround: row[ROW.onGround] > 0, ev: row[ROW.ev], hitDir: row[ROW.hitDir] });
      fx.fighter(past, !(row[ROW.locker] > 0), frame.dt);
      if (past.ev & EV.shot) {
        const mine = frame.shotCount ? recordedNear(frame, f.x + f.facing * MUZZLE.x, f.y + MUZZLE.y) : null;
        fx.muzzle(f.x + f.facing * MUZZLE.x, f.y + MUZZLE.y, f.facing, mine ?? TEAM[f.team]);
      }
    }
    fx.step(frame.dt);
    for (let i = 0; i < frame.shotCount; i += 1) {
      const [x, y, color, stretch, radius, id] = frame.shots.subarray(i * SHOT_SIZE);
      if (!ghostShots[i]) {
        ghostShots[i] = { mesh: new THREE.Mesh(sphere(1), glow("#ffffff")), from: { x, y }, to: { x, y } };
        scene.add(ghostShots[i].mesh);
      }
      const { mesh, from, to } = ghostShots[i];
      mesh.visible = true;
      mesh.material.color.setHex(color);
      mesh.scale.set(radius * stretch, radius, radius);
      Object.assign(to, { x, y });
      Object.assign(ghostShots[i], { r: radius, color: `#${color.toString(16).padStart(6, "0")}` });
      // A new shot has no place before this one: it comes from as far back as it flies on in the next frame.
      const before = recordedShot(replay.index - 1, id);
      const after = before ? null : recordedShot(replay.index + 1, id);
      from.x = before ? before[0] : after ? 2 * x - after[0] : x;
      from.y = before ? before[1] : after ? 2 * y - after[1] : y;
    }
    for (let i = frame.shotCount; i < ghostShots.length; i += 1) ghostShots[i].mesh.visible = false;
    mapEvents.applyReplay(frame.extra);
    power?.applyReplay(frame.power);
    toys?.apply(frame.toys);
  }
  const pastRows = fighters.map(() => ({}));
  // The colour of the recorded shot that is at (x, y), or null.
  function recordedNear(frame, x, y) {
    for (let i = 0; i < frame.shotCount; i += 1) {
      const [sx, sy, color] = frame.shots.subarray(i * SHOT_SIZE);
      if (Math.abs(sx - x) < 1.5 && Math.abs(sy - y) < 1) return `#${color.toString(16).padStart(6, "0")}`;
    }
    return null;
  }
  // The row of shot `id` in recorded frame `index`, or null.
  function recordedShot(index, id) {
    const frame = replay.frames[index];
    for (let i = 0; i < (frame?.shotCount ?? 0); i += 1) {
      const row = frame.shots.subarray(i * SHOT_SIZE, (i + 1) * SHOT_SIZE);
      if (row[5] === id) return row;
    }
    return null;
  }
  // Plays the replay up to time t. Every recorded frame is applied once, with its own dt, so no moment is lost or played
  // twice. Returns the place of t between the last two applied frames, 0..1.
  function playTo(t) {
    const { frames } = replay;
    while (replay.index < 0 || (replay.index < frames.length - 1 && t > replay.end)) {
      replay.index += 1;
      replay.end += frames[replay.index].dt;
      applyFrame(frames[replay.index], replay.index === 0);
    }
    return Math.min(1, 1 - (replay.end - t) / frames[replay.index].dt);
  }
  // One tick: plays `dt` seconds of the replay (the scene passes a slowed dt). False when it is over.
  function replayStep(dt) {
    if (!replay.frames.length) return false;
    replay.t += dt;
    replay.step = dt;
    playTo(replay.t);
    followCamera(replayCamera(), dt);
    return replay.index < replay.frames.length - 1;
  }
  const nearestTo = (f) => bots.reduce((g, h) => (g.out || (!h.out && Math.hypot(h.x - f.x, h.y - f.y) < Math.hypot(g.x - f.x, g.y - f.y)) ? h : g));
  function replayCamera() {
    const last = decidedBy ?? p2;
    const [a, b] = replay.focus === 1 ? [nearestTo(p1), p1] : [p1, last === p1 ? p2 : last];
    const both = Math.abs(a.x - b.x) < view.w * 0.8 && Math.abs(a.y - b.y) < view.h * 0.7;
    const x = both ? (a.x + b.x) / 2 : a.x;
    const y = (both ? (a.y + b.y) / 2 : a.y) + view.h * 0.1;
    const maxX = Math.max(0, TOWER.half + 1 - view.w / 2);
    return [
      THREE.MathUtils.clamp(x, -maxX, maxX),
      THREE.MathUtils.clamp(y, view.h / 2 - 1.2, camTop()),
    ];
  }
  function endReplay() {
    power?.applyReplay(null);
    for (const g of ghostShots) g.mesh.visible = false;
    for (const b of bullets) b.mesh.visible = !(b.wait > 0);
    replay.frames = [];
  }

  // Every fighter goes back to a start point with full health; shots, flares and traps are removed.
  // Round 0 also starts the match for the surprises and secrets.
  // `pickups` false: no weapon lies around in this round (the lesson of the first match, firstMinutes.js).
  function resetRound(index, { pickups: withPickups = true } = {}) {
    for (const b of bullets) scene.remove(b.mesh);
    for (const fl of flares) scene.remove(fl.mesh);
    for (const t of traps) scene.remove(t.mesh);
    for (const fl of flashes) scene.remove(fl.spark);
    bullets.length = flares.length = traps.length = flashes.length = events.length = echoes.length = 0;
    for (const l of lockers) l.occupant = null;
    for (const p of pickups) {
      p.wait = withPickups ? 0 : Infinity;
      p.group.visible = withPickups;
    }
    recorder.clear();
    decidedBy = null;
    roundOver = false;
    endT = 0;
    sunT = 0;
    power?.reset();
    relics?.reset();
    for (const f of fighters) {
      f.spawn = spawnOf(index, f.index);
      respawn(f);
      Object.assign(f.bot, freshBot());
      f.haunt?.clear();
      f.face = false;
      f.view.rig.setHaunt?.(null);
      if (f.trick === "swallow") f.maw = mawFresh();
    }
    rubyT = TRICKS.rubyBlow;
    trick?.reset(index);
    for (const f of bots) if (WEARS.includes(f.trick)) {
      wear(f);
      if (f.part === 0 && options.arm) equip(f, options.arm.id, true);
    }
    stillWatch?.reset();
    playT = 0;
    pool.releaseAll();
    lamps.reset();
    if (index === 0) {
      mapEvents.resetMatch();
      eggs.resetMatch();
    }
    mapEvents.resetRound();
    eggs.resetRound();
    toys?.reset();
    goal?.reset();
    fx.clear();
    camSpot = null;
    Object.assign(zoomTick, { now: 1, prev: 1, goal: 1 });
    ahead = p1.facing * 0.45 * AHEAD;
    jumpCamera(cameraTarget());
    step(0.001, EMPTY_INPUT, false);
  }

  // Every material variant is compiled once, now (DD 3): hidden meshes are shown for the compile, and one
  // sample mesh per shared bullet and spark material joins it, so no shot or surprise builds a program mid-match.
  function warmUp() {
    for (const color of [...TEAM, COLORS.impact, ...Object.values(WEAPONS).map((w) => w.color)]) sharedGlow(color);
    sharedGlow(WEAPONS.quiet.color, 0.6);
    const samples = new THREE.Group();
    for (const [key, value] of cache) if (key.startsWith("glow:")) samples.add(new THREE.Mesh(sphere(0.1), value));
    scene.add(samples);
    const hidden = [];
    scene.traverse((node) => {
      if (!node.visible) {
        hidden.push(node);
        node.visible = true;
      }
    });
    renderer.compile(scene, camera);
    // One draw too: some GL drivers build a program's pipeline only at its first draw (the landing dust took 5 s on
    // its first landing in software WebGL, T-216). The canvas is offscreen, so this draw is never seen.
    renderer.render(scene, camera);
    for (const node of hidden) node.visible = false;
    scene.remove(samples);
  }
  warmUp();

  function resize(width, height, dpr) {
    const { scale } = designBoxTransform(width, height);
    Object.assign(view, { px: UNIT_PX * scale, w: width / (UNIT_PX * scale), h: height / (UNIT_PX * scale), width, height });
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    setZoom(view.zoom);
    jumpCamera(cameraTarget());
  }

  // Writes every drawn place (DDC 4.5). alpha: 0 = the tick before the last one, 1 = the last one. In the replay the
  // frames after the last tick are known, so a draw plays on from that tick instead.
  const blend = THREE.MathUtils.lerp;
  const bulbAt = new THREE.Vector3();
  const shotsDrawn = []; // what matchFx.js draws of the shots
  function draw(alpha) {
    const replaying = replay.frames.length > 0;
    const k = replaying ? playTo(replay.t + alpha * replay.step) : alpha;
    for (const f of fighters) {
      f.drawX = blend(f.prevX, f.x, k);
      f.drawY = blend(f.prevY, f.y, k);
      f.view.draw(k);
    }
    power?.draw(k);
    selfLight.position.set(p1.drawX, p1.drawY + 1.3, 2.2);
    if (replaying) {
      for (const { mesh, from, to } of ghostShots) mesh.position.set(blend(from.x, to.x, k), blend(from.y, to.y, k), 0.4);
    } else {
      for (const b of bullets) {
        b.mesh.position.set(blend(b.prevX, b.x, k), blend(b.prevY, b.y, k), 0.4);
        b.light?.move(b.mesh.position.x, b.mesh.position.y);
      }
      for (const l of lamps.items) {
        l.pivot.rotation.z = blend(l.prevAngle, l.angle, k);
        if (!l.light) continue;
        l.bulb.getWorldPosition(bulbAt);
        l.light.move(bulbAt.x, bulbAt.y);
      }
    }
    shotsDrawn.length = 0;
    const list = replaying ? ghostShots : bullets;
    for (const b of list) {
      if (!b.mesh.visible || b.r === 0) continue;
      const vx = replaying ? b.to.x - b.from.x : b.vx, vy = replaying ? b.to.y - b.from.y : b.vy;
      const v = Math.hypot(vx, vy) || 1;
      shotsDrawn.push({ x: b.mesh.position.x, y: b.mesh.position.y, dx: vx / v, dy: vy / v, color: b.color, r: b.r ?? b.mesh.geometry.parameters.radius, gone: replaying ? 3 : b.gone });
    }
    fx.draw(k, shotsDrawn, lit ? [] : finds());
    const [shakeX, shakeY] = fx.shake.at(alpha);
    const zoom = blend(zoomTick.prev, zoomTick.now, alpha);
    if (zoom !== view.zoom) setZoom(zoom);
    cam.x = blend(camTick.prevX, camTick.x, alpha) + shakeX;
    cam.y = blend(camTick.prevY, camTick.y, alpha) + shakeY;
    camera.position.set(cam.x, cam.y, 20);
  }
  // World point -> view px, through the camera of the last draw.
  const toScreen = (x, y) => [(x - cam.x) * view.px * view.zoom + view.width / 2, view.height / 2 - (y - cam.y) * view.px * view.zoom];
  // The weapons that lie about shine a little by night, in their own colour.
  const finds = () => pickups.filter((p) => p.wait <= 0).map((p) => ({ x: p.x, y: p.y + 1.1, color: WEAPONS[p.weapon].color }));
  // The camera comes closer for a big moment (zoomTo): the picture only, the view that the rules know stays.
  function setZoom(zoom) {
    view.zoom = zoom;
    const [w, h] = [view.w / zoom / 2, view.h / zoom / 2];
    Object.assign(camera, { left: -w, right: w, top: h, bottom: -h });
    camera.updateProjectionMatrix();
  }

  // Debug and measure data (probe.js): point lights in the scene, pool lights in use, draw calls.
  function info() {
    let pointLights = 0;
    scene.traverse((node) => {
      if (node.isPointLight) pointLights += 1;
    });
    const { calls, triangles } = renderer.info.render;
    return { pointLights, poolUsed: pool.used(), calls, triangles, programs: renderer.info.programs?.length ?? 0 };
  }

  function dispose() {
    fx.dispose();
    for (const f of fighters) for (const v of f.self ? [f.self, f.own1] : [f.view]) v.dispose();
    const free = (resource) => resource?.userData.shared || resource?.dispose();
    scene.traverse((node) => {
      free(node.geometry);
      free(node.material);
    });
    letGo("small"); // the baked shapes stay for the next match, without this renderer
    for (const value of cache.values()) value.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }

  return {
    canvas, view, cam, map, fighters, bots, p1, p2, pickups, lamps, lockers, events, weapons: WEAPONS, power, relics, goal, toys, stage, nav, camera,
    // What a bot would do in the player's place (set p1.skill): to play a level without a person.
    autoInput: (dt) => botInput(p1, dt),
    hit, // a hit by hand (tests)
    // 1: the usual picture. More: closer, for a knockout.
    zoomTo(zoom, at = null) {
      zoomTick.goal = zoom;
      camSpot = at;
    },
    // The world holds its breath after a hit (the scene decides how long): only the pieces of the hit go on, slowly.
    hold: (dt) => fx.step(dt * 0.35),
    fx,
    garden, step, resetRound, setWinner, resize, toScreen, setLit, dispose, startReplay, replayStep, endReplay, info,
    // fighter: the camera shows it, null: the player again. jump: at once, else it eases there.
    setCameraFocus(fighter, { jump = false } = {}) {
      camFocus = fighter ?? null;
      if (jump) jumpCamera(cameraTarget());
    },
    isLit: () => lit,
    hud: () => mapEvents.hud(),
    render(alpha = 1) {
      draw(alpha);
      stage?.draw(alpha, cam);
      for (const f of fighters) for (const v of f.self ? [f.self, f.own1] : [f.view]) v.setRim(view.px * view.zoom);
      renderer.render(scene, camera);
    },
  };
}
