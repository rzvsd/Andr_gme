// T-213 browser check: real cards in headless Chrome, 2 px per css px. A small scene made here draws src/ui/lanternCard.js
// on the game canvas and the live creature on the hero layer, with the game loop on a scripted 60 Hz clock.
// npx vite --config harness/evidence/T-213/vite.mjs   then   node harness/evidence/T-213/browser.mjs [name] [out dir] [url]
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [name = "try-1-browser", DIR = "harness/evidence/T-213", base = "http://127.0.0.1:5188/"] = process.argv.slice(2);
const PORT = 9413;
const chrome = spawn(process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", [
  "--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "t213-chrome-"))}`,
  "--no-first-run", "--window-size=891,411", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "about:blank",
], { stdio: "ignore" });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Runs in the page once: stops the real clock, adds the card scene and puts the helpers on `T`.
async function setup() {
  const { createProgress } = await import("/src/config/progress.js");
  const { CARDS, cardDef, cardsEarned } = await import("/src/hero/lantern/cards.js");
  const { ScreenBase } = await import("/src/ui/uiKit.js");
  const C = await import("/src/ui/lanternCard.js");
  const g = window.__game;
  cancelAnimationFrame(g.rafId);
  window.requestAnimationFrame = () => 0;
  const real = performance.now.bind(performance);
  let clock = (g.lastTime = real());
  performance.now = () => clock;

  class CardScene extends ScreenBase {
    onEnter(game) { this.enterBase(game); this.items = []; }
    onExit() { this.exitBase(); C.cardStills.clear(); }
    update() {}
    render(ctx, _a, game) {
      this.beginBox(ctx);
      const px = this.transform.scale * game.dpr;
      for (const { id, x, y, w, state, live, ...o } of this.items) C.drawCard(ctx, cardDef(id), state, C.cardRect(x, y, w), { px, live, nowMs: clock, ...o });
      const rigs = this.items.filter((i) => i.live).map((i) => C.cardRig(ctx, cardDef(i.id), i.state, C.cardRect(i.x, i.y, i.w)));
      this.endBox(ctx);
      this.renderHeroes(game, rigs[0]?.rig ?? 100, rigs.map((r) => ({ slot: "card", ...r, win: true })));
    }
  }
  g.registerScene("cards", new CardScene());
  g.switchScene("cards");

  const save = (over) => {
    const s = { ...createProgress(), ...over };
    s.cards = over.cards ?? cardsEarned(s);
    s.cardDates = Object.fromEntries(s.cards.filter((id) => id !== "creature.lug").map((id) => [id, "2026-12-12"]));
    return s;
  };
  const T = (window.T = {
    g, C, CARDS, L: window.__heroLayer, real,
    full: save({ stars: 300, wins: 120, flawless: 2, dailyPlays: 40, dailyWins: 9, goalsDone: 60, bestRank: 5, heroWins: { taper: 3, bonkle: 64, lug: 12, fizz: 1 }, eggs: ["tower.mug", "tower.chair", "depot.forklift", "depot.chicken", "spire.cuckoo", "spire.clock"] }),
    fresh: save({}),
    mid: save({ stars: 24, wins: 0, flawless: 0, dailyPlays: 3, goalsDone: 6, bestRank: 1, heroWins: { bonkle: 6 }, met: ["fizz", "taper"], mapMatches: { tower: 15, warehouse: 15, spire: 5 } }),
    scene: g.scenes.get("cards"),
    jump(ms) { clock += ms; T.frames(1); },
    frames(n = 3) { for (let i = 0; i < n; i += 1) g.loop((clock += 1000 / 60)); },
    show(items, n) { T.scene.items = items; T.frames(n); },
    // rows of grid cards: [[id, state, extra]...]
    grid(rows, w = 88, gap = 12) { return rows.flatMap((row, j) => row.map(([id, state, o], i) => ({ id, state, x: 46 + i * (w + gap), y: 18 + j * 128, w, ...o }))); },
    canvas: [...document.querySelectorAll("canvas")].find((c) => c.id !== "hero-canvas"),
    pixels(x, y, w, h) { const k = T.scene.transform; const p = g.dpr; return T.canvas.getContext("2d", { willReadFrequently: false }).getImageData(Math.round((k.offsetX + x * k.scale) * p), Math.round((k.offsetY + y * k.scale) * p), Math.round(w * k.scale * p), Math.round(h * k.scale * p)).data; },
    // Every text that the cards draw now, with its measured box against its own card: texts that leave it or touch.
    words() {
      const list = [];
      const proto = CanvasRenderingContext2D.prototype;
      const old = proto.fillText;
      proto.fillText = function (t, x, y) {
        const m = this.measureText(t);
        list.push({ t, px: Number(this.font.match(/([\d.]+)px/)[1]), x0: x - m.actualBoundingBoxLeft, x1: x + m.actualBoundingBoxRight, y0: y - m.actualBoundingBoxAscent, y1: y + m.actualBoundingBoxDescent });
        old.call(this, t, x, y);
      };
      T.frames(1);
      proto.fillText = old;
      const bad = [];
      const hit = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
      for (const a of list) {
        const i = T.scene.items.find((c) => (a.x0 + a.x1) / 2 > c.x && (a.x0 + a.x1) / 2 < c.x + c.w && a.y0 > c.y && a.y0 < c.y + (c.w * 4) / 3);
        if (!i || a.x0 < i.x + 4.5 || a.x1 > i.x + i.w - 4.5 || a.y1 > i.y + (i.w * 4) / 3 - 5) bad.push(`${a.t} leaves its card`);
        if (a.px < 11) bad.push(`${a.t} is ${a.px} px`);
      }
      list.forEach((a, i) => list.slice(i + 1).forEach((b) => { if (hit(a, b)) bad.push(`${a.t} / ${b.t}`); }));
      return { n: list.length, bad, odd: list.filter((a) => /\?|undefined|NaN/.test(a.t)).map((a) => a.t) };
    },
  });
}

const ALL = `T.CARDS.filter((c) => c.ready)`;
const noBad = (v) => v.bad.length === 0 && v.odd.length === 0 && v.n > 0;
// [what, code, rule, picture]
const CHECKS = [
  ["grid: creature cards PLAIN, GOLD, GLOW, unlit, met, counted; moments lit", `T.show(T.grid([
      [["creature.taper", T.full], ["creature.lug", T.full], ["creature.bonkle", T.full], ["creature.fizz", T.full], ["creature.fizz", T.fresh], ["creature.fizz", T.mid], ["creature.taper", T.fresh], ["creature.taper", T.mid]],
      [["moment.firstWin", T.full], ["moment.wins10", T.full], ["moment.wins100", T.full], ["moment.rank4", T.full], ["moment.glowup.taper", T.full], ["road.firstSteps", T.full], ["road.freshPaint", T.full], ["daily.duels30", T.full]],
      [["moment.firstWin", T.fresh], ["moment.wins10", T.fresh], ["daily.goals10", T.mid], ["moment.glowup.bonkle", T.mid], ["road.depot", T.fresh], ["road.spire", T.mid], ["secret.tower.mug", T.mid], ["secret.depot.all", T.mid]]])), T.words()`, noBad, "grid"],
  ["grid: road and secret cards with their props", `T.show(T.grid([
      [["road.depot", T.full], ["road.spire", T.full], ["road.capStand", T.full], ["secret.tower.mug", T.full], ["secret.tower.chair", T.full], ["secret.depot.forklift", T.full], ["secret.depot.chicken", T.full], ["secret.spire.cuckoo", T.full]],
      [["secret.spire.clock", T.full], ["secret.spire.all", T.full], ["road.depot", T.fresh], ["road.spire", T.fresh], ["secret.tower.chair", T.fresh], ["secret.depot.forklift", T.fresh], ["secret.depot.chicken", T.fresh], ["secret.spire.clock", T.fresh]]])), T.words()`, noBad, "props", true],
  ["nothing in the grid moves", `(() => { const a = T.pixels(40, 10, 811, 270); T.jump(700); T.jump(1300); const b = T.pixels(40, 10, 811, 270); let d = 0; for (let i = 0; i < a.length; i += 1) d = Math.max(d, Math.abs(a[i] - b[i])); return d; })()`, (v) => v === 0],
  ["opened GLOW card: front, and the detail side with the live win", `T.show([{ id: "creature.bonkle", state: T.full, x: 120, y: 28, w: 264, open: true }, { id: "creature.bonkle", state: T.full, x: 500, y: 28, w: 264, open: true, turn: 1, live: true }], 43), { ...T.words(), rigs: T.L.actors.size }`, (v) => noBad(v) && v.rigs === 1, "open-glow"],
  ["GLOW light: most change of one colour step at a point over one turn, by setting", `(() => {
      const run = (reduceFlashing) => { T.show([{ id: "creature.bonkle", state: T.full, x: 300, y: 28, w: 264, open: true, reduceFlashing }], 1); const lo = []; const hi = [];
        for (let k = 0; k < 4; k += 1) { T.frames(1); T.pixels(293, 180, 6, 190); } // Chrome moves a canvas that is read often to the CPU once, which changes its edges a little
        for (let k = 0; k < 16; k += 1) { T.jump(250); const p = T.pixels(293, 180, 6, 190); for (let i = 0; i < p.length; i += 1) { lo[i] = Math.min(lo[i] ?? 255, p[i]); hi[i] = Math.max(hi[i] ?? 0, p[i]); } }
        return Math.max(...hi.map((h, i) => h - lo[i])); };
      return { off: run(false), on: run(true) }; })()`, (v) => v.on === 0 && v.off > 5 && v.off <= 0.15 * 232 + 2, null, true],
  ["opened GLOW card with reduceFlashing, beside an opened GOLD one", `T.show([{ id: "creature.bonkle", state: T.full, x: 120, y: 28, w: 264, open: true, reduceFlashing: true }, { id: "creature.lug", state: T.full, x: 500, y: 28, w: 264, open: true, turn: 1, live: true, reduceFlashing: true }], 43), T.words()`, noBad, "open-reduce"],
  ["opened unlit cards: met and counted, a secret with both hints", `T.show([{ id: "creature.taper", state: T.mid, x: 46, y: 28, w: 264, turn: 1, open: true }, { id: "secret.depot.forklift", state: T.mid, x: 322, y: 28, w: 264, turn: 1, open: true }, { id: "moment.wins50", state: T.full, x: 612, y: 48, w: 225, turn: 1, open: true }]), T.words()`, noBad, "open-unlit"],
  ["the turn at 100, 200 and 300 ms, and the picture-only faces", `T.show([...[0.33, 0.67, 1].map((turn, i) => ({ id: "creature.lug", state: T.full, x: 60 + i * 240, y: 16, w: 225, turn, open: true })), { id: "moment.firstWin", state: T.full, x: 300, y: 328, w: 48 }, { id: "road.spire", state: T.full, x: 356, y: 328, w: 48 }, { id: "creature.fizz", state: T.full, x: 412, y: 328, w: 48 }]), T.scene.items.length`, (v) => v === 6, "turn", true],
  ["every card, both sides, 225 px and 88 px: texts stay in the card", `(() => { T.C.cardStills.get = () => null; const bad = []; let n = 0; for (const c of ${ALL}) for (const s of [T.fresh, T.mid, T.full]) { for (const item of [{ w: 88 }, { w: 225, open: true }, { w: 225, open: true, turn: 1 }, { w: 264, open: true, turn: 1 }]) { T.scene.items = [{ id: c.id, state: s, x: 300, y: 20, ...item }]; const v = T.words(); n += v.n; bad.push(...v.bad.map((b) => c.id + ": " + b), ...v.odd); } } delete T.C.cardStills.get; return { n, bad: [...new Set(bad)], odd: [] }; })()`, noBad],
  ["cache after opening 40 cards, front and detail side at 264 px", `(() => { T.C.cardStills.clear(); let max = 0; let top = 0; const list = ${ALL}; let opened = 0;
      for (let i = 0; opened < 40; i += 1) { const s = i < list.length ? T.full : T.fresh; const c = list[i % list.length]; opened += 1; for (const turn of [0, 1]) { T.show([{ id: c.id, state: s, x: 300, y: 20, w: 264, open: true, turn }], 1); max = Math.max(max, T.C.cardStills.bytes); top = Math.max(top, T.C.cardStills.map.size); } }
      const sum = [...T.C.cardStills.map.values()].reduce((a, b) => a + b.width * b.height * 4, 0);
      return { opened, stills: T.C.cardStills.map.size, mostStills: top, MB: +(sum / 1048576).toFixed(2), mostMB: +(max / 1048576).toFixed(2), counted: sum === T.C.cardStills.bytes }; })()`, (v) => v.opened === 40 && v.mostMB <= 24 && v.mostStills <= 24 && v.counted, null, true],
  ["the same 40 cards at 88 px", `(() => { T.C.cardStills.clear(); for (const c of ${ALL}.slice(0, 40)) T.show([{ id: c.id, state: T.full, x: 300, y: 20, w: 88 }], 1); return { stills: T.C.cardStills.map.size, MB: +(T.C.cardStills.bytes / 1048576).toFixed(2) }; })()`, (v) => v.MB <= 24 && v.stills <= 24, null, true],
  ["time of one still at 88 px (software WebGL), ms", `(() => { const t = []; for (const c of ${ALL}.slice(0, 9)) { T.C.cardStills.clear(); const a = T.real(); T.show([{ id: c.id, state: T.full, x: 300, y: 20, w: 88 }], 1); t.push(T.real() - a); } t.sort((a, b) => a - b); return { median: +t[4].toFixed(1), most: +t[8].toFixed(1) }; })()`, (v) => v.median > 0, null, true],
  ["a prop still leaves nothing on the live layer, in the scene or in GPU memory", `(() => { T.C.cardStills.clear(); T.show([], 2); const m0 = { ...T.L.renderer.info.memory }; const kids = T.L.scene.children.length;
      for (const c of ${ALL}.slice(0, 14)) { T.C.cardStills.clear(); T.show([{ id: c.id, state: T.full, x: 300, y: 20, w: 88 }], 1); }
      T.C.cardStills.clear(); T.scene.items = [];
      const c2 = new OffscreenCanvas(T.L.canvas.width, T.L.canvas.height).getContext("2d"); let lit = 0;
      const item = { id: "road.depot", state: T.full };
      const r = T.C.cardRect(300, 20, 88); const dummy = new OffscreenCanvas(10, 10).getContext("2d"); dummy.letterSpacing = "0px";
      T.C.drawCard(dummy, T.CARDS.find((c) => c.id === item.id), item.state, r, { px: 2 });
      c2.drawImage(T.L.canvas, 0, 0); const d = c2.getImageData(0, 0, T.L.canvas.width, T.L.canvas.height).data; for (let i = 3; i < d.length; i += 4) lit += d[i] ? 1 : 0;
      T.show([], 3); return { before: m0, after: { ...T.L.renderer.info.memory }, kids, kidsAfter: T.L.scene.children.length, strayPixels: lit }; })()`, (v) => v.strayPixels === 0 && v.kids === v.kidsAfter && v.after.geometries <= v.before.geometries + 3, null, true],
  ["leaving the scene empties the cache", `T.show([{ id: "creature.lug", state: T.full, x: 300, y: 20, w: 88 }]), T.g.switchScene("menu"), T.frames(), [T.C.cardStills.map.size, T.C.cardStills.bytes]`, (v) => v.join() === "0,0"],
];

const page = async () => {
  for (let i = 0; i < 150; i += 1) {
    try {
      const t = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((p) => p.type === "page");
      if (t) return t.webSocketDebuggerUrl;
    } catch {}
    await wait(200);
  }
  throw new Error("no Chrome page");
};
const lines = [];
const say = (text) => { console.log(text); lines.push(text); };
let failed = 0;
try {
  const ws = new WebSocket(await page());
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let id = 0;
  const pending = new Map();
  const errors = [];
  ws.addEventListener("message", (m) => {
    const msg = JSON.parse(m.data);
    if (msg.method === "Runtime.exceptionThrown") errors.push(msg.params.exceptionDetails?.exception?.description);
    if (msg.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(msg.params.type)) errors.push(msg.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 300));
    pending.get(msg.id)?.(msg);
    pending.delete(msg.id);
  });
  const send = (method, params = {}) => new Promise((r) => { id += 1; pending.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description?.split("\n")[0]);
    return r.result?.result?.value;
  };
  await send("Runtime.enable");
  for (const [width, height] of [[891, 411], [844, 390]]) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 2, mobile: false });
    await send("Page.navigate", { url: base });
    await wait(500);
    const ready = () => evaluate("Boolean(window.__game?.running && window.__heroLayer?.renderer)").catch(() => false);
    for (let i = 0; !(await ready()); i += 1) {
      if (i > 400) throw new Error("the game did not start in 40 s");
      await wait(100);
    }
    await wait(500);
    await evaluate(`(${setup})()`);
    for (const [what, code, rule, file, once] of CHECKS) {
      if (once && width !== 891) continue; // does not depend on the view size
      let value;
      let ok = false;
      try {
        value = await evaluate(code);
        ok = Boolean(rule(value));
      } catch (error) {
        value = error.message;
      }
      if (!ok) failed += 1;
      say(`${ok ? "PASS" : "FAIL"}  ${width}x${height} ${what}: ${JSON.stringify(value)}`);
      if (file && (width === 891 || file === "grid")) {
        const r = await send("Page.captureScreenshot", { format: "png" });
        writeFileSync(`${DIR}/${name}-${width}-${file}.png`, Buffer.from(r.result.data, "base64"));
      }
    }
  }
  const bad = errors.filter(Boolean).map((e) => e.replace(/https?:\/\/\S+/g, "<url>"));
  if (bad.length) failed += 1;
  say(`${bad.length ? "FAIL" : "PASS"}  page errors and warnings: ${bad.length} ${JSON.stringify([...new Set(bad)].slice(0, 5))}`);
  say(`${failed} failed`);
  writeFileSync(`${DIR}/${name}.log`, `${lines.join("\n")}\n`);
  ws.close();
} finally {
  chrome.kill();
}
process.exit(failed ? 1 : 0);
