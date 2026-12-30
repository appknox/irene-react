import { module, test } from 'qunit';
import { setupApplicationTest } from 'ember-qunit';
import { visit, currentURL } from '@ember/test-helpers';
import { setupMirage } from 'ember-cli-mirage/test-support';
import Service from '@ember/service';

import { setupRequiredEndpoints } from '../helpers/acceptance-utils';

class IntegrationStub extends Service {
  async configure(user) {
    this.currentUser = user;
  }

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

module('Acceptance | Subscription Page', function (hooks) {
  setupApplicationTest(hooks);
  setupMirage(hooks);

  hooks.beforeEach(async function () {
    const { organization } = await setupRequiredEndpoints(this.server);

    this.owner.register('service:integration', IntegrationStub);
    this.owner.register('service:websocket', WebsocketStub);

    this.server.get('/v3/projects', () => {
      return { count: 0, next: null, previous: null, results: [] };
    });

    this.setProperties({ organization });
  });

  test('redirects to projects page if subscription is not enabled', async function (assert) {
    this.organization.update({
      show_subscription: false,
    });

    await visit('/dashboard/subscription');

    assert.strictEqual(currentURL(), '/dashboard/projects');

    assert.dom('[data-test-subscription-page]').doesNotExist();
  });
});
