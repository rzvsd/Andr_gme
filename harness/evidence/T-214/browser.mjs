// T-214 browser check: the Result screen after real `recordMatch` results, in headless Chrome, with the game loop on a
// scripted 60 Hz clock (software WebGL runs below real time).
// npx vite --config harness/evidence/T-213/vite.mjs   then   node harness/evidence/T-214/browser.mjs [name] [out dir] [url] [part]
// part: "screens" (the cases and pictures at both sizes), "timing" (frame logs, light, taps, memory) or both (default).
import { writeFileSync } from "node:fs";
import { openChrome } from "../T-206/cdp.mjs";

const [name = "try-1-browser", DIR = "harness/evidence/T-214", base = "http://127.0.0.1:5188/", part = "both"] = process.argv.slice(2);

// Runs in the page once: stops the real clock and puts the helpers on `T`.
async function setup() {
  const P = await import("/src/config/progress.js");
  const R = await import("/src/scenes/GameOverScene.js");
  const { CARDS } = await import("/src/hero/lantern/cards.js");
  const g = window.__game;
  cancelAnimationFrame(g.rafId);
  window.requestAnimationFrame = () => 0;
  const real = performance.now.bind(performance);
  let clock = (g.lastTime = real());
  performance.now = () => clock;
  const canvas = document.getElementById("game-canvas");
  const read = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true });
  const T = (window.T = {
    g, P, R, CARDS, real, scene: g.scenes.get("game_over"), L: window.__heroLayer,
    // The Result screen after a match. state: the save before it. match: the result. cards: more cards that are new.
    go({ state = {}, match = {}, cards = [], refuse = false, reduce = false } = {}) {
      localStorage.clear();
      P.saveProgress({ ...P.createProgress(), ...state, newCards: cards });
      const { state: after, summary } = P.recordMatch(P.loadProgress(), { won: true, playerScore: 3, botScore: 1, rounds: [true, false, true, true], botHero: "taper", ...match });
      after.cards = [...new Set([...after.cards, ...cards])];
      const set = Storage.prototype.setItem;
      if (refuse) Storage.prototype.setItem = () => { throw new DOMException("full", "QuotaExceededError"); };
      P.saveProgress(after);
      Storage.prototype.setItem = set;
      const won = summary.won;
      g.switchScene("game_over", { progress: summary, map: "tower", botRank: 0, daily: Boolean(match.daily), playerLook: after.equipped.hero, stats: { p1Kills: won ? 3 : 1, p2Kills: won ? 1 : 3 } });
      if (reduce) { T.scene.reduceFlashing = true; T.scene.times = R.cardTimes(T.scene.guest, true); } // the settings drop the flag on this branch
      g.accumulator = 0;
      return summary.cards;
    },
    frame() { g.loop((clock += 1000 / 60 + 1e-6)); },
    to(ms) { for (let i = 0; T.scene.cardMs < ms - 1 && i < 600; i += 1) T.frame(); return T.scene.cardMs; },
    // The same without drawing until the last 10 frames: for pictures of the end state.
    skip(ms) { while (T.scene.cardMs < ms - 167) T.scene.update(1 / 60); return T.to(ms); },
    guest() { const a = T.L.actors.get("result-guest"); const u = T.L.camera.right / T.scene.width; return a ? { x: a.place.position.x / u, y: -a.place.position.y / u } : null; },
    // Relative luminance of the 2D canvas (and of the creatures too with `hero`) in a rect of the design box: mean, 99 % and most.
    light(r, hero = false) {
      const k = T.scene.transform; const p = g.dpr;
      const [x, y, w, h] = [k.offsetX + r.x * k.scale, k.offsetY + r.y * k.scale, r.width * k.scale, r.height * k.scale].map((v) => Math.round(v * p));
      Object.assign(read.canvas, { width: w, height: h });
      read.drawImage(canvas, -x, -y);
      if (hero) { T.L.renderer.render(T.L.scene, T.L.camera); read.drawImage(T.L.canvas, -x, -y); }
      const d = read.getImageData(0, 0, w, h).data;
      const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
      const out = [];
      for (let i = 0; i < d.length; i += 4) out.push(0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]));
      out.sort((a, b) => a - b);
      const round = (v) => +v.toFixed(3);
      return { mean: round(out.reduce((a, b) => a + b, 0) / out.length), p99: round(out[Math.floor(out.length * 0.99)]), most: round(out.at(-1)) };
    },
    // Every text of this frame with its measured box: texts that touch each other, leave the design box or are under 11 px.
    words() {
      const list = [];
      const proto = CanvasRenderingContext2D.prototype;
      const old = proto.fillText;
      proto.fillText = function (t, x, y) {
        const m = this.measureText(t);
        if (this.globalAlpha > 0.01) list.push({ t, px: Number(this.font.match(/([\d.]+)px/)[1]), x0: x - m.actualBoundingBoxLeft, x1: x + m.actualBoundingBoxRight, y0: y - m.actualBoundingBoxAscent, y1: y + m.actualBoundingBoxDescent });
        old.call(this, t, x, y);
      };
      T.frame();
      proto.fillText = old;
      const hit = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
      const bad = list.filter((a) => a.px < 11 || a.x0 < 40 || a.x1 > 851 || a.y0 < 14 || a.y1 > 389 || /\?|undefined|NaN/.test(a.t)).map((a) => a.t);
      list.forEach((a, i) => list.slice(i + 1).forEach((b) => { if (a.t !== b.t && hit(a, b)) bad.push(`${a.t} / ${b.t}`); }));
      return { texts: list.map((a) => a.t), bad };
    },
    // A pointer down and up on the canvas in the middle of a control.
    tap(id) {
      const r = T.scene.controls.find((c) => c.id === id).rect;
      const k = T.scene.transform;
      const at = { clientX: k.offsetX + (r.x + r.width / 2) * k.scale, clientY: k.offsetY + (r.y + r.height / 2) * k.scale, pointerId: 1, pointerType: "touch", bubbles: true, cancelable: true };
      for (const type of ["pointerdown", "pointerup"]) canvas.dispatchEvent(new PointerEvent(type, at));
    },
    // One line per frame: the moment, the guest, the light of the card, and the real time of the frame.
    log(end) {
      const rows = [];
      while (T.scene.cardMs < end) {
        const a = T.real();
        T.frame();
        const cost = T.real() - a;
        const ms = T.scene.cardMs;
        const m = R.cardMoment(ms, T.scene.reduceFlashing);
        const guest = T.guest();
        rows.push({ ms: +ms.toFixed(1), ...(ms >= 0 ? Object.fromEntries(Object.entries(m).map(([k, v]) => [k, +v.toFixed(5)])) : {}), guest: guest && [Math.round(guest.x), Math.round(guest.y)], lum: ms >= 0 && ms <= 600 ? T.light(T.scene.box.card).mean : undefined, frame: +cost.toFixed(1) });
      }
      return rows;
    },
  });
}

const firstWin = "T.go()";
const many = `T.go({ state: { stars: 6 }, match: { botScore: 0, rounds: [true, true, true] } })`; // Fizz, FIRST WIN, FLAWLESS, SCOUT, FIRST STEPS
const clean = (v) => v.bad.length === 0 && v.texts.length > 5;
// [what, code, rule, picture, only at 891 x 411]
const CHECKS = [
  ["0 new cards", `T.go({ state: { stars: 11, wins: 2, heroWins: { bonkle: 2 }, cards: ["creature.bonkle", "creature.lug", "creature.fizz", "moment.firstWin", "moment.rank2", "road.firstSteps"], unlocked: ["hero:fizz", "hat:beanie", "palette:mint"], bestRank: 1 } }), T.skip(3000), { n: T.scene.cards.length, ...T.words() }`, (v) => clean(v) && v.n === 0, "none"],
  ["1 new card, not a creature", `T.go({ state: { stars: 13, wins: 2, heroWins: { bonkle: 2 }, cards: ["creature.bonkle", "creature.lug", "creature.fizz", "moment.firstWin", "moment.rank2", "road.firstSteps"], unlocked: ["hero:fizz", "hat:beanie", "palette:mint"], bestRank: 1 } }), T.skip(3000), { n: T.scene.cards.map((c) => c.id), ...T.words() }`, (v) => clean(v) && v.n.join() === "road.depot", "one"],
  ["first win: the light-up at 400 ms", `${firstWin}, T.to(400), T.words()`, (v) => v.bad.length === 0, "creature-0400", true],
  ["first win: the turn at 650 ms", `T.to(650), T.scene.cardMs`, (v) => v < 700, "creature-0650", true],
  ["first win: the guest on its way at 1250 ms", `T.to(1250), T.guest()`, (v) => v.x > 250 && v.x < 700, "creature-1250", true],
  ["first win: the end", `${firstWin}, T.to(3000), { ...T.words(), actors: T.L.actors.size }`, (v) => clean(v) && v.actors === 2 && v.texts.includes("PLAY IT"), "creature-end"],
  ["5 new cards: the end", `${many}, T.skip(3000), { n: T.scene.cards.length, faces: T.scene.box.faces.length, ...T.words() }`, (v) => clean(v) && v.n === 5 && v.faces === 4, "five"],
  ["more than 5 new cards", `T.go({ cards: ["secret.tower.mug", "secret.tower.chair", "secret.tower.all", "secret.depot.chicken", "daily.duels1"] }), T.skip(3000), { n: T.scene.cards.length, ...T.words() }`, (v) => clean(v) && v.texts.some((t) => /^\+\d/.test(t)), "many", true],
  ["a small card takes the big place, the guest stays", `T.scene.pressFace(T.g, 2), T.frame(), T.frame(), { card: T.scene.cards[0].id, guest: T.guest().x, ...T.words() }`, (v) => clean(v) && !v.card.startsWith("creature")],
  ["a lost match that gives Taper", `T.go({ state: { stars: 39, wins: 1, cards: ["creature.bonkle", "creature.lug", "creature.fizz", "moment.firstWin", "road.firstSteps", "road.depot", "road.capStand"], unlocked: ["hero:fizz"] }, match: { won: false } }), T.skip(3000), { n: T.scene.cards.map((c) => c.id), ...T.words() }`, (v) => clean(v) && v.n.includes("creature.taper"), "loss", true],
  ["a save the phone refuses", `T.go({ state: { stars: 3 }, refuse: true }), T.skip(3000), T.words()`, (v) => clean(v) && v.texts.includes("NOT SAVED ON THIS PHONE") && !v.texts.includes("NEW"), "not-saved", true],
  ["reduceFlashing at 200 ms: the card and the guest fade in", `T.go({ reduce: true }), T.to(200), { g: T.guest(), ...T.words() }`, (v) => v.bad.length === 0 && Math.abs(v.g.x - 222) < 1, "reduce-0200", true],
  ["the daily result", `T.go({ match: { daily: true } }), T.skip(3000), T.words()`, (v) => clean(v) && v.texts.includes("SHARE")],
  ["every next-card line fits in 300 px, with its longest", `(() => {
      const c = T.g.ctx; const all = T.CARDS.filter((x) => x.ready); const out = []; const base = T.P.createProgress(); c.font = "600 11px Inter"; c.letterSpacing = "1px";
      for (const one of all) for (const part of [0, 0.5]) { // only this card is open
        const s = { ...base, stars: 0, cards: all.filter((x) => x !== one).map((x) => x.id), unlocked: all.filter((x) => x !== one && x.kind === "creature").map((x) => "hero:" + x.creature) };
        if (one.kind === "creature") s.cards = s.cards.filter((id) => id !== one.id);
        if (part) { const n = Math.floor(one.target / 2); Object.assign(s, { stars: n, wins: n, dailyPlays: n, goalsDone: n, heroWins: { [one.creature ?? "bonkle"]: n } }); }
        const line = T.R.nextCardLine(s); if (line) out.push([Math.round(c.measureText(line).width), line]);
      }
      c.letterSpacing = "0px"; out.sort((a, b) => b[0] - a[0]); return { n: new Set(out.map((o) => o[1])).size, longest: out.slice(0, 3) }; })()`, (v) => v.n > 20 && v.longest[0][0] <= 300, null, true],
];

const lines = [];
const start = Date.now();
const say = (text) => { console.log(((Date.now() - start) / 1000).toFixed(0).padStart(4), text); lines.push(text); };
let failed = 0;
const check = (ok, what, value) => { if (!ok) failed += 1; say(`${ok ? "PASS" : "FAIL"}  ${what}: ${JSON.stringify(value)}`); };
const page = await openChrome();
try {
  for (const [width, height] of [[891, 411], [844, 390]]) {
    await page.size(width, height, 2);
    await page.open(base, "window.__game?.running && window.__heroLayer?.renderer");
    await page.evaluate(`(${setup})()`);
    for (const [what, code, rule, file, once] of part === "timing" ? [] : CHECKS) {
      if (once && width !== 891) continue;
      let value;
      let ok = false;
      try { value = await page.evaluate(code); ok = Boolean(rule(value)); } catch (error) { value = error.message; }
      check(ok, `${width}x${height} ${what}`, value);
      if (file) await page.shot(`${DIR}/${name}-${width}-${file}.png`);
    }
    // A tap on REMATCH at points of the moment. The first 800 ms are the input guard, 400 ms into the moment.
    const went = [];
    if (part === "screens") continue;
    const points = width === 891 ? [450, 700, 1000, 1250, 1600, 2100] : [700, 1250];
    for (const ms of points) {
      await page.evaluate(`${firstWin}, T.skip(${ms}), 1`);
      went.push(await page.evaluate(`T.tap("rematch"), T.g.currentSceneName`));
    }
    check(went.every((s) => s === "versus"), `${width}x${height} a tap on REMATCH at ${points.join(", ")} ms`, went);
    if (width !== 891) continue;
    await page.size(width, height, 1); // the readings below read every pixel back, so 1 px per css px
    await page.evaluate("T.g.handleResize(), 1");

    await page.evaluate(`${firstWin}, T.to(700), 1`);
    const skipped = await page.evaluate(`T.tap("card"), [T.scene.cardMs, T.g.currentSceneName]`);
    check(skipped.join() === "2000,game_over", "a tap on the card at 700 ms goes to the end", skipped);

    for (const reduce of [false, true]) {
      const rows = await page.evaluate(`(T.go({ reduce: ${reduce} }), T.log(${reduce ? 700 : 2300}))`);
      writeFileSync(`${DIR}/${name}-frames${reduce ? "-reduce" : ""}.log`, `# first win, 891x411, one row per frame, scripted 60 Hz. frame: real ms in software WebGL, the first rows make the pictures.\n${rows.map((r) => JSON.stringify(r)).join("\n")}\n`);
      const on = rows.filter((r) => r.ms >= 0);
      const first = (f) => on.find(f)?.ms;
      const times = reduce ? { shown: first((r) => r.alpha === 1) } : { slideEnd: first((r) => r.slide === 0), lightEnd: first((r) => r.light === 1), turnEnd: first((r) => r.turn === 1), settleEnd: first((r) => r.turn === 1 && r.lift === 0), stepEnd: first((r) => r.step === 1), end: first((r) => r.back === 1) };
      const want = reduce ? { shown: 400 } : { slideEnd: 250, lightEnd: 550, turnEnd: 850, settleEnd: 1000, stepEnd: 1500, end: 2000 };
      check(Object.keys(want).every((k) => times[k] >= want[k] - 1 && times[k] < want[k] + 17), `frame log, reduceFlashing ${reduce}: ms at which each part ends`, times);
      const lit = on.filter((r) => (reduce ? r.ms <= 400 : r.ms >= 250 && r.ms <= 550)).map((r) => r.lum);
      const drop = Math.max(0, ...lit.slice(1).map((v, i) => lit[i] - v));
      check(drop <= 0.003, `light of the card only rises in the ${reduce ? "fade" : "light-up"}, reduceFlashing ${reduce}: from, to, largest drop`, [lit[0], lit.at(-1), +drop.toFixed(4)]);
      const cost = on.map((r) => r.frame).sort((a, b) => a - b);
      say(`      real ms per frame in the moment, software WebGL: middle ${cost[cost.length >> 1]}, most ${cost.at(-1)}; before it: most ${Math.max(...rows.filter((r) => r.ms < 0).map((r) => r.frame))}`);
    }
    const light = await page.evaluate(`(${firstWin}, (() => { const most = { mean: 0, p99: 0, most: 0 }; while (T.scene.cardMs < 2300) { for (let i = 0; i < 4; i += 1) T.frame(); if (T.scene.cardMs > 250) for (const [k, v] of Object.entries(T.light(T.scene.box.card))) most[k] = Math.max(most[k], v); } return { card: most, rematch: T.light(T.scene.box.primary), cardWithGuestAt1100: (T.go(), T.to(1100), T.light(T.scene.box.card, true)) }; })())`);
    check(light.card.mean < light.rematch.mean / 4 && light.card.most < light.rematch.most, "luminance of the 2D canvas, most over the moment (every 4th frame): card against REMATCH; the guest on the hero layer is not in it", light);
    const leak = await page.evaluate(`(() => { const m = () => ({ ...T.L.renderer.info.memory }); const run = () => { ${firstWin}; T.skip(2300); T.g.switchScene("menu"); T.frame(); T.frame(); }; run(); const a = m(); for (let i = 0; i < 4; i += 1) run(); return [a, m()]; })()`);
    check(JSON.stringify(leak[0]) === JSON.stringify(leak[1]), "GPU memory after 1 and after 5 Result screens", leak);
  }
  const bad = page.errors.map((e) => e.replace(/https?:\/\/\S+/g, "<url>")).filter((e) => !/\[storage\] Failed to save/.test(e)); // the refused save warns on purpose
  check(!bad.length, "page errors and warnings", [...new Set(bad)].slice(0, 5));
} finally {
  page.close();
}
say(`${failed} failed`);
writeFileSync(`${DIR}/${name}.log`, `${lines.join("\n")}\n`);
process.exit(failed ? 1 : 0);
