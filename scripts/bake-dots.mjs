// Makes the meshes of the Dot family from their shapes: node scripts/bake-dots.mjs [id ...]
// Run it after a change in src/hero/dots (family/*.js, champions/*.js, things.js, arms.js, limbs.js, sdf.js, mesh.js, body.js).
import { mkdirSync, writeFileSync } from "node:fs";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { availableParallelism } from "node:os";
import { ARMS_DEF } from "../src/hero/dots/arms.js";
import { FAMILY } from "../src/hero/dots/family/index.js";
import { CHAMPION_LOOKS } from "../src/hero/dots/champions/index.js";
import { THINGS_DEF } from "../src/hero/dots/things.js";
import { LO_LOOKS } from "../src/hero/dots/lightsout/index.js";
import { buildMesh, packMesh } from "../src/hero/dots/body.js";

const DEFS = [...FAMILY, ...CHAMPION_LOOKS, ...LO_LOOKS, THINGS_DEF, ARMS_DEF].filter((d) => !d.mesh); // a look with `mesh` wears another one's
const QUALITY = { big: 0.85, small: 0.45 };
const out = new URL("../src/hero/dots/baked/", import.meta.url);

if (isMainThread) {
  mkdirSync(out, { recursive: true });
  const only = process.argv.slice(2);
  const jobs = DEFS.filter((d) => !only.length || only.includes(d.id)).flatMap((d) => Object.keys(QUALITY).map((size) => [d.id, size]));
  const next = () => {
    const job = jobs.shift();
    if (!job) return;
    const worker = new Worker(new URL(import.meta.url), { workerData: job });
    worker.on("message", (line) => console.log(line));
    worker.on("error", (error) => { console.error(job.join("."), error); process.exitCode = 1; next(); });
    worker.on("exit", (code) => code === 0 && next());
  };
  for (let i = 0; i < Math.min(4, availableParallelism()); i += 1) next();
} else {
  const [id, size] = workerData;
  const mesh = buildMesh(DEFS.find((d) => d.id === id), QUALITY[size]);
  const buffer = packMesh(mesh);
  writeFileSync(new URL(`${id}.${size}.bin`, out), new Uint8Array(buffer));
  parentPort.postMessage(`${id}.${size}: ${mesh.idx.length / 3} triangles, ${Math.round(buffer.byteLength / 1024)} KB`);
}
