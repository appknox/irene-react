import { module, test } from 'qunit';

import {
  cbomListParams,
  NO_CBOM_LIST_PARAMS,
} from 'irene/utils/cbom-list-params';

module('Unit | Utility | cbom-list-params', function () {
  test('it names every filter and the page', function (assert) {
    assert.deepEqual(
      cbomListParams({
        q: 'aes',
        asset_type: 'algorithm',
        source: 'embedded',
        strength: 'weak',
        limit: 50,
        offset: 100,
      }),
      {
        crypto_query: 'aes',
        crypto_type: 'algorithm',
        crypto_source: 'embedded',
        crypto_strength: 'weak',
        crypto_limit: 50,
        crypto_offset: 100,
      }
    );
  });

  test.each(
    'it leaves out what the list opens on',
    [
      {},
      { limit: 25, offset: 0 },
      { q: '', asset_type: undefined, source: null, limit: 25, offset: 0 },
    ],
    function (assert, request) {
      assert.deepEqual(cbomListParams(request), NO_CBOM_LIST_PARAMS);
    }
  );
});
