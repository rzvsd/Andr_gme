// Stills of the champion entrance with the real renderer: node harness/evidence/T-395/shoot.cjs (dev server on 5173)
const { chromium } = require("playwright");
const out = __dirname;
(async () => {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage({ viewport: { width: 844, height: 390 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  const shots = process.argv[2] ? JSON.parse(process.argv[2]) : [
    ["krag", 1, 0.1, "1-start"], ["krag", 1, 0.4, "2-landing"], ["krag", 1, 0.95, "3-roar"], ["krag", 1, 1.6, "4-after"],
    ["zorg", 3, 0.42, "5-zorg3-landing"], ["maw", 3, 1.0, "6-maw3-roar"], ["frost", 2, 0.9, "7-frost2-roar"],
  ];
  for (const [id, tier, sec, name] of shots) {
    await page.goto(`http://localhost:5173/harness/evidence/T-395/lab/index.html?still&id=${id}&tier=${tier}`);
    await page.waitForFunction(() => window.__ready);
    await page.evaluate(() => window.__ready());
    await page.waitForTimeout(400);
    const entering = await page.evaluate((s) => window.__seek(s), sec);
    await page.waitForTimeout(150);
    await page.screenshot({ path: `${out}/${name}.png` });
    console.log(name, id, tier, sec, "entering:", entering);
  }
  console.log("errors:", errors.length ? errors : "none");
  await browser.close();
})();
