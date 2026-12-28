// Draws every icon file from docs/store/icon.svg. Needs Playwright (not a dependency of the game).
//   node scripts/make-icons.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright");
const root = fileURLToPath(new URL("..", import.meta.url));
const svg = readFileSync(`${root}docs/store/icon.svg`, "utf8");
const RES = "android/app/src/main/res/mipmap-";
const DENSITIES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

// box: the part of the drawing that is shown. The launcher shows the middle 72 of the 108 units of the
// adaptive foreground, so that file holds the same picture with half as much night again around it.
const FULL = "76 66 452 452";
const ADAPTIVE = "-37 -47 678 678";

const files = [
  { file: "docs/store/icon-512.png", size: 512, box: FULL },
  { file: "site/media/icon.png", size: 192, box: FULL, radius: "22%" },
];
for (const [name, k] of Object.entries(DENSITIES)) {
  files.push({ file: `${RES}${name}/ic_launcher.png`, size: 48 * k, box: FULL, radius: "22%" });
  files.push({ file: `${RES}${name}/ic_launcher_round.png`, size: 48 * k, box: FULL, radius: "50%" });
  files.push({ file: `${RES}${name}/ic_launcher_foreground.png`, size: 108 * k, box: ADAPTIVE });
}

const browser = await chromium.launch();
for (const { file, size, box, radius } of files) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  const drawing = svg.replace(FULL, box).replace('width="1024" height="1024"', `width="${size}" height="${size}"`);
  await page.setContent(`<style>*{margin:0}svg{display:block;border-radius:${radius || 0}}</style>${drawing}`);
  writeFileSync(root + file, await page.screenshot({ omitBackground: Boolean(radius) }));
  await page.close();
  console.log(file, size);
}
await browser.close();
