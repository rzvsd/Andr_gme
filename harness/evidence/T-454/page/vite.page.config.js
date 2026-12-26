// The private test page (T-454): the game as it is, with a map picker and clips in front of it.
//   npx vite build -c harness/evidence/T-454/page/vite.page.config.js     -> /tmp/page (or $PAGE_OUT)
// Nothing here is in the game or on the public site. The page sends no play counts: the address of the server is taken out.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const root = here("../../../..");

function swap(code, from, to) {
  if (!code.includes(from)) throw new Error(`test page: "${from}" is not in the source any more`);
  return code.replace(from, to);
}

export default defineConfig({
  root,
  base: "./",
  publicDir: `${root}/public`,
  define: { __APP_VERSION__: JSON.stringify("maps test") },
  plugins: [{
    name: "test-page",
    enforce: "pre",
    transform(code, id) {
      if (id.endsWith("/src/config/playCounts.js")) return swap(code, 'COUNT_SERVER = "https://play-counts.blind-duel.workers.dev/add"', 'COUNT_SERVER = ""');
      if (id.endsWith("/src/main.js")) return swap(code, "if (import.meta.env.DEV) window.__game = game;", "window.__game = game;");
      return null;
    },
    transformIndexHtml: (html) => {
      const head = readFileSync(here("head.html"), "utf8"), body = readFileSync(here("body.html"), "utf8");
      return swap(swap(html, "<title>Blind Duel</title>", head), "</body>", `${body}\n</body>`);
    },
  }],
  build: { outDir: process.env.PAGE_OUT ?? "/tmp/page", emptyOutDir: true, assetsInlineLimit: 0 },
});
