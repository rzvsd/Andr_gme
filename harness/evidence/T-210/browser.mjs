// T-210 browser check. It starts its own dev server (vite.mjs, port 5187, no watcher) and stops it at the end.
// node harness/evidence/T-210/browser.mjs [numbers|sheets|match]
// numbers: the dev page with all eight (readout, IoU matrix) and the loudness of every voice -> measures.json, dev-page.png
// sheets:  the eight moments of the four new creatures, large (60 px per unit) and at match size (21), lit and dark,
//          with and without reduce flashing; the win, knockout and quirk strips; the eight side by side
// match:   the real match scene in the dark: tell marks and the landing voice of two pairs of new creatures
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { openChrome } from "./cdp.mjs";

const BASE = "http://127.0.0.1:5187/";
const DIR = "harness/evidence/T-210";
const NEW = "only=tuft,dottle,poff,glint";
const only = process.argv[2];
const server = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "--config", `${DIR}/vite.mjs`], { stdio: "ignore" });
for (let i = 0; i < 100 && !(await fetch(BASE).then(() => true, () => false)); i += 1) await new Promise((r) => setTimeout(r, 200));
const b = await openChrome();

async function numbers() {
  await b.size(1200, 480);
  await b.open(`${BASE}character-options.html`, "window.__options");
  await b.evaluate(`window.requestAnimationFrame = () => 0; __options.setToggle("numbers"); __options.setToggle("lights"); __options.setToggle("size"); __options.step(5)`);
  const out = await b.evaluate(`(() => {
    const o = __options, defs = o.DIRECTIONS[0].fighters, round = (v) => typeof v === "number" ? +v.toFixed(3) : v;
    const rows = {}, matrix = { idle: {}, run: {} };
    for (const d of defs) {
      const { iou, iouRun, ...row } = o.metrics[d.id];
      rows[d.id] = Object.fromEntries(Object.entries(row).map(([k, v]) => [k, round(v)]));
      const others = defs.filter((e) => e !== d).map((e) => e.id);
      matrix.idle[d.id] = Object.fromEntries(others.map((id, i) => [id, round(iou[i])]));
      matrix.run[d.id] = Object.fromEntries(others.map((id, i) => [id, round(iouRun[i])]));
    }
    return { redReadouts: document.querySelectorAll(".readout .bad").length, rows, matrix };
  })()`);
  await b.shot(`${DIR}/dev-page.png`);
  out.sounds = await b.evaluate(readFileSync(`${DIR}/sounds-in-browser.js`, "utf8"));
  writeFileSync(`${DIR}/measures.json`, `${JSON.stringify(out, null, 1)}\n`);
  console.log(JSON.stringify({ red: out.redReadouts, matrix: out.matrix, sounds: out.sounds }));
}

async function sheets() {
  await b.size(2400, 1600);
  const sheet = async (file, query) => {
    await b.open(`${BASE}${DIR}/sheet.html?${query}`, "window.sheet");
    const [width, height] = await b.evaluate("window.sheet");
    await b.shot(`${DIR}/${file}.png`, { x: 0, y: 0, width, height });
  };
  await sheet("moments-large-lit", `u=60&${NEW}`);
  await sheet("moments-large-dark", `u=60&dark&${NEW}`);
  await sheet("moments-40px-lit", `u=21&${NEW}`);
  await sheet("moments-40px-dark-reduce", `u=21&dark&reduce&${NEW}`);
  for (const set of ["win", "ko", "quirk"]) await sheet(`strip-${set}`, `u=60&set=${set}&${NEW}`);
  await sheet("all-eight", "u=42&set=zoom");
}

async function match() {
  await b.size(844, 390, 3);
  for (const pair of ["tuft,poff", "dottle,glint"]) {
    await b.open(`${BASE}?fighters=${pair}`, "window.__game?.viewWidth");
    await b.size(844, 390, 3); // the first page load can drop the size
    await new Promise((r) => setTimeout(r, 300));
    const out = await b.evaluate(`(async () => {
      const progress = await import("/src/config/progress.js");
      progress.saveProgress({ ...progress.createProgress(), tutorialDone: true });
      const g = __game; cancelAnimationFrame(g.rafId); window.requestAnimationFrame = () => 0;
      window.dispatchEvent(new Event("resize"));
      let clock = (g.lastTime = performance.now());
      const draw = g.render; g.render = () => {}; // no pixels while the match runs: software WebGL is slow
      const tick = (n) => { for (let i = 0; i < n; i += 1) g.loop((clock += 1000 / 60)); };
      const heard = []; g.eventBus.on("land", (d) => heard.push(d.voice));
      g.switchScene("versus", { map: "tower", botRank: 0 });
      const s = g.scenes.get("versus");
      for (let i = 0; i < 2000 && s.phase !== "play"; i += 1) tick(1);
      const { p1, p2 } = s.world;
      const still = { vx: 0, vy: 0, shots: 0, refill: 99, climbing: null, locker: null };
      Object.assign(p1, still, { x: -5, y: 5, facing: 1, onGround: false, vy: -14 }); Object.assign(p1, { y: 0.4 });
      Object.assign(p2, still, { x: 1, y: 0, onGround: true });
      s.world.setLit(false);
      tick(40);
      Object.assign(p2, still, { x: 1, y: 0 });
      const e = (who, x, kind, loud, t) => ({ x, y: 0, kind, who, loud, t, fx: x, fy: 0, heard: false });
      s.world.events.length = 0;
      s.world.events.push(e(p1, -8, "step", false, 0.1), e(p1, -7, "step", false, 0.35), e(p1, -5.2, "land", true, 0.25),
        e(p2, 0, "step", false, 0.1), e(p2, 1.2, "step", false, 0.35), e(p2, 4, "land", true, 0.25));
      s.world.render(1); g.render = draw; g.render(1);
      const [x, y] = s.world.toScreen(p1.drawX ?? p1.x, 0);
      const { px } = s.world.view;
      const k = s.world.canvas.width / s.width;
      const c = document.createElement("canvas"); c.width = s.world.canvas.width; c.height = s.world.canvas.height;
      const x2 = c.getContext("2d"); x2.drawImage(s.world.canvas, 0, 0);
      const d = x2.getImageData(Math.round((x - 0.3 * px) * k), Math.round((y - 1.5 * px) * k), Math.round(0.6 * px * k), Math.round(1.1 * px * k)).data;
      const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      const lum = []; for (let i = 0; i < d.length; i += 4) if (Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) < 60) lum.push(0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]));
      lum.sort((a, b) => a - b);
      const body = lum[lum.length >> 1], face = lum[Math.floor(lum.length * 0.995)];
      return { own: p1.def.id, landHeard: heard, face: +face.toFixed(3), body: +body.toFixed(3), ratio: +(face / body).toFixed(2), clip: { x: Math.max(0, x - 5 * px), y: Math.max(0, y - 3.2 * px), width: 16 * px, height: 4.2 * px } };
    })()`);
    const { clip, ...log } = out;
    console.log(JSON.stringify(log));
    await b.shot(`${DIR}/match-dark-${pair.replace(",", "-")}.png`, clip);
  }
}

try {
  for (const [name, part] of Object.entries({ numbers, sheets, match })) if (!only || only === name) await part();
  console.log("console errors:", JSON.stringify(b.errors));
} finally {
  b.close();
  server.kill();
}
process.exit(0);
