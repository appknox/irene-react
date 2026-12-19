import { FlatCompat } from '@eslint/eslintrc';
import js from '@eslint/js';
import stylistic from '@stylistic/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import globals from 'globals';

import ireneEslintrc from '../../apps/irene/.eslintrc.js';

const APP = 'apps/irene';

/* The repo root, where this config's globs are resolved from. */
const ROOT = new URL('../..', import.meta.url).pathname;

/* eslintrc globs are relative to their own file, flat config globs to the root. */
const underApp = (pattern) => `${APP}/${pattern.replace(/^\.?\//, '')}`;

/*
  The repo runs typescript-eslint 8 while the Ember app's eslintrc pins 7, which
  renamed two of the rules it names. Both carried over unchanged, so they are
  renamed here rather than dropped or restated in the app's own config. Without
  this, `no-var-requires: off` no longer reaches the Node files it was written
  for and every require() in them is reported.
*/
const RENAMED_RULES = {
  '@typescript-eslint/padding-line-between-statements':
    '@stylistic/padding-line-between-statements',
  '@typescript-eslint/no-var-requires': '@typescript-eslint/no-require-imports',
};

/**
 * Applies the renames above to one eslintrc rules block.
 *
 * @param {Record<string, unknown>} rules - The rules as the eslintrc lists them.
 * @returns {Record<string, unknown>} The same rules under the names eslint 10 knows.
 */
function renameRules(rules = {}) {
  return Object.fromEntries(
    Object.entries(rules).map(([name, value]) => [RENAMED_RULES[name] ?? name, value])
  );
}

/**
 * Translates one eslintrc `overrides` entry.
 *
 * @param {object} override - The entry as the eslintrc lists it.
 * @param {FlatCompat} compat - The translator, carrying the root as its base.
 * @returns {import('eslint').Linter.Config} The entry scoped to the app's folder.
 */
function translateOverride(override, compat) {
  return {
    files: override.files.map(underApp),
    ...(override.extends ? { extends: compat.extends(...override.extends) } : {}),
    languageOptions: {
      sourceType: override.parserOptions?.sourceType ?? 'module',
      globals: override.env?.node ? globals.node : globals.browser,
    },
    rules: renameRules(override.rules),
  };
}

/**
 * The vendored Ember app's eslintrc as flat config, scoped to its folder.
 *
 * Translated rather than restated, so `apps/irene/.eslintrc.js` stays the
 * single source of its rules and a re-sync from upstream needs no reconciling.
 *
 * @returns {import('eslint').Linter.Config[]} One entry per eslintrc block.
 */
export function ireneConfigs() {
  const compat = new FlatCompat({
    baseDirectory: ROOT,
    recommendedConfig: js.configs.recommended,
  });

  return [
    {
      files: [underApp('**/*.{js,ts}')],
      extends: compat.extends(...ireneEslintrc.extends),
      languageOptions: {
        parser: tsParser,
        ecmaVersion: 2018,
        sourceType: 'module',
        globals: globals.browser,
        parserOptions: { ecmaFeatures: { legacyDecorators: true } },
      },
      plugins: { '@stylistic': stylistic },
      rules: renameRules(ireneEslintrc.rules),
    },
    ...ireneEslintrc.overrides.map((override) => translateOverride(override, compat)),
  ];
}

/** What the app's own .eslintignore holds that the root config does not. */
export const IRENE_IGNORES = [
  `${APP}/vendor/**`,
  `${APP}/tmp/**`,
  `${APP}/blueprints/*/files/**`,
  `${APP}/public/assets/embed/**`,
];
