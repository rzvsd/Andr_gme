import { createRequire } from "node:module"; import { writeFileSync, mkdirSync } from "node:fs";
const { chromium } = createRequire("/home/user/Andr_gme/")("playwright");
const [,, URL0, tag, W, H, out] = process.argv; const [w, h] = [Number(W), Number(H)]; mkdirSync(out, { recursive: true });
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true });
let live = 0; await ctx.route(/play-counts|workers\.dev/, (r) => { live++; r.fulfill({ status: 204 }); });
const page = await ctx.newPage(); const errs = []; page.on("pageerror", (e) => errs.push(String(e)));
const ready = () => page.waitForFunction(() => window.__game, null, { timeout: 60000 });
await page.goto(URL0); await ready(); await page.waitForTimeout(600);
const res = {};
const save = async (patch) => { if (page.url() === "about:blank") { await page.goto(URL0); await ready(); } await page.evaluate(async (p) => { const P = await import("/src/config/progress.js"); P.saveProgress(P.normalizeProgress({ ...P.createProgress(), ...p })); }, patch); await page.goto(URL0); await ready(); await page.waitForTimeout(700); };
const grab = async (name, shot = true) => {
  if (shot) await page.screenshot({ path: `${out}/${tag}-${name}.png` });
  res[name] = await page.evaluate(() => { const s = window.__game.currentScene, t = s.transform, L = window.__kitLog ?? [];
    const px = (r) => ({ l: r.x * t.scale + t.offsetX, r: (r.x + r.width) * t.scale + t.offsetX, t: r.y * t.scale + t.offsetY, b: (r.y + r.height) * t.scale + t.offsetY });
    const labels = L.map((l) => ({ kind: l.kind, text: l.text, px: Math.round(l.realPx * 10) / 10 })), bad = [];
    for (const l of L) { const r = px(l.rect);
      if (["primary", "secondary", "tab", "back", "rail", "outline"].includes(l.kind) && (l.text.split(" ").length > 2 || l.text.length > 12)) bad.push(`RULE ${l.kind} "${l.text}"`);
      if (r.l < -0.5 || r.r > innerWidth + 0.5 || r.t < -0.5 || r.b > innerHeight + 0.5) bad.push(`OFFSCREEN "${l.text}" ${Math.round(r.l)}..${Math.round(r.r)}`);
      if (l.owner && (l.rect.x < l.owner.x - 0.5 || l.rect.x + l.rect.width > l.owner.x + l.owner.width + 0.5)) bad.push(`OUT OF ITS BOX ${l.kind} "${l.text}" by ${Math.round(Math.max(l.owner.x - l.rect.x, l.rect.x + l.rect.width - l.owner.x - l.owner.width))}`); }
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i].rect, c = L[j].rect; const ox = Math.min(a.x + a.width, c.x + c.width) - Math.max(a.x, c.x), oy = Math.min(a.y + a.height, c.y + c.height) - Math.max(a.y, c.y);
      if (ox > 1 && oy > 0.3 * Math.min(a.height, c.height) && L[i].text !== L[j].text) bad.push(`OVERLAP "${L[i].text}" / "${L[j].text}" ${Math.round(ox)}x${Math.round(oy)}`); }
    return { scene: s.constructor.name, labels, bad, controls: [...(s.controls ?? [])].map((c) => c.id) }; });
};
const go = async (name, scene, data, ms = 1500, shot = true) => { await page.evaluate(([s, d]) => window.__game.switchScene(s, d), [scene, data]); await page.waitForTimeout(ms); await grab(name, shot); };
const press = async (id, ms = 700) => { const at = await page.evaluate((id) => { const s = window.__game.currentScene, c = s.controls.find((x) => x.id === id); if (!c) return null; const r = c.visual ?? c.touch, t = s.transform; return [(r.x + r.width / 2) * t.scale + t.offsetX, (r.y + r.height / 2) * t.scale + t.offsetY]; }, id); if (!at) return false; await page.mouse.click(...at); await page.waitForTimeout(ms); return true; };
const match = async (name, payload, [p, r], ms = 6000) => { await page.evaluate((d) => window.__game.switchScene("versus", d), payload); await page.waitForTimeout(1200);
  await page.evaluate(([p, r]) => { const g = window.__game, s = g.currentScene; s.world.p1.score = p; s.world.p2.score = r; s.stats.rounds = p > r ? [...Array(r).fill(false), ...Array(p).fill(true)] : [...Array(p).fill(true), ...Array(r).fill(false)]; if (p > r) s.stats.flawless = r === 0; s.finish(g); }, [p, r]);
  await page.waitForTimeout(ms); await grab(name); };
const five = async (n, hero = "dot") => { await go(`${n}-home`, "menu"); await go(`${n}-levels`, "levels"); await go(`${n}-hall`, "hall", { hero }); await go(`${n}-workshop`, "workshop", { hero }); };
const C = (code) => page.evaluate(async (c) => (await import("/src/config/challenge.js")).decodeChallenge(c), code);
const dig = (n, d = "3") => d.repeat(n);
const S = { twelve: { tutorialDone: true, matches: 14, stars: 40, coins: 900, levels: "333323331233", wins: 11, heroWins: { dot: 11 } },
  sixty: { tutorialDone: true, matches: 90, stars: 300, coins: 99999, levels: dig(60, "2"), wins: 70, heroWins: { dot: 40, zip: 1 }, arms: { base: 9, twin: 4 }, upgrades: { dot: { power: 12, charge: 5, hearts: 9, speed: 4 } }, medals: ["firstWin", "perfect", "champion", "fiveChampions", "level50"], glowUps: ["dot"] },
  again: { tutorialDone: false, matches: 4, stars: 14, coins: 120, levels: "33", wins: 3 } };
{
const T14 = S.twelve;
await go("o-fresh-road", "road", { tab: "road" }); await go("o-fresh-today", "road", { tab: "today" }); await go("o-fresh-duel", "duel"); await go("o-fresh-book", "book", { tab: "creatures" });
for (const [n, sv] of [["twelve", T14], ["again", S.again], ["sixty", S.sixty]]) { await save(sv);
  for (const t of ["road", "today"]) { await go(`o-${n}-${t}`, "road", { tab: t });
    if (t === "road") for (const id of (await page.evaluate(() => window.__game.currentScene.controls.map((c) => c.id))).filter((c) => /^(step|item|stop|road|gift)/.test(c)).slice(0, 8)) { await press(id, 700); await grab(`o-${n}-${t}-${id.replace(/\W/g, "_")}`); if (await page.evaluate(() => window.__game.currentScene.constructor.name) !== "RoadScene") await go(`o-${n}-${t}-back`, "road", { tab: t }, 900, false); } }
  await go(`o-${n}-duel`, "duel"); for (const t of ["creatures", "moments", "records"]) await go(`o-${n}-book-${t}`, "book", { tab: t });
  await go(`o-${n}-levels-far`, "levels", { level: 1 }); await go(`o-${n}-hall-medals`, "hall", { tab: "medals" }); }
}
for (const [n, r] of Object.entries(res)) console.log(n, "|", r.scene, "|", r.controls.join(" "), "|", r.labels.map((l) => l.text).join(" / "));
let bad = 0; const words = new Map();
for (const [n, r] of Object.entries(res)) { for (const x of r.bad) { bad++; console.log(`BAD ${n}: ${x}`); } for (const l of r.labels) { const k = `${l.kind}|${l.text}`; if (!words.has(k)) words.set(k, n); } }
console.log(`states ${Object.keys(res).length} labels ${Object.values(res).reduce((a, r) => a + r.labels.length, 0)} bad ${bad} pageerrors ${JSON.stringify(errs)} calls to the count host (routed) ${live}`);
console.log("KEY WORDS", [...words.keys()].filter((k) => /^(primary|secondary|tab|back|rail|outline)\|/.test(k)).sort().join("  ")); writeFileSync(`${out}/${tag}-${process.env.SEC}.json`, JSON.stringify(res)); await b.close();
