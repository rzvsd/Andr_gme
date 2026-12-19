// T-200 bot check: full matches in a real browser, in the real match scene, seeded by the dev query
// `?map=<id>&seed=<n>`. Finds bot stalls in active play.
// node harness/evidence/T-200/bot-matches.mjs [url] [outDir] [matches per map] [prefix]
// Starts a headless Chrome with a fresh profile and drives the dev page over the DevTools protocol (local only).
// The page script below reads the query, seeds Math.random, starts a match and steps the scene at 60 Hz as fast as it
// can. A seeded script plays fighter 0: it runs, stands still (often behind a crate), climbs, jumps and shoots.
// A stall = over 10 s of "still" in which the bot did not hit the player.
// "still" = the longest time the bot stays inside 1.5 u x 1 u. "pace" = the longest time inside 4 u x 1 u.
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [url = "http://127.0.0.1:5187/", outDir = "harness/evidence/T-200", count = "5", prefix = "bot-matches"] = process.argv.slice(2);
const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = 9371;
const chrome = spawn(CHROME, [
  "--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "t200-chrome-"))}`,
  "--no-first-run", "--window-size=844,390", "--use-angle=swiftshader", "about:blank",
], { stdio: "ignore" });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function target() {
  for (let i = 0; i < 150; i += 1) {
    try {
      const page = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((t) => t.type === "page");
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await wait(200);
  }
  throw new Error("no Chrome page");
}

// Runs in the page.
async function runMatch(limit = 60 * 900) {
  const query = new URLSearchParams(location.search);
  const map = query.get("map");
  const seed = Number(query.get("seed"));
  const progress = await import("/src/config/progress.js");
  progress.saveProgress({ ...progress.createProgress(), tutorialDone: true });
  // Sound off: the sound code takes random numbers too, by the clock.
  (await import("/src/config/settings.js")).saveSettings({ soundEnabled: false, musicEnabled: false });
  const rnd = progress.seededRandom(seed + 1000); // the player script has its own numbers
  const g = window.__game;
  g.running = false;
  // Twice: three.js takes random numbers for its ids, and the first start builds shared parts that the menu may have
  // built already. The second start always takes the same count.
  for (let i = 0; i < 2; i += 1) {
    Math.random = progress.seededRandom(seed);
    g.switchScene("versus", { map, botRank: seed % 6 });
  }
  const s = g.scenes.get("versus");
  const { p1, p2 } = s.world;
  const crates = s.world.map.crates;
  let plan = { t: 0 };
  s.readInput = () => {
    plan.t -= 1 / 60;
    if (plan.t <= 0) {
      const still = rnd() < 0.3;
      plan = { t: still ? 4 + rnd() * 10 : 0.5 + rnd() * 2.5, moveX: still ? 0 : (rnd() < 0.5 ? -1 : 1) * (rnd() < 0.2 ? 0.5 : 1), climb: still ? 0 : Math.floor(rnd() * 3) - 1, still };
      const c = crates.find((k) => Math.abs(k.y - p1.y) < 0.1 && Math.abs(k.x - p1.x) < 8);
      // Most of the still times: walk to a crate on this floor first and wait beside it.
      if (still && c && rnd() < 0.7) plan.to = c.x + (p1.x < c.x ? -1.2 : 1.2);
    }
    const walk = plan.to !== undefined && Math.abs(plan.to - p1.x) > 0.3 ? Math.sign(plan.to - p1.x) : 0;
    const near = Math.abs(p2.y - p1.y) < 1 && Math.abs(p2.x - p1.x) < 14 && Math.sign(p2.x - p1.x) === p1.facing;
    return {
      moveX: plan.still ? walk : plan.moveX, up: plan.climb > 0, down: plan.climb < 0 && rnd() < 0.5,
      jumpEdge: !plan.still && rnd() < (p1.blocked ? 0.3 : 0.015), shootEdge: near && rnd() < 0.015,
    };
  };
  // What the bot did in that time: its shots, and the hits on the player.
  let shots = 0, hits = 0;
  const onWorldEvent = s.onWorldEvent;
  s.onWorldEvent = function (kind, data) {
    if (kind === "shot" && data.team === 1) shots += 1;
    if (kind === "hit" && data.team === 0) hits += 1;
    return onWorldEvent.call(this, kind, data);
  };
  const track = (w, h) => ({ w, h, box: null, t: 0, best: 0, at: null, shots: 0, hits: 0 });
  const still = track(1.5, 1);
  const pace = track(4, 1);
  function feed(k) {
    if (s.phase !== "play" || p1.ko > 0 || p2.ko > 0) { k.box = null; return; }
    const n = k.box && [Math.min(k.box[0], p2.x), Math.max(k.box[1], p2.x), Math.min(k.box[2], p2.y), Math.max(k.box[3], p2.y)];
    if (!n || n[1] - n[0] > k.w || n[3] - n[2] > k.h) {
      k.box = [p2.x, p2.x, p2.y, p2.y];
      Object.assign(k, { t: 0, shots, hits });
      return;
    }
    k.box = n;
    k.t += 1 / 60;
    if (k.t > k.best) {
      k.best = k.t;
      k.at = { botShots: shots - k.shots, playerHits: hits - k.hits, x: +p2.x.toFixed(2), y: +p2.y.toFixed(2), weapon: p2.weapon, rival: [+p1.x.toFixed(2), +p1.y.toFixed(2)], round: s.round + 1, roundT: +s.roundT.toFixed(1) };
    }
  }
  let ticks = 0, play = 0, jumps = 0, lowVy = 0;
  let wasGround = true;
  while (g.currentSceneName === "versus" && ticks < limit) {
    s.update(1 / 60, g);
    ticks += 1;
    if (g.currentSceneName !== "versus") break;
    if (s.phase === "play") play += 1;
    lowVy = Math.min(lowVy, p1.vy, p2.vy);
    if (wasGround && !p2.onGround && p2.vy > 5) jumps += 1;
    wasGround = p2.onGround;
    feed(still);
    feed(pace);
    if (ticks % 600 === 0) g.render(0);
  }
  g.render(0);
  const out = {
    map, seed, rank: seed % 6, score: `${p1.score}:${p2.score}`, finished: g.currentSceneName === "game_over",
    playSeconds: Math.round(play / 60), botJumps: jumps, lowestVy: +lowVy.toFixed(2),
    still: +still.best.toFixed(1), pace: +pace.best.toFixed(1),
  };
  if (still.best > 5) out.stillAt = still.at;
  if (pace.best > 10) out.paceAt = pace.at;
  return out;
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

const lines = [];
try {
  await send("Emulation.setDeviceMetricsOverride", { width: 844, height: 390, deviceScaleFactor: 1, mobile: false });
  await send("Runtime.enable");
  for (const map of ["tower", "warehouse", "spire"]) {
    for (let seed = 1; seed <= Number(count); seed += 1) {
      await send("Page.navigate", { url: `${url}?map=${map}&seed=${seed}` });
      const ready = async () => {
        for (let i = 0; i < 100 && !(await evaluate("Boolean(window.__game?.currentSceneName)").catch(() => false)); i += 1) await wait(100);
      };
      await ready();
      if (seed === 1) { // one picture per map, 10 s into the match
        await evaluate(`(${runMatch})(696)`);
        const shot = await send("Page.captureScreenshot", { format: "png" });
        writeFileSync(join(outDir, `${prefix}-${map}.png`), Buffer.from(shot.result.data, "base64"));
        await send("Page.reload");
        await wait(500);
        await ready();
      }
      const out = await evaluate(`(${runMatch})()`);
      lines.push(out);
      console.log(JSON.stringify(out));
    }
  }
} finally {
  ws.close();
  chrome.kill();
}
const worst = Math.max(...lines.map((l) => l.still));
const stalls = lines.filter((l) => l.still > 10 && l.stillAt.playerHits === 0).length;
const summary = `matches ${lines.length}, finished ${lines.filter((l) => l.finished).length}, longest still ${worst} s, longest pace ${Math.max(...lines.map((l) => l.pace))} s, stalls over 10 s: ${stalls}, page errors: ${pageErrors.length}`;
console.log(summary);
writeFileSync(join(outDir, `${prefix}.log`), `${lines.map((l) => JSON.stringify(l)).join("\n")}\n${summary}\n`);
