// Automatic matches for the first ten levels (T-460). Like T-421/sim/match.mjs, with player styles:
// "still": never touches the stick, taps SHOOT about 4 times a second (the owner reviewer's lazy play).
// "mover": the robot's own brain at a fixed skill (a child that moves, aims and dodges a little).
import { readFileSync } from "node:fs";
import { EMPTY_INPUT, createTowerWorld } from "../../../../src/tower/towerWorld.js";
import { FAMILY } from "../../../../src/hero/dots/family/index.js";
import { loadMesh } from "../../../../src/hero/dots/load.js";
import { getHeroDef } from "../../../../src/scenes/versus/versusHeroLayer.js";
import { seededRandom } from "../../../../src/config/progress.js";
import { powerParams } from "../../../../src/tower/botRanks.js";
import { rivalCreatures } from "../../../../src/config/levels.js";

const DT = 1 / 60;
const stub = () => ({ domElement: {}, info: { render: { calls: 0, triangles: 0 }, programs: [] }, compile() {}, render() {}, setPixelRatio() {}, setSize() {}, dispose() {}, forceContextLoss() {} });
const ROOT = new URL("../../../../", import.meta.url);
let ready = null;
export function loadMeshes() {
  if (ready) return ready;
  const real = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const file = readFileSync(new URL(`src/hero/dots/baked/${String(url).split("/").at(-1)}`, ROOT));
    return { ok: true, arrayBuffer: async () => file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) };
  };
  ready = Promise.all([...FAMILY.map((m) => m.id), "things", "arms"].map((id) => loadMesh(id, "small"))).finally(() => { globalThis.fetch = real; });
  return ready;
}
const INTRO = 1.6, LIGHTS_ON = 60, ROUND_MAX = 150, KILLS = 3;

export function playMatch({ level, hero = "dot", style = "mover", playerPower = -2.5, kidDodge = 0.35, kit = null, arm = null, relics = [], seed = 1, onHit = null }) {
  const rivals = rivalCreatures(level, hero);
  let lastKo = -1, ended = false;
  const world = createTowerWorld([getHeroDef(hero), ...rivals.map((id) => getHeroDef(id))], (kind, data) => {
    if (kind === "ko") lastKo = data.winner;
    else if (kind === "round_end") ended = true;
    if (onHit && (kind === "hit" || kind === "ko" || kind === "down")) {
      const on = kind === "ko" ? (data.winner === 0 ? 1 : 0) : data.team, at = on ? world.bots.find((b) => Math.abs(b.x - data.x) < 0.01) ?? world.p2 : world.p1;
      onHit({ on: on ? "robot" : "player", weapon: data.weapon ?? "?", far: Math.hypot(world.p2.x - world.p1.x, world.p2.y - world.p1.y), air: !at.onGround });
    }
  }, { map: level.map, level, kit, arm, relics, makeRenderer: stub, random: seededRandom(seed), haunt: level.foes?.map((f) => ({ shadow: Boolean(f.shadow), trick: f.trick ?? null })) });
  world.resize(844, 390, 1);
  const score = [0, 0];
  let round = 0, time = 0, timeouts = 0;
  const lens = [];
  const rnd = seededRandom(seed * 13 + 5), mash = { t: 0, x: 1 };
  while (score[0] < KILLS && score[1] < KILLS) {
    world.resetRound(round);
    world.p1.skill = { ...powerParams(playerPower), dodge: Math.max(powerParams(playerPower).dodge, kidDodge) };
    world.setLit(true);
    for (let t = 0; t < INTRO; t += DT) world.step(DT, EMPTY_INPUT, false);
    world.setLit(false);
    lastKo = -1; ended = false;
    let t = 0, tap = rnd() * 0.25;
    while (!ended && t < ROUND_MAX) {
      t += DT;
      if (t >= LIGHTS_ON && !world.isLit()) world.setLit(true);
      let input;
      if (style === "masher") {
        // Random stick left and right, random jumps, SHOOT 4 times a second and POWER: the owner reviewer's script.
        tap -= DT; mash.t -= DT;
        if (mash.t <= 0) { mash.t = 0.3 + rnd() * 0.6; mash.x = rnd() < 0.5 ? -1 : 1; }
        input = { ...EMPTY_INPUT, moveX: mash.x, jumpEdge: rnd() < DT * 1.2, shootEdge: tap <= 0, powerEdge: !globalThis.NOPOWER && rnd() < DT };
        if (tap <= 0) tap = 0.17 + rnd() * 0.18; // T-466: uneven, as a thumb: on a fixed beat one frame of phase decided the match
      } else if (style === "bouncer") {
        // T-467, the eighth owner's trick: on one spot, SHOOT and JUMP tapped in a loop.
        tap -= DT; mash.t -= DT;
        input = { ...EMPTY_INPUT, shootEdge: tap <= 0, jumpEdge: mash.t <= 0 };
        if (tap <= 0) tap = 0.17 + rnd() * 0.18;
        if (mash.t <= 0) mash.t = 0.5 + rnd() * 0.5;
      } else if (style === "still") {
        tap -= DT;
        input = { ...EMPTY_INPUT, shootEdge: tap <= 0 };
        if (tap <= 0) tap = 0.17 + rnd() * 0.18; // T-466: uneven, as a thumb: on a fixed beat one frame of phase decided the match
      } else if (style === "child") input = { ...world.autoInput(DT), powerEdge: rnd() < DT / 2 }; // T-469: the mover that also presses POWER
      else input = { ...world.autoInput(DT) };
      world.step(DT, input, true);
    }
    time += t; lens.push(t);
    if (!ended) { timeouts += 1; score[1] += 1; }
    else score[lastKo === 0 ? 0 : 1] += 1;
    round += 1;
  }
  world.dispose();
  return { won: score[0] === KILLS, score, seconds: time, rounds: lens, timeouts };
}
