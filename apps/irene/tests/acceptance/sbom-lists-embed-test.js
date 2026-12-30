import { module, test } from 'qunit';
import { currentURL, visit } from '@ember/test-helpers';
import { faker } from '@faker-js/faker';

import {
  APPS,
  currentParams,
  leaveList,
  openPastAnalysesBare,
  paramsOf,
  pressSca,
  setupListTests,
  takenDown,
  withParams,
} from 'irene/tests/helpers/sbom-lists-embed-utils';

import {
  browser,
  recordedTrail,
  stepAddress,
  writeAddress,
} from 'irene/tests/helpers/sbom-insights-embed-utils';

import { INVENTORY } from 'irene/tests/helpers/sbom-inventory-embed-utils';
import { openFromReact } from 'irene/tests/helpers/react-embed-utils';

/** A list filtered, on its second page. */
const buildView = (overrides = {}) => ({
  app_limit: '10',
  app_offset: '10',
  app_platform: String(faker.number.int({ min: 0, max: 1 })),
  app_query: faker.lorem.word(),
  ...overrides,
});

const buildPage = () => ({
  scan_limit: '10',
  scan_offset: String(faker.number.int({ min: 1, max: 9 }) * 10),
});

module('Acceptance | sbom lists embed | apps mount', function (hooks) {
  setupListTests(hooks);

  test('pressing SCA with the list open mounts it again at the address irene writes', async function (assert) {
    await visit(APPS);
    writeAddress(this.owner, withParams(APPS, buildView()));
    await pressSca();

    assert.strictEqual(currentURL(), `${APPS}?app_offset=0`);
    assert.deepEqual(takenDown(this.reactScreens), [true, false]);
  });

  test('pressing SCA where irene believes it is already there leaves the list and its address', async function (assert) {
    await visit(`${APPS}?app_offset=0`);

    const filtered = withParams(APPS, buildView());

    writeAddress(this.owner, filtered);
    await pressSca();

    assert.deepEqual(takenDown(this.reactScreens), [false]);
    assert.true(browser(this.owner).location.href.endsWith(filtered));
  });

  test('a filter written by React keeps the screen', async function (assert) {
    await visit(APPS);
    writeAddress(this.owner, withParams(APPS, buildView()));

    assert.deepEqual(takenDown(this.reactScreens), [false]);
  });

  test('a reload at a filtered address mounts the list once, with the address as it was', async function (assert) {
    const view = buildView();

    await visit(withParams(APPS, view));

    assert.deepEqual(currentParams(), view);
    assert.deepEqual(takenDown(this.reactScreens), [false]);
  });

  test('the sidebar mounts the list once from another page, remembered filters included', async function (assert) {
    const view = buildView();

    await visit(APPS);
    writeAddress(this.owner, withParams(APPS, view));
    await openFromReact(this.reactScreens, this.scanAddress);
    await pressSca();

    assert.deepEqual(currentParams(), { ...view, app_offset: '0' });
    assert.deepEqual(takenDown(this.reactScreens), [true, true, false]);
  });

  test('Back from a scan mounts the list once', async function (assert) {
    const filtered = withParams(APPS, buildView());

    await visit(this.scanAddress);
    writeAddress(this.owner, filtered);
    await visit(filtered);

    assert.deepEqual(takenDown(this.reactScreens), [true, false]);
  });
});

module('Acceptance | sbom lists embed | SCA step', function (hooks) {
  setupListTests(hooks);

  test.each(
    'the SCA step returns to the filters the reader left by a move of irene’s',
    ['okhttp', '"1.10"', 'a b', 'a&b=c #1%'],
    async function (assert, app_query) {
      const view = buildView({ app_query });

      await visit(APPS);
      writeAddress(this.owner, withParams(APPS, view));
      await openFromReact(this.reactScreens, this.scanAddress);

      assert.deepEqual(paramsOf(stepAddress(this.owner, 'apps')), view);

      await openFromReact(this.reactScreens, stepAddress(this.owner, 'apps'));

      assert.deepEqual(currentParams(), view);
    }
  );

  test.each(
    'the SCA step returns to the filters from every page',
    ['pastAnalyses', 'details', 'insights', 'inventory'],
    async function (assert, page) {
      const view = buildView();

      await visit(APPS);
      writeAddress(this.owner, withParams(APPS, view));
      await openFromReact(this.reactScreens, this[page] ?? INVENTORY);

      assert.deepEqual(paramsOf(stepAddress(this.owner, 'apps')), view);
    }
  );

  /* After Back or Forward the address is already the next page's, and only React knows the filters. */
  test('the SCA step returns to the filters the reader left by Forward', async function (assert) {
    const view = buildView({ app_query: '"1.10"' });

    await visit(APPS);
    leaveList(this.owner, withParams(APPS, view));
    writeAddress(this.owner, this.scanAddress);
    await visit(this.scanAddress);

    assert.deepEqual(paramsOf(stepAddress(this.owner, 'apps')), view);
  });

  test('the SCA step keeps the filters through a full load of the scan', async function (assert) {
    const view = buildView();
    const apps = withParams(APPS, view);

    await visit(APPS);
    writeAddress(this.owner, apps);
    await openFromReact(this.reactScreens, this.scanAddress);

    const controller = this.owner.lookup(
      'controller:authenticated/dashboard/sbom/apps'
    );

    /* What a full load forgets, with the recorded trail kept. */
    controller.setProperties({ app_query: undefined, app_offset: undefined });
    await openFromReact(this.reactScreens, this.details);

    assert.deepEqual(paramsOf(stepAddress(this.owner, 'apps')), view);
  });

  test('a scan stepped back to from a component of the inventory still has a trail', async function (assert) {
    await visit(INVENTORY);
    await openFromReact(this.reactScreens, `${this.base}/0/overview`);
    writeAddress(this.owner, this.scanAddress);
    await visit(this.scanAddress);

    const { route, items } = recordedTrail(this.owner);

    assert.strictEqual(route, 'authenticated.dashboard.sbom.scan-details');
    assert.strictEqual(items.at(-1).route, route);
    assert.strictEqual(items[0].to, APPS);
  });
});

module('Acceptance | sbom lists embed | cleared filters', function (hooks) {
  setupListTests(hooks);

  const cleared = `${APPS}?app_limit=10&app_offset=0`;

  hooks.beforeEach(async function () {
    const filtered = withParams(APPS, buildView());

    /* Back from a scan enters by the address, which gives the controller the filters. */
    await visit(this.scanAddress);
    writeAddress(this.owner, filtered);
    await visit(filtered);
  });

  test('a search cleared before a move of irene’s does not return from the sidebar', async function (assert) {
    writeAddress(this.owner, cleared);
    await openFromReact(this.reactScreens, this.scanAddress);
    await pressSca();

    assert.strictEqual(currentURL(), cleared);
  });

  test('a search cleared before Back does not return from the sidebar', async function (assert) {
    leaveList(this.owner, cleared);
    writeAddress(this.owner, this.scanAddress);
    await visit(this.scanAddress);
    await pressSca();

    assert.strictEqual(currentURL(), cleared);
  });

  test('a view left once is not taken for a later one', async function (assert) {
    leaveList(this.owner, withParams(APPS, buildView()));
    writeAddress(this.owner, cleared);
    await openFromReact(this.reactScreens, this.scanAddress);

    assert.strictEqual(
      browser(this.owner).sessionStorage.getItem('irene:sbom-list-left'),
      null
    );

    assert.strictEqual(stepAddress(this.owner, 'apps'), cleared);
  });
});

module('Acceptance | sbom lists embed | past analyses', function (hooks) {
  setupListTests(hooks);

  const step = (owner) => stepAddress(owner, 'app-scans');

  test('the past analyses step returns to the page the reader left by a move of irene’s', async function (assert) {
    const page = buildPage();

    await visit(this.pastAnalyses);
    writeAddress(this.owner, withParams(this.pastAnalyses, page));
    await openFromReact(this.reactScreens, this.scanAddress);

    assert.strictEqual(step(this.owner), withParams(this.pastAnalyses, page));

    await openFromReact(this.reactScreens, this.details);

    assert.strictEqual(step(this.owner), withParams(this.pastAnalyses, page));
  });

  test('the past analyses step returns to the page the reader left by Forward', async function (assert) {
    const left = withParams(this.pastAnalyses, buildPage());

    await visit(this.pastAnalyses);
    leaveList(this.owner, left);
    writeAddress(this.owner, this.scanAddress);
    await visit(this.scanAddress);

    assert.strictEqual(step(this.owner), left);
  });

  test('the page of one app is not carried to another, and is kept for its own', async function (assert) {
    const page = buildPage();

    await visit(this.pastAnalyses);
    writeAddress(this.owner, withParams(this.pastAnalyses, page));
    await openFromReact(this.reactScreens, this.scanAddress);
    await openPastAnalysesBare(this.owner, this.otherApp.id);

    assert.strictEqual(currentURL(), this.otherPastAnalyses);

    writeAddress(this.owner, this.otherPastAnalyses);
    await openFromReact(this.reactScreens, this.otherScanAddress);

    assert.strictEqual(step(this.owner), this.otherPastAnalyses);

    await openPastAnalysesBare(this.owner, this.app.id);

    assert.deepEqual(currentParams(), page);
  });

  /* The route stays where irene goes from one app's past analyses straight to another's. */
  test('the page of one app is not carried to another by a move of irene’s between the two', async function (assert) {
    await visit(this.pastAnalyses);
    writeAddress(this.owner, withParams(this.pastAnalyses, buildPage()));
    await openFromReact(this.reactScreens, this.otherPastAnalyses);

    assert.strictEqual(currentURL(), this.otherPastAnalyses);
    assert.deepEqual(takenDown(this.reactScreens), [true, false]);

    writeAddress(this.owner, this.otherPastAnalyses);
    await openFromReact(this.reactScreens, this.otherScanAddress);

    assert.strictEqual(step(this.owner), this.otherPastAnalyses);
  });

  test('the page of one app is not carried to another by Back between the two', async function (assert) {
    await visit(this.pastAnalyses);
    leaveList(this.owner, withParams(this.pastAnalyses, buildPage()));
    writeAddress(this.owner, this.otherPastAnalyses);
    await visit(this.otherPastAnalyses);

    assert.strictEqual(currentURL(), this.otherPastAnalyses);

    await openFromReact(this.reactScreens, this.otherScanAddress);

    assert.strictEqual(step(this.owner), this.otherPastAnalyses);
  });
});
