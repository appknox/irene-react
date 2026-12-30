import { module, test } from 'qunit';
import { currentRouteName, visit } from '@ember/test-helpers';

import {
  INVENTORY,
  INVENTORY_ROUTE,
  currentParams,
  inventoryAt,
  leaveInventoryStep,
  openInventoryBare,
  paramsOf,
  setupInventoryTests,
} from 'irene/tests/helpers/sbom-inventory-embed-utils';

import { openFromReact } from 'irene/tests/helpers/react-embed-utils';

import {
  recordedTrail,
  stepAddress,
  writeAddress,
} from 'irene/tests/helpers/sbom-insights-embed-utils';

const APPS = '/dashboard/sbom/apps';

const inventoryStep = (owner) => stepAddress(owner, 'component-inventory');

module('Acceptance | sbom inventory embed | mount', function (hooks) {
  setupInventoryTests(hooks);

  test('one screen is drawn over the skeleton, with none of the page or trail irene drew', async function (assert) {
    await visit(inventoryAt({ component_query: this.searched }));

    assert.deepEqual(
      this.reactScreens.map((screen) => screen.name),
      ['Sbom']
    );

    assert
      .dom(
        '[data-test-sbom-embed-skeleton-inventory]',
        this.reactScreens[0].element.parentElement
      )
      .exists();

    assert.dom('[data-test-componentInventory-header]').doesNotExist();
    assert
      .dom('[data-test-ak-breadcrumbs-auto-trail-container]')
      .doesNotExist();
  });

  test('the address keeps every param it was opened with, and irene searches for nothing', async function (assert) {
    const params = {
      component_limit: '25',
      component_offset: '25',
      component_query: this.searched,
      component_type: 'firmware',
    };

    await visit(inventoryAt(params));

    assert.deepEqual(currentParams(), params);

    assert.deepEqual(
      this.server.pretender.handledRequests.filter(({ url }) =>
        url.includes('inventory')
      ),
      []
    );
  });

  test('the trail names the apps list, with its address, above the page', async function (assert) {
    await visit(INVENTORY);

    const { route, items } = recordedTrail(this.owner);

    assert.strictEqual(route, INVENTORY_ROUTE);
    assert.deepEqual(
      items.map((step) => [step.route, step.to]),
      [
        ['authenticated.dashboard.sbom.apps', APPS],
        [INVENTORY_ROUTE, undefined],
      ]
    );
  });
});

module('Acceptance | sbom inventory embed | step', function (hooks) {
  setupInventoryTests(hooks);

  test.each(
    'the step returns to the search the reader left by a move of irene’s',
    ['okhttp', '"1.10"', 'a b', 'a&b=c #1%'],
    async function (assert, text) {
      const left = {
        component_limit: '25',
        component_offset: '25',
        component_query: text,
        component_type: 'library',
      };

      await visit(APPS);
      await openFromReact(this.reactScreens, INVENTORY);
      writeAddress(this.owner, inventoryAt(left));
      await openFromReact(this.reactScreens, this.details);

      assert.deepEqual(paramsOf(inventoryStep(this.owner)), left);

      await openFromReact(this.reactScreens, inventoryStep(this.owner));

      assert.strictEqual(currentRouteName(), INVENTORY_ROUTE);
      assert.deepEqual(currentParams(), left);
    }
  );

  test('a type chosen without a search text is remembered', async function (assert) {
    await visit(INVENTORY);
    writeAddress(this.owner, inventoryAt({ component_type: 'library' }));
    await openFromReact(this.reactScreens, this.details);

    assert.deepEqual(paramsOf(inventoryStep(this.owner)), {
      component_type: 'library',
    });
  });

  /* After Back or Forward the address is already the next page's, and only React knows the search. */
  test('the step returns to the search the reader left by Forward', async function (assert) {
    const left = inventoryAt({ component_query: this.searched });

    await visit(INVENTORY);
    leaveInventoryStep(this.owner, left);
    writeAddress(this.owner, this.details);
    await visit(this.details);

    assert.strictEqual(inventoryStep(this.owner), left);
  });

  test('an earlier search does not outlive the next one', async function (assert) {
    const [first, second] = [this.searched, this.notified].map((text) => ({
      component_query: text,
    }));

    await visit(INVENTORY);
    writeAddress(this.owner, inventoryAt(first));
    await openFromReact(this.reactScreens, this.details);
    await openFromReact(this.reactScreens, inventoryStep(this.owner));
    writeAddress(this.owner, inventoryAt(second));
    await openFromReact(this.reactScreens, this.details);

    assert.deepEqual(paramsOf(inventoryStep(this.owner)), second);
  });
});

module('Acceptance | sbom inventory embed | reopening', function (hooks) {
  setupInventoryTests(hooks);

  hooks.beforeEach(function () {
    this.left = {
      component_limit: '25',
      component_offset: '25',
      component_query: this.searched,
      component_type: 'library',
    };
  });

  test('a link that names no search opens the one left by a move of irene’s', async function (assert) {
    await visit(INVENTORY);
    writeAddress(this.owner, inventoryAt(this.left));
    await openFromReact(this.reactScreens, APPS);
    await openInventoryBare(this.owner);

    assert.deepEqual(currentParams(), this.left);
  });

  test('a link that names no search opens the one left by Back', async function (assert) {
    await visit(INVENTORY);
    leaveInventoryStep(this.owner, inventoryAt(this.left));
    writeAddress(this.owner, APPS);
    await visit(APPS);
    await openInventoryBare(this.owner);

    assert.deepEqual(currentParams(), this.left);
  });

  test('a search cleared before the page was left stays cleared', async function (assert) {
    await visit(inventoryAt(this.left));
    writeAddress(
      this.owner,
      inventoryAt({ component_limit: 25, component_offset: 0 })
    );
    await visit(APPS);
    await openInventoryBare(this.owner);

    assert.deepEqual(currentParams(), {
      component_limit: '25',
      component_offset: '0',
    });
  });
});
