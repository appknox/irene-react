import { describe, expect, it } from 'vitest';

import { findEmberPath, isReactOwned, ownsPath } from './match.ts';
import { REACT_OWNED_PATHS } from './migrated-routes.ts';

describe('ownsPath', () => {
  describe('a bare entry', () => {
    it('claims that route', () => {
      expect(ownsPath('/dashboard/settings', '/dashboard/settings')).toBe(true);
    });

    it('leaves the routes under it alone', () => {
      expect(ownsPath('/dashboard/settings/general', '/dashboard/settings')).toBe(false);
    });

    it('does not claim a sibling that merely starts with the same letters', () => {
      expect(ownsPath('/logins', '/login')).toBe(false);
    });

    it('lets the root claim only itself', () => {
      expect(ownsPath('/', '/')).toBe(true);
      expect(ownsPath('/dashboard/projects', '/')).toBe(false);
    });
  });

  describe('an entry ending in /*', () => {
    it('claims the routes under it, however deep', () => {
      expect(ownsPath('/dashboard/settings/general', '/dashboard/settings/*')).toBe(true);
      expect(ownsPath('/dashboard/settings/users/42', '/dashboard/settings/*')).toBe(true);
    });

    it('leaves the route itself alone', () => {
      expect(ownsPath('/dashboard/settings', '/dashboard/settings/*')).toBe(false);
    });

    /* `/dashboard/settings/` is that route asked for with a trailing slash. */
    it('reads a trailing slash as the route, not a child of it', () => {
      expect(ownsPath('/dashboard/settings/', '/dashboard/settings/*')).toBe(false);
    });

    it('does not claim a sibling that merely starts with the same letters', () => {
      expect(ownsPath('/dashboard/store-monitoring/x', '/dashboard/store/*')).toBe(false);
    });
  });

  it('takes a whole branch when both forms are listed', () => {
    const branch = ['/dashboard/settings', '/dashboard/settings/*'];

    for (const pathname of ['/dashboard/settings', '/dashboard/settings/general']) {
      expect(branch.some((entry) => ownsPath(pathname, entry))).toBe(true);
    }
  });
});

describe('isReactOwned', () => {
  it('claims nothing the list does not name', () => {
    expect(isReactOwned('/dashboard/projects')).toBe(false);
    expect(isReactOwned('/nothing/here')).toBe(false);
  });

  it('claims what the list names, each entry on its own terms', () => {
    for (const entry of REACT_OWNED_PATHS) {
      const base = entry.endsWith('/*') ? entry.slice(0, -'/*'.length) : entry;

      expect(isReactOwned(entry.endsWith('/*') ? `${base}/below` : base)).toBe(true);
    }
  });

  /* Read against a list of its own, which the real one is not yet. */
  it('claims a listed route alone', () => {
    expect(isReactOwned('/dashboard/settings', ['/dashboard/settings'])).toBe(true);
    expect(isReactOwned('/dashboard/settings/general', ['/dashboard/settings'])).toBe(false);
    expect(isReactOwned('/dashboard/projects', ['/dashboard/settings'])).toBe(false);
  });

  it('claims the branch under a listed /* entry', () => {
    expect(isReactOwned('/dashboard/settings/general', ['/dashboard/settings/*'])).toBe(true);
    expect(isReactOwned('/dashboard/settings', ['/dashboard/settings/*'])).toBe(false);
  });

  /* One tab taken, the rest of the branch left with Ember. */
  it('claims one child without its siblings', () => {
    const migratedRoutes = ['/dashboard/settings/users'];

    expect(isReactOwned('/dashboard/settings/users', migratedRoutes)).toBe(true);
    expect(isReactOwned('/dashboard/settings/general', migratedRoutes)).toBe(false);
    expect(isReactOwned('/dashboard/settings', migratedRoutes)).toBe(false);
  });
});

describe('findEmberPath', () => {
  /* The Ember app is the default, so an unknown path is handed to it rather
     than answered here with a screen that does not exist. */
  it('hands over a path neither app was asked about', () => {
    expect(findEmberPath('/nothing/here')).toBe('/nothing/here');
  });

  it('hands over a path the Ember app still owns', () => {
    expect(findEmberPath('/dashboard/projects')).toBe('/dashboard/projects');
  });

  it('carries the rest of the path across, so ids reach the Ember app', () => {
    expect(findEmberPath('/dashboard/file/42/analysis/7')).toBe('/dashboard/file/42/analysis/7');
  });

  it('translates a path the two apps spell differently', () => {
    expect(findEmberPath('/security/download-app')).toBe('/security/downloadapp');
    expect(findEmberPath('/security/purge-analysis')).toBe('/security/purgeanalysis');
  });

  it('carries the rest of a path across a spelling it translated', () => {
    expect(findEmberPath('/security/download-app/ios')).toBe('/security/downloadapp/ios');
  });

  it('leaves a spelling alone for a sibling that merely starts with it', () => {
    expect(findEmberPath('/security/download-apps')).toBe('/security/download-apps');
  });

  it('returns nothing for a path this app has taken over', () => {
    for (const owned of REACT_OWNED_PATHS) {
      expect(findEmberPath(owned)).toBeUndefined();
    }
  });

  /* Read against a list of its own, which the real one is not yet. */
  it('keeps a migrated route and its branch here', () => {
    const branch = ['/dashboard/settings', '/dashboard/settings/*'];

    expect(findEmberPath('/dashboard/settings', branch)).toBeUndefined();
    expect(findEmberPath('/dashboard/settings/general', branch)).toBeUndefined();
  });

  it('hands over a child of a route migrated on its own', () => {
    expect(findEmberPath('/dashboard/settings/general', ['/dashboard/settings'])).toBe(
      '/dashboard/settings/general'
    );
  });

  it('hands over a page React has not taken over yet', () => {
    expect(findEmberPath('/dashboard/projects', ['/dashboard/settings'])).toBe(
      '/dashboard/projects'
    );
  });

  /* A migrated page wins over the spelling it would otherwise hand over with. */
  it('keeps a migrated page that the two apps spell differently', () => {
    expect(findEmberPath('/security/download-app', ['/security/download-app'])).toBeUndefined();
  });
});

describe('the RASP console in REACT_OWNED_PATHS', () => {
  it('claims the console route and every page under it', () => {
    for (const pathname of [
      '/dashboard/rasp',
      '/dashboard/rasp/apps',
      '/dashboard/rasp/apps/42/builds',
    ]) {
      expect(isReactOwned(pathname)).toBe(true);
      expect(findEmberPath(pathname)).toBeUndefined();
    }
  });

  it('leaves a sibling that merely starts with the same letters to the Ember app', () => {
    expect(isReactOwned('/dashboard/rasp-reports')).toBe(false);
    expect(findEmberPath('/dashboard/rasp-reports')).toBe('/dashboard/rasp-reports');
  });

  it('hands the pages around it back to the Ember app', () => {
    for (const pathname of ['/dashboard/home', '/dashboard/projects', '/dashboard/storeknox']) {
      expect(isReactOwned(pathname)).toBe(false);
      expect(findEmberPath(pathname)).toBe(pathname);
    }
  });
});

describe('REACT_OWNED_PATHS', () => {
  it('lists only absolute paths, each a route or a /* branch', () => {
    for (const path of REACT_OWNED_PATHS) {
      expect(path.startsWith('/')).toBe(true);
      expect(path.endsWith('/')).toBe(false);
    }
  });

  it('holds no repeats', () => {
    expect([...new Set(REACT_OWNED_PATHS)]).toHaveLength(REACT_OWNED_PATHS.length);
  });
});
