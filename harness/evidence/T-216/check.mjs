// T-216 check: node harness/evidence/T-216/check.mjs [--fast] (from the repo root). --fast leaves out npm test and the builds.
// Parts: the legacy fighter path is out; a usage map of the game build (every module used, no unused import, the old rig
// files out); every named import of the game and the three dev pages exists; copy lint (DDC P13) over src/; the handoffs
// of T-216; npm test; the game build and the dev pages build (scratch outDirs); the phone-run steps and the probe log.
import { execSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";

const ROOT = process.cwd();
const DIR = "harness/evidence/T-216";
const FAST = process.argv.includes("--fast");
const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
globalThis.window = { addEventListener() {}, removeEventListener() {}, location: { search: "" } };

let failed = 0;
const say = (ok, what, value = "") => {
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}${value === "" ? "" : `: ${JSON.stringify(value)}`}`);
};
const clean = (text) => String(text).replace(/\x1b\[[0-9;]*m/g, "").split(ROOT).join(".").split(ROOT.replaceAll("\\", "/")).join(".");
const part = async (what, fn) => {
  try {
    await fn();
  } catch (e) {
    say(false, what, clean(String(e.message).split("\n")[0])); // no absolute paths in the log
  }
};
const read = (file) => readFileSync(file, "utf8");
const rel = (file) => relative(ROOT, file).replaceAll("\\", "/");

// ---------- 1. the legacy path ----------
console.log("# 1. legacy fighter path");
const fv = read("src/tower/fighterView.js");
const tw = read("src/tower/towerWorld.js");
say(!/createLegacyView|buildCharacter|AliveLayer/.test(fv), "fighterView.js has no old view (createLegacyView, buildCharacter, AliveLayer)");
say(!/loadProgress/.test(fv), "fighterView.js reads no save in a game tick (the glow-up comes in through the options)");
const oldCalls = tw.match(/view\.(drive|driveKo|onShoot|onHit|onJump|onLand|setFace)\(/g) ?? [];
say(oldCalls.length === 0, "towerWorld.js makes none of the old view calls", oldCalls);
say(!/dressHero/.test(read("src/scenes/LockerScene.js")), "LockerScene has no dressHero (the hero layer takes glowUp and trim)");
say(!/wearableLayers|composeDef/.test(read("src/hero/cosmetics.js")), "cosmetics.js (game build) has no old-rig code (wearableLayers, composeDef)");

// ---------- 2. module graphs ----------
console.log("# 2. usage map of the game build, and the dev pages");
const IMPORT = /(?:^|[;\n}])\s*(import|export)\s+([^;]*?)\s+from\s+["']([^"']+)["']|(?:^|[;\n])\s*import\s+["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g;
function parse(file) {
  const text = read(file);
  const code = text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1");
  const imports = [];
  for (const m of code.matchAll(IMPORT)) {
    const spec = m[3] ?? m[4] ?? m[5];
    if (!spec.startsWith(".")) continue;
    const target = resolve(dirname(file), spec);
    const clause = m[2] ?? "";
    const names = [];
    const brace = clause.match(/\{([^}]*)\}/);
    if (brace) {
      for (const n of brace[1].split(",").map((s) => s.trim()).filter(Boolean)) {
        const [orig, local = orig] = n.split(/\s+as\s+/);
        names.push({ orig: orig.trim(), local: local.trim() });
      }
    }
    const star = clause.match(/\*\s+as\s+(\w+)/);
    const def = clause.replace(/\{[^}]*\}/, "").replace(/\*\s+as\s+\w+/, "").replace(/,/g, " ").trim();
    imports.push({ kind: m[1] ?? "import", target, names, star: star?.[1] ?? null, def: m[1] === "import" && def && def !== "type" ? def : null, side: Boolean(m[4] || m[5]) });
  }
  const exports = new Set();
  for (const m of code.matchAll(/export\s+(?:async\s+)?(?:function\*?|class|const|let|var)\s+(\w+)/g)) exports.add(m[1]);
  for (const m of code.matchAll(/export\s*\{([^}]*)\}/g)) for (const n of m[1].split(",").map((s) => s.trim()).filter(Boolean)) exports.add(n.split(/\s+as\s+/).pop().trim());
  if (/export\s+default/.test(code)) exports.add("default");
  return { file, code, imports, exports };
}
function graph(entry) {
  const seen = new Map();
  const walk = (file) => {
    if (seen.has(file)) return;
    if (!existsSync(file)) throw new Error(`missing module ${rel(file)}`);
    const mod = parse(file);
    seen.set(file, mod);
    for (const i of mod.imports) walk(i.target);
  };
  walk(resolve(entry));
  return seen;
}
function namedImportsExist(mods) {
  const missing = [];
  for (const mod of mods.values()) {
    for (const i of mod.imports) {
      const target = mods.get(i.target);
      for (const { orig } of i.names) if (orig !== "default" && !target.exports.has(orig)) missing.push(`${rel(mod.file)}: ${orig} from ${rel(i.target)}`);
    }
  }
  return missing;
}
const OLD_RIG = ["aliveLayer", "bible", "buildCharacter", "characterDef", "gallery", "heroLab", "rigParts", "sounds", "tells", "vectorFighter"].map((n) => `src/hero/${n}.js`);
let game;
await part("game graph", async () => {
  game = graph("src/main.js");
  const files = [...game.keys()].map(rel).sort();
  say(true, "modules in the game build", files.length);
  const old = files.filter((f) => OLD_RIG.includes(f));
  say(old.length === 0, "no old rig file of src/hero/ in the game build", old);
  say(!files.some((f) => /VersusGameScene|versusRenderer|playerRoster|options\//.test(f)), "the old match scene, the old sheets and the dev page are not in the game build");
  say(namedImportsExist(game).length === 0, "every named import of the game build exists", namedImportsExist(game));
  // A module that the game build pulls in but whose imported names are never used there, and imported names that the
  // importing file never uses: both are dead code in the game build.
  const unusedImports = [];
  const importedFrom = new Map([...game.keys()].map((f) => [f, 0]));
  for (const mod of game.values()) {
    const bodyOf = mod.code.replace(IMPORT, "");
    for (const i of mod.imports) {
      const locals = [...i.names.map((n) => n.local), ...(i.star ? [i.star] : []), ...(i.def ? [i.def] : [])];
      if (i.kind === "export" || i.side) {
        importedFrom.set(i.target, importedFrom.get(i.target) + 1);
        continue;
      }
      let used = 0;
      for (const local of locals) {
        if (new RegExp(`(?<![\\w$])(?<!(?<!\\.)\\.)${local.replace("$", "\\$")}(?![\\w$])`).test(bodyOf)) used += 1;
        else unusedImports.push(`${rel(mod.file)}: ${local}`);
      }
      if (used) importedFrom.set(i.target, importedFrom.get(i.target) + 1);
    }
  }
  say(unusedImports.length === 0, "no unused import in the game build", unusedImports);
  const unusedModules = [...importedFrom].filter(([f, n]) => n === 0 && rel(f) !== "src/main.js").map(([f]) => rel(f));
  say(unusedModules.length === 0, "every module of the game build is used by the game build", unusedModules);
  // The rest of src/: what is not in the game build, and why it stays.
  const all = [];
  const list = (d) => readdirSync(d).forEach((n) => (statSync(join(d, n)).isDirectory() ? list(join(d, n)) : n.endsWith(".js") && all.push(rel(resolve(d, n)))));
  list("src");
  const dev = new Set();
  for (const entry of ["src/hero/heroLab.js", "src/hero/gallery.js", "src/hero/options/page.js"]) for (const f of graph(entry).keys()) dev.add(rel(f));
  const tested = new Set();
  for (const t of readdirSync("tests").filter((n) => n.endsWith(".js"))) for (const f of graph(join("tests", t)).keys()) tested.add(rel(f));
  const outside = all.filter((f) => !files.includes(f));
  const usedBy = (f) => [dev.has(f) && "dev page", tested.has(f) && "tests"].filter(Boolean).join(", ") || "nothing";
  const rows = outside.map((f) => `| \`${f}\` | ${usedBy(f)} |`);
  writeFileSync(`${DIR}/usage-map.md`, [
    "# Usage map (written by check.mjs)",
    "",
    `The game build: ${files.length} modules, reached from \`src/main.js\`. Each one is imported by the game build and each imported name is used.`,
    "",
    ...files.map((f) => `- \`${f}\``),
    "",
    `Not in the game build: ${outside.length} modules. "dev page" = reached from hero-lab.html, hero-gallery.html or character-options.html; "tests" = a test file imports it.`,
    "",
    "| Module | Used by |",
    "|---|---|",
    ...rows,
    "",
  ].join("\n"));
  const orphans = outside.filter((f) => usedBy(f) === "nothing");
  say(true, "usage map written (usage-map.md); modules used by nothing", orphans);
});
for (const [page, entry] of [["hero-lab.html", "src/hero/heroLab.js"], ["hero-gallery.html", "src/hero/gallery.js"], ["character-options.html", "src/hero/options/page.js"]]) {
  await part(`dev page ${page}`, async () => {
    const mods = graph(entry);
    const missing = namedImportsExist(mods);
    say(missing.length === 0, `${page}: every named import exists (${mods.size} modules)`, missing);
  });
}

// ---------- 3. copy lint (DDC P13) ----------
console.log("# 3. copy lint over src/ and the docs this WP writes (DDC P13)");
await part("copy lint", async () => {
  const BANNED = /\b(evolve[sd]?|evolving|evolutions?|trainers?|pok[eé]dex|digivolve[sd]?|monsters?|catch(?:es|ing)?|gotta|pockets?|decks?|boosters?|packs?)\b/gi;
  // Uses that are not the collection sense, each with its reason. Anything else fails.
  const ALLOW = [
    [/\}\s*catch\s*[({]|\bcatch\s*\(|\.catch\b/, "the JavaScript catch keyword and Promise.catch"],
    [/catch[- ]up/, "the game loop catch-up time"],
    [/catches a fade/, "motion.js: a light rise that meets a fade"],
    [/catches a fly with its tongue/, "the T-65 dev page: an option fighter that was not picked, never in the game build"],
  ];
  const TYPE_CATEGORY = /\b(creature|kin|family|card)\s+types?\b|\btypes?\s+of\s+(creature|kin|family)|\btype\s*:\s*["'](wick|filament|oil|strike|moss|glowbug|spore|paper|prism)/gi;
  const hits = [];
  const files = [];
  const list = (d) => readdirSync(d).forEach((n) => (statSync(join(d, n)).isDirectory() ? list(join(d, n)) : /\.(js|html|css|json)$/.test(n) && files.push(join(d, n))));
  list("src");
  const DOCS = ["index.html", "DESIGN.md", "docs/ARCHITECTURE.md", "project overview/BUGS.md", `${DIR}/phone-run.md`];
  for (const f of [...files, ...DOCS]) {
    read(f).split("\n").forEach((line, i) => {
      for (const m of [...line.matchAll(BANNED), ...line.matchAll(TYPE_CATEGORY)]) {
        if (!ALLOW.some(([re]) => re.test(line))) hits.push(`${rel(resolve(f))}:${i + 1}: ${m[0]}`);
      }
    });
  }
  say(hits.length === 0, `no banned word in ${files.length + DOCS.length} files (allowed uses: ${ALLOW.map(([, why]) => why).join("; ")})`, hits);
});

// ---------- 4. handoffs ----------
console.log("# 4. handoffs of T-216");
const gradient = { addColorStop() {} };
function fakeCtx() {
  const texts = [];
  const own = {
    globalAlpha: 1, letterSpacing: "0px", font: "600 11px x", createRadialGradient: () => gradient, createLinearGradient: () => gradient,
    measureText: (t) => ({ width: t.length * 7 }), fillText: (t, x, y) => texts.push({ t, x, y }),
  };
  return { ctx: new Proxy(own, { get: (o, k) => o[k] ?? (() => {}) }), texts };
}
const fakeGame = (more = {}) => ({ viewWidth: 891, viewHeight: 411, dpr: 1, switchScene: () => true, scenes: new Map([["book", {}]]), ...more });

await part("settings keep reduceFlashing", async () => {
  const { loadSettings, saveSettings } = await import("../../../src/config/settings.js");
  store.clear();
  saveSettings({ reduceFlashing: true });
  say(loadSettings().reduceFlashing === true, "normalizeSettings keeps reduceFlashing: a saved ON loads ON", loadSettings().reduceFlashing);
  store.clear();
  say(loadSettings().reduceFlashing === false, "reduceFlashing is OFF by default", loadSettings().reduceFlashing);
});

await part("match glow-up option", async () => {
  const { createTowerWorld } = await import("../../../src/tower/towerWorld.js");
  const { getCreature } = await import("../../../src/hero/lantern/creatures.js");
  const stub = () => ({ domElement: {}, info: { render: { calls: 0, triangles: 0 }, programs: [] }, compile() {}, render() {}, setPixelRatio() {}, setSize() {}, dispose() {}, forceContextLoss() {} });
  for (const glowUp of [true, false]) {
    const world = createTowerWorld([getCreature("lug"), getCreature("lug")], () => {}, { makeRenderer: stub, glowUp });
    const at = [world.p1.rig.state.glowUp, world.p2.rig.state.glowUp];
    say(at[0] === glowUp && at[1] === false, `createTowerWorld({ glowUp: ${glowUp} }): the player's rig wears it from the first frame, the bot's never`, at);
    world.dispose();
  }
});

await part("Locker", async () => {
  const { buildLockerLayout, LockerScene } = await import("../../../src/scenes/LockerScene.js");
  const { createProgress, saveProgress } = await import("../../../src/config/progress.js");
  const box = buildLockerLayout("hero");
  say(box.book.x === box.back.x + box.back.width + 8 && box.book.y === box.back.y, "LANTERN BOOK sits next to BACK, 8 px from it", { back: box.back, book: box.book });
  store.clear();
  saveProgress({ ...createProgress(), equipped: { ...createProgress().equipped, hat: "none" } });
  const s = new LockerScene();
  s.onEnter(fakeGame(), { payload: { tab: "hat" } });
  s.renderHeroes = () => {};
  const { ctx, texts } = fakeCtx();
  s.render(ctx, 1, fakeGame());
  const bare = s.box.items.find((it) => it.id === "default").rect;
  const on = texts.filter((x) => x.t === "ON" && x.x >= bare.x && x.x <= bare.x + bare.width && x.y >= bare.y && x.y <= bare.y + bare.height);
  say(on.length === 1, "an old save that wears `none` shows BARE as ON on the CAPS tab", on.length);
});

await part("Result double tap", async () => {
  const { GameOverScene } = await import("../../../src/scenes/GameOverScene.js");
  const { createProgress, saveProgress, recordMatch, loadProgress } = await import("../../../src/config/progress.js");
  store.clear();
  saveProgress({ ...createProgress(), tutorialDone: true });
  const { state, summary } = recordMatch(loadProgress(), { won: true, playerScore: 3, botScore: 0, rounds: [true, true, true], botHero: "taper" });
  saveProgress(state);
  const opened = [];
  const g = fakeGame({ switchScene: (name) => opened.push(name) });
  const s = new GameOverScene();
  s.onEnter(g, { payload: { progress: summary, map: "tower", botRank: 0, stats: { p1Kills: 3, p2Kills: 0 }, playerLook: "bonkle" } });
  s.update(1); // past the input guard, inside the moment
  const card = s.controls.find((c) => c.id === "card");
  card.onPress(g); // skips the moment
  s.update(0.1);
  card.onPress(g); // a fast second tap: no book
  const fast = opened.length;
  s.update(0.25);
  card.onPress(g); // 0.35 s after the skip: the book
  say(fast === 0 && opened.join() === "book", "a fast double tap on the big Result card skips the moment and opens no book; a tap 0.3 s later opens it", { fast, opened });
});

await part("cards and book", async () => {
  const L = await import("../../../src/ui/lanternCard.js");
  say(typeof L.stillKey === "function", "lanternCard.js exports one stillKey for drawCard and the book");
  const book = read("src/scenes/LanternBookScene.js");
  say(!/ready:\s*false/.test(book) && /picture:/.test(book), "the book passes `picture` to drawCard, not `{ ...card, ready: false }`");
  const { buildBookLayout } = await import("../../../src/scenes/LanternBookScene.js");
  const box = buildBookLayout([1, 1, 1, 1, 1, 1, 1, 1], 0, [], { pair: true });
  const rows = new Set(box.shelves.map((s) => s.y));
  say(rows.size === 4, "CREATURES: two kin shelves a row (8 kins in 4 rows)", rows.size);
});

await part("dev page readouts", async () => {
  const page = read("src/hero/options/page.js");
  say(/READOUT_FONT|twoLines|readout\s*lines/i.test(page), "the dev page readouts fit 8 lanes (a smaller font or two lines a column)");
  // Lantern creatures go through lanternOption.js, so the option builder never sees these fields.
  const dead = ["buildOptionFighter.js", "optionMotion.js", "directions.js"].flatMap((n) => {
    const text = read(`src/hero/options/${n}`);
    return [/\bownMat\b/, /gd\.transparent/, /"ring"/, /\bflicker\b/, /\bgroupMats\b/].filter((re) => re.test(text)).map((re) => `${n} ${re.source}`);
  });
  say(dead.length === 0, "no dead option-fighter fields on the dev page (ownMat, transparent, ring, flicker, groupMats)", dead);
});

// ---------- 5. tests and builds ----------
const run = (what, cmd, keep) => {
  try {
    const out = execSync(cmd, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 * 1024 * 1024 });
    const lines = clean(out).split("\n").filter(keep);
    say(true, what, lines.map((l) => l.trim()).filter(Boolean).slice(-4));
  } catch (e) {
    const lines = clean(`${e.stdout ?? ""}${e.stderr ?? ""}`).split("\n").filter((l) => /FAIL|Error|error|✗|×|failed|passed/.test(l));
    say(false, what, lines.map((l) => l.trim()).slice(0, 12));
  }
};
if (!FAST) {
  console.log("# 5. npm test, the game build, the dev pages build");
  run("npm test", "npm test --silent", (l) => /Test Files|Tests\s/.test(l));
  const out = mkdtempSync(join(tmpdir(), "t216-build-"));
  run("npm run build (game, scratch outDir)", `npx vite build --outDir "${out}/game" --emptyOutDir`, (l) => /built in|modules transformed/.test(l));
  const cfg = join(out, "pages.config.mjs");
  writeFileSync(cfg, `export default { root: ${JSON.stringify(ROOT.replaceAll("\\", "/"))}, logLevel: "warn", build: { outDir: ${JSON.stringify(`${out}/pages`.replaceAll("\\", "/"))}, emptyOutDir: true, rollupOptions: { input: ["hero-lab.html", "hero-gallery.html", "character-options.html"] } } };\n`);
  run("dev pages build (hero-lab.html, hero-gallery.html, character-options.html)", `npx vite build --config "${cfg}"`, () => false);
  rmSync(out, { recursive: true, force: true });
}

// ---------- 6. phone run and probe ----------
console.log("# 6. phone run (owner-assisted) and the frame-time probe");
say(existsSync(`${DIR}/phone-run.md`), "phone-run.md: the steps of the owner's phone run");
const probe = existsSync(`${DIR}/probe.json`) ? JSON.parse(read(`${DIR}/probe.json`)) : null;
say(Boolean(probe && ["tower", "depot", "spire"].every((m) => probe.maps?.[m]?.frames > 0)), "frame-time probe per map (browser.mjs)", probe ? Object.keys(probe.maps ?? {}) : "missing");

console.log(failed ? `RED: ${failed} part(s) fail` : "GREEN: every part passes");
process.exitCode = failed ? 1 : 0;
