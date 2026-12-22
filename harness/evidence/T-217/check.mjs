// T-217 check without a browser: node harness/evidence/T-217/check.mjs (from the repo root)
// The glow-up on Home, Result, the match (P1 only) and the glow-up card stills; the last Star Road step gives a real cap;
// an old save with hat:none still loads; the Result fixes. The screenshots come from browser.mjs.
import { existsSync } from "node:fs";

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) };
globalThis.window = { addEventListener() {}, removeEventListener() {} };

const DIR = "harness/evidence/T-217";
let failed = 0;
const say = (ok, what, value = "") => {
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${what}${value === "" ? "" : `: ${JSON.stringify(value)}`}`);
};
const part = async (what, fn) => {
  try {
    await fn();
  } catch (e) {
    say(false, what, String(e.message).split("\n")[0].split(process.cwd()).join(".")); // no absolute paths in the log
  }
};

const { createProgress, saveProgress, loadProgress, normalizeProgress, isUnlocked, ROAD } = await import("../../../src/config/progress.js");
const { CREATURES } = await import("../../../src/hero/lantern/creatures.js");

const gradient = { addColorStop() {} };
function fakeCtx(images = []) {
  const own = {
    globalAlpha: 1, letterSpacing: "0px", font: "600 11px x", createRadialGradient: () => gradient, createLinearGradient: () => gradient,
    measureText: (t) => ({ width: t.length * 7 }), drawImage: () => images.push(own.globalAlpha),
  };
  const texts = [];
  own.fillText = (t) => texts.push(t);
  return { ctx: new Proxy(own, { get: (o, k) => o[k] ?? (() => {}) }), texts, images };
}
const game = (more = {}) => ({ viewWidth: 891, viewHeight: 411, dpr: 1, switchScene: () => true, ...more });
const glowSave = (on, hero = "bonkle") => {
  store.clear();
  saveProgress({ ...createProgress(), heroWins: { [hero]: 10 }, glowUps: on ? [hero] : [] });
};

await part("Home P1 actor", async () => {
  const { MenuScene } = await import("../../../src/scenes/MenuScene.js");
  for (const on of [true, false]) {
    glowSave(on);
    const s = new MenuScene();
    s.onEnter(game());
    let actors = [];
    s.renderHeroes = (_g, _rig, list) => { actors = list; };
    s.render(fakeCtx().ctx, 1, game());
    say(actors[0]?.glowUp === on, `Home P1 actor wears the glow-up: ${on ? "ON" : "OFF"}`, actors[0]?.glowUp ?? null);
  }
});

const openResult = async (payload = {}, g = game()) => {
  const { GameOverScene } = await import("../../../src/scenes/GameOverScene.js");
  const s = new GameOverScene();
  s.onEnter(g, { payload: { map: "tower", botRank: 0, stats: { p1Kills: 3, p2Kills: 1 }, playerLook: "bonkle", ...payload } });
  let actors = [];
  s.renderHeroes = (_g, _rig, list) => { actors = list; };
  const frame = () => {
    const f = fakeCtx();
    s.render(f.ctx, 1, g);
    return { ...f, actors };
  };
  return { s, frame, run: (ms) => { for (let i = 0; i < Math.round((ms * 60) / 1000); i += 1) s.update(1 / 60); } };
};

await part("Result P1 actor", async () => {
  for (const on of [true, false]) {
    glowSave(on);
    const { frame } = await openResult();
    const p1 = frame().actors.find((a) => a.slot === "result-p1");
    say(p1?.glowUp === on, `Result P1 actor wears the glow-up: ${on ? "ON" : "OFF"}`, p1?.glowUp ?? null);
  }
});

await part("hero layer takes glowUp and trim", async () => {
  const { HeroLayer } = await import("../../../src/scenes/versus/versusHeroLayer.js");
  const layer = new HeroLayer();
  layer.available = true;
  layer.canvas = { style: {}, width: 1, height: 1 };
  layer.renderer = { setPixelRatio() {}, setSize() {}, render() {} };
  let now = 0;
  const frame = (entry) => layer.render({ width: 800, height: 400, dpr: 1, unitPx: 80, nowMs: (now += 1000 / 60), actors: [{ slot: "a", heroId: "bonkle", x: 100, y: 300, ...entry }] });
  frame({ glowUp: true });
  const actor = layer.actors.get("a");
  say(actor.rig.state.glowUp === true, "hero layer: an actor with glowUp true wears the look", actor.rig.state.glowUp);
  frame({ glowUp: false, trim: false }); // rig ON, a trim toward OFF: it swaps at the low point
  say(actor.motion.trimming === true, "hero layer: trim starts the trim moment", actor.motion.trimming);
  for (let i = 0; i < 40; i += 1) frame({ glowUp: false });
  say(actor.rig.state.glowUp === false && !actor.motion.trimming, "hero layer: the trim ends on the new look", actor.rig.state.glowUp);
  // two taps in one frame: the save is OFF again and the rig shows OFF; the trim must never show ON
  const looks = new Set();
  frame({ glowUp: false, trim: false });
  for (let i = 0; i < 40; i += 1) {
    frame({ glowUp: false });
    looks.add(actor.rig.state.glowUp);
  }
  say(!looks.has(true), "hero layer: a trim starts from the look of the rig (two taps in one frame never show ON)", [...looks]);
});

await part("match P1 rig", async () => {
  const { createTowerWorld } = await import("../../../src/tower/towerWorld.js");
  const { getHeroDef } = await import("../../../src/scenes/versus/versusHeroLayer.js");
  const renderer = () => ({ domElement: {}, info: { render: { calls: 0, triangles: 0 }, programs: [] }, compile() {}, render() {}, setPixelRatio() {}, setSize() {}, dispose() {}, forceContextLoss() {} });
  for (const on of [true, false]) {
    glowSave(on);
    const world = createTowerWorld([getHeroDef("bonkle"), getHeroDef("bonkle")], () => {}, { map: "tower", botRank: 0, makeRenderer: renderer });
    world.resize(891, 411, 1);
    world.resetRound(0);
    world.step(1 / 60, { moveX: 0, up: false, down: false, jumpEdge: false, shootEdge: false });
    const looks = world.fighters.map((f) => f.rig.state.glowUp);
    say(looks[0] === on && looks[1] === false, `match: P1 rig wears the glow-up ${on ? "ON" : "OFF"}, the bot (same creature) never`, looks);
    world.dispose?.();
  }
});

await part("glow-up card still", async () => {
  const { heroLayer } = await import("../../../src/scenes/versus/versusHeroLayer.js");
  const { drawCard, cardRect, cardStills } = await import("../../../src/ui/lanternCard.js");
  const { cardDef } = await import("../../../src/hero/lantern/cards.js");
  const calls = [];
  heroLayer.isAvailable = () => true;
  heroLayer.size = { width: 1, height: 1, dpr: 1 };
  heroLayer.snapshot = (def, pose, w, h, opts) => { calls.push({ id: def.id, pose, glowUp: Boolean(opts?.glowUp) }); return { width: w, height: h, close() {} }; };
  const state = normalizeProgress({ ...createProgress(), heroWins: { lug: 12 }, cards: ["moment.glowup.lug"] });
  drawCard(fakeCtx().ctx, cardDef("moment.glowup.lug"), state, cardRect(0, 0, 160), { px: 1 });
  drawCard(fakeCtx().ctx, cardDef("creature.lug"), state, cardRect(0, 0, 160), { px: 1 });
  cardStills.clear();
  say(calls[0]?.glowUp === true && calls[0]?.id === "lug", "card: the still of a glow-up card wears the glow-up", calls[0] ?? null);
  say(calls[1]?.glowUp === false, "card: the creature card keeps the plain look", calls[1] ?? null);
  const f = fakeCtx();
  drawCard(f.ctx, cardDef("creature.lug"), state, cardRect(0, 0, 160), { px: 1, dim: 0.5 });
  cardStills.clear();
  say(f.images[0] === 0.5, "card: drawCard takes a dim option for the picture", f.images);
});

await part("Star Road step 240", async () => {
  const step = ROAD.find((s) => s.stars === 240);
  const { itemName } = await import("../../../src/ui/itemNames.js");
  const { buildLantern } = await import("../../../src/hero/lantern/buildLantern.js");
  const { ROAD_CARDS } = await import("../../../src/hero/lantern/cards.js");
  const ok = step.kind === "hat" && !["none", "default"].includes(step.id);
  say(ok, "road step 240 is a cap that is not BARE or NO CAP", step);
  const rig = buildLantern(CREATURES[0]);
  rig.setCap(step.id);
  say(rig.state.cap === step.id, "road step 240: the cap has a shape on the rig", rig.state.cap);
  rig.dispose();
  say(!["BARE", "NO CAP"].includes(itemName("hat", step.id)), "road step 240: its name", itemName("hat", step.id));
  say(ROAD_CARDS.find((r) => r.id === "roadsEnd").items.includes(`hat:${step.id}`), "road end card names the new cap", ROAD_CARDS.find((r) => r.id === "roadsEnd").items);
});

await part("old save with hat:none", async () => {
  store.clear();
  const s = normalizeProgress({ ...createProgress(), stars: 260, unlocked: ["hat:none", "palette:bone"], equipped: { hero: "bonkle", hat: "none", palette: "default", map: "tower" } });
  say(s.equipped.hat === "none" && isUnlocked(s, "hat", "none"), "an old save with hat:none loads and keeps it", s.equipped);
  const { LockerScene } = await import("../../../src/scenes/LockerScene.js");
  saveProgress(normalizeProgress({ ...createProgress(), stars: 30 }));
  const l = new LockerScene();
  l.onEnter(game());
  l.renderHeroes = () => {};
  l.setTab?.("hat");
  let threw = null;
  try { l.render(fakeCtx().ctx, 1, game()); } catch (e) { threw = e.message; }
  say(threw === null, "the Locker CAPS tab draws for a new save", threw);
});

await part("Result fixes", async () => {
  glowSave(false);
  const { frame } = await openResult({ map: undefined });
  const head = frame().texts.find((t) => /VS /.test(t));
  say(head === "VS ROOKIE", "Result: no leading separator without a map", head);

  saveProgress({ ...createProgress(), cards: [...createProgress().cards, "moment.firstWin"], stars: 3 });
  const went = [];
  const scenes = new Map([["book", {}]]);
  const g = game({ scenes, switchScene: (name, p) => (went.push(name), name === "book" || name === "menu") });
  const r = await openResult({ progress: { starsFrom: 0, starsTo: 3, won: true, breakdown: [], unlocked: [], cards: ["moment.firstWin"], rankFrom: 0, rankTo: 0 } }, g);
  r.run(4000);
  const card = r.s.controls.find((c) => c.id === "card");
  card?.onPress(g);
  say(went.includes("book"), "Result: after the moment the big card opens the book", went);
  const noBook = await openResult({ progress: { starsFrom: 0, starsTo: 3, won: true, breakdown: [], unlocked: [], cards: ["moment.firstWin"], rankFrom: 0, rankTo: 0 } });
  noBook.run(4000);
  say(noBook.s.controls.find((c) => c.id === "card")?.disabled === true, "Result: the big card is disabled with no book scene");

  saveProgress({ ...createProgress(), cards: [...createProgress().cards, "moment.firstWin", "moment.flawless", "moment.rank2", "moment.wins10"], stars: 3 });
  const back = await openResult({ seen: true, progress: { starsFrom: 0, starsTo: 3, won: true, breakdown: [], unlocked: [], cards: ["moment.firstWin", "moment.flawless", "moment.rank2", "moment.wins10"], rankFrom: 0, rankTo: 0 } });
  const { heroLayer } = await import("../../../src/scenes/versus/versusHeroLayer.js");
  let made = 0;
  heroLayer.snapshot = (_d, _p, w, h) => { made += 1; return { width: w, height: h, close() {} }; };
  const perFrame = [];
  for (let i = 0; i < 6; i += 1) {
    made = 0;
    back.frame();
    perFrame.push(made);
    back.run(1000 / 60);
  }
  say(Math.max(...perFrame) <= 1 && perFrame.reduce((a, b) => a + b, 0) >= 3, "Result: back from the book makes one still a frame", perFrame);
});

for (const f of ["home-891-glow.png", "result-891-glow.png", "match-891-glow.png", "card-glowup.png"]) say(existsSync(`${DIR}/${f}`), `render ${f}`);

console.log(`${failed} failed`);
process.exit(failed ? 1 : 0);
