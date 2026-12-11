// Builds the self-contained mockups.html (fonts inlined) and renders every mockup to PNG.
// Usage: node render.mjs <repo root>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const repo = process.argv[2];
const out = join(repo, "harness/evidence/T-90");
const fontDir = (pkg) => join(repo, "node_modules/@fontsource", pkg, "files");
const faces = [
  ["Chakra Petch", "chakra-petch", 600], ["Chakra Petch", "chakra-petch", 700],
  ["Inter", "inter", 500], ["Inter", "inter", 600], ["Inter", "inter", 700],
];
const css = faces.map(([fam, pkg, w]) => {
  const b64 = readFileSync(join(fontDir(pkg), `${pkg}-latin-${w}-normal.woff2`)).toString("base64");
  return `@font-face{font-family:"${fam}";font-weight:${w};font-style:normal;src:url(data:font/woff2;base64,${b64}) format("woff2");}`;
}).join("\n");
const src = readFileSync(new URL("./mockups.src.html", import.meta.url), "utf8");
const htmlPath = join(out, "mockups.html");
writeFileSync(htmlPath, src.replace("/*FONTS*/", css));

const sizes = [[844, 390], [891, 411], [800, 360]];
// v1.0 (T-91): option 2 and Settings only. Option 1 PNGs stay as the v0.1 renders.
const shots = [
  ["home2", "mid", sizes], ["home2", "first", sizes], ["home2", "daily", sizes], ["home2", "all", sizes],
  ["settings", "mid", sizes], ["reset", "mid", sizes], ["privacy", "mid", sizes],
  ["settings", "mid", [[844, 390]], "&left=1", "settings-lefthanded"],
  ["home2", "mid", [[844, 390]], "&grid=1", "../T-91/grid-home-option2-mid"],
  ["settings", "mid", [[844, 390]], "&grid=1&left=1", "../T-91/grid-settings"],
];
const names = { home1: "home-option1", home2: "home-option2", settings: "settings", reset: "settings-reset-confirm", privacy: "settings-privacy" };
const browser = await chromium.launch();
for (const [screen, state, list, extra = "", name] of shots) {
  for (const [w, h] of list) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await page.goto(`${pathToFileURL(htmlPath).href}?screen=${screen}&state=${state}${extra}`);
    await page.waitForFunction(() => window.__done === true);
    const st = screen.startsWith("home") ? `-${state}` : "";
    const file = join(out, `${name ?? names[screen] + st}-${w}x${h}.png`);
    await page.screenshot({ path: file });
    console.log(file);
    await page.close();
  }
}
await browser.close();
