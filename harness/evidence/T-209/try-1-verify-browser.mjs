// T-209 verifier check, written apart from the builder's. Real Locker with 30 roster entries; sizes in design px and css px.
// Taps probe the four corners of every target. node harness/evidence/T-209/try-1-verify-browser.mjs
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const OUT = "harness/evidence/T-209/try-1-verify";
const PORT = 9409;
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${mkdtempSync(join(tmpdir(), "t209v-"))}`, "--no-first-run", "--window-size=891,411", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "about:blank"], { stdio: "ignore" });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const lines = []; let failed = 0;
const say = (ok, what, v) => { if (!ok) failed += 1; const t = `${ok ? "PASS" : "FAIL"}  ${what}: ${JSON.stringify(v)}`; console.log(t); lines.push(t); };
const note = (what, v) => { const t = `INFO  ${what}: ${JSON.stringify(v)}`; console.log(t); lines.push(t); };
async function setup() {
  const pr = await import("/src/config/progress.js");
  const { LockerScene } = await import("/src/scenes/LockerScene.js");
  const { ROSTER } = await import("/src/hero/roster.js");
  const g = window.__game;
  cancelAnimationFrame(g.rafId); window.requestAnimationFrame = () => 0;
  let clock = (g.lastTime = performance.now()); performance.now = () => clock;
  const V = (window.V = { g, pr, L: window.__heroLayer });
  V.ticks = (n) => { for (let i = 0; i < n; i += 1) g.loop((clock += 1000 / 60)); };
  V.save = (o = {}) => { const p = pr.createProgress(); pr.saveProgress({ ...p, tutorialDone: true, ...o, equipped: { ...p.equipped, ...o.equipped } }); };
  // the 4 real creatures as they are, then 26 copies of the real entry shapes
  const kinds = ROSTER.filter((c) => !c.ready || c.earn.kind !== "free").map((c) => c.earn);
  const ready = ROSTER.filter((c) => c.ready);
  const extra = Array.from({ length: 30 - ready.length }, (_, i) => ({ ...ready[i % ready.length], id: `x${i}`, name: `Wick${i}`, earn: kinds[i % kinds.length] }));
  g.registerScene("locker30", new LockerScene([...ready, ...extra, { id: "later", name: "Later", ready: false, earn: { kind: "road", value: 5 } }]));
  V.roster = ROSTER.map((c) => [c.id, Boolean(c.ready), c.earn.kind]);
  V.s = () => g.scenes.get(g.currentSceneName);
  V.at = (dx, dy) => { const t = V.s().transform; const x = t.offsetX + dx * t.scale, y = t.offsetY + dy * t.scale; const el = document.elementFromPoint(x, y);
    for (const type of ["pointerdown", "pointerup"]) { el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, clientX: x, clientY: y, isPrimary: true, pointerType: "touch" })); V.ticks(2); } V.ticks(12); };
  V.tap = (id, fx = 0.5, fy = 0.5) => { const r = V.s().controls.find((c) => c.id === id).rect; V.at(r.x + r.width * fx, r.y + r.height * fy); };
  V.measure = () => { const s = V.s(); const k = s.transform.scale; const c = s.controls.map((x) => [x.id, x.rect]);
    let minSize = 1e9, minGap = 1e9, pair = ""; const overDone = []; const done = c.find(([i]) => i === "done")[1]; const edge = [];
    c.forEach(([a, r], i) => { minSize = Math.min(minSize, r.width, r.height); if (r.x < 40 || r.x + r.width > 851 || r.y < 0 || r.y + r.height > 411) edge.push(a);
      if (a !== "done" && r.x < done.x + done.width && done.x < r.x + r.width && r.y < done.y + done.height && done.y < r.y + r.height) overDone.push(a);
      c.slice(i + 1).forEach(([b, q]) => { const d = Math.max(q.x - r.x - r.width, r.x - q.x - q.width, q.y - r.y - r.height, r.y - q.y - q.height); if (d < minGap) { minGap = d; pair = `${a}/${b}`; } }); });
    return { targets: c.length, items: s.box.items.length, pages: s.box.pages, minSize, minGap, pair, overDone, edge, scale: +k.toFixed(4), cssMinSize: +(minSize * k).toFixed(2), cssMinGap: +(minGap * k).toFixed(2) }; };
  V.text = () => { const out = new Set(); const p = CanvasRenderingContext2D.prototype; const old = p.fillText; p.fillText = function (t, x, y) { out.add(t); old.call(this, t, x, y); }; V.ticks(1); p.fillText = old; return [...out].filter(Boolean); };
  V.go = (n) => { g.switchScene(n); V.ticks(10); };
}
try {
  let target;
  for (let i = 0; i < 100 && !target; i += 1) { await wait(200); try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((p) => p.type === "page"); } catch {} }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let id = 0; const pend = new Map(); const errors = [];
  ws.addEventListener("message", (m) => { const j = JSON.parse(m.data);
    if (j.method === "Runtime.exceptionThrown") errors.push(j.params.exceptionDetails?.exception?.description ?? "exception");
    if (j.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(j.params.type)) errors.push(j.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 300));
    pend.get(j.id)?.(j); pend.delete(j.id); });
  const send = (method, params = {}) => new Promise((r) => { id += 1; pend.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async (expression) => { const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description?.split("\n").slice(0, 3).join(" ")); return r.result?.result?.value; };
  const shot = async (n) => { const r = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(`${OUT}-${n}.png`, Buffer.from(r.result.data, "base64")); };
  await send("Runtime.enable");
  for (const [w, h] of [[891, 411], [844, 390]]) {
    const S = `${w}x${h}`;
    await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile: false });
    await send("Page.navigate", { url: "http://127.0.0.1:5188/" }); await wait(800);
    for (let i = 0; i < 400 && !(await ev("Boolean(window.__game?.running && window.__heroLayer?.renderer)").catch(() => false)); i += 1) await wait(100);
    await wait(400);
    await ev(`(${setup})()`);
    if (w === 891) note("roster [id, ready, earn]", await ev("V.roster"));
    const listed = await ev(`(() => { V.save({ stars: 24, wins: 12, heroWins: { bonkle: 11, fizz: 1 } }); V.go("locker30"); const ids = []; for (let i = 0; i < V.s().box.pages; i += 1) { ids.push(...V.s().box.items.map((x) => x.id)); V.tap("next"); } return { n: new Set(ids).size, later: ids.includes("later"), page: V.s().page }; })()`);
    say(listed.n === 30 && !listed.later && listed.page === 0, `${S} 30 entries on the pages, the not-ready one is not listed, round to page 1`, listed);
    for (let p = 0; p < 3; p += 1) {
      const m = await ev("V.measure()");
      say(m.pages === 3 && m.minSize >= 48 && m.minGap >= 8 && !m.overDone.length && !m.edge.length, `${S} page ${p + 1}: targets (design px)`, m);
      say(m.cssMinSize >= 48 && m.cssMinGap >= 8, `${S} page ${p + 1}: the same in css px of the view`, [m.cssMinSize, m.cssMinGap]);
      await shot(`${w}-page-${p + 1}`);
      await ev(`V.tap("next")`);
    }
    // corner taps: every item of page 1 answers at its 4 corners, DONE too
    const corners = await ev(`(() => { const bad = []; V.save({ stars: 0 }); V.go("locker30"); for (const it of [...V.s().box.items]) for (const [x, y] of [[.06,.06],[.94,.06],[.06,.94],[.94,.94]]) { V.s().preview = null; const seen = []; const old = V.s().pick; V.s().pick = (q) => seen.push(q); V.tap("item:" + it.id, x, y); V.s().pick = old; if (seen.join() !== it.id) bad.push([it.id, x, y, seen]); }
      for (const [x, y] of [[.06,.06],[.94,.06],[.06,.94],[.94,.94]]) { V.go("locker30"); V.tap("done", x, y); if (V.g.currentSceneName !== "menu") bad.push(["done", x, y]); } return bad; })()`);
    say(corners.length === 0, `${S} taps at the 4 corners of all items and DONE hit the right target`, corners);
    const kinds = await ev(`(() => { V.save({ stars: 5 }); V.go("locker"); const out = {}; for (const it of [...V.s().box.items]) { V.tap("item:" + it.id); out[it.id] = V.text().filter((t) => /LIGHT IT UP|UNLOCKS/.test(t)); V.s().preview = null; } return out; })()`);
    say(Object.values(kinds).some((v) => v.length) && !JSON.stringify(kinds).match(/\?|undefined|NaN|UNLOCKS/), `${S} locked text comes from the earn rule`, kinds);
    const keep = await ev(`(() => { V.save({ stars: 60, wins: 3, unlocked: ["hat:beanie", "palette:coral"] }); V.go("locker"); V.tap("item:lug"); V.tap("tab:hat"); V.tap("item:beanie"); V.tap("tab:palette"); V.tap("item:coral"); const [a] = V.L.actors.values(); const e = V.pr.loadProgress().equipped; return { saved: [e.hero, e.hat, e.palette], drawn: [a.heroId, a.rig.state.cap, a.rig.state.paint], tabs: V.text().slice(0, 4) }; })()`);
    say(keep.saved.join() === "lug,beanie,coral" && keep.drawn.join() === "lug~beanie~coral,beanie,coral" && keep.tabs.join() === "BACK,HEROES,CAPS,COLOURS", `${S} cap and paint are saved and drawn`, keep);
    await shot(`${w}-lug-beanie-coral`);
    await ev(`V.tap("tab:hat")`); await shot(`${w}-caps`);
  }
  say(errors.length === 0, "page errors and warnings", errors.map((e) => e.replace(/https?:\/\/\S+/g, "<url>")).slice(0, 5));
  ws.close();
} catch (e) { say(false, "script", e.message); } finally { chrome.kill(); }
lines.push(`${failed} failed`); console.log(lines.at(-1));
writeFileSync(`${OUT}-browser.log`, lines.join("\n") + "\n");
