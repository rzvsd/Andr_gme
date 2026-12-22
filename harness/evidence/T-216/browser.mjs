// T-216 browser check. It starts its own dev server (vite.mjs, port 5187, no watcher) and stops it at the end.
// node harness/evidence/T-216/browser.mjs [name]
// Headless Chrome, the game loop on a scripted 60 Hz clock (software WebGL runs below real time):
// - the frame-time probe per map: two creatures in a match, real ms per frame, draw calls, lights (probe.json);
// - the match glow-up from the first frame (TowerScene passes it to the world);
// - the Locker (LANTERN BOOK next to BACK) and the Lantern Book (two families a row) at 891x411 and 844x390;
// - the three dev pages still load (hero-lab.html, hero-gallery.html, character-options.html), and the readouts of
//   the 8 lanes of the options page do not overlap; the other directions of that page still build.
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { openChrome } from "../T-210/cdp.mjs";

const BASE = "http://127.0.0.1:5187/";
const DIR = "harness/evidence/T-216";
const args = process.argv.slice(2);
const NO_PROBE = args.includes("--no-probe"); // keeps the last probe.json (for a quick run of the screen checks)
const [name = "try-1-browser"] = args.filter((a) => !a.startsWith("--"));
const server = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "--config", `${DIR}/vite.mjs`], { stdio: "ignore" });
for (let i = 0; i < 100 && !(await fetch(BASE).then(() => true, () => false)); i += 1) await new Promise((r) => setTimeout(r, 200));
const b = await openChrome();
const lines = [];
let failed = 0;
const say = (ok, what, value) => {
  if (!ok) failed += 1;
  const line = `${ok ? "PASS" : "FAIL"}  ${what}: ${JSON.stringify(value)}`;
  console.log(line);
  lines.push(line);
};

// Runs in the page once: stops the real clock and puts the helpers on `T`.
async function setup() {
  const P = await import("/src/config/progress.js");
  const C = await import("/src/hero/lantern/cards.js");
  const g = window.__game;
  cancelAnimationFrame(g.rafId);
  window.requestAnimationFrame = () => 0;
  const real = performance.now.bind(performance);
  let clock = (g.lastTime = real());
  performance.now = () => clock;
  const canvas = document.getElementById("game-canvas");
  const proto = CanvasRenderingContext2D.prototype;
  const T = (window.T = {
    g, P, C, real, L: window.__heroLayer,
    get scene() { return g.currentScene; },
    frame() { g.loop((clock += 1000 / 60 + 1e-6)); },
    frames(n = 1) { for (let i = 0; i < n; i += 1) T.frame(); },
    // A save that holds every card its numbers earn.
    save(over = {}) {
      localStorage.clear();
      const s = { ...P.createProgress(), tutorialDone: true, ...over };
      P.saveProgress({ ...s, cards: C.cardsEarned(s), newCards: [] });
    },
    go(state, to, payload) {
      T.save(state);
      g.switchScene(to, payload);
      g.accumulator = 0;
    },
    tap(id) {
      const r = T.scene.controls.find((c) => c.id === id).rect;
      const k = T.scene.transform;
      const at = { clientX: k.offsetX + (r.x + r.width / 2) * k.scale, clientY: k.offsetY + (r.y + r.height / 2) * k.scale, pointerId: 1, pointerType: "touch", bubbles: true, cancelable: true };
      for (const type of ["pointerdown", "pointerup"]) canvas.dispatchEvent(new PointerEvent(type, at));
    },
    // Every text of one frame: under 11 px, a bad word, or two texts that touch.
    // With a card open, only the texts drawn over the dark cover count.
    words() {
      const list = [];
      let cover = -1;
      const fill = proto.fillRect;
      proto.fillRect = function (x, y, w, h) { if (w >= 844 && h >= 390 && this.canvas === canvas && list.length) cover = list.length - 1; return fill.call(this, x, y, w, h); };
      const old = proto.fillText;
      proto.fillText = function (t, x, y) {
        const m = this.measureText(t);
        list.push({ t, px: Number(this.font.match(/([\d.]+)px/)[1]), x0: x - m.actualBoundingBoxLeft, x1: x + m.actualBoundingBoxRight, y0: y - m.actualBoundingBoxAscent, y1: y + m.actualBoundingBoxDescent });
        old.call(this, t, x, y);
      };
      T.frame();
      proto.fillText = old;
      proto.fillRect = fill;
      const shown = list.slice(cover + 1).filter((a) => a.y1 <= 411 && a.y0 >= 0 && a.t.trim());
      const hit = (a, c) => a.x0 < c.x1 && c.x0 < a.x1 && a.y0 < c.y1 && c.y0 < a.y1;
      const bad = list.filter((a) => a.px < 11 || /\?|undefined|NaN|null/.test(a.t)).map((a) => a.t);
      shown.forEach((a, i) => shown.slice(i + 1).forEach((c) => { if (hit(a, c)) bad.push(`${a.t} / ${c.t}`); }));
      return { texts: shown.map((a) => a.t), bad };
    },
    // The match of the save, past the intro. A frame drawn before any tick is the first frame the player sees.
    match(map) {
      g.switchScene("versus", { map, botRank: 2 });
      g.accumulator = 0;
      const w = T.scene.world;
      const first = w.fighters.map((f) => f.rig.state.glowUp);
      T.frames(1);
      return { first, w };
    },
    // Real ms of each frame (the whole loop: scene step, world render, HUD), with the input of a player that runs and
    // shoots, so both creatures move, fire and get hit.
    probe(n) {
      const s = T.scene;
      const keys = s.keys;
      const out = [];
      for (let i = 0; i < n; i += 1) {
        keys.clear();
        keys.add(i % 240 < 120 ? "ArrowRight" : "ArrowLeft");
        if (i % 40 === 0) s.latch.shoot = true;
        if (i % 90 === 0) s.latch.jump = true;
        const a = real();
        T.frame();
        out.push({ ms: real() - a, phase: s.phase });
      }
      keys.clear();
      return out;
    },
  });
}

const stats = (ms) => {
  const v = [...ms].sort((a, c) => a - c);
  const at = (q) => +v[Math.min(v.length - 1, Math.floor(q * v.length))].toFixed(2);
  return { frames: v.length, median: at(0.5), p95: at(0.95), max: +v.at(-1).toFixed(2), mean: +(v.reduce((a, c) => a + c, 0) / v.length).toFixed(2) };
};

const LUG = { stars: 250, wins: 12, bestRank: 1, heroWins: { lug: 11 }, glowUps: ["lug"], equipped: { hero: "lug", hat: "crown", palette: "default", map: "tower" } };
const MID = { stars: 45, wins: 4, heroWins: { bonkle: 3, fizz: 1 }, bestRank: 1, dailyPlays: 2, met: ["poff"], mapMatches: { tower: 6 } };

try {
  await b.size(891, 411, 1);
  await b.open(BASE, "window.__game?.running && window.__heroLayer?.renderer");
  await b.size(891, 411, 1); // the first page load can drop the size
  await b.evaluate(`(${setup})()`);

  // ---------- the frame-time probe per map ----------
  const probe = { note: "headless Chrome, software WebGL (SwiftShader), 891x411 at 1 device px, scripted 60 Hz clock: relative numbers only. The phone run (phone-run.md) is the real gate (A-65).", maps: {} };
  for (const map of NO_PROBE ? [] : ["tower", "depot", "spire"]) {
    const r = await b.evaluate(`(() => {
      T.save({ wins: 3, equipped: { hero: "bonkle", hat: "default", palette: "default", map: "${map}" } });
      const { w } = T.match("${map}");
      T.frames(110); // past the intro (1.6 s)
      T.probe(60); // warm-up: shaders of the shots, flashes and lamps
      const rows = T.probe(360);
      const info = w.info();
      const ms = rows.map((r) => r.ms);
      const slow = rows.map((r, i) => ({ i, ms: +r.ms.toFixed(0), phase: r.phase })).filter((r) => r.ms > 250);
      return { ms, slow, phases: [...new Set(rows.map((r) => r.phase))], info, phase: T.scene.phase, ids: w.fighters.map((f) => f.def.id) };
    })()`);
    probe.maps[map] = { ...stats(r.ms), slowFrames: r.slow, phases: r.phases, ...r.info, creatures: r.ids };
    say(r.ms.length === 360 && r.info.pointLights === 5, `probe ${map}: real ms per frame with two creatures (software WebGL)`, probe.maps[map]);
  }
  if (!NO_PROBE) writeFileSync(`${DIR}/probe.json`, `${JSON.stringify(probe, null, 1)}\n`);

  // ---------- the match glow-up from the first frame ----------
  const glow = await b.evaluate(`(() => { T.save(${JSON.stringify(LUG)}); const { first, w } = T.match("tower"); return { first, after: w.fighters.map((f) => f.rig.state.glowUp) }; })()`);
  say(glow.first.join() === "true,false" && glow.after.join() === "true,false", "match: the player's Lug wears its glow-up from the first frame (TowerScene passes it), the bot plays plain", glow);
  const plain = await b.evaluate(`(() => { T.save({ ...${JSON.stringify(LUG)}, glowUps: [] }); return T.match("tower").first; })()`);
  say(plain.join() === "false,false", "match: the switch OFF gives a plain player", plain);
  // Glint with its glow-up (faint at match size, a phone item), next to the bot, lights on.
  await b.open(`${BASE}?fighters=glint,lug`, "window.__game?.running && window.__heroLayer?.renderer");
  await b.size(891, 411, 2);
  await b.evaluate(`(${setup})()`);
  const glint = await b.evaluate(`(() => {
    T.save({ wins: 12, heroWins: { glint: 10 }, glowUps: ["glint"], equipped: { hero: "glint", hat: "default", palette: "default", map: "tower" } });
    const { first, w } = T.match("tower");
    T.frames(20);
    const x = w.p1.x + 2.5;
    Object.assign(w.p2, { x, y: w.p1.y, prevX: x, prevY: w.p1.y, vx: 0, vy: 0, facing: -1 });
    T.frames(2);
    const [sx, sy] = w.toScreen(w.p1.drawX + 1.25, w.p1.drawY + 1);
    return { first, clip: { x: sx - 110, y: sy - 80, width: 220, height: 140 } };
  })()`);
  say(glint.first.join() === "true,false", "match: Glint with its glow-up (faint at match size: judged on the phone)", glint.first);
  await b.shot(`${DIR}/match-glint-glowup-near.png`, glint.clip);
  await b.size(891, 411, 1);

  // ---------- Locker and Lantern Book ----------
  for (const [width, height] of [[891, 411], [844, 390]]) {
    await b.size(width, height, 1);
    await b.open(BASE, "window.__game?.running && window.__heroLayer?.renderer");
    await b.size(width, height, 1);
    await b.evaluate(`(${setup})()`);
    const at = `${width}x${height}`;
    const locker = await b.evaluate(`(() => { T.go({ ...${JSON.stringify(MID)}, equipped: { hero: "bonkle", hat: "none", palette: "default", map: "tower" } }, "locker"); T.frames(5); const box = T.scene.box; return { back: box.back, book: box.book, ...T.words() }; })()`);
    say(locker.book.x === locker.back.x + locker.back.width + 8 && locker.bad.length === 0 && locker.texts.includes("LANTERN BOOK"), `${at} Locker: LANTERN BOOK next to BACK, texts clean`, { book: locker.book, bad: locker.bad });
    if (width === 891) await b.shot(`${DIR}/locker-891.png`);
    const caps = await b.evaluate(`(() => { T.tap("tab:hat"); T.frames(3); return T.words().texts.filter((t) => t === "ON").length; })()`);
    say(caps === 1, `${at} Locker CAPS: an old save that wears none shows BARE as ON`, caps);
    const book = await b.evaluate(`(() => {
      T.tap("book");
      T.frames(40); // one new picture a frame: every picture of the page is made by then
      const s = T.scene;
      const rows = [...new Set(s.box.shelves.map((sh) => sh.y))].length;
      const w = T.words();
      return { tab: s.tab, rows, shelves: s.box.shelves.length, family: w.texts.filter((t) => / FAMILY$/.test(t) || t === "OIL" && false), bad: w.bad, texts: w.texts.length };
    })()`);
    say(book.tab === "creatures" && book.rows === Math.ceil(book.shelves / 2) && book.bad.length === 0, `${at} Lantern Book CREATURES: two families a row, texts 11 px or more, none touch`, book);
    await b.shot(`${DIR}/book-${width}-creatures.png`);
    if (width === 891) {
      const open = await b.evaluate(`(() => { T.tap("card:creature.lug"); T.frames(30); const w = T.words(); return { opened: T.scene.opened?.card.id, family: w.texts.includes("OIL FAMILY"), bad: w.bad }; })()`);
      say(open.opened === "creature.lug" && open.family && open.bad.length === 0, `${at} Lantern Book: the open card keeps its FAMILY line`, open);
    }
  }

  // ---------- the dev pages ----------
  await b.size(1200, 480, 1);
  for (const [page, ready] of [["hero-lab.html", "document.querySelector('canvas')"], ["hero-gallery.html", "document.querySelector('canvas')"]]) {
    const before = b.errors.length;
    await b.open(`${BASE}${page}`, ready);
    await new Promise((r) => setTimeout(r, 1500));
    say(b.errors.length === before, `${page} loads with no page error (old rig files stay for it)`, b.errors.slice(before));
  }
  await b.open(`${BASE}character-options.html`, "window.__options");
  const lanes = await b.evaluate(`(async () => {
    window.requestAnimationFrame = () => 0;
    __options.setToggle("numbers"); __options.setToggle("lights"); __options.step(5);
    await new Promise((r) => setTimeout(r, 300));
    const boxes = [...document.querySelectorAll(".readout")].map((el) => el.getBoundingClientRect()).map((r) => ({ x0: r.left, x1: r.right, y0: r.top, y1: r.bottom }));
    const touch = [];
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach((c, j) => { if (a.x0 < c.x1 && c.x0 < a.x1 && a.y0 < c.y1 && c.y0 < a.y1) touch.push([i, i + j + 1]); }));
    return { readouts: boxes.length, touch, font: getComputedStyle(document.querySelector(".readout")).fontSize };
  })()`);
  say(lanes.readouts >= 8 && lanes.touch.length === 0, "character-options.html: the readouts of the 8 lanes do not touch", lanes);
  await b.shot(`${DIR}/dev-page-8-lanes.png`);
  // The other directions build with buildOptionFighter.js (its dead fields went out in T-216): each tab still draws.
  const tabs = await b.evaluate(`(async () => {
    const out = [];
    for (let i = 1; i < __options.DIRECTIONS.length; i += 1) {
      __options.setTab(i); __options.setMoment("shoot"); __options.step(30);
      await new Promise((r) => setTimeout(r, 100));
      out.push([__options.DIRECTIONS[i].id, __options.fighters.length, document.querySelectorAll(".readout").length]);
    }
    __options.setTab(0);
    return out;
  })()`);
  say(tabs.length === 3 && tabs.every(([, f, r]) => f >= 4 && r >= 4), "character-options.html: the other three directions still build and draw (fighters, readouts)", tabs);

  const bad = b.errors.map((e) => e.replace(/https?:\/\/\S+/g, "<url>"));
  say(!bad.length, "page errors and warnings", [...new Set(bad)].slice(0, 5));
} catch (e) {
  say(false, "run", String(e.message).split("\n")[0]);
} finally {
  b.close();
  server.kill();
}
writeFileSync(`${DIR}/${name}.log`, `# T-216 browser check (headless Chrome, software WebGL, scripted 60 Hz clock)\n${lines.join("\n")}\n${failed} failed\n`);
console.log(`${failed} failed`);
process.exit(failed ? 1 : 0);
