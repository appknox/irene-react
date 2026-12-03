import { cpSync, existsSync, renameSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const deployDir = dirname(fileURLToPath(import.meta.url));

const MIGRATED_ROUTES = join(repoRoot, 'packages/ember-bridge/dist/migrated-routes.cjs');
const EMBER_DIST = join(repoRoot, 'apps/irene/dist');
const REACT_DIST = join(repoRoot, 'apps/dashboard/dist');
const SERVER = join(deployDir, 'server');

/*
  Files the Ember build emits that the deployed bundle has no use for. Its
  runtimeconfig.js is built from the environment at build time; the server
  renders that route from its own environment instead, and the built copy would
  shadow it.
*/
const DROP_FROM_BUNDLE = ['tests', 'testem.js', 'runtimeconfig.js'];

/**
 * Builds the bundle the deployed server runs from.
 *
 * The Ember app is copied first and its document set aside under its own name,
 * then the React app is copied over it. Both are reachable; which one answers a
 * URL is the list's decision, made at request time. The two assets
 * directories share no filename, which is what lets them merge.
 *
 * @param outputDir - Where to assemble the bundle.
 */
export function buildBundle(outputDir: string): void {
  for (const built of [EMBER_DIST, REACT_DIST, MIGRATED_ROUTES]) {
    if (!existsSync(built)) {
      throw new Error(`${built} is missing — run \`pnpm build:all\` first`);
    }
  }

  const dist = join(outputDir, 'dist');

  rmSync(outputDir, { recursive: true, force: true });

  cpSync(EMBER_DIST, dist, { recursive: true });
  renameSync(join(dist, 'index.html'), join(dist, 'ember.html'));
  cpSync(REACT_DIST, dist, { recursive: true });

  for (const name of DROP_FROM_BUNDLE) {
    rmSync(join(dist, name), { recursive: true, force: true });
  }

  /* The server cannot import from the workspace, so the list it answers with
     is copied in beside it — the same file the Ember app reads in the browser. */
  cpSync(MIGRATED_ROUTES, join(outputDir, 'migrated-routes.cjs'));

  cpSync(SERVER, outputDir, { recursive: true });

  process.stdout.write(`bundle assembled at ${outputDir}\n`);
}

if (process.argv[1]?.endsWith('build-bundle.ts')) {
  const [, , target] = process.argv;

  buildBundle(resolve(target ?? join(repoRoot, 'bundle')));
}
