import { module, test } from 'qunit';
import { render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import { setupRenderingTest } from 'ember-qunit';

module(
  'Integration | Component | sbom/embed-skeleton/inventory',
  function (hooks) {
    setupRenderingTest(hooks);

    test('it stands at the trail, the heading card, the search row and the area below', async function (assert) {
      await render(hbs`<Sbom::EmbedSkeleton::Inventory />`);

      assert.dom('[data-test-sbom-embed-skeleton-inventory]').exists();

      for (const part of ['trail', 'heading', 'search', 'results']) {
        assert
          .dom(`[data-test-sbom-embed-skeleton-inventory-${part}]`)
          .exists();
      }

      assert
        .dom('[data-test-sbom-embed-skeleton-inventory-results]')
        .hasStyle({ height: '500px' });
    });
  }
);
