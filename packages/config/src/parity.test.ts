import { createRequire } from 'node:module';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { CONFIG_KEYS, DEFAULTS } from './index';

/*
  Both apps are served one `/runtimeconfig.js`, so a key only reaches a browser
  if the server re-serves it, and a key only means the same thing in both apps
  if both fall back to the same value. Three files say what those are, in three
  languages that cannot import each other. These tests read all three and fail
  on the drift.
*/

const require = createRequire(import.meta.url);
const repoRoot = join(import.meta.dirname, '../../..');

/** The Ember app's own registry, read from the config it builds with. */
const emberConfig = require(join(repoRoot, 'apps/irene/config/environment.js'))('production')
  .ENVHandlerCONST as {
  possibleENVS: string[];
  defaults: Record<string, string | boolean>;
};

/** What the deployed server re-serves to both documents. */
const servedKeys = require(join(repoRoot, 'deploy/server/runtime-config-keys.cjs')) as string[];

const sorted = (keys: readonly string[]) => [...keys].sort((a, b) => a.localeCompare(b));

describe('configuration parity', () => {
  it('registers the same keys in both apps', () => {
    expect(sorted(CONFIG_KEYS)).toStrictEqual(sorted(emberConfig.possibleENVS));
  });

  it('serves every key both apps can read', () => {
    expect(sorted(servedKeys)).toStrictEqual(sorted(CONFIG_KEYS));
  });

  it('falls back to the same value in both apps', () => {
    expect(DEFAULTS).toStrictEqual(emberConfig.defaults);
  });

  /*
    Unset on purpose in both: the whitelabel layer supplies its own, and an
    absent key is what lets a backend-supplied favicon take precedence.
  */
  it('leaves WHITELABEL_FAVICON without a fallback in either app', () => {
    expect(DEFAULTS).not.toHaveProperty('WHITELABEL_FAVICON');
    expect(emberConfig.defaults).not.toHaveProperty('WHITELABEL_FAVICON');
  });
});
