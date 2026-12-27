// One masher round, logged: who hits whom from how far, and what the robot does.
import { loadMeshes } from "./match.mjs";
import { EMPTY_INPUT, createTowerWorld } from "../../../../src/tower/towerWorld.js";
import { getHeroDef } from "../../../../src/scenes/versus/versusHeroLayer.js";
import { seededRandom } from "../../../../src/config/progress.js";
import { easedLevel, rivalCreatures } from "../../../../src/config/levels.js";
import { armForWorld } from "../../../../src/config/armoury.js";
const arm = process.env.ARM ? armForWorld({ id: process.env.ARM, level: 1 }) : null;
await loadMeshes();
const n = Number(process.argv.at(-1));
const level = easedLevel(n, Number(process.env.EASE ?? 0));
const stub = () => ({ domElement: {}, info: { render: { calls: 0, triangles: 0 }, programs: [] }, compile() {}, render() {}, setPixelRatio() {}, setSize() {}, dispose() {}, forceContextLoss() {} });
let w; const log = [];
let shots = [0, 0];
w = createTowerWorld([getHeroDef("dot"), ...rivalCreatures(level, "dot").map(getHeroDef)], (k, d) => {
  if (k === "shot") { shots[d.team] += 1; log.push(`${t.toFixed(1)} shot by${d.team} dx=${(w.p1.x - w.p2.x).toFixed(1)} dy=${(w.p1.y - w.p2.y).toFixed(1)} p1air=${!w.p1.onGround}`); }
  if (k === "hit" || k === "ko") log.push(`${t.toFixed(1)} ${k} ${k === "hit" ? "on" + d.team : "win" + d.winner} dx=${(w.p1.x - w.p2.x).toFixed(1)} dy=${(w.p1.y - w.p2.y).toFixed(1)} p1air=${!w.p1.onGround} bot=${w.p2.shots}`);
}, { map: level.map, level, arm, makeRenderer: stub, random: seededRandom(3) });
w.resize(844, 390, 1);
let t = 0;
const rnd = seededRandom(9), mash = { t: 0, x: 1 }; let tap = 0;
for (let r = 0; r < 3; r++) {
  w.resetRound(r); w.setLit(false); t = 0;
  for (; t < Number(process.env.MAX ?? 60) && !log.some((l) => l.includes("ko")); t += 1 / 60) {
    tap -= 1 / 60; mash.t -= 1 / 60;
    if (mash.t <= 0) { mash.t = 0.3 + rnd() * 0.6; mash.x = rnd() < 0.5 ? -1 : 1; }
    w.step(1 / 60, { ...EMPTY_INPUT, jumpEdge: !process.env.STILL && rnd() < 0.02, moveX: process.env.STILL || process.env.BOUNCE ? 0 : mash.x, shootEdge: tap <= 0 }, true);
    if (tap <= 0) tap = 0.25;
    if (process.env.TRACE && r === Number(process.env.R ?? 0) && Math.round(t * 60) % Number(process.env.EVERY ?? 15) === 0 && t < Number(process.env.UNTIL ?? 36)) log.push(`${t.toFixed(2)} trace p2=${w.p2.x.toFixed(1)},${w.p2.y.toFixed(1)} v=${w.p2.vx.toFixed(1)} gy=${w.p2.bot.goal?.y?.toFixed(1)} lost=${w.p2.bot.lostT?.toFixed(1)} spot=${w.p1.spotT?.toFixed(1)} dx=${(w.p1.x - w.p2.x).toFixed(1)} dy=${(w.p1.y - w.p2.y).toFixed(1)} saw=${w.p2.bot.saw} aim=${w.p2.bot.aiming} burst=${w.p2.bot.burst} rs=${w.p2.shots} p2air=${!w.p2.onGround} shootT=${w.p2.bot.shootT?.toFixed(2)} rev=${(w.p1.reveal ?? 0).toFixed(2)} p1shots=${w.p1.shots} goal=${w.p2.bot.goal ? w.p2.bot.goal.x.toFixed(1) : '-'} still=${(w.p1.stillT??0).toFixed(1)}`);
  }
  console.log("round", r, "shots", shots.join("/"), "\n " + log.join("\n "));
  log.length = 0; shots = [0, 0];
}
