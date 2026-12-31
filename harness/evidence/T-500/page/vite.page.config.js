// The private test page (T-500): the game as it is, with jump-in points for the end of a close match.
//   npx vite build -c harness/evidence/T-500/page/vite.page.config.js     -> /tmp/close-page (or $PAGE_OUT)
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
  define: { __APP_VERSION__: JSON.stringify("close matches test") },
  plugins: [{
    name: "test-page",
    enforce: "pre",
    transform(code, id) {
      if (id.endsWith("/src/config/playCounts.js")) return swap(code, 'COUNT_SERVER = OWNER_BUILD ? "" : "https://play-counts.blind-duel.workers.dev/add"', 'COUNT_SERVER = ""');
      if (id.endsWith("/src/main.js")) return swap(code, "if (import.meta.env.DEV) window.__game = game;", "window.__game = game;");
      return null;
    },
    transformIndexHtml: (html) => {
      const head = readFileSync(here("head.html"), "utf8"), body = readFileSync(here("body.html"), "utf8");
      return swap(swap(html, "<title>LIGHTS OUT!</title>", head), "</body>", `${body}\n</body>`);
    },
  }],
  build: { outDir: process.env.PAGE_OUT ?? "/tmp/close-page", emptyOutDir: true, assetsInlineLimit: 0 },
});
