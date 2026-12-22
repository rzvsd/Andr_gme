// T-217 browser check. It starts its own dev server (vite.mjs, port 5188, no watcher) and stops it at the end.
// node harness/evidence/T-217/browser.mjs [name]
// Headless Chrome at 891x411, the game loop on a scripted 60 Hz clock (software WebGL runs below real time):
// Home, Result and a match with the glow-up ON, a glow-up card, and the base vs glow-up sheet of T-211 at 40 px.
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { openChrome } from "../T-210/cdp.mjs";

const BASE = "http://127.0.0.1:5188/";
const DIR = "harness/evidence/T-217";
const [name = "try-1-browser"] = process.argv.slice(2);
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

// Runs in the page once: stops the real clock and puts the helpers on `T`.
async function setup() {
  const P = await import("/src/config/progress.js");
  const C = await import("/src/hero/lantern/cards.js");
  const g = window.__game;
  cancelAnimationFrame(g.rafId);
  window.requestAnimationFrame = () => 0;
  let clock = (g.lastTime = performance.now());
  performance.now = () => clock;
  const L = window.__heroLayer;
  window.T = {
    g, P, C, L,
    frames(n = 1) { for (let i = 0; i < n; i += 1) g.loop((clock += 1000 / 60 + 1e-6)); },
    // A save that already holds every card its numbers earn, so a match gives only the new ones.
    save(over) {
      localStorage.clear();
      const s = { ...P.createProgress(), tutorialDone: true, ...over };
      s.unlocked = [...new Set([...s.unlocked, ...P.ROAD.filter((x) => x.kind !== "hero" && x.stars <= s.stars).map((x) => `${x.kind}:${x.id}`)])];
      P.saveProgress({ ...s, cards: C.cardsEarned(s), newCards: [] });
    },
    actor(slot) { const a = L.actors.get(slot); return a && { id: a.def.id, glowUp: a.rig.state.glowUp, cap: a.rig.state.cap, extras: a.rig.meshes.filter((m) => m.name.endsWith("-extra") && m.visible).length }; },
    scene: () => g.scenes.get(g.currentSceneName),
  };
}

// Lug with 12 wins, the glow-up ON and the crown of the last road step on.
const LUG = `{ stars: 250, wins: 12, botRank: 0, bestRank: 1, heroWins: { lug: 11 }, glowUps: ["lug"], equipped: { hero: "lug", hat: "crown", palette: "default", map: "tower" } }`;

try {
  await b.size(891, 411, 1);
  await b.open(BASE, "window.__game?.running && window.__heroLayer?.renderer");
  await b.size(891, 411, 1); // the first page load can drop the size
  await b.evaluate(`(${setup})()`);

  const home = await b.evaluate(`(() => { T.save(${LUG}); T.g.switchScene("menu"); T.frames(30); return T.actor("home-p1"); })()`);
  say(home?.glowUp === true && home.extras === 1 && home.cap === "crown", "Home: the player's Lug wears the glow-up and the crown", home);
  await b.shot(`${DIR}/home-891-glow.png`);

  // The 10th win with Lug gives its glow-up card, and the switch (set before) is on from this match.
  const result = await b.evaluate(`(() => {
    T.save({ ...${LUG}, heroWins: { lug: 9 } });
    const { state, summary } = T.P.recordMatch(T.P.loadProgress(), { won: true, playerScore: 3, botScore: 1, rounds: [true, false, true, true], botHero: "taper" });
    T.P.saveProgress(state);
    T.g.switchScene("game_over", { progress: summary, map: "tower", botRank: 0, playerLook: "lug~crown~default", stats: { p1Kills: 3, p2Kills: 1 } });
    for (let i = 0; i < 200; i += 1) T.frames(1);
    return { cards: summary.cards, big: T.scene().cards[0]?.id, p1: T.actor("result-p1") };
  })()`);
  say(result.big === "moment.glowup.lug" && result.p1?.glowUp === true && result.p1.extras === 1, "Result: the 10th win with Lug gives its glow-up card; the player's Lug wears the glow-up", result);
  await b.shot(`${DIR}/result-891-glow.png`);
  await b.size(891, 411, 2); // the card at 2 device px per css px
  const r = await b.evaluate(`(() => { T.g.handleResize(); T.frames(3); const k = T.scene().transform; const c = T.scene().box.card; return { x: k.offsetX + c.x * k.scale, y: k.offsetY + c.y * k.scale, width: c.width * k.scale, height: c.height * k.scale }; })()`);
  await b.shot(`${DIR}/card-glowup.png`, r);
  await b.size(891, 411, 1);

  // A match where both are Lug (the dev query): the player's wears the glow-up, the bot's never. The intro has the lights on.
  await b.open(`${BASE}?fighters=lug,lug`, "window.__game?.running && window.__heroLayer?.renderer");
  await b.size(891, 411, 1);
  await b.evaluate(`(${setup})()`);
  const match = await b.evaluate(`(() => {
    T.save(${LUG});
    T.g.switchScene("versus", { map: "tower", botRank: 0 });
    for (let i = 0; i < 300 && !T.scene().world; i += 1) T.frames(1);
    T.frames(20);
    const w = T.scene().world; // the bot stands beside the player for the picture
    const x = w.p1.x + 2.5;
    Object.assign(w.p2, { x, y: w.p1.y, prevX: x, prevY: w.p1.y, drawX: x, drawY: w.p1.y, vx: 0, vy: 0, facing: -1 });
    T.frames(2);
    const looks = T.scene().world.fighters.map((f) => ({ id: f.def.id, glowUp: f.rig.state.glowUp, extras: f.rig.meshes.filter((m) => m.name.endsWith("-extra") && m.visible).length }));
    return { phase: T.scene().phase, looks };
  })()`);
  say(match.looks[0].glowUp === true && match.looks[1].glowUp === false && match.looks.every((l) => l.id === "lug"), "match: the player's Lug wears the glow-up, the bot's Lug plays plain", match);
  await b.shot(`${DIR}/match-891-glow.png`);
  await b.size(891, 411, 2);
  const near = await b.evaluate(`(() => { T.g.handleResize(); T.frames(2); const f = T.scene().world.p1; const [x, y] = T.scene().world.toScreen?.(f.drawX + 1.25, f.drawY + 1) ?? [445, 270]; return { x: x - 110, y: y - 80, width: 220, height: 140 }; })()`);
  await b.shot(`${DIR}/match-891-glow-near.png`, near);
  await b.size(891, 411, 1);

  // Base vs glow-up of all eight at 40 px with the IoU readout (the sheet of T-211), after the glow-up data change.
  await b.size(1500, 1600);
  await b.open(`${BASE}harness/evidence/T-211/sheet.html?set=glowup`, "window.sheet");
  const [width, height] = await b.evaluate("window.sheet");
  await b.shot(`${DIR}/glowup-40px.png`, { x: 0, y: 0, width, height });
  const iou = await b.evaluate("window.iou");
  writeFileSync(`${DIR}/iou.json`, `${JSON.stringify(iou, null, 1)}\n`);
  say(Object.keys(iou).length === 8 && Object.values(iou).every((v) => v >= 0.9), "base vs glow-up IoU at 40 px, 0.90 or more", iou);

  const bad = b.errors.map((e) => e.replace(/https?:\/\/\S+/g, "<url>"));
  say(!bad.length, "page errors and warnings", [...new Set(bad)].slice(0, 5));
} catch (e) {
  say(false, "run", String(e.message).split("\n")[0]);
} finally {
  b.close();
  server.kill();
}
writeFileSync(`${DIR}/${name}.log`, `${lines.join("\n")}\n${failed} failed\n`);
console.log(`${failed} failed`);
process.exit(failed ? 1 : 0);
