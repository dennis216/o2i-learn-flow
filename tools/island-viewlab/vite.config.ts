// Standalone build of the view lab, for previewing outside the dev server:
//   npx vite build --config tools/island-viewlab/vite.config.ts --outDir <dir>
// It is a separate entry: the site's own build never includes the lab.
// The reference library (tools/island-viewlab/refs) is not copied.
// With VIEWLAB_INLINE=1 every image is inlined into the script, which
// build-single.mjs then inlines into one self-contained HTML file.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  root: fileURLToPath(new URL('../..', import.meta.url)),
  base: './',
  publicDir: false,
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('../../src', import.meta.url)) },
  },
  build: {
    emptyOutDir: true,
    assetsInlineLimit: process.env.VIEWLAB_INLINE ? 100_000_000 : 0,
    rolldownOptions: {
      input: fileURLToPath(new URL('./index.html', import.meta.url)),
    },
  },
});
