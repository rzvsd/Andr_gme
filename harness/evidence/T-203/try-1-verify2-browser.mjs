// T-203 browser check: the real game page in headless Chrome with ?fighters=<a>,<b>. The script calls the real game loop
// with a 60 Hz clock (software WebGL is too slow for real time).
// node harness/evidence/T-203/browser.mjs [fighters] [url]   ("none" = the old fighters)
// It plays one whole match from the menu to the result and back, takes crops, and reads:
// - the DDC 2.2 readout (rules.js measureRig) on the two rigs of the match, 2 ticks after a shot, and the light state that
//   the match itself had on that tick;
// - the same light order on the pixels of the match canvas;
// - renderer.info.programs.length of the menu before and after the match, and of the match at its start and its end.
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [fighters = "taper,bonkle", base = "http://127.0.0.1:5187/"] = process.argv.slice(2);
const DIR = "harness/evidence/T-203";
const name = "try-1-verify2-" + fighters.replace(",", "-");
const PORT = 9374;
const chrome = spawn(process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", [
  "--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "t203-chrome-"))}`,
  "--no-first-run", "--window-size=844,390", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "about:blank",
], { stdio: "ignore" });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Runs in the page once: stops the real clock and puts the helpers on `T`.
async function setup() {
  const progress = await import("/src/config/progress.js");
  progress.saveProgress({ ...progress.createProgress(), tutorialDone: true });
  const g = window.__game;
  cancelAnimationFrame(g.rafId);
  window.requestAnimationFrame = () => 0;
  let a = 1234; // seeded, so a run can be done again
  Math.random = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  let clock = (g.lastTime = performance.now());
  const draw = g.render;
  const T = (window.T = {
    g,
    s: g.scenes.get("versus"),
    ticks(n, show = false) {
      g.render = () => {};
      for (let i = 0; i < n; i += 1) g.loop((clock += 1000 / 60));
      g.render = draw;
      if (show) g.render(1);
    },
    until(done, max = 4000) {
      for (let i = 0; i < max; i += 1) {
        if (done()) return i;
        T.ticks(1);
      }
      throw new Error("never: " + done);
    },
    menuPrograms: () => window.__heroLayer.renderer.info.programs.length,
    // The two face to face on the ground floor of the tower, the bot without a shot.
    faceOff(hp = 3, gap = 4) {
      const { p1, p2 } = T.s.world;
      Object.assign(p1, { x: 15, y: 0, vx: 0, vy: 0, facing: 1, shots: 3, cool: 0, hp: 3, climbing: null, locker: null, onGround: true });
      Object.assign(p2, { x: 15 + gap, y: 0, vx: 0, vy: 0, facing: -1, shots: 0, refill: 99, hp, cool: 9, climbing: null, locker: null, onGround: true });
    },
    shoot: () => { T.s.latch.shoot = true; },
    pixels(f) {
      const w = T.s.world, c = document.createElement("canvas");
      const grab = () => { w.render(); c.width = w.canvas.width; c.height = w.canvas.height; const x = c.getContext("2d", { willReadFrequently: true }); x.fillStyle = "#05060a"; x.fillRect(0, 0, c.width, c.height); x.drawImage(w.canvas, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; };
      const hide = (role) => { const l = []; f.rig.root.traverse((o) => { if (o.isMesh && o.visible && (o.userData.role ?? "body") === role) l.push(o); }); const ls = l.map((o) => [o, o.layers.mask]); for (const o of l) o.layers.mask = 0; const d = grab(); for (const [o, m] of ls) o.layers.mask = m; return d; };
      const full = grab(), noFace = hide("face"), noBody = hide("body");
      const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      const ch = (a, b, i) => Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 6;
      const face = [], body = [];
      for (let i = 0; i < full.length; i += 4) { const L = 0.2126 * lin(full[i]) + 0.7152 * lin(full[i + 1]) + 0.0722 * lin(full[i + 2]); if (ch(full, noFace, i)) face.push(L); else if (ch(full, noBody, i)) body.push(L); }
      const med = (a) => a.sort((p, q) => p - q)[a.length >> 1];
      const bg = 0.2126 * lin(5) + 0.7152 * lin(6) + 0.0722 * lin(10);
      if (!face.length || !body.length) return { creature: f.def.id, facePx: face.length, bodyPx: body.length, covered: true };
      const b = med(body), fa = med(face);
      return { creature: f.def.id, facePx: face.length, bodyPx: body.length, bodyLum: +b.toFixed(3), faceLum: +fa.toFixed(3), contrastOnBg: +((b + 0.05) / (bg + 0.05)).toFixed(2), faceOverBody: +(fa / b).toFixed(2) };
    },
    moment: (f) => f.view.motion?.out.moment,
    // Medians of the linear luminance on the match canvas inside a rig's drawn mask.
    async readout(f) {
      const R = await import("/src/hero/lantern/rules.js");
      const THREE = await import((await (await fetch("/src/hero/lantern/rules.js")).text()).match(/from\s+"([^"]*three[^"]*)"/)[1]);
      const { rig } = f;
      const match = {
        light: f.view.motion.out.light, white: f.view.motion.out.white, visible: rig.root.visible,
        face: +rig.materials.face.color.r.toFixed(3), bodyLift: rig.materials.body.emissiveIntensity,
        rimPxAtMatch: +(rig.materials.hullWidth.value * T.s.world.view.px).toFixed(3),
      };
      const renderer = new THREE.WebGLRenderer({ antialias: false });
      // measureRig sets the reveal itself; the pose is the one of the match tick.
      const m = R.measureRig(renderer, rig);
      renderer.dispose();
      renderer.forceContextLoss();
      return { creature: f.def.id, contrast: +m.contrast.toFixed(2), faceOverBody: +m.faceRatio.toFixed(2), calls: m.calls, tris: m.tris, match };
    },
  });
  return T.menuPrograms();
}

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
const out = { fighters };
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
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description);
    return r.result?.result?.value;
  };
  const shot = async (file, clip) => {
    const r = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { ...clip } } : {}) });
    writeFileSync(`${DIR}/${name}-${file}.png`, Buffer.from(r.result.data, "base64"));
  };
  // A crop round the two fighters, 4 times as big (the page is drawn at 2 px per css px).
  const crop = async (file, w = 190, h = 90) => {
    const [x, y] = await evaluate("(() => { const { p1, p2 } = T.s.world; const a = T.s.world.toScreen((p1.x + p2.x) / 2, 1.1); return a; })()");
    await shot(file, { x: x - w / 2, y: y - h / 2, width: w, height: h, scale: 2 });
  };
  await send("Emulation.setDeviceMetricsOverride", { width: 844, height: 390, deviceScaleFactor: 2, mobile: false });
  await send("Runtime.enable");
  await send("Page.navigate", { url: fighters === "none" ? base : `${base}?fighters=${fighters}` });
  for (let i = 0; i < 100 && !(await evaluate("Boolean(window.__game?.currentSceneName && window.__heroLayer?.renderer)").catch(() => false)); i += 1) await wait(100);
  await wait(500);
  await evaluate(`(${setup})()`);
  const lantern = fighters !== "none";

  out.menuProgramsBefore = await evaluate("T.ticks(30, true), T.menuPrograms()");
  out.menuMemoryBefore = await evaluate("({ ...window.__heroLayer.renderer.info.memory })");
  await evaluate(`T.g.switchScene("versus", { map: "tower", botRank: 0 }); T.ticks(1, true);`);
  out.drawn = await evaluate("T.s.world.fighters.map((f) => f.def.id)");
  out.matchAtStart = await evaluate("T.s.world.info()");

  // Lit room: idle, then on a run.
  await evaluate("T.faceOff(3, 2); T.ticks(40); T.faceOff(3, 2); T.ticks(1, true)");
  await crop("lit-idle", 120, 70);
  await evaluate(`T.until(() => T.s.phase === "play")`);

  // Dark: own creature alone, then the shot (2 ticks after it) and the hit (3 ticks after it, past the white frames).
  await evaluate("T.faceOff(3, 4); T.ticks(50); T.faceOff(3, 4); T.s.world.p2.reveal = 0; T.ticks(1, true)");
  out.rivalHiddenInDark = await evaluate("!T.s.world.p2.rig.root.visible");
  await crop("dark-idle");
  await evaluate("T.shoot(); T.ticks(1); window.shotEv = T.s.world.p1.ev; T.ticks(2, true)");
  out.shotEv = await evaluate("shotEv");
  await crop("shot-plus-2");
  if (lantern) out.shooterPixelsInMatch = await evaluate("T.pixels(T.s.world.p1)");
  if (lantern) out.shooter = await evaluate("T.readout(T.s.world.p1)");
  await evaluate("T.until(() => T.s.world.p2.hp < 3); window.hitEv = T.s.world.p2.ev; T.g.render(1)");
  out.hitEv = await evaluate("hitEv");
  await crop("hit-tick");
  await evaluate("T.ticks(3, true)");
  await crop("hit-plus-3");
  await shot("hit-plus-3-screen");
  if (lantern) out.hitPixelsInMatch = await evaluate("T.pixels(T.s.world.p2)");
  if (lantern) out.hitFaceSeen = await evaluate(`(() => { for (let n = 3; n < 40; n += 1) { const r = T.pixels(T.s.world.p2); if (r.facePx > 150) return { ticksAfterHit: n, revealLeft: +T.s.world.p2.reveal.toFixed(3), ...r }; T.ticks(1, true); } return "never"; })()`);
  await crop("hit-face-seen");
  if (lantern) out.hit = await evaluate("T.readout(T.s.world.p2)");

  // A shot of the rival, seen by the player from the dark.
  await evaluate("T.ticks(60); T.faceOff(3, 2.5); T.until(() => { const { p2 } = T.s.world; if (p2.reveal > 0.2) return true; Object.assign(p2, { x: 17.5, y: 0, vx: 0, onGround: true, climbing: null, weapon: 'base', shots: 3 }); return false; }, 900); T.ticks(2, true)");
  await crop("rival-shot");
  if (lantern) out.rivalShooterPixelsInMatch = await evaluate("T.pixels(T.s.world.p2)");
  if (lantern) out.rivalShooter = await evaluate("T.readout(T.s.world.p2)");

  // Loud landing of both, lit, so the dust shows; a held pickup weapon.
  await evaluate("T.s.world.setLit(true); T.ticks(40); T.faceOff(3, 2.5); for (const f of T.s.world.fighters) Object.assign(f, { y: 0.1, vy: -12, onGround: false }); T.ticks(7, true)");
  await crop("landing");
  await evaluate("T.ticks(40); T.faceOff(3, 3); for (const f of T.s.world.fighters) f.view.setWeapon('wide'); T.ticks(1, true)");
  await crop("held-boomer");
  await evaluate("for (const f of T.s.world.fighters) f.view.setWeapon(f.weapon)");

  // Knockout and win: a strip over the knockout time.
  await evaluate("T.s.world.setLit(false); T.faceOff(1, 3); T.shoot(); window.koTicks = [T.until(() => T.s.phase === 'ko')]; T.ticks(2, true)");
  out.winFrom = lantern ? await evaluate("[T.moment(T.s.world.p1), T.s.world.p2.ko]") : null;
  for (const [i, n] of [[1, 13], [2, 20], [3, 20], [4, 25]]) {
    await evaluate(`T.ticks(${n}, true)`);
    await crop(`ko-${i}`);
  }
  await shot("ko-4-screen");
  if (lantern) out.winTicks = await evaluate(`80 + T.until(() => T.moment(T.s.world.p1) !== "win")`);
  out.loserStillDown = await evaluate("T.s.world.p2.ko");
  await evaluate("T.until(() => T.s.phase === 'replay'); T.ticks(60, true)");
  await shot("replay-screen");
  await evaluate("T.until(() => T.s.phase === 'intro')");
  out.nextRound = lantern ? await evaluate("T.s.world.fighters.map((f) => T.moment(f))") : null;
  out.matchAfterRound1 = await evaluate("T.g.render(1), T.s.world.info()");

  // The other rounds, with drawing now and then, then the result and the menu.
  for (let round = 0; round < 2; round += 1) {
    await evaluate("T.until(() => T.s.phase === 'play'); T.ticks(1, true); T.faceOff(1, 3); T.shoot(); T.until(() => T.s.phase === 'ko'); T.ticks(20, true)");
    if (round === 1) out.matchAtEnd = await evaluate("T.s.world.info()");
    await evaluate("T.until(() => T.s.phase !== 'ko' && T.s.phase !== 'replay' || T.g.currentSceneName !== 'versus')");
  }
  out.sceneAfter = await evaluate("T.g.currentSceneName");
  await evaluate(`T.ticks(30, true); T.g.switchScene("menu", {}); T.ticks(30, true)`);
  out.menuProgramsAfter = await evaluate("T.menuPrograms()");
  out.menuMemoryAfter = await evaluate("({ ...window.__heroLayer.renderer.info.memory })");
  await shot("menu-after");
  out.pageErrors = errors;
  const text = JSON.stringify(out, null, 1);
  console.log(text);
  writeFileSync(`${DIR}/${name}-browser.log`, `${text}\n`);
  ws.close();
} finally {
  chrome.kill();
}
process.exit();
