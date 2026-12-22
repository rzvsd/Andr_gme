// T-215 browser check: the Lantern Book in headless Chrome, with the game loop on a scripted 60 Hz clock (software
// WebGL runs below real time). Draw readout, text checks, the cost of one still, and the pictures.
// npx vite --config harness/evidence/T-215/vite.mjs   then   node harness/evidence/T-215/browser.mjs [name] [out dir] [url]
import { writeFileSync } from "node:fs";
import { openChrome } from "../T-206/cdp.mjs";

const [name = "try-1-browser", DIR = "harness/evidence/T-215", base = "http://127.0.0.1:5187/"] = process.argv.slice(2);

// Runs in the page once: stops the real clock and puts the helpers on `T`.
async function setup() {
  const P = await import("/src/config/progress.js");
  const C = await import("/src/hero/lantern/cards.js");
  const H = await import("/src/scenes/versus/versusHeroLayer.js");
  const g = window.__game;
  cancelAnimationFrame(g.rafId);
  window.requestAnimationFrame = () => 0;
  const real = performance.now.bind(performance);
  let clock = (g.lastTime = real());
  performance.now = () => clock;
  const canvas = document.getElementById("game-canvas");
  const proto = CanvasRenderingContext2D.prototype;
  const T = (window.T = {
    g, P, C, H, real, L: window.__heroLayer,
    get scene() { return g.currentScene; },
    // A save with the cards its numbers earn, then the scene `to` with `payload`.
    save({ hero, ...state } = {}) {
      localStorage.clear();
      const s = { ...P.createProgress(), ...state };
      if (hero) s.equipped = { ...s.equipped, hero };
      P.saveProgress({ ...s, cards: C.cardsEarned(s) });
    },
    go(state, payload = { back: { scene: "menu" } }, to = "book") {
      T.save(state);
      g.switchScene(to, payload);
      g.accumulator = 0;
    },
    frame() { g.loop((clock += 1000 / 60 + 1e-6)); },
    frames(n) { for (let i = 0; i < n; i += 1) T.frame(); },
    // One frame with its draw calls: pictures on the 2D canvas (drawImage), cards that show, and the WebGL draw calls
    // of the hero layer with the draw calls of its one rig.
    readout() {
      let quads = 0;
      const old = proto.drawImage;
      proto.drawImage = function (...a) { if (this.canvas === canvas) quads += 1; return old.apply(this, a); };
      T.frame();
      proto.drawImage = old;
      const s = T.scene;
      const shown = s.box.shelves.reduce((n, sh) => n + sh.cards.length, 0);
      const actor = T.L.actors.get("book-card");
      const onStage = actor && actor.place.position.x > 0;
      return { shown, open: s.opened ? 1 : 0, quads, sceneQuads: s.quads, rigs: T.L.actors.size, rigOnStage: Boolean(onStage), webgl: T.L.renderer.info.render.calls, rigCalls: actor ? actor.rig.stats().calls : 0 };
    },
    // Every text of this frame: under 11 px, a bad word, or two texts that touch (only texts inside the screen; with a
    // card open, only the texts drawn over the dark cover).
    words() {
      const list = [];
      const old = proto.fillText;
      let cover = -1;
      const fill = proto.fillRect;
      proto.fillRect = function (x, y, w, h) { if (w >= 891 && h >= 411 && this.canvas === canvas && list.length) cover = list.length - 1; return fill.call(this, x, y, w, h); };
      proto.fillText = function (t, x, y) {
        const m = this.measureText(t);
        const tr = this.getTransform();
        const k = tr.a; // design px -> canvas px
        list.push({ t, px: Number(this.font.match(/([\d.]+)px/)[1]), x0: x - m.actualBoundingBoxLeft, x1: x + m.actualBoundingBoxRight, y0: y - m.actualBoundingBoxAscent, y1: y + m.actualBoundingBoxDescent, sy: (tr.f + y * tr.d) / k });
        old.call(this, t, x, y);
      };
      T.frame();
      proto.fillText = old;
      proto.fillRect = fill;
      const shown = list.slice(cover + 1).filter((a) => a.y1 <= 411 && a.y0 >= 0 && a.t.trim());
      const hit = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
      const bad = list.filter((a) => a.px < 11 || /\?|undefined|NaN|null/.test(a.t)).map((a) => a.t);
      shown.forEach((a, i) => shown.slice(i + 1).forEach((b) => { if (hit(a, b)) bad.push(`${a.t} / ${b.t}`); }));
      return { n: list.length, texts: shown.map((a) => a.t), bad };
    },
    tapAt(x, y) {
      const k = T.scene.transform;
      const at = { clientX: k.offsetX + x * k.scale, clientY: k.offsetY + y * k.scale, pointerId: 1, pointerType: "touch", bubbles: true, cancelable: true };
      for (const type of ["pointerdown", "pointerup"]) canvas.dispatchEvent(new PointerEvent(type, at));
    },
    tap(id) {
      const r = T.scene.controls.find((c) => c.id === id).rect;
      T.tapAt(r.x + r.width / 2, r.y + r.height / 2);
    },
    // A finger drag in design px, through the canvas, over `n` frames.
    drag(x0, y0, x1, y1, n = 8) {
      const k = T.scene.transform;
      const at = (x, y) => ({ clientX: k.offsetX + x * k.scale, clientY: k.offsetY + y * k.scale, pointerId: 1, pointerType: "touch", bubbles: true, cancelable: true });
      canvas.dispatchEvent(new PointerEvent("pointerdown", at(x0, y0)));
      for (let i = 1; i <= n; i += 1) { canvas.dispatchEvent(new PointerEvent("pointermove", at(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n))); T.frame(); }
      canvas.dispatchEvent(new PointerEvent("pointerup", at(x1, y1)));
    },
    // The real time of one still at a size, median of 5, in ms (software WebGL: slower than a phone GPU).
    stillCost(id, pose, w, h) {
      const def = H.getHeroDef(id);
      const out = [];
      for (let i = 0; i < 5; i += 1) {
        const a = real();
        const bitmap = T.L.snapshot(def, pose, w, h);
        out.push(real() - a);
        bitmap?.close();
      }
      out.sort((a, b) => a - b);
      return +out[2].toFixed(1);
    },
    // The real time of each of the first n frames after the book opens.
    frameCosts(n) {
      const out = [];
      for (let i = 0; i < n; i += 1) { const a = real(); T.frame(); out.push(+(real() - a).toFixed(1)); }
      return out;
    },
  });
}

const MID = { stars: 45, wins: 4, heroWins: { bonkle: 3, fizz: 1 }, bestRank: 1, dailyPlays: 2, met: ["poff"], mapMatches: { tower: 6 } };
const FULL = {
  hero: "lug", stars: 300, wins: 120, flawless: 2, dailyPlays: 40, dailyWins: 9, goalsDone: 60, bestRank: 5, met: ["tuft"],
  heroWins: { taper: 1, bonkle: 60, lug: 12, fizz: 3, poff: 2, glint: 1, dottle: 4 }, eggs: ["tower.mug", "tower.chair", "depot.forklift", "depot.chicken", "spire.cuckoo", "spire.clock"],
};
const SAVES = { fresh: {}, mid: MID, full: FULL };
const settled = 40; // frames: every picture of a page is made by then (one a frame)
const quadsOk = (v) => v.quads === v.shown + v.open * (v.rigOnStage ? 0 : 1) && v.sceneQuads === v.quads;
const clean = (v) => v.bad.length === 0 && v.texts.length > 5;

const lines = [];
const start = Date.now();
const say = (text) => { console.log(((Date.now() - start) / 1000).toFixed(0).padStart(4), text); lines.push(text); };
let failed = 0;
const check = (ok, what, value) => { if (!ok) failed += 1; say(`${ok ? "PASS" : "FAIL"}  ${what}: ${JSON.stringify(value)}`); };
const run = async (page, what, code, rule, file) => {
  let value;
  let ok = false;
  try { value = await page.evaluate(code); ok = Boolean(rule(value)); } catch (error) { value = error.message; }
  check(ok, what, value);
  if (file) await page.shot(`${DIR}/${name}-${file}.png`);
  return value;
};

const page = await openChrome();
try {
  for (const [width, height] of [[891, 411], [844, 390]]) {
    await page.size(width, height, 2);
    await page.open(base, "window.__game?.running && window.__heroLayer?.renderer");
    await page.evaluate(`(${setup})()`);
    const at = `${width}x${height}`;
    for (const [save, state] of Object.entries(SAVES)) {
      await run(page, `${at} ${save} save, CREATURES: draw readout`, `T.go(${JSON.stringify(state)}), T.frames(${settled}), T.readout()`, (v) => quadsOk(v) && v.rigs === 0 && v.webgl === 0 && v.shown > 0);
      await run(page, `${at} ${save} save, CREATURES: texts`, `T.words()`, clean, `${width}-${save}`);
      if (width === 891) await run(page, `${at} ${save} save, MOMENTS: draw readout and texts`, `T.tap("tab:moments"), T.frames(${settled}), { ...T.readout(), ...T.words() }`, (v) => quadsOk(v) && v.rigs === 0 && clean(v), save === "mid" ? `${width}-${save}-moments` : null);
    }
    if (width !== 891) continue;

    // The open card: one live rig and one quad per card that shows.
    await run(page, `${at} full save, Bonkle open (GLOW): one rig plus one quad per card`, `T.go(${JSON.stringify(FULL)}), T.frames(${settled}), T.tap("card:creature.bonkle"), T.frames(30), T.readout()`, (v) => quadsOk(v) && v.rigs === 1 && v.rigOnStage && v.webgl === v.rigCalls && v.rigCalls > 0);
    await run(page, `${at} full save, Bonkle open: texts`, `T.words()`, (v) => v.bad.length === 0 && v.texts.includes("USE") && v.texts.includes("LIKES: thunderstorms"), `${width}-full-open-lit`);
    await run(page, `${at} full save, USE on Bonkle`, `T.tap("use"), T.frame(), [T.P.loadProgress().equipped.hero, T.words().texts.includes("ON")]`, (v) => v[0] === "bonkle" && v[1]);
    await run(page, `${at} the card turns back to its front: the rig leaves the stage`, `T.tap("open"), T.frames(25), T.readout()`, (v) => quadsOk(v) && !v.rigOnStage);
    await run(page, `${at} a tap beside the card closes it`, `T.tapAt(80, 300), T.frame(), [T.scene.opened, T.L.actors.size]`, (v) => v[0] === null && v[1] === 0);
    await run(page, `${at} mid save, an unlit card open: no rig, no USE`, `T.go(${JSON.stringify(MID)}), T.frames(${settled}), T.drag(500, 380, 500, 80), T.drag(500, 380, 500, 80), T.frames(5), T.tap("card:creature.dottle"), T.frames(30), { ...T.readout(), ...T.words() }`, (v) => quadsOk(v) && v.rigs === 0 && v.bad.length === 0 && v.texts.includes("LIGHT IT UP: REACH 80 STARS") && !v.texts.includes("USE"), `${width}-mid-open-unlit`);
    await run(page, `${at} full save, MOMENTS: a shelf scrolls sideways and snaps to a card`, `T.go(${JSON.stringify(FULL)}), T.tap("tab:moments"), T.frames(${settled}), T.drag(600, 130, 430, 132), T.frames(30), [T.scene.scrollX[0], T.readout()]`, (v) => v[0] === 200 && quadsOk(v[1]), `${width}-full-moments-scrolled`);

    // From the Locker and from the Result screen.
    await run(page, `${at} Locker: LANTERN BOOK opens the book, BACK comes back`, `T.go(${JSON.stringify(MID)}, undefined, "locker"), T.frames(5), T.tap("book"), T.frames(${settled}), [T.g.currentSceneName, (T.tap("back"), T.g.currentSceneName)]`, (v) => v.join() === "book,locker");
    await run(page, `${at} Locker with the book button: texts`, `T.frames(5), T.words()`, (v) => v.bad.length === 0 && v.texts.includes("LANTERN BOOK"), `${width}-locker`);
    await run(page, `${at} Result: a small card opens the book at it, BACK goes back to the Result as it ended`, `(() => {
      T.save({ stars: 6 });
      const { state, summary } = T.P.recordMatch(T.P.loadProgress(), { won: true, playerScore: 3, botScore: 0, rounds: [true, true, true], botHero: "taper" });
      T.P.saveProgress(state);
      T.g.switchScene("game_over", { progress: summary, map: "tower", botRank: 0, playerLook: state.equipped.hero, stats: { p1Kills: 3, p2Kills: 0 } });
      T.frames(200);
      T.tap("face:0");
      T.frames(${settled});
      const inBook = [T.g.currentSceneName, T.scene.opened?.card.id];
      return { inBook, ...T.readout(), back: (T.tap("back"), T.tap("back"), T.frames(2), [T.g.currentSceneName, T.scene.seen]) };
    })()`, (v) => v.inBook[0] === "book" && v.inBook[1] && v.back.join() === "game_over,true", null);

    // The cost of one still, and the first frames of a page (one new picture a frame).
    const cost = await run(page, `${at} the cost of one still, median of 5 (ms, software WebGL)`, `({ grid: T.stillCost("bonkle", "win", 120, 160), open: T.stillCost("bonkle", "win", 360, 480), unlit: T.stillCost("taper", "unlit", 120, 160) })`, (v) => v.grid > 0);
    await run(page, `${at} the first frames of the full MOMENTS page (real ms each, one new picture a frame)`, `T.go(${JSON.stringify(FULL)}), T.tap("tab:moments"), T.frameCosts(16)`, (v) => v.length === 16);
    void cost;
  }
  check(page.errors.length === 0, "no page errors", page.errors);
} finally {
  page.close();
}
writeFileSync(`${DIR}/${name}.log`, `# T-215 browser check (headless Chrome, software WebGL, scripted 60 Hz clock)\n${lines.join("\n")}\n${failed ? `${failed} FAILED` : "ALL PASS"}\n`);
console.log(failed ? `${failed} FAILED` : "ALL PASS");
process.exit(failed ? 1 : 0);
