import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { configDefaults } from 'vitest/config';

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

export default defineConfig({
  // The About dialog shows this. Android versionName follows package.json too (launch thread, H-6).
  define: { __APP_VERSION__: JSON.stringify(version) },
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
});
