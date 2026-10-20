import { coverageConfigDefaults, type ViteUserConfig } from 'vitest/config';

type CoverageOptions = NonNullable<NonNullable<ViteUserConfig['test']>['coverage']>;

/** Files with no behaviour of their own, so no test can move their number. */
const UNMEASURED = [
  ...coverageConfigDefaults.exclude,
  '**/routeTree.gen.ts',
  '**/tests/**',

  /* A harness a package ships for other packages' tests, same as `tests/`. */
  '**/src/testing/**',
  '**/*.stories.tsx',
  '**/vite/**',

  /* The router plugin rewrites these, and counts its own unreachable branches
     against them. Guards and loaders are covered through the pages. */
  '**/src/routes/**',

  /* Composition: a test would assert only that the file lists what it lists. */
  '**/src/main.tsx',
  '**/src/App.tsx',

  /* A development-only shim that renders nothing in production. */
  '**/query-devtools.tsx',

  /* Build tooling, which runs on import. */
  'deploy/**',
  'scripts/**',
];

/* A shard measures part of the suite. Thresholds apply to the merged report. */
const MEASURES_ONE_SHARD = process.argv.some((arg) => arg.startsWith('--shard'));

/**
 * The coverage settings every workspace shares.
 *
 * The thresholds fail the run rather than print a number nobody reads: a change
 * that leaves a branch untested is a failing test, not a report to skim. Each
 * one sits just under what the least-covered package reaches today — statements
 * and lines at `@irene/config`, branches at `@irene/dashboard`, functions at
 * `@irene/api` — so a package that drops fails rather than coasting on the rest.
 *
 * Branches sit a point lower than the rest reach: the calendar measures its
 * container to lay out its days, a container measures nothing in jsdom, so the
 * branches behind a day being pointed at or clicked cannot be reached from a
 * test. Mocking the chart is not open to us either, since the dashboard runs
 * its files without isolation and a module mock does not hold across them.
 */
export const coverageConfig: CoverageOptions = {
  provider: 'v8',
  reporter: ['text', 'html'],

  /* Named, so a module nobody tests reads as uncovered rather than being absent. */
  include: ['src/**/*.{ts,tsx}', 'scripts/**/*.{ts,tsx}'],
  exclude: UNMEASURED,
  thresholds: MEASURES_ONE_SHARD
    ? undefined
    : { statements: 93, branches: 94, functions: 94, lines: 91 },
};
