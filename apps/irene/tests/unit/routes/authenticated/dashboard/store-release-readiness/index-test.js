import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';

const LIST_PARAMS = [
  'app_limit',
  'app_offset',
  'app_query',
  'app_platform',
  'app_rejection_risk',
];

module(
  'Unit | Route | authenticated/dashboard/store-release-readiness/index',
  function (hooks) {
    setupTest(hooks);

    /** The list controller, holding the params the list was opened with. */
    const controllerOpenedWithFilters = (owner) => {
      const controller = owner.lookup(
        'controller:authenticated/dashboard/store-release-readiness/index'
      );

      controller.setProperties({
        app_limit: '24',
        app_offset: '24',
        app_query: 'appknox',
        app_platform: '1',
        app_rejection_risk: '2',
      });

      return controller;
    };

    test('clears the list params on leaving the list', function (assert) {
      assert.expect(LIST_PARAMS.length);

      const route = this.owner.lookup(
        'route:authenticated/dashboard/store-release-readiness/index'
      );

      const controller = controllerOpenedWithFilters(this.owner);

      route.resetController(controller, true, {});

      LIST_PARAMS.forEach((param) => {
        assert.strictEqual(controller.get(param), undefined, param);
      });
    });

    test('keeps the list params when the list is only refreshed', function (assert) {
      const route = this.owner.lookup(
        'route:authenticated/dashboard/store-release-readiness/index'
      );

      const controller = controllerOpenedWithFilters(this.owner);

      route.resetController(controller, false, {});

      assert.strictEqual(controller.get('app_platform'), '1');
      assert.strictEqual(controller.get('app_query'), 'appknox');
    });
  }
);
