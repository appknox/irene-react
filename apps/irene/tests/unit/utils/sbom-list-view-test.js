import { module, test } from 'qunit';
import { faker } from '@faker-js/faker';

import {
  LIST_LEFT_KEY,
  appScansAddress,
  appScansViewFromAddress,
  appsViewFromAddress,
  heldView,
  takeSearchLeftAt,
  APPS_ADDRESS,
  APPS_VIEW_PARAMS,
} from 'irene/utils/sbom-list-view';

/** A window at an address, with what React left there. */
const buildWindow = (address, left) => {
  const { pathname, search } = new URL(address, 'https://irene.test');
  const kept = new Map(left ? [[LIST_LEFT_KEY, left]] : []);

  return {
    kept,
    location: { pathname, search },
    sessionStorage: {
      getItem: (key) => kept.get(key) ?? null,
      removeItem: (key) => kept.delete(key),
    },
  };
};

const buildSearch = () => `?app_query=${faker.lorem.word()}`;

module('Unit | Utility | sbom-list-view', function () {
  test('it reads the apps list’s params as the address holds them, quotes included', function (assert) {
    const view = {
      app_limit: '25',
      app_offset: '50',
      app_query: '"1.10"',
      app_platform: String(faker.number.int({ min: 0, max: 1 })),
    };

    assert.deepEqual(
      appsViewFromAddress(`?${new URLSearchParams(view)}`),
      view
    );
  });

  test('it gives every param a value, undefined where the address names none', function (assert) {
    assert.deepEqual(appScansViewFromAddress('?app_limit=10'), {
      scan_limit: undefined,
      scan_offset: undefined,
    });
  });

  test('it picks the view out of a controller that holds more', function (assert) {
    const app_query = faker.lorem.word();

    assert.deepEqual(
      heldView(APPS_VIEW_PARAMS, { app_query, model: {} }),
      appsViewFromAddress(`?app_query=${app_query}`)
    );
  });

  test.each(
    'it takes the open address where that is still the list’s, and forgets what React left',
    [APPS_ADDRESS, `${APPS_ADDRESS}/`],
    function (assert, address) {
      const search = buildSearch();
      const left = `${APPS_ADDRESS}${buildSearch()}`;
      const window = buildWindow(`${address}${search}`, left);

      assert.strictEqual(takeSearchLeftAt(window, APPS_ADDRESS), search);
      assert.false(window.kept.has(LIST_LEFT_KEY));
    }
  );

  test('it takes what React left once the address is another page’s, and only once', function (assert) {
    const search = buildSearch();
    const window = buildWindow('/dashboard', `${APPS_ADDRESS}${search}`);

    assert.strictEqual(takeSearchLeftAt(window, APPS_ADDRESS), search);
    assert.strictEqual(takeSearchLeftAt(window, APPS_ADDRESS), undefined);
  });

  test('it takes nothing left for another app', function (assert) {
    const [app, other] = faker.helpers.uniqueArray(faker.string.numeric, 2);
    const left = `${appScansAddress(app)}?scan_offset=10`;

    assert.strictEqual(
      takeSearchLeftAt(buildWindow('/dashboard', left), appScansAddress(other)),
      undefined
    );
  });
});
