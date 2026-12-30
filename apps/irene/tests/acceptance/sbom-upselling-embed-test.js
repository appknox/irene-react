import { module, test } from 'qunit';
import { currentURL, visit } from '@ember/test-helpers';
import { setupApplicationTest } from 'ember-qunit';
import { setupMirage } from 'ember-cli-mirage/test-support';
import { setupBrowserFakes } from 'ember-browser-services/test-support';
import { getPageTitle } from 'ember-page-title/test-support';
import Service from '@ember/service';

import { setupRequiredEndpoints } from 'irene/tests/helpers/acceptance-utils';
import { setupReactEmbedStub } from 'irene/tests/helpers/react-embed-utils';

class IntegrationStub extends Service {
  async configure() {}

  isPendoEnabled() {
    return false;
  }

  isCrispEnabled() {
    return false;
  }
}

class WebsocketStub extends Service {
  async connect() {}

  async configure() {}
}

const APPS = '/dashboard/sbom/apps';

module('Acceptance | sbom upselling embed', function (hooks) {
  setupApplicationTest(hooks);
  setupMirage(hooks);
  setupBrowserFakes(hooks, { window: true });
  setupReactEmbedStub(hooks);

  hooks.beforeEach(async function () {
    const { organization } = await setupRequiredEndpoints(this.server);

    this.server.get('/v2/server_configuration', () => ({ enterprise: false }));

    this.owner.register('service:integration', IntegrationStub);
    this.owner.register('service:websocket', WebsocketStub);

    this.setFeature = (sbom) => organization.update({ features: { sbom } });
    this.mounted = () => this.reactScreens.map((screen) => screen.name);
  });

  test.each(
    'it mounts the React upselling at every SBOM address without the feature',
    ['/dashboard/sbom', APPS, '/dashboard/sbom/component-inventory'],
    async function (assert, address) {
      this.setFeature(false);

      await visit(address);

      assert.strictEqual(currentURL(), address);
      assert.deepEqual(this.mounted(), ['SbomUpselling']);
      assert.dom('[data-test-sbom-embed-skeleton-upselling]').exists();
      assert.dom('[data-test-sbom-upselling-image]').doesNotExist();
      assert.true(getPageTitle().startsWith('SCA'));
    }
  );

  test('it sends the feature request event when the React page reports a request', async function (assert) {
    this.setFeature(false);

    const requests = [];

    this.owner.lookup('service:analytics').track = (event) => {
      if (event.name === 'FEATURE_REQUEST_EVENT') {
        requests.push(event.properties);
      }
    };

    await visit(APPS);

    assert.deepEqual(requests, [], 'nothing is sent before the request');

    this.reactScreens[0].props.onRequested();

    assert.deepEqual(requests, [{ feature: 'sbom' }]);
  });

  test('it mounts the page of the open route with the feature', async function (assert) {
    this.setFeature(true);

    await visit(APPS);

    assert.deepEqual(this.mounted(), ['Sbom']);
    assert.dom('[data-test-sbom-embed-skeleton-upselling]').doesNotExist();
    assert.dom('[data-test-sbom-embed-skeleton-list]').exists();
  });
});
