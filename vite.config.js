import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { configDefaults } from 'vitest/config';

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

// The owner's phone compares versions by the time of their commit (docs/PHONE_UPDATES.md).
const commitTime = () => Number(execFileSync('git', ['log', '-1', '--format=%ct'], { encoding: 'utf8' }));

export default defineConfig(({ mode }) => ({
  // The About dialog shows this. Android versionName follows package.json too (launch thread, H-6).
  // __OWNER__: only `npm run build:owner` (vite build --mode owner), the owner's own phone (src/config/owner.js). Never for
  // the web page or the store in a form others can open.
  define: { __APP_VERSION__: JSON.stringify(version), __OWNER__: JSON.stringify(mode === 'owner'), __BUILD__: mode === 'owner' ? commitTime() : 0 },
  // Vite 8 would only aim at Chrome 111 and later. Android 6 (minSdk 23) stops at an older WebView, so keep Vite 6's floor.
  build: { target: ['es2020', 'edge88', 'firefox78', 'chrome87', 'safari14'] },
  server: {
    host: true,
    port: 5173,
    // `npx cap sync android` rewrites android/.../assets/public while the dev server runs; watching
    // it crashed Vite on Windows (EBUSY). Generated output is never a source of HMR updates.
    watch: { ignored: ['**/android/**', '**/dist/**'] },
  },
  test: {
    // Worktrees under .claude/ carry their own tests/ copy; never run them twice.
    exclude: [...configDefaults.exclude, '.claude/**'],
  },
}));
