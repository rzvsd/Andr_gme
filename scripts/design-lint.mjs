// Design and copy lint for the Home, Settings and Result scenes (harness/DESIGN-DIRECTION.md 7, gates T1 and C1).
//
//   node scripts/design-lint.mjs                 lint the three scenes (MenuScene, SettingsScene, GameOverScene)
//   node scripts/design-lint.mjs <file> ...      lint these files instead
//   node scripts/design-lint.mjs --json          findings as JSON
//   node scripts/design-lint.mjs --self-test     run the built-in cases (no project files read)
//
// Exit 0 = no findings, 1 = findings (or a failed self-test), 2 = bad input.
// Design rules (comments are ignored): raw colours, font strings, raw font sizes, weights, radii, duration
// literals. Copy rules on every string literal: no "!", no em dash, no "Are you sure", LOCKER only for the map
// object. The render rig (scripts/render-screens.mjs) imports copyLint() for the strings the kit draws.
// Allowed findings live in scripts/design-lint.allow.json, each with a reason.

import { readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const DEFAULT_FILES = ["src/scenes/MenuScene.js", "src/scenes/SettingsScene.js", "src/scenes/GameOverScene.js", "src/scenes/WorkshopScene.js", "src/scenes/HallScene.js", "src/scenes/LevelsScene.js", "src/scenes/DuelScene.js", "src/scenes/EventScene.js", "src/ui/lobbyParts.js", "src/ui/topBar.js", "src/ui/tileMarks.js", "src/scenes/RoadScene.js", "src/ui/roadWorld.js", "src/ui/recordsPage.js", "src/ui/robotRanks.js", "src/ui/mainKey.js", "src/ui/sprites.js", "src/ui/resultParts.js", "src/scenes/LanternBookScene.js", "src/ui/lanternCard.js", "src/ui/bookWorld.js", "src/scenes/StoryScene.js", "src/scenes/StoryResultScene.js", "src/scenes/StoryIntroScene.js", "src/scenes/StoryCardScene.js", "src/scenes/FormScene.js", "src/ui/storyParts.js"];
const ALLOW_PATH = join(ROOT, "scripts/design-lint.allow.json");

// ---------- source scanning ----------

// Blanks comments (keeps line breaks, so line numbers stay) and lists string literals with their line.
// The text of a template literal is copy; a ${...} expression inside it is code, and the string literals in that
// expression are listed too (for example `${n === 1 ? "STAR" : "STARS"}`).
// Known gap: regex literals are not parsed. A regex that holds // or a quote (not expected in scenes) blanks or
// misreads the rest of its line.
export function scanSource(src) {
  let code = "";
  const strings = [];
  let line = 1;
  let i = 0;
  // Scans from i; stops after the unmatched "}" that closes a template expression when inExpr is true.
  const scan = (inExpr) => {
    let depth = 0;
    while (i < src.length) {
      const ch = src[i];
      const next = src[i + 1];
      if (ch === "/" && next === "/") {
        while (i < src.length && src[i] !== "\n") {
          code += " ";
          i += 1;
        }
        continue;
      }
      if (ch === "/" && next === "*") {
        while (i < src.length && !(src[i] === "*" && src[i + 1] === "/")) {
          code += src[i] === "\n" ? "\n" : " ";
          if (src[i] === "\n") line += 1;
          i += 1;
        }
        code += "  ";
        i += 2;
        continue;
      }
      if (ch === '"' || ch === "'" || ch === "`") {
        const startLine = line;
        let text = "";
        code += ch;
        i += 1;
        while (i < src.length && src[i] !== ch) {
          if (src[i] === "\\") {
            text += src[i] + (src[i + 1] ?? "");
            code += src[i] + (src[i + 1] ?? "");
            i += 2;
            continue;
          }
          if (ch === "`" && src[i] === "$" && src[i + 1] === "{") {
            // Template expression: code, not copy; its own string literals are listed by the nested scan.
            code += "${";
            i += 2;
            scan(true);
            text += "{}";
            continue;
          }
          if (src[i] === "\n") line += 1;
          text += src[i];
          code += src[i];
          i += 1;
        }
        code += ch;
        i += 1;
        strings.push({ text, line: startLine });
        continue;
      }
      if (inExpr && ch === "{") depth += 1;
      if (inExpr && ch === "}") {
        if (depth === 0) {
          code += ch;
          i += 1;
          return;
        }
        depth -= 1;
      }
      if (ch === "\n") line += 1;
      code += ch;
      i += 1;
    }
  };
  scan(false);
  strings.sort((a, b) => a.line - b.line);
  return { code, strings };
}

// Code rules run on the comment-free code, line by line. String rules run on string literal text.
export const CODE_RULES = [
  { rule: "raw-colour", re: /\b(rgba?|hsla?)\s*\(/, why: "colour function; use a COLORS token" },
  { rule: "raw-colour", re: /\bwithAlpha\s*\(/, why: "derived colour; add a COLORS token in tokens.js" },
  { rule: "font-string", re: /\.font\s*=(?!=)/, why: "ctx.font set in a scene; draw text with the kit" },
  { rule: "raw-size", re: /\b(size|fontSize|px)\s*:\s*-?\d[\d.]*/, why: "font size literal; use a TYPE token" },
  { rule: "raw-size", re: /\b(displayFont|textFont|fontPx|font)\s*\(\s*-?\d[\d.]*/, why: "font size literal; use a TYPE token" },
  { rule: "weight", re: /\b(weight|fontWeight)\s*:\s*-?\d[\d.]*/, why: "weight literal; the kit picks the weight per role" },
  { rule: "weight", re: /\b(displayFont|textFont)\s*\([^,()]+,\s*\d[\d.]*/, why: "weight literal; the kit picks the weight per role" },
  { rule: "radius", re: /\bradius\s*:\s*-?\d[\d.]*/, why: "radius literal; use RADII or the kit" },
  { rule: "radius", re: /\.roundRect\s*\((?:[^,()]*,){4}\s*\d/, why: "radius literal; use RADII or the kit" },
  // A non-zero literal only: "this.enterMs = 0" resets a timestamp. Keys: ...Ms, ms, ...Seconds, ...Duration,
  // ...Delay, ...Hold (HOLD = 300). `unless` (tested from the match on) skips unit constants by their name only:
  // DAY_MS, HOURS_MS, hourMs, weekMs. The value is not a test: toastMs = 7 * 1000 and holdMs = 60 * 1000 are durations.
  {
    rule: "duration",
    re: /(?:\b\w*(Ms|MS|Seconds|SECONDS|Duration|DURATION|duration|Delay|DELAY|delay|Hold|HOLD)|\b(ms|hold))\s*[:=]\s*(?:0*[1-9]|0*\.\d*[1-9])/,
    unless: /^(?:(?:DAY|HOUR|MINUTE|SECOND|WEEK)S?_MS|(?:day|hour|minute|second|week)s?Ms)\s*[:=]/,
    why: "duration literal; use MOTION",
  },
  { rule: "duration", re: /\bset(Timeout|Interval)\s*\([^,]*,\s*\d[\d.]*/, why: "duration literal; use MOTION" },
  // "/ 1000" turns ms into seconds; it is a unit, not a duration.
  { rule: "duration", re: /\b(performance\.now\(\)|nowMs\(\)|now)\s*-\s*[\w.]+\s*\)\s*\/\s*(?!1000\b)\d/, why: "elapsed time over a literal; use MOTION" },
  // Motion helpers by their whole name (case-sensitive), so fadeRect(), increase() or releasePointer() are not one.
  { rule: "duration", re: /\b(tween|animate|ease|fade|fadeIn|fadeOut)\s*\([^()]*\b\d{2,}(\.\d+)?\b[^()]*\)/, why: "number literal passed to a motion helper; use MOTION" },
  { rule: "duration", re: /\b(changeProgress|releasePress)\s*\([^()]*\b\d{2,}(\.\d+)?\b/, why: "number literal passed to a kit motion helper; use MOTION" },
  { rule: "duration", re: /\b(?:\w+(?:Elapsed|Age|Since)|elapsed|age|since)\s*\)?\s*\/\s*(?!1000\b)\d{2,}/, why: "elapsed time over a literal; use MOTION" },
  { rule: "duration", re: /\bEASE\.\w+\s*\(.*\/\s*(?!1000\b)\d{2,}/, why: "elapsed time over a literal inside an easing call; use MOTION" },
  { rule: "raw-colour", re: /\.(fillStyle|strokeStyle|shadowColor)\s*=\s*["'`][a-zA-Z]+["'`]/, why: "named colour; use a COLORS token" },
  { rule: "raw-colour", re: /\b(fill|stroke|color)\s*:\s*["'`][a-zA-Z]+["'`]/, why: "named colour; use a COLORS token" },
  { rule: "raw-colour", re: /\.globalAlpha\s*\*?=\s*0*\.\d*[1-9]/, why: "alpha tint literal; use a COLORS token or a kit state" },
  { rule: "raw-colour", re: /\.shadowBlur\s*=\s*0*[1-9]/, why: "glow literal; use the kit glow" },
];

export const STRING_RULES = [
  // A hex colour is a whole string ("#5ef0b8", "#fff8") or follows a colour word inside one ("color: #fff");
  // copy such as "DAILY #111" is not a colour.
  { rule: "raw-colour", re: /^\s*#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\s*$|\b(?:colou?r|fill|stroke|background|shadow)\w*\s*[:=]?\s*#[0-9a-fA-F]{3,8}\b/i, why: "hex colour; use a COLORS token" },
  // Font shorthand only (a px size, a "600 16px" weight and size, or a family after px), so copy may name a font.
  { rule: "font-string", re: /\b\d+(\.\d+)?px\b|\b[1-9]00\s+(\d+(\.\d+)?|\{\})px\b|px\s+\\?["']?[A-Za-z]/, why: "font string; draw text with the kit" },
  { rule: "weight", re: /\b(bold|bolder|lighter)\b/, why: "weight keyword; the kit picks the weight per role" },
  { rule: "copy-bang", re: /!/, why: 'no "!" in copy' },
  { rule: "copy-dash", re: /\u2014/, why: "no em dash in copy" },
  { rule: "copy-are-you-sure", re: /are you sure/i, why: 'no "Are you sure" in copy' },
  { rule: "copy-locker", re: /\bLOCKER\b/, why: "LOCKER is the map object only; the screen of the heroes is HEROES" },
];

// At most one finding per rule per line, so the per-file counts of the baseline ratchet are not inflated.
export function lintSource(src, file = "<source>") {
  const { code, strings } = scanSource(src);
  const findings = [];
  const seen = new Set();
  const add = (f) => {
    const key = `${f.line}:${f.rule}`;
    if (!seen.has(key)) findings.push(f), seen.add(key);
  };
  code.split("\n").forEach((text, index) => {
    for (const { rule, re, unless, why } of CODE_RULES) {
      const m = text.match(re);
      if (m && !(unless && unless.test(text.slice(m.index)))) add({ file, line: index + 1, rule, match: m[0].trim(), why, snippet: text.trim() });
    }
  });
  for (const s of strings) {
    for (const { rule, re, why } of STRING_RULES) {
      const m = s.text.match(re);
      if (m) add({ file, line: s.line, rule, match: m[0], why, snippet: JSON.stringify(s.text) });
    }
  }
  return findings.sort((a, b) => a.line - b.line);
}

// ---------- allow list ----------

// allow = { files: { "<path>": "<reason>" }, entries: [{ file, rule, match, reason }] }.
// An entry allows a finding when file and rule are equal and `match` occurs in the finding's snippet.
export function validateAllow(allow) {
  const errors = [];
  for (const [file, reason] of Object.entries(allow.files ?? {})) {
    if (typeof reason !== "string" || !reason.trim()) errors.push(`files["${file}"] needs a reason`);
  }
  for (const [i, e] of (allow.entries ?? []).entries()) {
    for (const key of ["file", "rule", "match", "reason"]) {
      if (typeof e[key] !== "string" || !e[key].trim()) errors.push(`entries[${i}] needs "${key}"`);
    }
  }
  return errors;
}

export function applyAllow(findings, allow) {
  const entries = allow.entries ?? [];
  return findings.filter((f) => !entries.some((e) => e.file === f.file && e.rule === f.rule && f.snippet.includes(e.match)));
}

// ---------- copy lint for drawn strings ----------

// strings: the texts one screen state draws (one kit label call each).
// opts.dialog: a dialog is open, so its body lines (sentence case) are allowed.
// opts.longLabels: labels allowed up to 5 words (the daily goal labels); they may say LOCKER (the map object).
// opts.exempt: texts with no word limit (the PLAY sub line).
export function copyLint(strings, { dialog = false, longLabels = [], exempt = [] } = {}) {
  const problems = [];
  const long = new Set(longLabels);
  const free = new Set(exempt);
  let sentences = 0;
  for (const raw of strings) {
    const text = String(raw);
    const words = text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
    if (text.includes("!")) problems.push({ rule: "copy-bang", text });
    if (text.includes("\u2014")) problems.push({ rule: "copy-dash", text });
    if (/are you sure/i.test(text)) problems.push({ rule: "copy-are-you-sure", text });
    if (/\bLOCKER\b/.test(text) && !long.has(text)) problems.push({ rule: "copy-locker", text });
    if (/\p{Ll}/u.test(text)) {
      sentences += 1;
      if (!dialog) problems.push({ rule: "copy-sentence", text, note: "sentence case only in a dialog body" });
      else if (text.length > 44) problems.push({ rule: "copy-line-length", text, note: `${text.length} > 44 characters` });
    } else if (!free.has(text)) {
      const max = long.has(text) ? 5 : 3;
      if (words.length > max) problems.push({ rule: "copy-words", text, note: `${words.length} words > ${max}` });
    }
  }
  if (dialog && sentences > 4) problems.push({ rule: "copy-body-lines", text: "", note: `${sentences} body lines > 4` });
  return problems;
}

// ---------- self-test ----------

export function selfTest() {
  const results = [];
  const check = (name, ok, detail = "") => results.push({ name, ok: Boolean(ok), detail });
  const rulesOf = (src) => lintSource(src).map((f) => f.rule);
  const flags = (src, rule) => rulesOf(src).includes(rule);
  const clean = (src) => rulesOf(src).length === 0;

  check("hex colour in a string", flags('ctx.fillStyle = "#5ef0b8";', "raw-colour"));
  check("rgba() colour", flags('const c = "rgba(255, 255, 255, 0.1)";', "raw-colour"));
  check("withAlpha() colour", flags("fill: withAlpha(COLORS.accent, 0.12)", "raw-colour"));
  check("private field is not a colour", clean("this.#add = 1;"));
  check("ctx.font assignment", flags('ctx.font = "600 16px Inter";', "font-string"));
  check("font string literal", flags('const f = "700 24px \\"Chakra Petch\\"";', "font-string"));
  check("font size literal", flags('label(ctx, "PLAY", x, y, { size: 24 });', "raw-size"));
  check("font size token is fine", clean('label(ctx, "PLAY", x, y, { size: TYPE.d1 });'));
  check("textFont literal size", flags("const f = textFont(13);", "raw-size"));
  check("weight literal", flags("kitLabel(ctx, t, x, y, { weight: 700 });", "weight"));
  check("bold keyword", flags('const w = "bold";', "weight"));
  check("radius literal", flags("panel(ctx, r, { radius: 12 });", "radius"));
  check("roundRect radius literal", flags("ctx.roundRect(r.x, r.y, r.width, r.height, 8);", "radius"));
  check("radius token is fine", clean("panel(ctx, r, { radius: RADII.control });"));
  check("duration key literal", flags("const FILL_SECONDS = 1.1;", "duration"));
  check("durationMs literal", flags("tween({ durationMs: 250 });", "duration"));
  check("setTimeout literal", flags("setTimeout(done, 300);", "duration"));
  check("elapsed over a literal", flags("const t = (performance.now() - this.t0) / 250;", "duration"));
  check("motion helper literal", flags("const a = fadeIn(this.t0, 150);", "duration"));
  check("motion token is fine", clean("const t = (performance.now() - this.t0) / MOTION.baseMs;"));
  check("comment is ignored", clean('// ctx.fillStyle = "#fff"; size: 12 \n/* radius: 3, "!" */ const a = 1;'));
  check("line numbers survive comments", lintSource('/* a\nb */\nconst c = "#fff";')[0]?.line === 3);
  check("bang in copy", flags('label(ctx, "GO!", x, y);', "copy-bang"));
  check("em dash in copy", flags('const s = "A \u2014 B";', "copy-dash"));
  check("are you sure", flags('const s = "Are you sure?";', "copy-are-you-sure"));
  check("LOCKER in copy", flags('this.button(ctx, c, "LOCKER");', "copy-locker"));
  check("scene id locker is fine", clean('g.switchScene("locker");'));
  check("template expression is code, not copy", clean("const s = `${a !== b ? 1 : 2} STARS`;"));
  check("template text is copy", flags("const s = `WIN ${n}!`;", "copy-bang"));
  check("string inside a template expression is copy", flags('const s = `${n === 1 ? "STAR!" : "STARS"} LEFT`;', "copy-bang"));
  check("hex inside a template expression is found", flags('const s = `${on ? "#5ef0b8" : COLORS.text}`;', "raw-colour"));
  check("nested braces in a template expression", clean("const s = `${fn({ a: 1 })} WINS`;") && lintSource("const s = `${fn({ a: 1 })} WINS`;\nconst t = \"#fff\";")[0]?.line === 2);
  check("About line naming fonts passes", clean('const l = "Fonts: Chakra Petch, Inter (OFL 1.1).";'));
  check("font shorthand still fails", flags('const f = "600 16px Inter";', "font-string"));
  check("font family after a px template fails", flags("const f = `${size}px sans-serif`;", "font-string"));
  check("timestamp reset to 0 is fine", clean("this.enterMs = 0;\nthis.revealDelay = 0;"));
  check("non-zero duration literal fails", flags("this.revealDelay = 0.2;", "duration"));
  check("changeProgress literal fails", flags("const p = this.changeProgress(key, on, 400, EASE.outQuad);", "duration"));
  check("releasePress literal fails", flags("this.releasePress(id, 180);", "duration"));
  check("elapsed over a literal fails", flags("const t = elapsed / 250;", "duration"));
  check("EASE over a literal fails", flags("const a = EASE.outQuad(age / 300);", "duration"));
  check("EASE over MOTION is fine", clean("const a = EASE.outQuad(age / MOTION.baseMs);"));
  check("damage over 100 is not a duration", clean("const k = damage / 100;"));
  check("named fillStyle fails", flags('ctx.fillStyle = "white";', "raw-colour"));
  check("named colour option fails", flags('label(ctx, t, x, y, { color: "red" });', "raw-colour"));
  check("globalAlpha literal fails", flags("ctx.globalAlpha = 0.5;", "raw-colour"));
  check("globalAlpha reset and scale are fine", clean("ctx.globalAlpha = 1;\nctx.globalAlpha *= on;"));
  check("shadowBlur literal fails", flags("ctx.shadowBlur = 28;", "raw-colour"));
  check("shadowBlur reset is fine", clean("ctx.shadowBlur = 0;"));
  check("ms over 1000 (seconds) is fine", clean("const s = (now - t0) / 1000;\nconst a = (performance.now() - this.t0) / 1000;\nconst b = elapsed / 1000;"));
  check("fadeRect and increase literals are not motion", clean("fadeRect(ctx, 48, 96, 316, 288);\nconst n = increase(100);\nthis.releasePointer(12, 34);"));
  check("Daily number copy is not hex", clean('const s = "DAILY #111";\nconst t = "#11 · SPIRE";'));
  check("whole-string hex fails", flags('const c = "#111";', "raw-colour") && flags('const c = "#5ef0b8cc";', "raw-colour"));
  check("hex after a colour word fails", flags('const css = "color: #fff";', "raw-colour"));
  check("const ms = 250 fails", flags("const ms = 250;", "duration"));
  check("const HOLD = 300 fails", flags("const HOLD = 300;", "duration"));
  check("ms compare is not a duration", clean("if (ms === 0) return;"));
  check("unit constants are not durations", clean("const DAY_MS = 24 * 60 * 60 * 1000;\nconst hourMs = 3600000;\nconst WEEKS_MS = 7 * 24 * 60 * 60 * 1000;"));
  check("a unit-shaped product under another name is a duration", flags("const toastMs = 7 * 1000;", "duration") && flags("const waitMs = 60 * 1000;", "duration") && flags("const o = { enterMs: 24 * 1000 };", "duration"));
  check("a name that only starts like a unit is a duration", flags("const secondaryDelay = 300;", "duration") && flags("const dayFadeMs = 200;", "duration"));
  check("a product with another factor is a duration", flags("const fadeMs = 3 * 100;", "duration") && flags("const holdMs = 60 * 1000 * 2;", "duration"));
  check("copy with a weight-like number is not a font", clean("const s = `NEXT AT 300 ${unit}`;\nconst t = \"TOP 500 PLAYERS\";"));
  check("weight and px template is a font", flags("const f = `600 ${size}px`;", "font-string") && flags('const f = "700 13.5px";', "font-string"));
  check("one finding per rule per line", lintSource("const a = EASE.outCubic(Math.min(1, age / 400));").filter((f) => f.rule === "duration").length === 1);

  const allow = { files: { "a.js": "old kit until H-1" }, entries: [{ file: "x.js", rule: "duration", match: "FILL_SECONDS", reason: "r" }] };
  const found = lintSource("const FILL_SECONDS = 1.1;\nconst HOLD_MS = 2;", "x.js");
  check("allow entry removes its finding only", applyAllow(found, allow).length === 1 && found.length === 2);
  check("allow entry without reason is an error", validateAllow({ entries: [{ file: "x", rule: "r", match: "m" }] }).length === 1);
  check("valid allow list has no errors", validateAllow(allow).length === 0);

  const rules = (list, opts) => copyLint(list, opts).map((p) => p.rule);
  check("caps labels up to 3 words pass", rules(["PLAY", "DAILY DUEL", "BEST STREAK 7", "AT 52"]).length === 0);
  check("caps label of 4 words fails", rules(["TAP HERE TO PLAY"]).includes("copy-words"));
  check("goal label up to 5 words passes", rules(["WIN A ROUND, NO HITS"], { longLabels: ["WIN A ROUND, NO HITS"] }).length === 0);
  check("exempt sub line passes", rules(["ROOKIE · FIRST TO 3"], { exempt: ["ROOKIE · FIRST TO 3"] }).length === 0);
  check("middle dot is not a word", rules(["#11 · SPIRE"]).length === 0);
  check("sentence outside a dialog fails", rules(["Tap to play."]).includes("copy-sentence"));
  check("sentence in a dialog passes", rules(["No ads, and nothing to buy."], { dialog: true }).length === 0);
  check("body line over 44 characters fails", rules(["This body line is far too long to fit the dialog."], { dialog: true }).includes("copy-line-length"));
  check("five body lines fail", rules(["A a.", "B b.", "C c.", "D d.", "E e."], { dialog: true }).includes("copy-body-lines"));
  check("LOCKER outside a goal fails", rules(["LOCKER"]).includes("copy-locker"));
  check("LOCKER in a goal label passes", rules(["HIDE IN A LOCKER"], { longLabels: ["HIDE IN A LOCKER"] }).length === 0);
  check("bang and dash in drawn copy fail", rules(["GO!", "A \u2014 B"]).join() === "copy-bang,copy-dash");
  return results;
}

// ---------- CLI ----------

function loadAllow() {
  const allow = JSON.parse(readFileSync(ALLOW_PATH, "utf8"));
  const errors = validateAllow(allow);
  if (errors.length) throw new Error(`design-lint.allow.json: ${errors.join("; ")}`);
  return allow;
}

function main(argv) {
  const json = argv.includes("--json");
  if (argv.includes("--self-test")) {
    const results = selfTest();
    for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}${r.detail ? `  (${r.detail})` : ""}`);
    const failed = results.filter((r) => !r.ok).length;
    console.log(`SELF-TEST ${results.length - failed} passed, ${failed} failed`);
    return failed ? 1 : 0;
  }
  let allow;
  try {
    allow = loadAllow();
  } catch (error) {
    console.error(String(error.message ?? error));
    return 2;
  }
  const args = argv.filter((a) => !a.startsWith("--"));
  const files = (args.length ? args : DEFAULT_FILES).map((f) => relative(ROOT, resolve(ROOT, f)).replaceAll("\\", "/"));
  const findings = [];
  const skipped = [];
  for (const file of files) {
    if (allow.files?.[file]) {
      skipped.push({ file, reason: allow.files[file] });
      continue;
    }
    let src;
    try {
      src = readFileSync(join(ROOT, file), "utf8");
    } catch {
      console.error(`cannot read ${file}`);
      return 2;
    }
    findings.push(...applyAllow(lintSource(src, file), allow));
  }
  if (json) {
    console.log(JSON.stringify({ files, skipped, findings }, null, 2));
  } else {
    for (const s of skipped) console.log(`SKIP  ${s.file}  (allow list: ${s.reason})`);
    for (const f of findings) console.log(`${f.file}:${f.line}  ${f.rule}  ${f.match}  -- ${f.why}\n    ${f.snippet}`);
    const per = files.filter((f) => !skipped.some((s) => s.file === f)).map((f) => `${f} ${findings.filter((x) => x.file === f).length}`);
    console.log(`DESIGN-LINT ${findings.length} finding(s): ${per.join(", ")}`);
  }
  return findings.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exitCode = main(process.argv.slice(2));
}
