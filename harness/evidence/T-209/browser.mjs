// T-209 browser check: the real Locker in headless Chrome at 891x411 and 844x390, 2 px per css px. The script calls the
// game loop with its own 60 Hz clock and taps with real pointer events.
// node harness/evidence/T-209/browser.mjs [log name] [url]
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [name = "try-1-browser", base = "http://127.0.0.1:5188/"] = process.argv.slice(2);
const DIR = "harness/evidence/T-209";
const PORT = 9389;
const chrome = spawn(process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", [
  "--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "t209-chrome-"))}`,
  "--no-first-run", "--window-size=891,411", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "about:blank",
], { stdio: "ignore" });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Runs in the page once: stops the real clock and puts the helpers on `T`.
async function setup() {
  const progress = await import("/src/config/progress.js");
  const { LockerScene } = await import("/src/scenes/LockerScene.js");
  const { ROSTER } = await import("/src/hero/roster.js");
  const g = window.__game;
  cancelAnimationFrame(g.rafId);
  window.requestAnimationFrame = () => 0;
  let clock = (g.lastTime = performance.now());
  performance.now = () => clock;
  const earns = [["road", 40], ["variety", 3], ["daily", 3], ["firstWin"], ["secret", "depot"]];
  const fakes = Array.from({ length: 26 }, (_, i) => {
    const [kind, value] = earns[i % earns.length];
    return { id: `fake${i}`, name: `Fake${i}`, kin: "wick", ready: true, earn: { kind, value } };
  });
  const real = g.scenes.get("locker");
  g.registerScene("locker30", new LockerScene([...ROSTER.filter((c) => c.ready), ...fakes]));
  const T = (window.T = {
    g, L: window.__heroLayer, real,
    frames(n = 20) { for (let i = 0; i < n; i += 1) g.loop((clock += 1000 / 60)); },
    open(scene, over = {}) {
      const p = progress.createProgress();
      progress.saveProgress({ ...p, tutorialDone: true, ...over, equipped: { ...p.equipped, ...over.equipped } });
      g.switchScene(scene);
      T.frames();
    },
    scene: () => g.scenes.get(g.currentSceneName),
    // a real pointer event on the page, at the middle of a control
    tap(id) {
      const s = T.scene();
      const c = s.controls.find((x) => x.id === id);
      const { scale, offsetX, offsetY } = s.transform;
      const x = offsetX + (c.rect.x + c.rect.width / 2) * scale;
      const y = offsetY + (c.rect.y + c.rect.height / 2) * scale;
      const el = document.elementFromPoint(x, y);
      for (const type of ["pointerdown", "pointerup"]) el.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX: x, clientY: y, bubbles: true, cancelable: true, isPrimary: true, pointerType: "touch" }));
      T.frames();
    },
    // Every text of one frame with its box in design px: pairs that touch, and texts of a tile that leave the tile.
    words() {
      const s = T.scene();
      const list = [];
      const proto = CanvasRenderingContext2D.prototype;
      const old = proto.fillText;
      proto.fillText = function (t, x, y) {
        const m = this.measureText(t);
        if (t) list.push({ t, x0: x - m.actualBoundingBoxLeft, x1: x + m.actualBoundingBoxRight, y0: y - m.actualBoundingBoxAscent, y1: y + m.actualBoundingBoxDescent });
        old.call(this, t, x, y);
      };
      T.frames(1);
      proto.fillText = old;
      const hit = (a, b, pad = 0) => a.x0 < b.x1 + pad && b.x0 < a.x1 + pad && a.y0 < b.y1 && b.y0 < a.y1;
      const bad = [];
      const uniq = [...new Map(list.map((a) => [`${a.t}${a.x0}${a.y0}`, a])).values()];
      uniq.forEach((a, i) => uniq.slice(i + 1).forEach((b) => { if (hit(a, b, 2)) bad.push(`${a.t} / ${b.t}`); }));
      for (const { rect: r } of s.box.items) {
        for (const a of uniq) {
          const inside = a.x0 >= r.x + 4 && a.x1 <= r.x + r.width - 4 && a.y0 >= r.y + 4 && a.y1 <= r.y + r.height - 4;
          if (hit(a, { x0: r.x, x1: r.x + r.width, y0: r.y, y1: r.y + r.height }) && !inside) bad.push(`${a.t} leaves its tile`);
        }
      }
      for (const a of uniq) if (a.x0 < 28 || a.x1 > 863 || a.y1 > 397) bad.push(`${a.t} leaves the safe box`);
      return { texts: uniq.map((a) => a.t), bad };
    },
    rig() { const [a] = T.L.actors.values(); return { rigs: T.L.actors.size, look: a.heroId, cap: a.rig.state.cap, paint: a.rig.state.paint }; },
  });
}

const SAVE = `{ stars: 24, wins: 12, heroWins: { bonkle: 11, fizz: 1 }, unlocked: ["hat:beanie", "palette:mint", "hat:tophat"], seen: ["hat:beanie", "palette:mint"] }`;
const RICH = `{ stars: 300, wins: 1500, heroWins: { bonkle: 1234, lug: 120, fizz: 33, taper: 10 }, unlocked: ["hat:beanie", "hat:tophat", "hat:headband", "hat:fez", "hat:bucket", "hat:none", "palette:mint", "palette:sky", "palette:coral", "palette:lemon", "palette:lavender", "palette:bone"] }`;
const clean = (v) => v.bad.length === 0 && !v.texts.some((t) => /\?|undefined|NaN/.test(t));
const CHECKS = [
  ["hero tab", `(() => { T.open("locker", ${SAVE}); return { ...T.words(), ...T.rig() }; })()`, (v) => clean(v) && v.rigs === 1 && ["CAPS", "ON · 11 WINS", "NEW", "24 / 40", "0 WINS"].every((t) => v.texts.includes(t)), "heroes"],
  ["a locked creature shows its earn rule", `(() => { T.tap("item:taper"); return { ...T.words(), ...T.rig() }; })()`, (v) => clean(v) && v.look === "taper" && v.texts.includes("LIGHT IT UP: REACH 40 STARS"), "hero-locked"],
  ["a new player: Fizz has a rule and no count", `(() => { T.open("locker"); T.tap("item:fizz"); return { ...T.words(), ...T.rig() }; })()`, (v) => clean(v) && v.look === "fizz" && v.texts.includes("LIGHT IT UP: WIN A DUEL"), "new-player"],
  ["caps tab, a cap on", `(() => { T.open("locker", ${SAVE}); T.tap("tab:hat"); T.tap("item:tophat"); return { ...T.words(), ...T.rig() }; })()`, (v) => clean(v) && v.cap === "tophat", "caps"],
  ["colours tab, a paint on", `(() => { T.tap("tab:palette"); T.tap("item:mint"); return { ...T.words(), ...T.rig() }; })()`, (v) => clean(v) && v.paint === "mint" && v.cap === "tophat", "colours"],
  ["a locked paint shows on the creature", `(() => { T.tap("item:coral"); return { ...T.words(), ...T.rig() }; })()`, (v) => clean(v) && v.paint === "coral", "colour-locked"],
  ["all unlocked, four digit wins", `(() => { T.open("locker", ${RICH}); const a = T.words(); T.tap("tab:hat"); const b = T.words(); T.tap("tab:palette"); const c = T.words(); return { texts: [...a.texts, ...b.texts, ...c.texts], bad: [...a.bad, ...b.bad, ...c.bad] }; })()`, clean, "colours-all"],
  ["the ring is drawn on every paint", `(() => { const out = {}; const s = T.scene(); const c = document.querySelector("canvas:not(#hero-canvas)"); const k = s.transform; const px = c.width / innerWidth;
      for (const it of s.box.items) { T.tap("item:" + it.id); const x = (k.offsetX + (it.rect.x + 28) * k.scale) * px; const y = (k.offsetY + (it.rect.y + 23) * k.scale) * px; const at = (r) => [...c.getContext("2d").getImageData(Math.round(x + r * k.scale * px), Math.round(y), 1, 1).data].slice(0, 3); out[it.id] = [at(0), at(13.5), at(16)]; }
      return out; })()`, (v) => { const lum = (c) => c.map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }).reduce((a, x, i) => a + x * [0.2126, 0.7152, 0.0722][i], 0.05); return Object.keys(v).length === 7 && Object.values(v).every(([p, g, l]) => lum(p) / lum(g) >= 3 && lum(l) / lum(g) >= 3); }],
  ["30 creatures, page 1 of 3", `(() => { T.open("locker30", ${SAVE}); return { ...T.words(), ...T.rig() }; })()`, (v) => clean(v) && v.rigs === 1 && v.texts.includes("1 / 3"), "30-page-1"],
  ["30 creatures, page 2, a locked one", `(() => { T.tap("next"); T.tap("item:fake15"); return { ...T.words(), ...T.rig() }; })()`, (v) => clean(v) && v.texts.includes("2 / 3"), "30-page-2"],
  ["30 creatures, page 3, then round to page 1 and back", `(() => { T.tap("next"); const a = T.scene().page; T.tap("next"); const b = T.scene().page; T.tap("prev"); return { ...T.words(), pages: [a, b, T.scene().page], items: T.scene().box.items.length }; })()`, (v) => clean(v) && v.pages.join() === "2,0,2" && v.items === 6, "30-page-3"],
  ["DONE goes home", `(() => { T.tap("done"); return T.g.currentSceneName; })()`, (v) => v === "menu"],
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
    for (const [what, code, rule, file] of CHECKS) {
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
      if (file) {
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
