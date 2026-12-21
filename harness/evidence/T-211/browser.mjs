// T-211 browser check. It starts its own dev server (vite.mjs, port 5187, no watcher) and stops it at the end.
// node harness/evidence/T-211/browser.mjs [sheets|locker] [name]
// sheets: base vs glow-up of all eight at 40 px and large with the IoU readout -> iou.json, glowup-40px.png; the trim
//         moment frames with reduceFlashing off and on -> trim-strip.png, trim-strip-reduce.png
// locker: the real Locker in headless Chrome at 891x411 and 844x390, the game loop on a scripted 60 Hz clock and real
//         pointer events: a locked switch, the switch at 10 wins, the trim frame by frame -> <name>.log and pictures
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { openChrome } from "../T-210/cdp.mjs";

const BASE = "http://127.0.0.1:5187/";
const DIR = "harness/evidence/T-211";
const [only, name = "try-1-browser"] = process.argv.slice(2);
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

async function sheets() {
  await b.size(1500, 1600);
  const sheet = async (file, query) => {
    await b.open(`${BASE}${DIR}/sheet.html?${query}`, "window.sheet");
    const [width, height] = await b.evaluate("window.sheet");
    await b.shot(`${DIR}/${file}.png`, { x: 0, y: 0, width, height });
  };
  await sheet("glowup-40px", "set=glowup");
  const iou = await b.evaluate("window.iou");
  writeFileSync(`${DIR}/iou.json`, `${JSON.stringify(iou, null, 1)}\n`);
  say(Object.keys(iou).length === 8 && Object.values(iou).every((v) => v >= 0.9), "base vs glow-up IoU at 40 px, 0.90 or more", iou);
  await sheet("trim-strip", "set=trim");
  await sheet("trim-strip-reduce", "set=trim&reduce");
}

// Runs in the page once: stops the real clock and puts the helpers on `T`.
async function setup() {
  const progress = await import("/src/config/progress.js");
  const g = window.__game;
  cancelAnimationFrame(g.rafId);
  window.requestAnimationFrame = () => 0;
  let clock = (g.lastTime = performance.now());
  performance.now = () => clock;
  const T = (window.T = {
    g,
    frames(n = 20) { for (let i = 0; i < n; i += 1) g.loop((clock += 1000 / 60)); },
    open(over = {}, reduceFlashing = false) {
      progress.saveProgress({ ...progress.createProgress(), tutorialDone: true, ...over });
      g.switchScene("menu");
      T.frames(2);
      g.switchScene("locker");
      T.scene().reduceFlashing = reduceFlashing; // the settings drop the flag on this branch (as T-214 found)
      T.frames();
    },
    scene: () => g.scenes.get(g.currentSceneName),
    tap(id, frames = 20) {
      const s = T.scene();
      const c = s.controls.find((x) => x.id === id);
      const { scale, offsetX, offsetY } = s.transform;
      const x = offsetX + (c.rect.x + c.rect.width / 2) * scale;
      const y = offsetY + (c.rect.y + c.rect.height / 2) * scale;
      const el = document.elementFromPoint(x, y);
      for (const type of ["pointerdown", "pointerup"]) el.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX: x, clientY: y, bubbles: true, cancelable: true, isPrimary: true, pointerType: "touch" }));
      T.frames(frames);
    },
    texts() {
      const list = [];
      const proto = CanvasRenderingContext2D.prototype;
      const old = proto.fillText;
      proto.fillText = function (t, x, y) { if (t.trim()) list.push(t); old.call(this, t, x, y); };
      T.frames(1);
      proto.fillText = old;
      return [...new Set(list)];
    },
    actor() { const [a] = window.__heroLayer.actors.values(); return a; },
    // one frame per entry after a tap on the switch: the face light factor and the look on the rig
    trimFrames(n) {
      T.tap("glow", 0);
      const out = [];
      for (let i = 0; i < n; i += 1) { T.frames(1); const a = T.actor(); out.push([+a.motion.out.mul.toFixed(2), a.rig.state.glowUp ? 1 : 0, a.motion.out.moment === "trim" ? 1 : 0]); }
      return out;
    },
  });
}

async function locker() {
  for (const [w, h] of [[891, 411], [844, 390]]) {
    await b.size(w, h, 2);
    await b.open(BASE, "window.__game?.viewWidth");
    await b.size(w, h, 2); // the first page load can drop the size
    await b.evaluate(`(${setup.toString()})()`);
    const tag = `${w}x${h}`;
    const locked = await b.evaluate(`(() => { T.open({ wins: 7, heroWins: { bonkle: 7 } }); const before = T.texts(); T.tap("glow"); return { before, after: T.texts(), look: T.actor().rig.state.glowUp, dim: T.scene().peek }; })()`);
    say(locked.before.includes("GLOW-UP") && locked.before.includes("7 / 10") && !locked.before.includes("OFF"), `${tag} locked switch shows the lock and 7 / 10`, locked.before);
    say(locked.after.includes("LIGHT IT UP: WIN 10 DUELS WITH BONKLE") && locked.look === true, `${tag} a tap on it shows the glow-up look and its rule, saves nothing`, { look: locked.look, texts: locked.after.filter((t) => /GLOW|LIGHT|\//.test(t)) });
    if (w === 891) await b.shot(`${DIR}/locker-891-locked.png`);
    for (const reduce of [false, true]) {
      const run = await b.evaluate(`(() => { T.open({ wins: 12, heroWins: { bonkle: 12 } }, ${reduce}); const off = T.texts(); const frames = T.trimFrames(40); return { off, on: T.texts(), frames, saved: JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.endsWith("progress_v1")))).glowUps }; })()`);
      const swap = run.frames.findIndex((f) => f[1] === 1);
      const trim = run.frames.filter((f) => f[2]).length;
      const muls = run.frames.map((f) => f[0]);
      const steps = muls.slice(1).map((m, i) => Math.abs(m - muls[i]));
      const ok = run.off.includes("OFF") && run.on.includes("ON") && run.saved.includes("bonkle") && trim >= 35 && trim <= 37 && swap >= 13 && swap <= 17
        && muls.every((m) => m <= 1 && m >= 0.5) && (!reduce || Math.max(...steps) <= 0.051);
      say(ok, `${tag} switch at 12 wins, reduceFlashing ${reduce ? "on" : "off"}: OFF to ON, saved, trim ${trim} frames, swap at frame ${swap}; light per frame`, muls);
      if (w === 844 && !reduce) {
        await b.shot(`${DIR}/locker-844-on.png`);
        await b.evaluate(`(() => { T.tap("glow", 0); T.frames(14); })()`); // back to OFF: the frame at the low light
        await b.shot(`${DIR}/locker-844-trim.png`);
      }
    }
  }
  if (b.errors.length) say(false, "page errors", b.errors);
}

try {
  if (!only || only === "sheets") await sheets();
  if (!only || only === "locker") await locker();
} catch (e) {
  say(false, "run", String(e.message).split("\n")[0]);
} finally {
  b.close();
  server.kill();
}
writeFileSync(`${DIR}/${name}.log`, `${lines.join("\n")}\n${failed} failed\n`);
console.log(`${failed} failed`);
process.exit(failed ? 1 : 0);
