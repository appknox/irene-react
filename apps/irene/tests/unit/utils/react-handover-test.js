import { module, test } from 'qunit';

import {
  loadMigratedRoutes,
  startReactHandover,
} from 'irene/utils/react-handover';

const HANDOVER_KEY = 'irene:react-handover';

/*
  Stands in for the list the React build stages. The rule it answers with is
  covered where it is written, in @irene/ember-bridge; what matters here is
  that this app asks it and obeys the answer.
*/
function publishMigratedRoutes(owned) {
  const attempted = new Set();

  globalThis.ireneMigratedRoutes = {
    isReactOwned: (pathname) => owned.includes(pathname),

    rememberAttempt: (key, pathname) => {
      const seen = attempted.has(`${key}@${pathname}`);

      attempted.add(`${key}@${pathname}`);

      return !seen;
    },
  };
}

module('Unit | Utility | react-handover', function (hooks) {
  hooks.beforeEach(async function () {
    window.sessionStorage.removeItem(HANDOVER_KEY);
    publishMigratedRoutes(['/login']);
    await loadMigratedRoutes();
  });

  hooks.afterEach(function () {
    delete globalThis.ireneMigratedRoutes;
    window.sessionStorage.removeItem(HANDOVER_KEY);
  });

  test('it hands over a page the React app has taken over', function (assert) {
    assert.strictEqual(startReactHandover('/login'), '/login');
  });

  test('it leaves a page this app serves alone', function (assert) {
    assert.strictEqual(startReactHandover('/dashboard/projects'), undefined);
  });

  test('it refuses a second attempt at a page the first did not land on', function (assert) {
    assert.strictEqual(startReactHandover('/login'), '/login');
    assert.strictEqual(startReactHandover('/login'), undefined);
  });

  test('it asks the list the path, not the whole URL', function (assert) {
    assert.strictEqual(
      startReactHandover('/login?next=/dashboard/projects'),
      '/login?next=/dashboard/projects'
    );
  });
});
