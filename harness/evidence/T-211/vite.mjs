// Dev server for browser.mjs: no watcher and no reload, so an edit in the shared checkout cannot restart the page in a run.
// node node_modules/vite/bin/vite.js --config harness/evidence/T-211/vite.mjs
import { tmpdir } from "node:os";
import { join } from "node:path";

export default {
  root: process.cwd(),
  cacheDir: join(tmpdir(), "t211-vite-cache"),
  server: { host: "127.0.0.1", port: 5187, strictPort: true, hmr: false, watch: null },
};
