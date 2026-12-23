// Builds every hero's mesh ahead of time, one worker per hero: node bake.mjs --out <dir> [--heroes shark,cat]
// File: a JSON head (counts), then positions, normals, bones as small whole numbers, then the index list.
// A hero whose files did not change since the last bake is kept as it is.
import { Worker, isMainThread, workerData, parentPort } from "node:worker_threads";
import { createHash } from "node:crypto"; import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"; import { dirname, join } from "node:path"; import { fileURLToPath } from "node:url";
const self = fileURLToPath(import.meta.url), here = dirname(self);
export async function bakeAll(ids, out, quality = 1) {
  mkdirSync(out, { recursive: true });
  const kit = ["sdf.js", "mesh.js", "rig.js", "blaster.js", "pack.js"].map((f) => readFileSync(join(here, f)));
  const jobs = ids.map((id) => {
    const h = createHash("sha1"); for (const b of [...kit, readFileSync(join(here, `chars/${id}.js`)), String(quality)]) h.update(b);
    const key = h.digest("hex"), kf = join(out, `${id}.key`), f = join(out, `${id}.bin`);
    return { id, key, kf, f, fresh: existsSync(f) && existsSync(kf) && readFileSync(kf, "utf8") === key };
  }).filter((j) => !j.fresh);
  const next = async () => { for (let j; (j = jobs.shift());) await new Promise((ok, no) => new Worker(self, { workerData: { ...j, quality } }).on("message", (m) => (console.log(m), ok())).on("error", (e) => no(new Error(`${j.id}: ${e.message}`)))); };
  await Promise.all([next(), next(), next()]);
}
if (!isMainThread) {
  const { id, key, kf, f, quality } = workerData, t = performance.now();
  const [{ buildMesh }, { pack }, { default: def }] = await Promise.all([import("./rig.js"), import("./pack.js"), import(`./chars/${id}.js`)]);
  const m = buildMesh(def, quality), b = pack(m); writeFileSync(f, Buffer.from(b)); writeFileSync(kf, key);
  parentPort.postMessage(`baked ${id}: ${m.tris} triangles, ${Math.round(b.byteLength / 1024)} KB, ${Math.round(performance.now() - t)} ms`);
} else if (process.argv[1] === self) {
  const a = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
  const { IDS } = await import("./roster.js");
  await bakeAll(a("heroes", IDS.join()).split(","), a("out", "baked"), Number(a("quality", 1)));
}
