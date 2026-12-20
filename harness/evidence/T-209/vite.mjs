// Dev server for browser.mjs: no watcher and no reload, so an edit in the shared checkout cannot restart the page in a run.
// npx vite --config harness/evidence/T-209/vite.mjs
import { tmpdir } from "node:os";
import { join } from "node:path";

export default {
  root: process.cwd(),
  cacheDir: join(tmpdir(), "t209-vite-cache"),
  server: { host: "127.0.0.1", port: 5188, strictPort: true, hmr: false, watch: null },
};
