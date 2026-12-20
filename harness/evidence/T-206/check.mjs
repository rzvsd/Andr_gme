// T-206 check without a browser: node harness/evidence/T-206/check.mjs (from the repo root)
import { existsSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { CREATURES } from "../../../src/hero/lantern/creatures.js";
import { PAINTS, RULES, chroma, contrastOnBg, deltaE2000, relLumHex } from "../../../src/hero/lantern/rules.js";
import { SFX } from "../../../src/audio/synthAudio.js";

let failed = 0;
const say = (ok, what, value) => {
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}: ${JSON.stringify(value)}`);
};
const voicesFile = new URL("../../../src/hero/lantern/voices.js", import.meta.url);
const voices = existsSync(voicesFile) ? await import(pathToFileURL(voicesFile.pathname.slice(1)).href) : null;
say(Boolean(voices), "src/hero/lantern/voices.js is there", voices && Object.keys(voices));
const presets = [...new Set(CREATURES.flatMap((d) => Object.values(d.sounds)))];
const missing = presets.filter((p) => !SFX[voices?.voiceSfx?.(p) ?? `voice_${p}`]);
say(!missing.length, "a sound for every preset of the starters; missing", missing);
say(Boolean(voices?.TELL_MARKS) && CREATURES.every((d) => voices.TELL_MARKS[d.tellMark]), "a drawn shape for every tell mark", CREATURES.map((d) => d.tellMark));
for (const d of CREATURES) {
  const dE = Object.entries(PAINTS).filter(([, hex]) => hex).map(([id, hex]) => [id, +deltaE2000(d.colors.body, hex).toFixed(2)]).sort((a, b) => a[1] - b[1]);
  say(dE[0][1] >= RULES.paintDeltaE, `${d.id} body ${d.colors.body}: nearest paint`, dE[0]);
  const used = new Set([d.feet.c, ...d.parts.filter((p) => ["body", "signature"].includes(p.role)).map((p) => p.c)]);
  const low = [...used].map((k) => [k, +contrastOnBg(relLumHex(d.colors[k]) * RULES.bodyLift).toFixed(2)]);
  console.log(`      ${d.id} glow contrast (0.5 x) per colour: ${JSON.stringify(low)}`);
  console.log(`      ${d.id} chroma: ${JSON.stringify(Object.entries(d.colors).map(([k, hex]) => [k, +chroma(hex).toFixed(1)]))}`);
  if (d.id === "lug") say(low.find(([k]) => k === "trim")[1] >= RULES.contrastMin, "lug trim 7 : 1", low.find(([k]) => k === "trim")[1]);
}
const page = ["page.js", "directions.js", "lanternOption.js"]
  .map((name) => new URL(`../../../src/hero/options/${name}`, import.meta.url)).filter(existsSync).map((file) => readFileSync(file, "utf8")).join("\n");
say(/lantern\/creatures\.js/.test(page) && /lantern\/motion\.js/.test(page), "the dev page reads the game defs and motion", null);
console.log(`${failed} failed`);
process.exit(failed ? 1 : 0);
