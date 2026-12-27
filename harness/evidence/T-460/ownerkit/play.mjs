// A player's hands for the game at http://localhost:8461/: the game's clock moves only while you act, so a slow
// browser and the time you take to look do not count against you. Use it from your own script:
//   import { open } from "/home/user/ownerkit/play.mjs";
//   const g = await open();                 // opens the game in a landscape phone screen, as a new player
//   const g = await open({ level: 37 });    // the same, as a player who has got as far as level 37 (any of 1 to 110):
//                                           // PLAY on the home screen starts that level
//   await g.tap(x, y);                      // a short tap at a screen point (844x390), then 0.2 s of game
//   await g.hold({ x, y }, ms);             // keep a finger down at a point for ms of game time
//   await g.play(ms, { left, right, up, down, jump, shoot, power }); // arrows held for ms of game time; jump, shoot
//                                           // and power are one press each at the start (Space, F, E)
//   await g.shot(path);                     // screenshot
//   await g.close();
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire("/home/user/Andr_gme/package.json");
const { chromium } = require("playwright");
const HELD = { left: "ArrowLeft", right: "ArrowRight", up: "ArrowUp", down: "ArrowDown" };
const PRESSED = { jump: "Space", shoot: "KeyF", power: "KeyE" };
const saves = JSON.parse(readFileSync(new URL("./saves.json", import.meta.url)));
export async function open({ level = 1, url = "http://localhost:8461/" } = {}) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  await page.route(/play-counts/, (r) => r.abort());
  if (level > 1) await page.addInitScript((save) => { if (!localStorage.getItem("bullet-dodge-arena:progress_v1")) localStorage.setItem("bullet-dodge-arena:progress_v1", save); }, JSON.stringify(saves[level]));
  await page.clock.install();
  await page.goto(url);
  // install() alone lets the clock run in real time: without this the game goes on while the player looks.
  await page.clock.pauseAt(Date.now() + 1000);
  const run = async (ms) => { for (let t = 0; t < ms; t += 50) await page.clock.runFor(50); };
  await run(1500);
  await new Promise((r) => setTimeout(r, 2500)); // the pictures load in real time
  await run(1500);
  return {
    page,
    run,
    async tap(x, y) { await page.touchscreen.tap(x, y); await run(200); },
    async hold({ x, y }, ms) {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
      await run(ms);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await run(50);
    },
    async play(ms, keys = {}) {
      const down = Object.keys(keys).filter((k) => keys[k] && HELD[k]);
      for (const k of down) await page.keyboard.down(HELD[k]);
      for (const k of Object.keys(keys).filter((k) => keys[k] && PRESSED[k])) await page.keyboard.press(PRESSED[k]);
      await run(ms);
      for (const k of down) await page.keyboard.up(HELD[k]);
    },
    async shot(path) { await page.screenshot({ path }); },
    async close() { await browser.close(); },
  };
}
