// Dev server for browser.mjs: no watcher and no reload, so an edit in the shared checkout cannot restart the page in a run.
// node node_modules/vite/bin/vite.js --config harness/evidence/T-210/vite.mjs
// The dev page shows four creatures a tab (CREATURES.slice(0, 4), lanes of a quarter of the width). T-210 does not own
// src/hero/options/, so the edits that show all eight are handed off and done here on the served copy only.
import { tmpdir } from "node:os";
import { join } from "node:path";

const EDITS = {
  "directions.js": [["fighters: CREATURES.slice(0, 4) }", "fighters: CREATURES }"]],
  "page.js": [
    ["const laneW = W / 4;", "const laneW = W / active().length;"],
    ["const q = fighters[r * 4 + c];", "const q = fighters.find((x) => x.di === r && x.slot === c);"],
  ],
};
const eight = {
  name: "t210-eight-lanes",
  enforce: "pre",
  transform(code, id) {
    const edits = EDITS[/hero\/options\/(\w+\.js)/.exec(id)?.[1]];
    if (!edits) return null;
    return edits.reduce((text, [from, to]) => {
      if (text.includes(to)) return text; // the handoff is done
      if (!text.includes(from)) throw new Error(`${id}: not found: ${from}`);
      return text.replace(from, to);
    }, code);
  },
};

export default {
  root: process.cwd(),
  cacheDir: join(tmpdir(), "t210-vite-cache"),
  plugins: [eight],
  server: { host: "127.0.0.1", port: 5187, strictPort: true, hmr: false, watch: null },
};
