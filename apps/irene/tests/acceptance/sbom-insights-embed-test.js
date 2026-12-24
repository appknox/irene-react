import { module, test } from 'qunit';
import {
  click,
  visit,
  currentRouteName,
  currentURL,
} from '@ember/test-helpers';
import { faker } from '@faker-js/faker';
import { t } from 'ember-intl/test-support';

import { openFromReact } from 'irene/tests/helpers/react-embed-utils';
import {
  INSIGHTS,
  browser,
  insightsController,
  leaveInsightsStep,
  recordedTrail,
  setupInsightsTests,
  stepAddress,
  writeAddress,
} from 'irene/tests/helpers/sbom-insights-embed-utils';

module('Acceptance | sbom insights embed | mount', function (hooks) {
  setupInsightsTests(hooks);

  test('one screen is drawn over the skeleton, with none of the page or trail irene drew', async function (assert) {
    await visit(this.opened);

    assert.strictEqual(currentURL(), this.opened);
    assert.deepEqual(
      this.reactScreens.map((screen) => screen.name),
      ['Sbom']
    );

    assert.dom('[data-test-sbomComponentInsights-container]').doesNotExist();
    assert
      .dom('[data-test-ak-breadcrumbs-auto-trail-container]')
      .doesNotExist();

    assert
      .dom(
        '[data-test-ak-skeleton]',
        this.reactScreens[0].element.parentElement
      )
      .exists();
  });

  test('the details and the insights of one component are two mounts', async function (assert) {
    await visit(this.details);
    await openFromReact(this.reactScreens, this.opened);

    assert.strictEqual(this.reactScreens.length, 2);
    assert.true(this.reactScreens[0].destroyed);
    assert.false(this.reactScreens[1].destroyed);
  });

  /* With no loading state to take the old screen down, only the key in the template does. */
  test('another component or parent mounts the screen again where the move skips the loading state', async function (assert) {
    await visit(this.insights);

    const route = this.owner.lookup(`route:${INSIGHTS.replaceAll('.', '/')}`);
    const model = route.modelFor(INSIGHTS);

    route.model = (params) => ({ ...model, queryParams: params });
    await openFromReact(this.reactScreens, `${this.base}/7/insights`);
    await openFromReact(this.reactScreens, this.otherInsights);

    assert.deepEqual(
      this.reactScreens.map((screen) => screen.destroyed),
      [true, true, false]
    );
  });
});

module('Acceptance | sbom insights embed | opening', function (hooks) {
  setupInsightsTests(hooks);

  test('the insights open at the top of the page', async function (assert) {
    await visit(this.details);

    const main = document.querySelector('#ak-dashboard-main-scroll-container');
    const filler = document.createElement('div');

    filler.style.height = '5000px';
    main.style.height = '200px';
    main.append(filler);
    main.scrollTop = 300;
    assert.strictEqual(main.scrollTop, 300);

    await openFromReact(this.reactScreens, this.opened);

    assert.strictEqual(main.scrollTop, 0);
  });

  test('an unknown address below a component is not found, and mounts nothing', async function (assert) {
    await visit(`${this.base}/0/unknown`);

    assert.strictEqual(currentRouteName(), 'not-found');
    assert.strictEqual(this.reactScreens.length, 0);
  });
});

module('Acceptance | sbom insights embed | scan step', function (hooks) {
  setupInsightsTests(hooks);

  test('the scan step leads back to the view the reader left', async function (assert) {
    const view = `${this.scanAddress}?component_query=${faker.lorem.word()}&view_type=list`;

    await visit(this.scanAddress);
    writeAddress(this.owner, view);
    await openFromReact(this.reactScreens, this.insights);

    assert.strictEqual(stepAddress(this.owner, 'scan-details'), view);
  });

  test('the scan step of a fresh link leads to the Complete view', async function (assert) {
    await visit(this.opened);

    assert.strictEqual(
      stepAddress(this.owner, 'scan-details'),
      `${this.scanAddress}?tab=complete`
    );
  });
});

module('Acceptance | sbom insights embed | insights step', function (hooks) {
  setupInsightsTests(hooks);

  test('the insights step keeps the vulnerability paged to where irene makes the move', async function (assert) {
    await visit(this.details);
    await openFromReact(this.reactScreens, this.opened);
    writeAddress(this.owner, this.paged);
    await openFromReact(this.reactScreens, this.details);

    assert.strictEqual(
      stepAddress(this.owner, 'component-insights'),
      this.paged
    );
  });

  /* After Back the address is already the details', and only React knows where the reader was. */
  test('the insights step keeps the vulnerability paged to after Back', async function (assert) {
    await visit(this.details);
    await openFromReact(this.reactScreens, this.opened);
    writeAddress(this.owner, this.details);
    leaveInsightsStep(this.owner, this.paged);
    await visit(this.details);

    assert.strictEqual(
      stepAddress(this.owner, 'component-insights'),
      this.paged
    );
  });
});

module('Acceptance | sbom insights embed | stale step', function (hooks) {
  setupInsightsTests(hooks);

  test('an earlier vulnerability in the step does not outlive the next opening', async function (assert) {
    await visit(this.details);
    await openFromReact(this.reactScreens, this.opened);
    writeAddress(this.owner, this.paged);
    await openFromReact(this.reactScreens, this.details);
    await openFromReact(this.reactScreens, this.insights);

    // The stand-in window does not follow irene's router.
    writeAddress(this.owner, this.insights);
    await openFromReact(this.reactScreens, this.details);

    assert.strictEqual(
      stepAddress(this.owner, 'component-insights'),
      this.insights
    );
  });

  /* A page with no trail leaves the record ending at the insights, and a full load starts from it. */
  test('a vulnerability React left in the record does not outlive a full load of the page', async function (assert) {
    const [, , , , app, , scan, , component, parent] = this.insights.split('/');

    browser(this.owner).sessionStorage.setItem(
      'lastBreadcrumbsState',
      JSON.stringify({
        route: INSIGHTS,
        items: [
          {
            title: faker.lorem.word(),
            route: INSIGHTS,
            models: [app, scan, component, parent],
            to: this.paged,
          },
        ],
      })
    );

    await visit(this.insights);
    writeAddress(this.owner, this.insights);
    await openFromReact(this.reactScreens, this.details);

    assert.strictEqual(
      stepAddress(this.owner, 'component-insights'),
      this.insights
    );
  });

  test('the step under another parent names no vulnerability', async function (assert) {
    await visit(this.opened);
    writeAddress(this.owner, this.paged);
    await visit(`${this.base}/7/insights`);
    await openFromReact(this.reactScreens, `${this.base}/7/overview`);

    assert.strictEqual(
      stepAddress(this.owner, 'component-insights'),
      `${this.base}/7/insights`
    );
  });
});

module('Acceptance | sbom insights embed | vuln', function (hooks) {
  setupInsightsTests(hooks);

  test('the controller reads the vulnerability back as the page is left by a link of irene', async function (assert) {
    await visit(this.opened);
    writeAddress(this.owner, this.paged);
    await visit('/dashboard/sbom/apps');

    assert.strictEqual(insightsController(this.owner).vuln, this.pagedId);
  });

  test('a vulnerability of digits is kept as React quotes it, so the link reads back as text', async function (assert) {
    const quoted = `${this.insights}?vuln=%221234%22`;

    await visit(this.details);
    await openFromReact(this.reactScreens, this.opened);
    writeAddress(this.owner, quoted);
    await openFromReact(this.reactScreens, this.details);

    assert.strictEqual(stepAddress(this.owner, 'component-insights'), quoted);
  });

  test('the last of a repeated vulnerability counts, and an empty one names none', async function (assert) {
    const { vuln } = insightsController(this.owner);

    assert.strictEqual(vuln, null);
    await visit(this.opened);
    writeAddress(this.owner, `${this.opened}&vuln=${this.pagedId}`);
    await visit('/dashboard/sbom/apps');
    assert.strictEqual(insightsController(this.owner).vuln, this.pagedId);

    await visit(this.opened);
    writeAddress(this.owner, `${this.insights}?vuln=`);
    await visit('/dashboard/sbom/apps');
    assert.strictEqual(insightsController(this.owner).vuln, null);
  });
});

module('Acceptance | sbom insights embed | leaving', function (hooks) {
  setupInsightsTests(hooks);

  test('the address of another page is not read for the vulnerability', async function (assert) {
    await visit(this.opened);
    writeAddress(this.owner, `${this.otherInsights}?vuln=${this.pagedId}`);
    await visit('/dashboard/sbom/apps');

    assert.strictEqual(
      `${this.insights}?vuln=${insightsController(this.owner).vuln}`,
      this.opened
    );
  });

  test('the sidebar entry of the module starts the trail again, and Back returns to the vulnerability paged to', async function (assert) {
    await visit(this.details);
    await openFromReact(this.reactScreens, this.opened);
    writeAddress(this.owner, this.paged);
    await click(`[data-test-side-menu-item="${t('SBOM')}"] a`);

    assert.strictEqual(currentURL(), '/dashboard/sbom/apps?app_offset=0');
    assert.strictEqual(insightsController(this.owner).vuln, this.pagedId);
    assert.deepEqual(recordedTrail(this.owner).items, []);

    // Back opens the entry React wrote as the reader paged.
    await visit(this.paged);
    await openFromReact(this.reactScreens, this.details);

    assert.strictEqual(
      stepAddress(this.owner, 'component-insights'),
      this.paged
    );
  });

  test('insights opened afresh after the sidebar entry leave a step without the vulnerability', async function (assert) {
    await visit(this.opened);
    writeAddress(this.owner, this.paged);
    await click(`[data-test-side-menu-item="${t('SBOM')}"] a`);
    await openFromReact(this.reactScreens, this.insights);
    writeAddress(this.owner, this.insights);
    await openFromReact(this.reactScreens, this.details);

    assert.strictEqual(
      stepAddress(this.owner, 'component-insights'),
      this.insights
    );
  });

  test('reopening from an insights row starts without the vulnerability left open', async function (assert) {
    await visit(this.scanAddress);
    await openFromReact(this.reactScreens, this.insights);
    writeAddress(this.owner, this.paged);
    await openFromReact(this.reactScreens, this.scanAddress);
    await openFromReact(this.reactScreens, this.insights);

    assert.strictEqual(currentURL(), this.insights);
    assert.strictEqual(insightsController(this.owner).vuln, null);
  });
});
