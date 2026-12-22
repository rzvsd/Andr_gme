// T-207 browser run at 844x390: a v1 save is opened, then Home, Locker, the bot per rank, a match and its result.
// node harness/evidence/T-207/run.mjs [url] [outDir] [prefix]   (based on the T-69 script; local only)
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [url = "http://localhost:5189/", outDir = "harness/evidence/T-207", prefix = "handoff"] = process.argv.slice(2);
const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = 9389;
const profile = mkdtempSync(join(tmpdir(), "t207-chrome-"));
const chrome = spawn(CHROME, [
  "--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "--no-first-run",
  "--window-size=844,390", "--use-angle=swiftshader", "about:blank",
], { stdio: "ignore" });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function target() {
  for (let i = 0; i < 150; i += 1) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === "page");
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await wait(200);
  }
  throw new Error("no Chrome page");
}

const ws = new WebSocket(await target());
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0;
const pending = new Map();
const pageErrors = [];
ws.addEventListener("message", (m) => {
  const msg = JSON.parse(m.data);
  if (msg.method === "Runtime.exceptionThrown") pageErrors.push(msg.params.exceptionDetails?.exception?.description ?? msg.params.exceptionDetails?.text);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  }
});
const send = (method, params = {}) => new Promise((r) => {
  id += 1;
  pending.set(id, r);
  ws.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expression) => {
  const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails));
  return r.result?.result?.value;
};
const log = [];
const shot = async (name) => {
  const r = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(outDir, `${prefix}-${name}.png`), Buffer.from(r.result.data, "base64"));
};
const V1 = { version: 1, stars: 37, matches: 20, wins: 9, streak: 0, bestStreak: 3, botRank: 3, lossRun: 0, days: ["2026-12-18"], dayCount: 1,
  unlocked: ["hat:beanie", "palette:mint", "map:warehouse", "hero:ninja", "hat:headband"], seen: [], eggs: [], seenTips: ["map.tower"],
  equipped: { hero: "chonk", hat: "default", palette: "default", map: "tower" }, tutorialDone: true };
const saved = () => evaluate(`JSON.parse(localStorage.getItem("bullet-dodge-arena:progress_v1"))`);

try {
  await send("Emulation.setDeviceMetricsOverride", { width: 844, height: 390, deviceScaleFactor: 1, mobile: false });
  await send("Runtime.enable");
  const open = async () => {
    await send("Page.navigate", { url });
    await wait(500);
    for (let i = 0; i < 100 && !(await evaluate("Boolean(window.__game?.currentScene ?? window.__game?.scene ?? window.__game)")); i += 1) await wait(200);
    await wait(2500);
  };
  await open();
  await evaluate(`localStorage.clear(); localStorage.setItem("bullet-dodge-arena:progress_v1", ${JSON.stringify(JSON.stringify(V1))})`);
  await open();
  await shot("1-home");
  let s = await saved();
  const backup = await evaluate(`localStorage.getItem("bullet-dodge-arena:progress_v1_backup")`);
  console.log("home: version", s.version, "hero", s.equipped.hero, "unlocked", s.unlocked.join(" "), "| backup equals the v1 save:", backup === JSON.stringify(V1));
  await evaluate(`window.__game.switchScene("locker")`);
  await wait(1200);
  await shot("2-locker");
  await evaluate(`(() => { const l = window.__game.scenes.get("locker"); l.controls.filter((c) => c.itemId)[2].onPress(window.__game); })()`);
  await wait(900);
  await shot("3-locker-fizz-on");
  console.log("locker: third hero tapped, equipped is", (await saved()).equipped.hero);
  const bots = await evaluate(`(() => { const g = window.__game, out = {}; for (const r of [0, 1, 2, 5]) { const seen = new Set(); for (let i = 0; i < 12; i += 1) {
    g.switchScene("versus", { map: "tower", botRank: r }); seen.add(g.scenes.get("versus").botKey + ">" + g.scenes.get("versus").world.p2.def.id); } out[r] = [...seen].sort(); } return out; })()`);
  console.log("bot per rank (id > drawn def):", JSON.stringify(bots));
  await wait(600);
  await shot("4-match");
  const r = await evaluate(`(() => { const g = window.__game, t = g.scenes.get("versus"); t.world.p1.score = 3; t.stats.rounds = [true, true, true]; const bot = t.botKey; t.finish(g); return bot; })()`);
  await wait(3000);
  await shot("5-result");
  s = await saved();
  console.log("after a 3-0 win against", r, JSON.stringify({ heroWins: s.heroWins, met: s.met, flawless: s.flawless, bestRank: s.bestRank, stars: s.stars, unlocked: s.unlocked }));
  console.log("page errors:", pageErrors.length, pageErrors);
} finally {
  ws.close();
  chrome.kill();
}
