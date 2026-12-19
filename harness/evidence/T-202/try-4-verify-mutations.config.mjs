// verifier: runs the repo test on wrong versions of motion.js / rigState.js, changed in memory only (env MUT)
const M = {
  none: [],
  writesState: ["motion.js", "const ev = state.ev;", "const ev = state.ev; state.ev = 0;"],
  newObjectStep: ["motion.js", "    s.ground = state.onGround;\n    return out;", "    s.ground = state.onGround;\n    return { ...out };"],
  newObjectState: ["rigState.js", "return out;", "return { ...out };"],
  squashLimit: ["motion.js", "const SQUASH_MIN = 0.75;\nconst SQUASH_MAX = 1.25;", "const SQUASH_MIN = 0.2;\nconst SQUASH_MAX = 2;"],
  squashPersonality: ["motion.js", "squash: [260, 29], land: 0.78", "squash: [260, 29], land: 0.7"],
  koTravel: ["motion.js", "if (ko) koJoke.run(s, s.modeT);", "if (ko) { koJoke.run(s, s.modeT); s.slide = 0.35; }"],
  noWhiteGap: ["motion.js", "const WHITE_GAP = 20;", "const WHITE_GAP = 0;"],
  noTintGap: ["motion.js", "const TINT_GAP = 75;", "const TINT_GAP = 0;"],
  whiteWithReduce: ["motion.js", "out.white = s.whiteT > 0 && !s.reduce;", "out.white = s.sinceTint < 2;"],
  noRamp: ["motion.js", "s.light = s.reduce ? Math.min(1, s.light + 1 / FLARE_TICKS) : 1;", "s.light = 1;"],
  shapes3: ["motion.js", "if (same.length === 3)", "if (same.length === 4)"],
  noRespawnBit: ["motion.js", "if (ev & EV.respawn || (s.koWas && !state.ko)) reset();", "if (s.koWas && !state.ko) reset();"],
  noRecoilDust: ["motion.js", "out.dust = p.recoilDust;", ""],
  noLandDust: ["motion.js", "if (ev & EV.land) out.dust = p.dust;", ""],
  noHitDir: ["motion.js", "s.hitDir = state.hitDir || (", "s.hitDir = ("],
  showDrop: ["motion.js", "if (t < 1.5) s.lift", "s.lift"],
};
const [file, from, to] = M[process.env.MUT];
export default {
  root: process.cwd(),
  plugins: file ? [{ name: "mut", enforce: "pre", transform(code, id) {
    if (!id.replace(/\\/g, "/").endsWith("/src/hero/lantern/" + file)) return null;
    const src = code.replace(/\r\n/g, "\n");
    if (!src.includes(from)) throw new Error("MUTATION TEXT NOT FOUND " + process.env.MUT);
    return src.replace(from, to);
  } }] : [],
};
