import { module, test } from 'qunit';
import { visit, currentURL, find, click } from '@ember/test-helpers';

import { setupApplicationTest } from 'ember-qunit';
import { setupRequiredEndpoints } from 'irene/tests/helpers/acceptance-utils';
import {
  openFromReact,
  setupReactEmbedStub,
} from 'irene/tests/helpers/react-embed-utils';
import { setupMirage } from 'ember-cli-mirage/test-support';
import { setupBrowserFakes } from 'ember-browser-services/test-support';
import Service from '@ember/service';
import { faker } from '@faker-js/faker';

import { ReachabilityScanStatus, SbomScanStatus } from 'irene/models/sbom-file';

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

class NotificationsStub extends Service {
  errorMsg = null;
  successMsg = null;
  infoMsg = null;

  error(msg) {
    this.errorMsg = msg;
  }

  success(msg) {
    this.successMsg = msg;
  }

  info(msg) {
    this.infoMsg = msg;
  }

  setDefaultAutoClear() {}
}

// ─── Selectors ───
const selectors = {
  scanDetailsCrumb:
    '[data-test-ak-breadcrumbs-auto-trail-item-key="authenticated.dashboard.sbom.scan-details"]',
};

module('Acceptance | sbom', function (hooks) {
  setupApplicationTest(hooks);
  setupMirage(hooks);
  setupReactEmbedStub(hooks);

  hooks.beforeEach(async function () {
    const { organization } = await setupRequiredEndpoints(this.server);

    organization.update({
      features: {
        sbom: true,
        reachability: true,
      },
    });

    const files = this.server.createList('file', 5);

    files.forEach((file, i) =>
      this.server.create('project', {
        last_file: file,
        platform: i === 2 ? 0 : faker.helpers.arrayElement([0, 1]),
      })
    );

    const sbomFiles = this.server.createList('sbom-file', 5);

    sbomFiles[1].update({
      status: SbomScanStatus.COMPLETED,
    });

    const sbomProjects = sbomFiles.map((sbomFile) =>
      this.server.create('sbom-project', { latest_sb_file: sbomFile.id })
    );

    const sbomComponents = sbomFiles.map((sbomFile) =>
      this.server.create('sbom-component', { sb_file: sbomFile.id })
    );

    this.server.create('sbom-scan-summary');

    this.server.get('/v2/server_configuration', () => {
      return {
        enterprise: false,
      };
    });

    this.server.get('/v2/sb_projects', (schema) => {
      const results = schema.sbomProjects.all().models;

      return { count: results.length, next: null, previous: null, results };
    });

    this.server.get('/v2/sb_projects/:id', (schema, req) => {
      return schema.sbomProjects.find(`${req.params.id}`)?.toJSON();
    });

    this.server.get('/v2/sb_files/:id', (schema, req) => {
      return schema.sbomFiles.find(`${req.params.id}`)?.toJSON();
    });

    this.server.get('/v3/projects/:id', (schema, req) => {
      return schema.projects.find(`${req.params.id}`)?.toJSON();
    });

    this.server.get('/v3/files/:id', (schema, req) => {
      return schema.files.find(`${req.params.id}`)?.toJSON();
    });

    this.server.get(
      '/v2/sb_projects/:id/sb_files/:fileId/summary',
      (schema) => {
        return schema.sbomScanSummaries.first()?.toJSON();
      }
    );

    this.server.get(
      '/v2/sb_files/:id/sb_file_components',
      (schema, request) => {
        const results = schema.sbomComponents.all().models;

        const retdata = results.slice(
          request.queryParams.offset,
          request.queryParams.offset + request.queryParams.limit
        );

        return {
          count: retdata.length,
          next: null,
          previous: null,
          results: retdata,
        };
      }
    );

    this.owner.register('service:integration', IntegrationStub);
    this.owner.register('service:websocket', WebsocketStub);
    this.owner.register('service:notifications', NotificationsStub);

    this.setProperties({
      sbomProjects,
      sbomFiles,
      sbomComponents,
    });
  });

  test('test sbom scan details', async function (assert) {
    this.sbomFiles[0].update({
      status: SbomScanStatus.COMPLETED,
    });

    this.server.get('/v2/sb_projects/:id/sb_files', (schema) => {
      const results = schema.sbomFiles.all().models;

      return { count: results.length, next: null, previous: null, results };
    });

    this.server.get('/v2/sb_file_component/:id', (schema, req) =>
      schema.sbomComponents.find(`${req.params.id}`)?.toJSON()
    );

    this.server.get(
      '/v2/sb_file_component/:comp_id/sb_vulnerability_audits',
      (schema) => {
        const results = schema.sbomVulnerabilityAudits.all().models;

        return { count: results.length, next: null, previous: null, results };
      }
    );

    await visit(
      `/dashboard/sbom/apps/${this.sbomProjects[0].id}/scans/${this.sbomFiles[0].id}`
    );

    await openFromReact(
      this.reactScreens,
      `${currentURL()}/components/${this.sbomComponents[0].id}/0/overview`
    );

    assert.strictEqual(
      currentURL(),
      `/dashboard/sbom/apps/${this.sbomProjects[0].id}/scans/${this.sbomFiles[0].id}/components/${this.sbomComponents[0].id}/0/overview`
    );

    const [, componentScreen] = this.reactScreens;

    await visit(
      `/dashboard/sbom/apps/${this.sbomProjects[0].id}/scans/${this.sbomFiles[0].id}/components/${this.sbomComponents[0].id}/0/vulnerabilities`
    );

    assert.strictEqual(
      currentURL(),
      `/dashboard/sbom/apps/${this.sbomProjects[0].id}/scans/${this.sbomFiles[0].id}/components/${this.sbomComponents[0].id}/0/vulnerabilities`
    );

    assert.strictEqual(this.reactScreens.length, 2);
    assert.false(componentScreen.destroyed, 'both tabs share one screen');
  });

  test('test sbom scan details for outdated files', async function (assert) {
    this.sbomFiles[1].update({ is_outdated: true });

    this.server.get('/v2/sb_projects/:id/sb_files', (schema) => {
      const results = schema.sbomFiles.all().models;

      return { count: results.length, next: null, previous: null, results };
    });

    this.server.get('/v2/sb_file_component/:id', (schema, req) =>
      schema.sbomComponents.find(`${req.params.id}`)?.toJSON()
    );

    this.server.get(
      '/v2/sb_file_component/:comp_id/sb_vulnerability_audits',
      (schema) => {
        const results = schema.sbomVulnerabilityAudits.all().models;

        return { count: results.length, next: null, previous: null, results };
      }
    );

    await visit(
      `/dashboard/sbom/apps/${this.sbomProjects[1].id}/scans/${this.sbomFiles[1].id}`
    );

    await openFromReact(
      this.reactScreens,
      `${currentURL()}/components/${this.sbomComponents[1].id}/0/overview`
    );

    assert.strictEqual(
      currentURL(),
      `/dashboard/sbom/apps/${this.sbomProjects[1].id}/scans/${this.sbomFiles[1].id}/components/${this.sbomComponents[1].id}/0/overview`
    );

    const [, componentScreen] = this.reactScreens;

    await visit(
      `/dashboard/sbom/apps/${this.sbomProjects[1].id}/scans/${this.sbomFiles[1].id}/components/${this.sbomComponents[1].id}/0/vulnerabilities`
    );

    assert.strictEqual(
      currentURL(),
      `/dashboard/sbom/apps/${this.sbomProjects[1].id}/scans/${this.sbomFiles[1].id}/components/${this.sbomComponents[1].id}/0/vulnerabilities`
    );

    assert.strictEqual(this.reactScreens.length, 2);
    assert.false(componentScreen.destroyed, 'both tabs share one screen');
  });

  module('reachability insights', function (nestedHooks) {
    setupBrowserFakes(nestedHooks, { window: true });

    nestedHooks.beforeEach(function () {
      this.sbomFiles[1].update({
        reachability_status: ReachabilityScanStatus.COMPLETED,
      });

      this.audits = this.server.createList(
        'sbom-vulnerability-audit',
        3,
        'confirmedReachable'
      );

      this.vulnIds = this.audits.map(
        (a) => a.sb_vulnerability.vulnerability_id
      );

      this.server.get('/v2/sb_file_component/:id', (schema, req) =>
        schema.sbomComponents.find(`${req.params.id}`)?.toJSON()
      );

      this.server.get(
        '/v2/sb_file_component/:comp_id/sb_vulnerability_audits',
        (schema) => {
          const results = schema.sbomVulnerabilityAudits.all().models;

          return { count: results.length, next: null, previous: null, results };
        }
      );

      this.scanUrl = `/dashboard/sbom/apps/${this.sbomProjects[1].id}/scans/${this.sbomFiles[1].id}`;
      this.componentPath = `${this.scanUrl}/components/${this.sbomComponents[1].id}/0`;
    });

    test('an insights tab row opens the component insights page with a pager', async function (assert) {
      await visit(`${this.scanUrl}?tab=insights`);

      await openFromReact(this.reactScreens, `${this.componentPath}/insights`);

      assert.strictEqual(currentURL(), `${this.componentPath}/insights`);

      assert.dom('[data-test-sbomComponentInsights-container]').exists();
      assert.dom('[data-test-knoxiq-validatedFindings-nav]').exists();

      assert
        .dom('[data-test-sbomComponentInsights-vulnerabilities-id]')
        .hasText(this.vulnIds[0]);

      await click('[data-test-knoxiq-validatedFindings-nav-next]');

      assert
        .dom('[data-test-sbomComponentInsights-vulnerabilities-id]')
        .hasText(this.vulnIds[1]);

      assert.strictEqual(
        currentURL(),
        `${this.componentPath}/insights?vuln=${encodeURIComponent(this.vulnIds[1])}`
      );
    });

    test('the parent crumb of a paged insights page returns to the insights tab', async function (assert) {
      await visit(this.scanUrl);

      await openFromReact(this.reactScreens, `${this.componentPath}/insights`);
      await click('[data-test-knoxiq-validatedFindings-nav-next]');

      await click(find(selectors.scanDetailsCrumb).firstElementChild);

      assert.strictEqual(currentURL(), this.scanUrl);
    });

    test('the parent crumb of component details returns to the complete tab', async function (assert) {
      await visit(this.scanUrl);

      // React writes the tab and the view into the address without telling irene.
      this.owner.lookup('service:browser/window').location.href =
        `${this.scanUrl}?tab=complete&view_type=list`;

      await openFromReact(this.reactScreens, `${this.componentPath}/overview`);

      // React draws the crumb from the address irene records for the step.
      const { items } = JSON.parse(
        this.owner
          .lookup('service:browser/window')
          .sessionStorage.getItem('lastBreadcrumbsState')
      );

      const scanStep = items.find(
        (item) => item.route === 'authenticated.dashboard.sbom.scan-details'
      );

      await openFromReact(this.reactScreens, scanStep.to);

      assert.strictEqual(
        currentURL(),
        `${this.scanUrl}?tab=complete&view_type=list`
      );
    });

    test('reopening an insights row starts on the first vulnerability', async function (assert) {
      await visit(`${this.scanUrl}?tab=insights`);
      await openFromReact(this.reactScreens, `${this.componentPath}/insights`);
      await click('[data-test-knoxiq-validatedFindings-nav-next]');

      await visit(`${this.scanUrl}?tab=insights`);
      await openFromReact(this.reactScreens, `${this.componentPath}/insights`);

      assert
        .dom('[data-test-sbomComponentInsights-vulnerabilities-id]')
        .hasText(this.vulnIds[0]);
    });

    test('the insight link on the vulnerabilities tab lands on that vulnerability', async function (assert) {
      await visit(`${this.componentPath}/vulnerabilities`);

      await openFromReact(
        this.reactScreens,
        `${this.componentPath}/insights?vuln=${encodeURIComponent(this.vulnIds[1])}`
      );

      assert.strictEqual(
        currentURL().split('?')[0],
        `${this.componentPath}/insights`
      );

      const shown = find(
        '[data-test-sbomComponentInsights-vulnerabilities-id]'
      ).textContent.trim();

      assert.strictEqual(
        new URL(currentURL(), 'https://x').searchParams.get('vuln'),
        shown
      );

      assert.strictEqual(shown, this.vulnIds[1]);
    });
  });

  // Test for combined filters
});
