import { module, test } from 'qunit';
import {
  currentRouteName,
  currentURL,
  find,
  settled,
  visit,
  waitUntil,
} from '@ember/test-helpers';
import { faker } from '@faker-js/faker';

import {
  INVENTORY,
  INVENTORY_ROUTE,
  currentParams,
  inventoryAt,
  leaveInventoryStep,
  pressNotification,
  setupInventoryTests,
} from 'irene/tests/helpers/sbom-inventory-embed-utils';

import {
  browser,
  writeAddress,
} from 'irene/tests/helpers/sbom-insights-embed-utils';

const APPS = '/dashboard/sbom/apps';

/** The popover of the bell, which stays in the page while it is closed. */
const notificationDrawer = () =>
  find('[data-test-notification-dropdown]').closest(
    '[data-test-ak-popover-root]'
  );

/** Whether each screen mounted so far has been taken down. */
const takenDown = (screens) => screens.map((screen) => screen.destroyed);

module('Acceptance | sbom inventory embed | notifications', function (hooks) {
  setupInventoryTests(hooks);

  test('a notification pressed on another page opens the inventory searched for its component', async function (assert) {
    await visit(APPS);
    await pressNotification();

    assert.strictEqual(currentRouteName(), INVENTORY_ROUTE);
    assert.deepEqual(currentParams(), { component_query: this.notified });
    assert.deepEqual(takenDown(this.reactScreens), [true, false]);
  });

  test('a notification pressed on another page starts at the first page, of the type and size left', async function (assert) {
    await visit(INVENTORY);
    writeAddress(
      this.owner,
      inventoryAt({
        component_limit: 25,
        component_offset: 50,
        component_query: this.searched,
        component_type: 'library',
      })
    );
    await visit(APPS);
    await pressNotification();

    assert.deepEqual(currentParams(), {
      component_limit: '25',
      component_query: this.notified,
      component_type: 'library',
    });
  });

  test('a notification pressed on the inventory mounts the screen again at its component', async function (assert) {
    const opened = inventoryAt({ component_query: this.searched });

    await visit(opened);
    writeAddress(this.owner, opened);
    await pressNotification();

    assert.deepEqual(currentParams(), { component_query: this.notified });
    assert.deepEqual(takenDown(this.reactScreens), [true, false]);
  });

  test('a notification keeps the type and size chosen since the inventory opened, and leaves the later page', async function (assert) {
    await visit(INVENTORY);
    writeAddress(
      this.owner,
      inventoryAt({
        component_limit: 10,
        component_offset: 30,
        component_query: this.searched,
        component_type: 'framework',
      })
    );
    await pressNotification();

    assert.deepEqual(currentParams(), {
      component_limit: '10',
      component_query: this.notified,
      component_type: 'framework',
    });
    assert.deepEqual(takenDown(this.reactScreens), [true, false]);
  });
});

module(
  'Acceptance | sbom inventory embed | same notification',
  function (hooks) {
    setupInventoryTests(hooks);

    /* irene still believes it is at the notification's component, so its router would do nothing. */
    test('the same notification pressed after another search mounts the screen again and closes the drawer', async function (assert) {
      await visit(APPS);
      await pressNotification();
      writeAddress(
        this.owner,
        inventoryAt({ component_query: faker.lorem.word() })
      );
      await pressNotification();

      assert.deepEqual(currentParams(), { component_query: this.notified });
      assert.deepEqual(takenDown(this.reactScreens), [true, true, false]);
      assert.dom(notificationDrawer()).hasStyle({ visibility: 'hidden' });
    });

    test('the same notification pressed on a later page of its own search returns to the first', async function (assert) {
      const later = inventoryAt({
        component_offset: 50,
        component_query: this.notified,
      });

      await visit(later);
      writeAddress(this.owner, later);
      await pressNotification();

      assert.deepEqual(currentParams(), { component_query: this.notified });
      assert.deepEqual(takenDown(this.reactScreens), [true, false]);
    });

    test('a notification pressed after its own search was cleared opens the search again', async function (assert) {
      const opened = inventoryAt({ component_query: this.notified });

      await visit(opened);
      writeAddress(this.owner, INVENTORY);
      await pressNotification();

      assert.strictEqual(currentURL(), opened);
      assert.deepEqual(takenDown(this.reactScreens), [true, false]);
    });
  }
);

module('Acceptance | sbom inventory embed | JSON names', function (hooks) {
  setupInventoryTests(hooks);

  /* React's router reads the address as JSON, so it quotes such a text itself. */
  test.each(
    'a notification of a component whose name reads as JSON is searched for by that text',
    ['1.10', '1e3', 'null', 'true', '"x"'],
    async function (assert, name) {
      this.server.schema.nfInAppNotifications
        .first()
        .update({ context: { component_name: name } });

      await visit(APPS);
      await pressNotification();

      const { component_query } = currentParams();

      assert.strictEqual(component_query, JSON.stringify(name));

      /* The same one again is still recognised as the search irene believes is open. */
      writeAddress(this.owner, INVENTORY);
      await pressNotification();

      assert.strictEqual(currentParams().component_query, component_query);
      assert.deepEqual(takenDown(this.reactScreens), [true, true, false]);
    }
  );
});

module('Acceptance | sbom inventory embed | slow Back', function (hooks) {
  setupInventoryTests(hooks);

  hooks.beforeEach(function () {
    const { pathname } = new URL(this.scanAddress, 'https://irene.test');

    this.pastAnalyses = pathname.slice(0, pathname.lastIndexOf('/'));

    /* Past analyses wait for the app, with the page before them left up. */
    this.server.get(
      '/v2/sb_projects/:id',
      (schema, { params }) => schema.sbomProjects.find(params.id)?.toJSON(),
      { timing: 300 }
    );

    /** Resolves once irene waits for the app of past analyses. */
    this.untilAppIsRead = () =>
      waitUntil(() =>
        this.server.pretender.requestReferences.some(({ request }) =>
          request.url.includes('/v2/sb_projects/')
        )
      );

    /** Steps Back to past analyses, up to where irene waits for the app. */
    this.stepBack = async (search = '') => {
      writeAddress(this.owner, `${this.pastAnalyses}${search}`);

      const arrived = visit(this.pastAnalyses);

      await this.untilAppIsRead();

      return () => arrived;
    };

    /** Asks for the notified component while irene waits, which gives the step Back up. */
    this.pressMeanwhile = async (assert, arrival) => {
      const givenUp = assert.rejects(arrival(), /TransitionAborted/);

      this.owner.lookup('service:sbom-inventory').openSearch(this.notified);
      await Promise.all([givenUp, settled()]);
    };
  });

  test('a notification pressed meanwhile takes nothing from the address of the next page', async function (assert) {
    assert.expect(3);

    const opened = { component_limit: '25', component_type: 'library' };

    await visit(inventoryAt({ ...opened, component_query: this.searched }));
    await this.pressMeanwhile(
      assert,
      await this.stepBack('?component_type=3&component_limit=10')
    );

    assert.strictEqual(currentRouteName(), INVENTORY_ROUTE);
    assert.deepEqual(currentParams(), {
      ...opened,
      component_query: this.notified,
    });
  });

  test('the same notification pressed meanwhile returns to a new mount of its search', async function (assert) {
    assert.expect(3);

    const opened = inventoryAt({ component_query: this.notified });

    await visit(opened);
    await this.pressMeanwhile(assert, await this.stepBack());

    assert.strictEqual(currentURL(), opened);
    assert.deepEqual(takenDown(this.reactScreens), [true, false]);
  });

  /* The screen left up draws the next page, whose trail takes the place of the inventory's. */
  test('the type and size left by Back are remembered though the trail is the next page’s by then', async function (assert) {
    await visit(INVENTORY);
    leaveInventoryStep(
      this.owner,
      inventoryAt({
        component_limit: 25,
        component_query: this.searched,
        component_type: 'library',
      })
    );

    const arrival = await this.stepBack();

    browser(this.owner).sessionStorage.setItem(
      'lastBreadcrumbsState',
      JSON.stringify({
        route: 'authenticated.dashboard.sbom.app-scans',
        items: [],
      })
    );

    await arrival();
    await pressNotification();

    assert.deepEqual(currentParams(), {
      component_limit: '25',
      component_query: this.notified,
      component_type: 'library',
    });
  });

  /* Ember tells the route of no second move while the first is under way. */
  test('the type and size are remembered when Back is pressed while a link is still opening its page', async function (assert) {
    const left = inventoryAt({
      component_limit: 25,
      component_query: this.searched,
      component_type: 'library',
    });

    await visit(INVENTORY);
    writeAddress(this.owner, left);

    this.owner.lookup('service:router').transitionTo(this.pastAnalyses);
    await this.untilAppIsRead();

    leaveInventoryStep(this.owner, left);
    writeAddress(this.owner, APPS);
    await visit(APPS);
    await pressNotification();

    assert.deepEqual(currentParams(), {
      component_limit: '25',
      component_query: this.notified,
      component_type: 'library',
    });
  });
});
