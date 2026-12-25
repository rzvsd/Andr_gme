import { defineConfig } from 'vite';
export default defineConfig({
  root: new URL('../../../', import.meta.url).pathname,
  base: './',
  define: { __APP_VERSION__: '"lab"' },
  build: { outDir: '/tmp/champ-site', emptyOutDir: true, rollupOptions: { input: new URL('./lab/index.html', import.meta.url).pathname } },
});
