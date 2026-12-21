// T-211 check without a browser: node harness/evidence/T-211/check.mjs (from the repo root)
// The glow-up (DDC 7.9): it opens at 10 wins with a creature and not before, the Locker switch, the 0.6 s trim moment,
// and no gameplay file changed. The renders (base vs glow-up at 40 px with IoU, trim strips) come from browser.mjs.
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) };

const DIR = "harness/evidence/T-211";
let failed = 0;
const say = (ok, what, value = "") => {
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}${value === "" ? "" : `: ${JSON.stringify(value)}`}`);
};
const part = async (what, fn) => {
  try {
    await fn();
  } catch (e) {
    say(false, what, String(e.message).split("\n")[0].split(process.cwd()).join(".")); // no absolute paths in the log
  }
};

const { createProgress, saveProgress, loadProgress } = await import("../../../src/config/progress.js");
const { CREATURES } = await import("../../../src/hero/lantern/creatures.js");
const { createMotion } = await import("../../../src/hero/lantern/motion.js");
const { createRigState } = await import("../../../src/hero/lantern/rigState.js");

await part("glowups.js: opens at 10 wins with that creature, not at 9", async () => {
  const g = await import("../../../src/hero/lantern/glowups.js");
  const bad = CREATURES.filter((c) => g.glowUpOpen({ heroWins: { [c.id]: 9 } }, c.id) || !g.glowUpOpen({ heroWins: { [c.id]: 10 } }, c.id)
    || g.glowUpOpen({ heroWins: { other: 10 } }, c.id));
  say(bad.length === 0, "glowups.js: opens at 10 wins with that creature, not at 9", bad.map((c) => c.id));
});

await part("Locker switch", async () => {
  const { LockerScene, buildLockerLayout } = await import("../../../src/scenes/LockerScene.js");
  const r = buildLockerLayout("hero").glow;
  say(Boolean(r) && r.x >= 524 && r.x + r.width <= 675 && r.y >= 335 && r.y + r.height <= 383 && r.height >= 48, "Locker switch in the free bottom row", r ?? null);
  const tapGlow = (wins) => {
    store.clear();
    saveProgress({ ...createProgress(), heroWins: { bonkle: wins } });
    const s = new LockerScene();
    s.onEnter({ viewWidth: 891, viewHeight: 411 });
    s.controls.find((c) => c.id === "glow")?.onPress();
    return loadProgress().glowUps;
  };
  say(tapGlow(9).length === 0, "Locker switch at 9 wins does not switch", tapGlow(9));
  say(tapGlow(10).includes("bonkle"), "Locker switch at 10 wins switches the glow-up on", tapGlow(10));
});

await part("trim moment", async () => {
  for (const reduce of [false, true]) {
    const m = createMotion(CREATURES[0], { menu: true, reduce });
    const s = createRigState();
    for (let i = 0; i < 10; i += 1) m.step(s, 1 / 60);
    m.trim(true);
    let ticks = 0;
    let white = false;
    let maxMul = 0;
    let minMul = 1;
    for (let i = 0; i < 60; i += 1) {
      m.step(s, 1 / 60);
      if (m.out.moment === "trim") ticks += 1;
      white ||= m.out.white;
      maxMul = Math.max(maxMul, m.out.mul);
      minMul = Math.min(minMul, m.out.mul);
    }
    const ok = Math.abs(ticks - 36) <= 1 && !white && maxMul <= 1 + 1e-9 && minMul >= 0.5;
    say(ok, `trim moment (reduceFlashing ${reduce ? "on" : "off"}): 0.6 s, no white, no flare, dip under half the range`, { ticks, white, maxMul: +maxMul.toFixed(3), minMul: +minMul.toFixed(3) });
  }
});

const diff = execSync("git diff --name-only HEAD -- src/tower src/hero/lantern/rules.js src/hero/lantern/creatures.js src/hero/lantern/rigState.js", { encoding: "utf8" }).trim();
say(diff === "", "gameplay files unchanged (src/tower, rules.js, creatures.js, rigState.js)", diff);

const iouFile = `${DIR}/iou.json`;
if (!existsSync(iouFile)) say(false, "renders: base vs glow-up IoU readout", "iou.json missing");
else {
  const iou = JSON.parse(readFileSync(iouFile, "utf8"));
  say(CREATURES.every((c) => iou[c.id] >= 0.9), "renders: base vs glow-up IoU 0.90 or more for all 8", iou);
}
for (const f of ["glowup-40px.png", "trim-strip.png", "trim-strip-reduce.png"]) say(existsSync(`${DIR}/${f}`), `render ${f}`);

console.log(`${failed} failed`);
process.exit(failed ? 1 : 0);
