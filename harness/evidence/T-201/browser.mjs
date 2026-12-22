// T-201 browser check: the real game page in headless Chrome. The script calls the real game loop with a 120 Hz clock
// (software WebGL is too slow for real time). Pointer and key events go down and up in one task, so no tick falls
// between them. node harness/evidence/T-201/browser.mjs [url]
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const url = process.argv[2] ?? "http://127.0.0.1:5187/";
const PORT = 9372;
const chrome = spawn(process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", [
  "--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "t201-chrome-"))}`,
  "--no-first-run", "--window-size=844,390", "--use-angle=swiftshader", "about:blank",
], { stdio: "ignore" });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Runs in the page.
async function check() {
  // `sleep(ms)` runs the loop for ms of game time, drawing nothing.
  let clock = 0;
  const sleep = async (ms) => {
    for (let t = 0; t < ms; t += 1000 / 120) g.loop((clock += 1000 / 120));
  };
  const progress = await import("/src/config/progress.js");
  progress.saveProgress({ ...progress.createProgress(), tutorialDone: true });
  const g = window.__game;
  cancelAnimationFrame(g.rafId);
  window.requestAnimationFrame = () => 0;
  const render = g.render;
  g.render = () => {};
  clock = g.lastTime = performance.now();
  g.switchScene("versus", { map: "tower", botRank: 0 });
  const s = g.scenes.get("versus");
  const { p1, p2 } = s.world;
  const n = { jump: 0, shot: 0 };
  const onWorldEvent = s.onWorldEvent;
  s.onWorldEvent = function (kind, data) {
    if (data.team === 0 && kind in n) n[kind] += 1;
    return onWorldEvent.call(this, kind, data);
  };
  let ticks = 0;
  const update = s.update;
  s.update = function (...a) { ticks += 1; return update.apply(this, a); };
  const until = async (done) => { for (let i = 0; i < 4000 && !done(); i += 1) await sleep(8); if (!done()) throw new Error("never: " + done); };
  const k = Math.min(innerWidth / 891, innerHeight / 411); // the design box, centred
  const at = (x, y) => ({ clientX: (innerWidth - 891 * k) / 2 + x * k, clientY: (innerHeight - 411 * k) / 2 + y * k, pointerId: 5, bubbles: true, cancelable: true });
  const tap = (x, y) => { for (const t of ["pointerdown", "pointerup"]) g.canvas.dispatchEvent(new PointerEvent(t, at(x, y))); };
  const key = (code) => { for (const t of ["keydown", "keyup"]) window.dispatchEvent(new KeyboardEvent(t, { code, bubbles: true, cancelable: true })); };
  const JUMP = () => tap(730, 356), SHOOT = () => tap(806, 322);
  const away = () => { Object.assign(p2, { x: -25, y: 0, vx: 0 }); p1.hp = 3; };
  const out = (window.__out = {});

  await until(() => s.phase === "play");
  out.taps = [];
  for (const press of [JUMP, () => key("Space")]) {
    for (let i = 0; i < 5; i += 1) {
      away();
      await until(() => p1.onGround);
      await sleep(7 * i);
      const before = n.jump;
      press();
      await sleep(250);
      out.taps.push(n.jump - before);
    }
  }
  out.shots = [];
  for (const press of [SHOOT, () => key("KeyF")]) {
    for (let i = 0; i < 3; i += 1) {
      away();
      p1.shots = 3;
      const before = n.shot;
      press();
      await sleep(400);
      out.shots.push(n.shot - before);
    }
  }
  // Jump buffer: a tap while it falls, just above the floor.
  await until(() => p1.onGround);
  away();
  const y0 = p1.y;
  JUMP();
  await sleep(100);
  const before = n.jump;
  await until(() => p1.vy < 0 && p1.y - y0 < 1);
  const air = !p1.onGround;
  JUMP();
  await sleep(250);
  out.buffered = { pressedInAir: air, jumps: n.jump - before, y: +p1.y.toFixed(2) };

  // The player wins the round, then taps during the whole replay.
  await until(() => p1.onGround);
  Object.assign(p1, { x: 15, y: 0, facing: 1, shots: 3, hp: 3, climbing: null });
  Object.assign(p2, { x: 17, y: 0, vx: 0, vy: 0, hp: 1, climbing: null, locker: null, onGround: true });
  SHOOT();
  await until(() => s.phase === "replay");
  const inReplay = { ...n };
  while (s.phase === "replay") { JUMP(); SHOOT(); key("Space"); await sleep(20); }
  await until(() => s.phase === "play");
  await sleep(600);
  out.afterReplay = { winner: s.stats.rounds, jumps: n.jump - inReplay.jump, shots: n.shot - inReplay.shot, round: s.round + 1 };
  JUMP();
  await sleep(200);
  out.ticks = ticks;
  render.call(g, 0);
  return out;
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
try {
  const ws = new WebSocket(await page());
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let id = 0;
  const pending = new Map();
  const errors = [];
  ws.addEventListener("message", (m) => {
    const msg = JSON.parse(m.data);
    if (msg.method === "Runtime.exceptionThrown") errors.push(msg.params.exceptionDetails?.exception?.description);
    pending.get(msg.id)?.(msg);
    pending.delete(msg.id);
  });
  const send = (method, params = {}) => new Promise((r) => { id += 1; pending.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description);
    return r.result?.result?.value;
  };
  await send("Emulation.setDeviceMetricsOverride", { width: 844, height: 390, deviceScaleFactor: 1, mobile: false });
  await send("Runtime.enable");
  await send("Page.navigate", { url });
  for (let i = 0; i < 100 && !(await evaluate("Boolean(window.__game?.currentSceneName)").catch(() => false)); i += 1) await wait(100);
  const out = await Promise.race([evaluate(`(${check})()`), wait(60000).then(async () => ({ timeout: true, so: await evaluate("JSON.stringify([window.__out, __game.currentSceneName, __game.scenes.get(\"versus\").phase, __game.scenes.get(\"versus\").elapsed, __game.scenes.get(\"versus\").world?.p1.y])") }))]);
  const shot = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync("harness/evidence/T-201/browser.png", Buffer.from(shot.result.data, "base64"));
  const text = `${JSON.stringify(out, null, 1)}\npage errors: ${errors.length} ${errors.join("\n")}\n`;
  console.log(text);
  writeFileSync("harness/evidence/T-201/browser.log", text);
  ws.close();
} finally {
  chrome.kill();
}
process.exit(); // the 60 s guard above would hold Node open
