import Service from '@ember/service';
import { render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import { setupIntl } from 'ember-intl/test-support';
import { setupRenderingTest } from 'ember-qunit';
import { module, test } from 'qunit';

import { stubReactEmbed } from 'irene/tests/helpers/react-embed-utils';

const ROUTE = 'authenticated.dashboard.sbom.crypto-asset-details';

class RouterStub extends Service {
  currentRouteName = ROUTE;
  transitions = [];
  replacements = [];

  transitionTo(...args) {
    this.transitions.push(args);
  }

  replaceWith(...args) {
    this.replacements.push(args);
  }

  urlFor(...args) {
    return args.join('/');
  }
}

module('Integration | Component | sbom/crypto-asset-details', function (hooks) {
  setupRenderingTest(hooks);
  setupIntl(hooks, 'en');
  stubReactEmbed(hooks);

  hooks.beforeEach(async function () {
    this.owner.unregister('service:router');
    this.owner.register('service:router', RouterStub);

    const store = this.owner.lookup('service:store');

    this.sbomFile = store.createRecord('sbom-file', { id: '2' });

    this.sbomProject = store.createRecord('sbom-project', {
      id: '1',
      project: store.createRecord('project', { packageName: 'com.shop' }),
    });

    await render(hbs`
        <Sbom::CryptoAssetDetails
          @sbomProject={{this.sbomProject}}
          @sbomFile={{this.sbomFile}}
          @cryptoAssetId='7'
          @tab={{this.tab}}
        />
      `);
  });

  test('it replaces the history entry when a tab is opened, so that Back leaves the page', async function (assert) {
    const { onTabChange } = this.embeds.at(-1).props;

    onTabChange('quantum');
    onTabChange('overview');

    const { replacements, transitions } = this.owner.lookup('service:router');

    assert.deepEqual(replacements, [
      [ROUTE, { queryParams: { tab: 'quantum' } }],
      [ROUTE, { queryParams: { tab: null } }],
    ]);

    assert.deepEqual(transitions, []);
  });

  test('it hands the app and the open tab to the screen', async function (assert) {
    assert.propContains(this.embeds.at(-1).props, {
      sbFileId: '2',
      assetId: '7',
      packageName: 'com.shop',
      tab: 'overview',
    });

    this.set('tab', 'quantum');

    assert.strictEqual(this.embeds.at(-1).props.tab, 'quantum');
    assert.strictEqual(this.embeds.length, 1);
  });
});
