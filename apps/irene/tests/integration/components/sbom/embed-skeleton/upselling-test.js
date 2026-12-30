import { module, test } from 'qunit';
import { render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import { setupRenderingTest } from 'ember-qunit';

module(
  'Integration | Component | sbom/embed-skeleton/upselling',
  function (hooks) {
    setupRenderingTest(hooks);

    test('it stands at the band, the two groups of features and the footer', async function (assert) {
      await render(hbs`<Sbom::EmbedSkeleton::Upselling />`);

      assert.dom('[data-test-sbom-embed-skeleton-upselling]').exists();

      assert
        .dom('[data-test-sbom-embed-skeleton-upselling-band]')
        .hasStyle({ height: '375px' });

      assert
        .dom('[data-test-sbom-embed-skeleton-upselling-group]')
        .exists({ count: 2 });

      assert
        .dom('[data-test-sbom-embed-skeleton-upselling-feature]')
        .exists({ count: 8 });

      assert.dom('[data-test-sbom-embed-skeleton-upselling-footer]').exists();
    });
  }
);
