// Breaks one rule at a time in memory (no file changes) and runs the T-208 cases; each break must fail at least one case.
// node harness/evidence/T-208/mutations.mjs
import { writeFileSync } from "node:fs";
import { startVitest } from "vitest/node";

const L = "versusHeroLayer.js";
const B = "buildLantern.js";
const BREAKS = [
  ["old ids are not mapped", L, "HERO_DEFS.get(creatureId(id))", "HERO_DEFS.get(id)"],
  ["a light per actor", L, "place.add(rig.root);", "place.add(rig.root, new THREE.PointLight());"],
  ["no dispose on a swap", L, "this.leaving.push(actor.rig);", ""],
  ["dispose before the draw", L, "this.leaving.push(actor.rig);", "actor.rig.dispose();"],
  ["one tick per frame", L, "const ticks = Math.floor(this.clock / TICK + 1e-6);", "const ticks = 1;"],
  ["no limit on the catch-up", L, "0, MAX_FRAME)", "0, 100)"],
  ["rim from a fixed px per unit", L, "rig.setRimPx(RULES.rimPx, unitPx);", "rig.setRimPx(RULES.rimPx, 80);"],
  ["no cap", L, "rig.setCap(def.cosmetics?.hat);", ""],
  ["dim adds up", L, "for (const material of owned) material.color.setScalar(1);", ""],
  ["paint is not dimmed", L, ".set(paint).multiplyScalar(dim)", ".set(paint)"],
  ["win is lost in a frame without a tick", L, "    state.facing = toNumber", "    const was = actor.won; actor.won = Boolean(entry.win); actor.won = was || (ticks === 0 && Boolean(entry.win));\n    state.facing = toNumber"],
  ["the live actors are in the still", L, "this.stage.visible = false;", ""],
  ["the viewport stays small after a still", L, "else renderer.setViewport(0, 0, size.width, size.height);", ""],
  ["the canvas stays big after a still", L, "if (grow) renderer.setDrawingBufferSize(size.width, size.height, size.dpr);", "if (grow) {}"],
  ["shared parts are never freed", B, "if (n === 0) r.dispose();", ";"],
  ["shared parts are freed at the end of a match", B, " && users.get(shared.gradient) > 0) r.dispose();", ") r.dispose();"],
  ["a swap keeps a shared part nobody uses", B, "if (users.get(r) === 0 && users.get(shared.gradient) > 0) r.dispose();", ""],
];
const lines = [];
for (const [what, file, from, to] of BREAKS) {
  let hit = 0;
  const vitest = await startVitest("test", ["tests/versusHeroLayer.test.js"], { watch: false, reporters: [{}], testNamePattern: "hero layer|shared resource" }, {
    plugins: [{ name: "break", enforce: "pre", transform(code, id) {
      if (!id.split("?")[0].endsWith(`/${file}`) || !code.includes(from)) return null;
      hit += 1;
      return code.replace(from, () => to);
    } }],
  });
  const failed = vitest.state.getFiles().flatMap(function walk(t) { return t.tasks ? t.tasks.flatMap(walk) : t.result?.state === "fail" ? [t.name] : []; });
  await vitest.close();
  process.exitCode = 0;
  lines.push(`${hit && failed.length ? "CAUGHT" : "MISSED"}  ${what}: ${failed.length} failed`);
  console.log(lines.at(-1));
}
writeFileSync("harness/evidence/T-208/mutations.log", `${lines.join("\n")}\n`);
process.exit(lines.some((l) => l.startsWith("MISSED")) ? 1 : 0);
