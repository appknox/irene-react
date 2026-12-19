import { module, test } from 'qunit';

import { loadEmbedScript } from 'irene/utils/load-embed-script';

const PUBLISHED_AS = 'ireneLoadEmbedScriptProbe';

/*
  One request per URL is cached for the life of the page, so each test asks for
  a URL of its own and never inherits another's entry.
*/
function missingUrl(name) {
  return `/assets/embed/not-a-real-file-${name}.js`;
}

module('Unit | Utility | load-embed-script', function (hooks) {
  hooks.afterEach(function () {
    delete globalThis[PUBLISHED_AS];
  });

  test('it resolves to what a script already on the page published', async function (assert) {
    globalThis[PUBLISHED_AS] = { published: true };

    const value = await loadEmbedScript(missingUrl('published'), {
      publishedAs: PUBLISHED_AS,
    });

    assert.deepEqual(value, { published: true });
  });

  test('it asks again after a load that failed, rather than caching the failure', async function (assert) {
    const url = missingUrl('retried');

    await assert.rejects(loadEmbedScript(url, { publishedAs: PUBLISHED_AS }));

    globalThis[PUBLISHED_AS] = { published: true };

    const value = await loadEmbedScript(url, { publishedAs: PUBLISHED_AS });

    assert.deepEqual(
      value,
      { published: true },
      'the second call is not served the first call rejection'
    );
  });

  test('it reads what is published now, not what a cached load published before', async function (assert) {
    const url = missingUrl('republished');

    globalThis[PUBLISHED_AS] = { generation: 'first' };

    await loadEmbedScript(url, { publishedAs: PUBLISHED_AS });

    globalThis[PUBLISHED_AS] = { generation: 'second' };

    const value = await loadEmbedScript(url, { publishedAs: PUBLISHED_AS });

    assert.deepEqual(
      value,
      { generation: 'second' },
      'the cached promise does not hide the value published since'
    );
  });
});
