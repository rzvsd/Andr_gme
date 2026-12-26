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
if ((process.env.SEC ?? "0").includes("0")) { 
await go("fresh-home", "menu"); await five("fresh"); for (const t of ["champions", "medals"]) await go(`fresh-hall-${t}`, "hall", { tab: t });
await go("fresh-hall-zip", "hall", { hero: "zip" }); await go("fresh-levels-locked5", "levels", { level: 5 }); await go("fresh-levels-locked10", "levels", { level: 10 });
await match("fresh-result-lost", { }, [1, 3]);
await save({}); await match("fresh-result-won", { }, [3, 0]);
} if ((process.env.SEC ?? "1").includes("1")) { 
await save(S.twelve); await five("twelve");
for (const n of [1, 4, 9, 13, 14, 15, 20, 30, 40, 50]) await go(`twelve-level${n}`, "levels", { level: n }, 1300);
for (const t of ["champions", "medals"]) await go(`twelve-hall-${t}`, "hall", { tab: t }); await go("twelve-hall-gulp", "hall", { hero: "gulp" }); await go("twelve-hall-zip", "hall", { hero: "zip" });
for (const t of ["upgrades", "thing", "palette", "design"]) { await go(`twelve-hero-${t}`, "workshop", { tab: t }); const ids = await page.evaluate(() => window.__game.currentScene.controls.filter((c) => c.id.startsWith("item:")).map((c) => c.id)); for (const id of [ids.at(-1), ids[1], ids[0]]) { await press(id, 900); await grab(`twelve-hero-${t}-${id.slice(5)}`); } }
await go("twelve-hero-glow", "workshop", { tab: "palette" }); await press("glow", 900); await grab("twelve-hero-glow-peek");
await match("twelve-result-lost", { level: 13 }, [1, 3]); await save(S.twelve); await match("twelve-result-won", { level: 13 }, [3, 0]); await match("twelve-result-rewon", { level: 9 }, [3, 1]);
await save(S.twelve); await match("twelve-free-won", { daily: false, map: "tower", botRank: 0 }, [3, 2]); await save({ ...S.twelve, lossRun: 1, botRank: 2 }); await match("twelve-free-lost-rankdown", { daily: false, map: "tower", botRank: 2 }, [2, 3]);
} if ((process.env.SEC ?? "2").includes("2")) { 
await save(S.twelve); await match("daily-result-won", { daily: true }, [3, 1]); await go("daily-won-home", "menu"); await save(S.twelve); await match("daily-result-lost", { daily: true }, [0, 3]); await go("daily-lost-home", "menu");
} if ((process.env.SEC ?? "3").includes("3")) { 
await save(S.sixty); await five("sixty"); await go("sixty-hall-zip", "hall", { hero: "zip" }); for (const t of ["champions", "medals"]) await go(`sixty-hall-${t}`, "hall", { tab: t });
const champs = await page.evaluate(() => { const s = window.__game.currentScene; return s.lists?.champions ?? []; }); for (const id of [champs[0], champs[5], champs[6], champs.at(-1)].filter(Boolean)) await go(`sixty-champ-${id}`, "hall", { hero: id });
for (const n of [10, 60, 61, 65, 70, 80, 100, 120]) await go(`sixty-level${n}`, "levels", { level: n }, 1300);
for (const t of ["upgrades", "thing", "palette", "design"]) { await go(`sixty-hero-${t}`, "workshop", { tab: t }); }
await go("sixty-hero-arms", "workshop", { tab: "upgrades" }); for (const id of ["arms", "more"]) if (await press(id, 1200)) { await grab(`sixty-hero-press-${id}`); }
await go("sixty-hero-toy", "workshop", { tab: "thing" }); { const ids = await page.evaluate(() => window.__game.currentScene.controls.filter((c) => c.id.startsWith("item:")).map((c) => c.id)); await press(ids[0], 900); await grab("sixty-hero-toy-on"); await press("big", 700); await press("big", 700); await grab("sixty-hero-toy-big"); await press("off", 700); await grab("sixty-hero-toy-off"); }
await match("sixty-result-won-free", { daily: false, map: "warehouse", botRank: 5 }, [3, 0]); await match("sixty-result-lost", { level: 61 }, [2, 3]);
await save({ ...S.sixty, levels: dig(69, "2") }); await match("sixty-champion-won", { level: 70 }, [3, 0], 8000);
await save({ ...S.sixty, levels: dig(999, "2") }); await five("k"); await go("k-level1000", "levels", { level: 1000 });
} if ((process.env.SEC ?? "4").includes("4")) { 
await save(S.again); await five("again"); await go("again-level9", "levels", { level: 9 }); await go("again-hall-locked", "hall", { hero: "nap" }); await match("again-result-daily", { daily: true }, [1, 3]);
await save({ ...S.again }); await match("again-result-tutorial", { daily: false, map: "tower", botRank: 0 }, [3, 1]);
} if ((process.env.SEC ?? "5").includes("5")) { 
const T = { a: ["1.tower.clunk.1.x.31.1011", [3, 0], [0, 3], [3, 1]], b: [`1.warehouse.hoop.5.fuse.13.0100`, [3, 1], [0, 3], [1, 3]] };
for (const k of ["a", "b"]) for (const [i, sc] of T[k].slice(1).entries()) { const c = await C(T[k][0]); if (!c) { res[`challenge-${k}`] = { bad: ["NO CHALLENGE " + T[k][0]], labels: [] }; continue; } await save(S.twelve); await match(`challenge-${k}-${["beaten", "not", "same"][i]}`, { challenge: c }, sc); }
{ const code = await page.evaluate(async () => { const C = await import("/src/config/challenge.js"), L = await import("/src/config/levels.js"); const out = []; for (const n of [5, 12, 20]) { const l = L.levelFor(n); out.push(C.encodeChallenge({ level: n, ease: 0, botHeroes: L.rivalCreatures(l, "dot"), score: [3, 1], rounds: [true, false, true, true] })); } return out; });
  for (const [i, k] of code.entries()) { await save(S.twelve); const c = await C(k); if (!c) { res["challenge-l" + i] = { bad: ["NO CHALLENGE " + k], labels: [] }; continue; } await match(`challenge-l${i}-beaten`, { challenge: c }, [3, 0]);
  await page.goto("about:blank"); await page.goto(`${URL0}#c=${k}`); await ready(); await page.waitForTimeout(1500); await grab(`challenge-l${i}-sheet`); } 
  for (const [i, k] of [T.a[0], T.b[0], T.a[0] + ".2100"].entries()) { await page.goto("about:blank"); await page.goto(`${URL0}#c=${k}`); await ready(); await page.waitForTimeout(1500); await grab(`challenge-s${i}-sheet`); } }
} if ((process.env.SEC ?? "6").includes("6")) { 
for (const [st, n] of [[4, "toy"], [9, "colour"], [15, "map"], [134, "colour2"], [156, "toy2"], [52, "map2"]]) { await save({ ...S.twelve, stars: st - 1 }); await match(`gift-${n}`, { level: 9 }, [3, 0], 8000); }
for (const [lv, n] of [[2, "hero-zip"], [5, "hero-hoop"], [9, "hero-nap-design"], [19, "hero-ray-champion"], [49, "design50"]]) { await save({ tutorialDone: true, matches: 20, wins: 19, stars: 41, coins: 10, levels: dig(lv), heroWins: { dot: 9 } }); await match(`gift-${n}`, { level: lv + 1 }, [3, 0], 8000); }
await save({ tutorialDone: true, matches: 0, wins: 0, stars: 14, levels: "3", heroWins: { dot: 24 }, goalsDone: 9 }); await match("gift-many", { level: 2 }, [3, 0], 8000);
}
let bad = 0; const words = new Map();
for (const [n, r] of Object.entries(res)) { for (const x of r.bad) { bad++; console.log(`BAD ${n}: ${x}`); } for (const l of r.labels) { const k = `${l.kind}|${l.text}`; if (!words.has(k)) words.set(k, n); } }
console.log(`states ${Object.keys(res).length} labels ${Object.values(res).reduce((a, r) => a + r.labels.length, 0)} bad ${bad} pageerrors ${JSON.stringify(errs)} calls to the count host (routed) ${live}`);
console.log("KEY WORDS", [...words.keys()].filter((k) => /^(primary|secondary|tab|back|rail|outline)\|/.test(k)).sort().join("  ")); writeFileSync(`${out}/${tag}-${process.env.SEC}.json`, JSON.stringify(res)); await b.close();
