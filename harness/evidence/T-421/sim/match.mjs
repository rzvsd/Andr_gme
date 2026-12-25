// Automatic matches on the real world code, without drawing (stream L, T-371..T-379).
// A match is first to 3 rounds, as in TowerScene. The player is played by the robot's own brain (world.autoInput)
// with a skill `playerPower` (botRanks.powerParams) and a kit (config/powers.js kitOf): hearts, speed, superpower.
// The auto player presses POWER when its ring is full and a rival is within 6 units.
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

export function playMatch({ level, hero = "dot", playerPower = 0, kit = null, arm = null, seed = 1 }) {
  const rivals = rivalCreatures(level, hero);
  const world = createTowerWorld([getHeroDef(hero), ...rivals.map((id) => getHeroDef(id))], (kind, data) => {
    if (kind === "ko") lastKo = data.winner;
    else if (kind === "round_end") ended = true;
  }, { map: level.map, level, kit, arm, makeRenderer: stub, random: seededRandom(seed) });
  let lastKo = -1, ended = false;
  world.resize(844, 390, 1);
  const score = [0, 0];
  let round = 0, time = 0, timeouts = 0;
  while (score[0] < KILLS && score[1] < KILLS) {
    world.resetRound(round);
    world.p1.skill = powerParams(playerPower);
    world.setLit(true);
    for (let t = 0; t < INTRO; t += DT) world.step(DT, EMPTY_INPUT, false);
    world.setLit(false);
    lastKo = -1; ended = false;
    let t = 0;
    while (!ended && t < ROUND_MAX) {
      t += DT;
      if (t >= LIGHTS_ON && !world.isLit()) world.setLit(true);
      const input = { ...world.autoInput(DT) };
      const pw = world.power;
      if (pw && pw.charge >= 1 && !pw.running && world.bots.some((b) => b.ko <= 0 && !b.out && Math.hypot(b.x - world.p1.x, b.y - world.p1.y) < 6)) input.powerEdge = true;
      world.step(DT, input, true);
    }
    time += t;
    if (!ended) { timeouts += 1; score[1] += 1; } // a round that never ends counts for the robot
    else score[lastKo === 0 ? 0 : 1] += 1;
    round += 1;
  }
  world.dispose();
  return { won: score[0] === KILLS, score, seconds: Math.round(time), timeouts };
}
