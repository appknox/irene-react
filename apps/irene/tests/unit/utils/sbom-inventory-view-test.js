import { module, test } from 'qunit';
import { faker } from '@faker-js/faker';

import {
  inventoryAddressText,
  inventoryViewFromAddress,
  inventoryViewOf,
  openInventorySearch,
} from 'irene/utils/sbom-inventory-view';

module('Unit | Utility | sbom-inventory-view', function () {
  test('it reads the four params as the address holds them, quotes included', function (assert) {
    const view = {
      component_limit: '25',
      component_offset: '50',
      component_query: '"1.10"',
      component_type: faker.lorem.word(),
    };

    assert.deepEqual(
      inventoryViewFromAddress(`?${new URLSearchParams(view)}`),
      view
    );
  });

  test('it leaves out what the address does not name', function (assert) {
    assert.deepEqual(inventoryViewFromAddress('?tab=complete'), {
      component_limit: undefined,
      component_offset: undefined,
      component_query: undefined,
      component_type: undefined,
    });
  });

  test('it picks the view out of a controller that holds more', function (assert) {
    const component_query = faker.lorem.word();

    assert.deepEqual(
      inventoryViewOf({ component_query, model: {}, breadcrumbs: {} }),
      inventoryViewFromAddress(`?component_query=${component_query}`)
    );
  });

  test.each(
    'it quotes a text that reads as JSON, and leaves any other',
    [
      ['1.10', '"1.10"'],
      ['null', '"null"'],
      ['"x"', '"\\"x\\""'],
      ['npm::lodash', 'npm::lodash'],
      ['a b', 'a b'],
    ],
    function (assert, [text, written]) {
      assert.strictEqual(inventoryAddressText(text), written);
    }
  );

  test('it reads the open address only where that is the inventory’s', function (assert) {
    const search = `?component_type=${faker.lorem.word()}`;
    const at = (pathname) => openInventorySearch({ pathname, search });

    assert.strictEqual(at('/dashboard/sbom/component-inventory'), search);
    assert.strictEqual(at('/dashboard/sbom/component-inventory/'), search);
    assert.strictEqual(at('/dashboard/sbom/apps/1/scans/2'), undefined);
  });
});
