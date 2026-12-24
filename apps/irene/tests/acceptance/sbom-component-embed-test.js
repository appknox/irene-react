import { module, test } from 'qunit';
import { visit, currentURL } from '@ember/test-helpers';
import { setupApplicationTest } from 'ember-qunit';
import { setupMirage } from 'ember-cli-mirage/test-support';
import { setupBrowserFakes } from 'ember-browser-services/test-support';
import Service from '@ember/service';
import { faker } from '@faker-js/faker';

import { setupRequiredEndpoints } from 'irene/tests/helpers/acceptance-utils';
import {
  openFromReact,
  setupReactEmbedStub,
} from 'irene/tests/helpers/react-embed-utils';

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

module('Acceptance | sbom component embed', function (hooks) {
  setupApplicationTest(hooks);
  setupMirage(hooks);
  setupBrowserFakes(hooks, { window: true });
  setupReactEmbedStub(hooks);

  hooks.beforeEach(async function () {
    const { organization } = await setupRequiredEndpoints(this.server);

    organization.update({ features: { sbom: true } });

    const scan = this.server.create('sbom-file');

    this.server.create('project', { last_file: this.server.create('file') });
    this.server.create('sbom-scan-summary');

    const project = this.server.create('sbom-project', {
      latest_sb_file: scan.id,
    });

    const components = this.server.createList('sbom-component', 2, {
      sb_file: scan.id,
    });

    const answerById = (path, collection) =>
      this.server.get(path, (schema, req) =>
        schema[collection].find(req.params.id)?.toJSON()
      );

    answerById('/v2/sb_projects/:id', 'sbomProjects');
    answerById('/v2/sb_files/:id', 'sbomFiles');
    answerById('/v3/projects/:id', 'projects');
    answerById('/v3/files/:id', 'files');
    answerById('/v2/sb_file_component/:id', 'sbomComponents');

    this.server.get('/v2/server_configuration', () => ({ enterprise: false }));

    this.server.get('/v2/sb_projects/:id/sb_files/:fileId/summary', (schema) =>
      schema.sbomScanSummaries.first()?.toJSON()
    );

    this.owner.register('service:integration', IntegrationStub);
    this.owner.register('service:websocket', WebsocketStub);

    const scanAddress = `/dashboard/sbom/apps/${project.id}/scans/${scan.id}`;
    const [component, other] = components;

    this.setProperties({
      project,
      scanAddress,
      base: `${scanAddress}/components/${component.id}`,
      otherBase: `${scanAddress}/components/${other.id}`,
    });
  });

  /* The steps irene recorded for React to draw. */
  const recordedSteps = (owner) =>
    JSON.parse(
      owner
        .lookup('service:browser/window')
        .sessionStorage.getItem('lastBreadcrumbsState')
    ).items;

  const stepAddress = (owner, route) =>
    recordedSteps(owner).find(
      (step) => step.route === `authenticated.dashboard.sbom.${route}`
    )?.to;

  /* What React writes as the reader moves, without telling irene. */
  const writeAddress = (owner, address) => {
    owner.lookup('service:browser/window').location.href = address;
  };

  const assertMountedAgain = (assert, screens) => {
    assert.strictEqual(screens.length, 2, 'a second screen is mounted');
    assert.true(screens[0].destroyed, 'the first screen is destroyed');
    assert.false(screens[1].destroyed, 'the second screen stays');
  };

  test('both tabs draw one screen over the skeleton, and a change of tab keeps it', async function (assert) {
    await visit(`${this.base}/0/overview`);

    assert.deepEqual(
      this.reactScreens.map((screen) => screen.name),
      ['Sbom']
    );

    assert.dom('[data-test-sbomComponentDetails-container]').doesNotExist();
    assert.dom('[data-test-ak-tab-item]').doesNotExist();

    assert
      .dom('[data-test-ak-breadcrumbs-auto-trail-container]')
      .doesNotExist();

    assert
      .dom(
        '[data-test-ak-skeleton]',
        this.reactScreens[0].element.parentElement
      )
      .exists();

    await visit(`${this.base}/0/vulnerabilities`);

    assert.strictEqual(currentURL(), `${this.base}/0/vulnerabilities`);
    assert.strictEqual(this.reactScreens.length, 1);
    assert.false(this.reactScreens[0].destroyed);
    assert.true(this.reactScreens[0].element.isConnected);
  });

  test('the bare address opens the overview under the same parent', async function (assert) {
    await visit(`${this.base}/7`);

    assert.strictEqual(currentURL(), `${this.base}/7/overview`);
    assert.strictEqual(this.reactScreens.length, 1);
  });

  test('another component mounts the screen again', async function (assert) {
    assert.expect(3);

    await visit(`${this.base}/0/overview`);
    await openFromReact(this.reactScreens, `${this.otherBase}/0/overview`);

    assertMountedAgain(assert, this.reactScreens);
  });

  test('another parent of the same component mounts the screen again', async function (assert) {
    assert.expect(3);

    await visit(`${this.base}/0/overview`);
    await openFromReact(this.reactScreens, `${this.base}/7/overview`);

    assertMountedAgain(assert, this.reactScreens);
  });

  /* With no loading state to take the old screen down, only the key in the template does. */
  test('another parent mounts the screen again where the move skips the loading state', async function (assert) {
    assert.expect(3);

    await visit(`${this.base}/0/overview`);

    const route = this.owner.lookup(
      'route:authenticated/dashboard/sbom/component-details'
    );

    const model = route.modelFor(route.routeName);

    route.model = (params) => ({ ...model, queryParams: params });
    await openFromReact(this.reactScreens, `${this.base}/7/overview`);

    assertMountedAgain(assert, this.reactScreens);
  });

  test('another component opens at the top of the page', async function (assert) {
    await visit(`${this.base}/0/overview`);

    const main = document.querySelector('#ak-dashboard-main-scroll-container');
    const filler = document.createElement('div');

    filler.style.height = '5000px';
    main.style.height = '200px';
    main.append(filler);
    main.scrollTop = 300;

    assert.strictEqual(main.scrollTop, 300);

    await openFromReact(this.reactScreens, `${this.otherBase}/0/overview`);

    assert.strictEqual(main.scrollTop, 0);
  });

  test('the recorded trail gives each step above the page its address, with the scan as the reader left it', async function (assert) {
    const view = `${this.scanAddress}?component_query=${faker.lorem.word()}&view_type=list`;

    await visit(`/dashboard/sbom/apps/${this.project.id}/scans`);
    await visit(this.scanAddress);
    writeAddress(this.owner, view);
    await openFromReact(this.reactScreens, `${this.base}/0/overview`);

    assert.deepEqual(
      recordedSteps(this.owner).map((step) => step.to),
      [
        '/dashboard/sbom/apps',
        `/dashboard/sbom/apps/${this.project.id}/scans`,
        view,
        undefined,
      ]
    );
  });

  test('a component opened by its address leads back to the scan on its Complete view', async function (assert) {
    await visit(`${this.base}/0/overview`);

    assert.strictEqual(
      stepAddress(this.owner, 'scan-details'),
      `${this.scanAddress}?tab=complete`
    );
  });

  test('a component of another scan leads back to its own scan, without this one’s view', async function (assert) {
    const scan = this.server.create('sbom-file', {
      sb_project: this.project.id,
    });

    const component = this.server.create('sbom-component', {
      sb_file: scan.id,
    });

    const other = `/dashboard/sbom/apps/${this.project.id}/scans/${scan.id}`;

    await visit(this.scanAddress);
    writeAddress(
      this.owner,
      `${this.scanAddress}?component_query=${faker.lorem.word()}`
    );
    await visit('/dashboard/sbom/apps');
    await visit(`${other}/components/${component.id}/0/overview`);

    assert.strictEqual(
      stepAddress(this.owner, 'scan-details'),
      `${other}?tab=complete`
    );
  });

  module('back from insights', function (hooks) {
    /* Insights are irene's page, which reads the component's vulnerabilities. */
    hooks.beforeEach(function () {
      const [, audit] = this.server.createList(
        'sbom-vulnerability-audit',
        2,
        'confirmedReachable'
      );

      this.server.get(
        '/v2/sb_file_component/:id/sb_vulnerability_audits',
        (schema) => {
          const results = schema.sbomVulnerabilityAudits.all().models;

          return { count: results.length, next: null, previous: null, results };
        }
      );

      this.insights = `${this.base}/0/insights`;
      this.vulnerability = `${this.insights}?vuln=${encodeURIComponent(audit.sb_vulnerability.vulnerability_id)}`;
    });

    test('the insights step keeps the vulnerability the reader had open', async function (assert) {
      await visit(`${this.base}/0/vulnerabilities`);
      await openFromReact(this.reactScreens, this.vulnerability);
      await visit(`${this.base}/0/vulnerabilities`);

      assert.strictEqual(
        stepAddress(this.owner, 'component-insights'),
        this.vulnerability
      );
    });

    test('the insights step names no vulnerability where none was chosen', async function (assert) {
      await visit(`${this.base}/0/vulnerabilities`);
      await openFromReact(this.reactScreens, this.insights);
      await visit(`${this.base}/0/vulnerabilities`);

      assert.strictEqual(
        stepAddress(this.owner, 'component-insights'),
        this.insights
      );
    });

    test('the insights step leaves out a vulnerability chosen under another parent', async function (assert) {
      await visit(`${this.base}/0/vulnerabilities`);
      await openFromReact(this.reactScreens, this.vulnerability);

      const insights = this.owner.lookup(
        'controller:authenticated/dashboard/sbom/component-insights'
      );

      const { model } = insights;

      insights.model = {
        ...model,
        queryParams: { ...model.queryParams, sbom_component_parent_id: '7' },
      };

      await visit(`${this.base}/0/vulnerabilities`);

      assert.strictEqual(
        stepAddress(this.owner, 'component-insights'),
        this.insights
      );
    });
  });

  /* The past analyses page draws the same steps, so an address recorded earlier must not outlive the view. */
  test('past analyses lead back to the scan as the reader last left it', async function (assert) {
    const [first, last] = faker.helpers.uniqueArray(faker.lorem.word, 2);
    const viewOf = (query) =>
      `${this.scanAddress}?component_query=${query}&view_type=list`;

    await visit(this.scanAddress);
    writeAddress(this.owner, viewOf(first));
    await openFromReact(this.reactScreens, `${this.base}/0/overview`);
    await openFromReact(this.reactScreens, viewOf(first));

    writeAddress(this.owner, viewOf(last));
    await openFromReact(
      this.reactScreens,
      `/dashboard/sbom/apps/${this.project.id}/scans`
    );

    assert.strictEqual(stepAddress(this.owner, 'scan-details'), viewOf(last));
  });
});
