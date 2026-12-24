import { faker } from '@faker-js/faker';
import { module, test } from 'qunit';

import {
  SCAN_DETAILS_DEFAULT_VIEW,
  scanDetailsQueryOf,
  scanDetailsViewFromAddress,
} from 'irene/utils/sbom-scan-details-view';

module('Unit | Utility | sbom-scan-details-view', function () {
  test('a view at its defaults needs no query params', function (assert) {
    assert.deepEqual(scanDetailsQueryOf(SCAN_DETAILS_DEFAULT_VIEW), {});
  });

  test('a narrowed view needs only what differs, and reads back as it was', function (assert) {
    const query = {
      component_query: faker.lorem.word(),
      component_offset: faker.number.int({ min: 1, max: 100 }),
      view_type: 'list',
    };

    const view = { ...SCAN_DETAILS_DEFAULT_VIEW, ...query };

    assert.deepEqual(scanDetailsQueryOf(view), query);

    assert.deepEqual(
      scanDetailsViewFromAddress(`?${new URLSearchParams(query)}`),
      view
    );
  });

  test('a default held as text is still a default', function (assert) {
    assert.deepEqual(
      scanDetailsQueryOf({
        ...SCAN_DETAILS_DEFAULT_VIEW,
        component_type: '-1',
      }),
      {}
    );
  });
});
