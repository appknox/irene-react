import { faker } from '@faker-js/faker';
import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';
import { setupBrowserFakes } from 'ember-browser-services/test-support';

const APPS = 'authenticated.dashboard.sbom.apps';
const SCAN = 'authenticated.dashboard.sbom.scan-details';
const COMPONENT = 'authenticated.dashboard.sbom.component-details';

module(
  'Unit | Service | ak-breadcrumbs | recordStepAddresses',
  function (hooks) {
    setupTest(hooks);
    setupBrowserFakes(hooks, { window: true });

    hooks.beforeEach(function () {
      this.owner.setupRouter();

      this.service = this.owner.lookup('service:ak-breadcrumbs');

      const ids = faker.helpers.uniqueArray(faker.string.numeric, 3);
      const [project, scan] = ids;

      this.scanAddress = `/dashboard/sbom/apps/${project}/scans/${scan}`;

      this.service.breadcrumbItems = [
        { title: faker.lorem.word(), route: APPS },
        {
          title: faker.lorem.word(),
          route: SCAN,
          models: [project, scan],
          query: { tab: 'complete' },
        },
        { title: faker.lorem.word(), route: COMPONENT, models: ids },
      ];

      this.recorded = () =>
        JSON.parse(
          this.service.window.sessionStorage.getItem('lastBreadcrumbsState')
        );
    });

    test('every step but the open page is recorded with its address', function (assert) {
      const { breadcrumbItems: steps } = this.service;

      this.service.recordStepAddresses(COMPONENT, () => ({}));

      assert.deepEqual(this.recorded(), {
        route: COMPONENT,
        items: [
          { ...steps[0], to: '/dashboard/sbom/apps' },
          { ...steps[1], to: `${this.scanAddress}?tab=complete` },
          steps[2],
        ],
      });

      assert.notOk('to' in this.service.breadcrumbItems[2]);
    });

    test("a step's own query wins over a remembered one, which fills in the rest", function (assert) {
      this.service.recordStepAddresses(COMPONENT, (step) =>
        step.route === SCAN ? { tab: 'insights', view_type: 'list' } : {}
      );

      const { searchParams, pathname } = new URL(
        this.service.breadcrumbItems[1].to,
        'https://irene.test'
      );

      assert.strictEqual(pathname, this.scanAddress);

      assert.deepEqual(Object.fromEntries(searchParams), {
        tab: 'complete',
        view_type: 'list',
      });
    });
  }
);
