// Breaks one rule of T-205 at a time and runs the "draw between ticks" cases: each break must make a case fail.
// node harness/evidence/T-205/mutations.mjs   It edits a copy of src and tests in the temp folder, never the checkout.
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "t205-mutations-"));
for (const what of ["src", "tests", "package.json", "vite.config.js"]) cpSync(what, join(dir, what), { recursive: true });
symlinkSync(join(process.cwd(), "node_modules"), join(dir, "node_modules"), "junction");
const WORLD = "src/tower/towerWorld.js", VIEW = "src/tower/fighterView.js", SCENE = "src/scenes/TowerScene.js", REPLAY = "src/tower/towerReplay.js";
const RULES = [
  ["the scene passes alpha on", SCENE, "world.render(this.alpha);", "world.render();"],
  ["a pause keeps alpha", SCENE, "if (!this.paused) this.alpha", "this.alpha"],
  ["the map dot uses the drawn place", SCENE, "mx(p1.drawX)", "mx(p1.x)"],
  ["a creature blends", VIEW, "draw: (alpha) => motion.apply(rig, alpha)", "draw: () => motion.apply(rig, 1)"],
  ["an old fighter's arms go along", VIEW, "limbs.position.set(x - tick.x, y - tick.y, 0);", ""],
  ["an old fighter blends", VIEW, "    draw(_, x, y) {\n      rig.root.position.set(x, y, 0);", "    draw(_, x, y) {"],
  ["the fighter keeps its last place", WORLD, "      f.prevX = f.x;\n", ""],
  ["the shot keeps its last place", WORLD, "    b.prevX = x0;\n", ""],
  ["the own light follows the drawn fighter", WORLD, "selfLight.position.set(p1.drawX", "selfLight.position.set(p1.x"],
  ["a flare light follows the drawn flare", WORLD, "b.light?.move(b.mesh.position.x, b.mesh.position.y);", ""],
  ["a lamp swings between ticks", WORLD, "l.pivot.rotation.z = blend(l.prevAngle, l.angle, k);", ""],
  ["a lamp light follows the drawn bulb", WORLD, "l.light.move(bulbAt.x, bulbAt.y);", ""],
  ["the camera blends", WORLD, "cam.x = blend(camTick.prevX, camTick.x, alpha);", "cam.x = camTick.x;"],
  ["the camera jumps at a round start", WORLD, "jumpCamera(cameraTarget());\n    step(", "step("],
  ["toScreen uses the drawn camera", WORLD, "(x - cam.x) * view.px", "(x - camTick.x) * view.px"],
  ["the replay plays on between ticks", WORLD, "playTo(replay.t + alpha * replay.step)", "playTo(replay.t)"],
  ["the replay blends shots", WORLD, "blend(from.x, to.x, k)", "to.x"],
  ["a replayed shot is found by its id", WORLD, "if (row[5] === id) return row;", "return row;"],
  ["a new shot of the replay moves at once", WORLD, "after ? 2 * x - after[0] : x", "x"],
  ["the recorder keeps the id", REPLAY, "  frame.shots[o + 5] = id;\n", ""],
  ["the first frame of the replay has no place before it", WORLD, "f.prevX = first ? row[ROW.x] : f.x;", "f.prevX = f.x;"],
];
const run = () => spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", "tests/towerMaps.test.js", "-t", "draw between ticks"], { cwd: dir, encoding: "utf8", env: { ...process.env, NO_COLOR: "1" } });
let missed = 0;
const clean = run();
console.log(`${clean.status === 0 ? "PASS" : "FAIL"}  no change: the cases pass`);
for (const [rule, file, from, to] of RULES) {
  const path = join(dir, file);
  const old = readFileSync(path, "utf8");
  const text = old.replaceAll("\r\n", "\n");
  if (text.split(from).length !== 2) throw new Error(`${rule}: the text is not there once`);
  writeFileSync(path, text.replace(from, () => to));
  const r = run();
  writeFileSync(path, old);
  const failed = (r.stdout.match(/^ +× /gm) ?? []).length;
  if (!failed) missed += 1;
  console.log(`${failed ? "caught" : "MISSED"}  ${rule} (${failed} cases fail)`);
}
console.log(`${RULES.length - missed} of ${RULES.length} caught`);
rmSync(join(dir, "node_modules")); // the link only
rmSync(dir, { recursive: true, force: true });
