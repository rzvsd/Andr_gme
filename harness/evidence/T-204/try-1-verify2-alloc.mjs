// Verifier: bytes per tick that the recorder allocates after warm-up. The young heap is so large that no GC runs in the
// loop, so the growth of heapUsed is all that was allocated.
// node --expose-gc --min-semi-space-size=128 --max-semi-space-size=128 <this file>
import { createRecorder, writeRow, addShot } from "../../../src/tower/towerReplay.js";
const f = { x: 1, y: 2, vx: 3, vy: 4, facing: 1, onGround: true, climbing: null, ko: 0, locker: null, reveal: 0.2, hitDir: 1, ev: 3 };
const N = 500_000;
function measure(label, tick) {
  const rec = createRecorder();
  for (let i = 0; i < 200_000; i += 1) tick(rec);
  gc();
  const a = process.memoryUsage();
  for (let i = 0; i < N; i += 1) tick(rec);
  const b = process.memoryUsage();
  console.log(`${label}: ${((b.heapUsed - a.heapUsed) / N).toFixed(1)} heap bytes per tick, ${b.arrayBuffers - a.arrayBuffers} new buffer bytes`);
}
measure("empty loop      ", () => {});
measure("one {} per tick ", (rec) => { rec.x = { a: rec, b: 1 }; });
measure("push            ", (rec) => { rec.push(1 / 60); });
measure("push, rows, shot", (rec) => { const r = rec.push(1 / 60); writeRow(r.fighters[0], f, 0); writeRow(r.fighters[1], f, 0); addShot(r, 1, 2, 0xffffff, 2, 0.1); });
