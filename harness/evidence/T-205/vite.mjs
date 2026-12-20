// Dev server for browser.mjs: no watcher and no reload, so an edit in the shared checkout cannot restart the page in a run.
// npx vite --config harness/evidence/T-205/vite.mjs    (T205_ROOT: another folder with the game, for "before")
import { tmpdir } from "node:os";
import { basename, join } from "node:path";

const root = process.env.T205_ROOT ?? process.cwd();
export default {
  root,
  cacheDir: join(tmpdir(), `t205-vite-cache-${basename(root)}`),
  server: { host: "127.0.0.1", port: 5187, strictPort: true, hmr: false, watch: null, fs: { strict: false } },
};
