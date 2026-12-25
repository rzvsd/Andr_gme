// Bakes the champion mockups into src/hero/dots/baked/: node harness/evidence/T-391/bake-champions.mjs [id ...]
import { writeFileSync } from "node:fs";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { CHAMPION_LOOKS } from "../../../src/hero/dots/champions/index.js";
import { buildMesh, packMesh } from "../../../src/hero/dots/body.js";

const QUALITY = { big: 0.85, small: 0.45 };
const out = new URL("../../../src/hero/dots/baked/", import.meta.url);
if (isMainThread) {
  const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const sizes = process.argv.includes("--big") ? ["big"] : Object.keys(QUALITY);
  const jobs = CHAMPION_LOOKS.filter((d) => !only.length || only.includes(d.id)).flatMap((d) => sizes.map((s) => [d.id, s]));
  const next = () => {
    const job = jobs.shift();
    if (!job) return;
    const w = new Worker(new URL(import.meta.url), { workerData: job });
    w.on("message", (l) => console.log(l));
    w.on("error", (e) => { console.error(job.join("."), e); process.exitCode = 1; next(); });
    w.on("exit", () => next());
  };
  for (let i = 0; i < 4; i += 1) next();
} else {
  const [id, size] = workerData;
  const t = Date.now();
  const mesh = buildMesh(CHAMPION_LOOKS.find((d) => d.id === id), QUALITY[size]);
  const buf = packMesh(mesh);
  writeFileSync(new URL(`${id}.${size}.bin`, out), new Uint8Array(buf));
  parentPort.postMessage(`${id}.${size}: ${mesh.idx.length / 3} tris, ${Math.round(buf.byteLength / 1024)} KB, ${Date.now() - t} ms`);
}
