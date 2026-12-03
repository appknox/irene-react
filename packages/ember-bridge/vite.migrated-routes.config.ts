import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';

/*
  One file for the two consumers that cannot import this package's source: the
  deployed server requires it, and the Ember app loads it with a script tag.

  UMD because it has to be both at once — `module.exports` for the server, a
  global for the browser. Everything else imports the source and is bundled
  with it, so this file is never loaded twice in one place.

  Named `vite.migrated-routes.config.ts` rather than `vite.config.ts` so vitest keeps
  reading `vitest.config.ts` and its coverage settings.
*/
export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    minify: false,

    lib: {
      entry: fileURLToPath(new URL('./src/index.ts', import.meta.url)),
      name: 'ireneMigratedRoutes',
      formats: ['umd'],
      fileName: () => 'migrated-routes.cjs',
    },
  },
});
