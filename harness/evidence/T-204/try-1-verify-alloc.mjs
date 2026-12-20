// Verifier: does the recorder make garbage after warm-up? Run: node --expose-gc <this file> (in the repo root)
import { createRecorder, writeRow, addShot } from "../../../src/tower/towerReplay.js";
const rec = createRecorder();
const f = { x: 1, y: 2, vx: 3, vy: 4, facing: 1, onGround: true, climbing: null, ko: 0, locker: null, reveal: 0.2, hitDir: 1, ev: 3 };
function ticks(n) { for (let i = 0; i < n; i += 1) { const fr = rec.push(1 / 60); writeRow(fr.fighters[0], f, 0); writeRow(fr.fighters[1], f, 0); addShot(fr, 1, 2, 0xffffff, 2, 0.1); } }
ticks(200000);
gc(); gc();
const a = process.memoryUsage();
ticks(1_000_000); // no gc() between the two readings: garbage would show
const b = process.memoryUsage();
console.log(`1000000 ticks: heapUsed grew ${b.heapUsed - a.heapUsed} bytes, arrayBuffers grew ${b.arrayBuffers - a.arrayBuffers} bytes, frames ${rec.frames().length}`);
