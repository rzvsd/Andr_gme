// T-210 check without a browser: node harness/evidence/T-210/check.mjs (from the repo root)
// The factory four are in the game: def, roster row, voices, marks and jokes, and the handoffs of T-206 that need no browser.
import { SFX } from "../../../src/audio/synthAudio.js";
import { CREATURES, TEMPLATE } from "../../../src/hero/lantern/creatures.js";
import { JOKES, jokeShapeProblems } from "../../../src/hero/lantern/motion.js";
import { uniquenessKey } from "../../../src/hero/lantern/rules.js";
import { TELL_MARKS, voiceSfx } from "../../../src/hero/lantern/voices.js";
import { ROSTER } from "../../../src/hero/roster.js";

let failed = 0;
const say = (ok, what, value) => {
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}: ${JSON.stringify(value)}`);
};
const ids = CREATURES.map((d) => d.id);
for (const id of ["tuft", "dottle", "poff", "glint"]) say(ids.includes(id), `${id} has a def`, uniquenessKey(CREATURES.find((d) => d.id === id) ?? {}));
say(ROSTER.length === 8 && ROSTER.every((c) => c.ready), "8 creatures, all ready", ROSTER.filter((c) => !c.ready).map((c) => c.id));
say(new Set(CREATURES.map(uniquenessKey)).size === 8, "8 uniqueness keys", CREATURES.map(uniquenessKey));
say(!jokeShapeProblems(CREATURES).length && CREATURES.every((d) => JOKES.quirk[d.quirk]), "joke shapes", jokeShapeProblems(CREATURES));
const marks = new Set(CREATURES.map((d) => TELL_MARKS[d.tellMark]));
say(marks.size === 8 && !marks.has(undefined), "8 tell marks", CREATURES.map((d) => d.tellMark));
const presets = [...new Set(["thud", "click", ...CREATURES.flatMap((d) => Object.values(d.sounds))])];
say(presets.every((p) => SFX[voiceSfx(p)] && TEMPLATE.sounds.includes(p)), "a sound for every preset; missing", presets.filter((p) => !SFX[voiceSfx(p)]));
const shots = new Set(CREATURES.map((d) => d.sounds.shot));
say(shots.size === 8 && CREATURES.every((d) => !shots.has(d.sounds.land)), "8 shot sounds, no landing sounds like a shot", CREATURES.map((d) => [d.id, d.sounds.shot, d.sounds.land]));
console.log(`${failed} failed`);
process.exit(failed ? 1 : 0);
