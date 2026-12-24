import { module, test } from 'qunit';
import { visit, currentURL, find, findAll, click } from '@ember/test-helpers';

import { setupApplicationTest } from 'ember-qunit';
import { setupRequiredEndpoints } from 'irene/tests/helpers/acceptance-utils';
import {
  openFromReact,
  setupReactEmbedStub,
} from 'irene/tests/helpers/react-embed-utils';
import { setupMirage } from 'ember-cli-mirage/test-support';
import { setupBrowserFakes } from 'ember-browser-services/test-support';
import { t } from 'ember-intl/test-support';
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

    assert
      .dom('[data-test-sbomComponentDetails-headerTitleValue]')
      .containsText(this.sbomComponents[0].name);

    assert
      .dom('[data-test-sbom-component-tree-header]')
      .exists()
      .hasText(t('dependencyTree'));

    assert
      .dom('[data-test-sbomComponentDetails-tab="vulnerabilities"]')
      .exists();

    assert.dom('[data-test-sbomComponentDetails-tab="overview"]').exists();

    assert
      .dom('[data-test-component-tree-nodeLabel]')
      .containsText(this.sbomComponents[0].name)
      .hasClass(/tree-label-highlighted-text/);

    assert.dom('[data-test-component-tree-returnIcon]').exists();

    await click(`[data-test-sbomComponentDetails-tab="vulnerabilities"] a`);

    assert.strictEqual(
      currentURL(),
      `/dashboard/sbom/apps/${this.sbomProjects[0].id}/scans/${this.sbomFiles[0].id}/components/${this.sbomComponents[0].id}/0/vulnerabilities`
    );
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

    assert
      .dom('[data-test-sbomComponentDetails-headerTitleValue]')
      .containsText(this.sbomComponents[1].name);

    assert
      .dom('[data-test-sbomComponentDetails-tab="vulnerabilities"]')
      .exists();

    assert.dom('[data-test-sbomComponentDetails-tab="overview"]').exists();

    assert.dom('[data-test-sbomScanDetails-componentDetails-summary]').exists();

    assert.dom('[data-test-component-tree]').doesNotExist();

    assert.dom('[data-test-component-tree-node]').doesNotExist();

    assert.dom('[data-test-sbom-component-tree-header]').doesNotExist();

    await click(`[data-test-sbomComponentDetails-tab="vulnerabilities"] a`);

    assert.strictEqual(
      currentURL(),
      `/dashboard/sbom/apps/${this.sbomProjects[1].id}/scans/${this.sbomFiles[1].id}/components/${this.sbomComponents[1].id}/0/vulnerabilities`
    );
  });

  test('test sbom component tree nodes expand collapse', async function (assert) {
    const [component] = this.sbomComponents;

    component.update({ dependency_count: 2, is_outdated: false });

    this.server.get('/v2/sb_file_component/:id', (schema, req) =>
      schema.sbomComponents.find(`${req.params.id}`)?.toJSON()
    );

    const dependencies = this.server.createList('sbom-component', 2, {
      sb_file: this.sbomFiles[1].id,
      is_dependency: true,
    });

    this.server.get('/v2/sb_file_component/:comp_id/dependencies', () => {
      return {
        count: dependencies.length,
        next: null,
        previous: null,
        results: dependencies,
      };
    });

    await visit(
      `/dashboard/sbom/apps/${this.sbomProjects[1].id}/scans/${this.sbomFiles[1].id}/components/${component.id}/0/overview`
    );

    // The component is the root, and opens with its dependencies
    assert
      .dom('[data-test-component-tree-node]')
      .exists({ count: dependencies.length + 1 });

    // Click to collapse
    await click('[data-test-component-tree-nodeCollapseIcon]');

    assert.dom('[data-test-component-tree-node]').exists({ count: 1 });
    assert.dom('[data-test-component-tree-nodeCollapseIcon]').doesNotExist();

    // Click to expand
    await click('[data-test-component-tree-nodeExpandIcon]');

    assert.dom('[data-test-component-tree-nodeCollapseIcon]').exists();

    assert
      .dom('[data-test-component-tree-node]')
      .exists({ count: dependencies.length + 1 });
  });

  test('test sbom component tree with parent component loaded from API', async function (assert) {
    const parentComponent = this.server.createList('sbom-component', 1, {
      sb_file: this.sbomFiles[1].id,
      is_dependency: false,
      dependency_count: 2,
      name: 'Parent Component',
      version: '1.0.0',
      latest_version: '1.2.0',
      bom_ref: 'pkg:npm/parent-component@1.0.0',
    });

    const dependencies = this.server.createList('sbom-component', 2, {
      sb_file: this.sbomFiles[1].id,
      is_dependency: true,
    });

    this.server.get('/v2/sb_file_component/:id', (schema, req) =>
      schema.sbomComponents.find(`${req.params.id}`)?.toJSON()
    );

    // Mock API for dependencies
    this.server.get('/v2/sb_file_component/:comp_id/dependencies', () => {
      return {
        count: dependencies.length,
        next: null,
        previous: null,
        results: dependencies,
      };
    });

    // Mock API for parents
    this.server.get('/v2/sb_file_component/:comp_id/parents', () => {
      return {
        count: parentComponent.length,
        next: null,
        previous: null,
        results: parentComponent,
      };
    });

    await visit(
      `/dashboard/sbom/apps/${this.sbomProjects[1].id}/scans/${this.sbomFiles[1].id}/components/${dependencies[0].id}/${parentComponent[0].id}/overview`
    );

    assert.dom('[data-test-component-tree]').exists();

    assert.dom('[data-test-component-tree-nodeLabel]').exists();

    // Component should be auto-expanded
    assert.dom('[data-test-component-tree-nodeCollapseIcon]').exists();

    assert.dom('[data-test-component-tree-node]').exists({ count: 3 }); // Parent + 2 children

    const nodeLabels = findAll('[data-test-component-tree-nodeLabel]');

    assert.dom(nodeLabels[0]).containsText(parentComponent[0].name);

    assert
      .dom(nodeLabels[1])
      .containsText(dependencies[0].name)
      .hasClass(/tree-label-highlighted-text/);

    // visit with wrong parent id
    await visit(
      `/dashboard/sbom/apps/${this.sbomProjects[1].id}/scans/${this.sbomFiles[1].id}/components/${dependencies[0].id}/299/overview`
    );

    const notify = this.owner.lookup('service:notifications');

    assert.strictEqual(
      notify.errorMsg,
      t('sbomModule.parentComponentNotFound')
    );

    // redirect to parent 0
    assert.strictEqual(
      currentURL(),
      `/dashboard/sbom/apps/${this.sbomProjects[1].id}/scans/${this.sbomFiles[1].id}/components/${dependencies[0].id}/0/overview`
    );
  });

  test('test sbom component tree with multiple parents', async function (assert) {
    const parentComponent = this.server.createList('sbom-component', 2, {
      sb_file: this.sbomFiles[1].id,
      is_dependency: false,
    });

    const dependencies = this.server.createList('sbom-component', 2, {
      sb_file: this.sbomFiles[1].id,
      is_dependency: true,
    });

    this.server.get('/v2/sb_file_component/:id', (schema, req) =>
      schema.sbomComponents.find(`${req.params.id}`)?.toJSON()
    );

    // Mock API for dependencies
    this.server.get('/v2/sb_file_component/:comp_id/dependencies', () => {
      return {
        count: dependencies.length,
        next: null,
        previous: null,
        results: dependencies,
      };
    });

    // Mock API for parents
    this.server.get('/v2/sb_file_component/:comp_id/parents', () => {
      return {
        count: parentComponent.length,
        next: null,
        previous: null,
        results: parentComponent,
      };
    });

    await visit(
      `/dashboard/sbom/apps/${this.sbomProjects[1].id}/scans/${this.sbomFiles[1].id}/components/${dependencies[0].id}/${parentComponent[0].id}/overview`
    );

    assert.dom('[data-test-component-tree]').exists();

    assert.dom('[data-test-component-tree-nodeLabel]').exists();

    assert.dom('[data-test-component-tree-node]').exists({ count: 3 }); // Parent + 2 children

    const nodeLabels = findAll('[data-test-component-tree-nodeLabel]');

    assert.dom(nodeLabels[0]).containsText(parentComponent[0].name);

    assert
      .dom(nodeLabels[1])
      .containsText(dependencies[0].name)
      .hasClass(/tree-label-highlighted-text/);

    assert
      .dom('[data-test-sbom-component-tree-multiple-parents-header]')
      .exists()
      .containsText(t('multipleParents'));

    assert
      .dom('[data-test-sbom-component-tree-multiple-parents-link]')
      .exists()
      .containsText(parentComponent[1].name);

    await click('[data-test-sbom-component-tree-multiple-parents-link]');

    assert.dom('[data-test-sbomcomponentdetails-container]').exists();

    assert
      .dom('[data-test-sbomcomponentdetails-headertitlevalue]')
      .exists()
      .containsText(parentComponent[1].name);

    assert.strictEqual(
      currentURL(),
      `/dashboard/sbom/apps/${this.sbomProjects[1].id}/scans/${this.sbomFiles[1].id}/components/${parentComponent[1].id}/0/overview`
    );
  });

  test('test sbom component tree with third level children', async function (assert) {
    // Set up the hierarchy: Root -> Level 2 -> Level 3
    const rootComponent = this.server.createList('sbom-component', 1, {
      sb_file: this.sbomFiles[1].id,
      is_dependency: false,
      dependency_count: 2,
      is_outdated: false,
      name: 'Root Component',
    });

    // Level 2 dependencies
    const level2Dependencies = this.server.createList('sbom-component', 2, {
      sb_file: this.sbomFiles[1].id,
      is_dependency: true,
      dependency_count: 2,
      name: 'Level 2 Component',
    });

    // Level 3 dependencies
    const level3Dependencies = this.server.createList('sbom-component', 2, {
      sb_file: this.sbomFiles[1].id,
      is_dependency: true,
      dependency_count: 0,
      name: 'Level 3 Component',
    });

    this.server.get('/v2/sb_file_component/:id', (schema, req) =>
      schema.sbomComponents.find(`${req.params.id}`)?.toJSON()
    );

    this.server.get(
      '/v2/sb_file_component/:comp_id/dependencies',
      (schema, request) => {
        const componentId = request.params.comp_id;

        if (componentId == rootComponent[0].id) {
          return {
            count: level2Dependencies.length,
            next: null,
            previous: null,
            results: level2Dependencies,
          };
        } else {
          return {
            count: level3Dependencies.length,
            next: null,
            previous: null,
            results: level3Dependencies,
          };
        }
      }
    );

    await visit(
      `/dashboard/sbom/apps/${this.sbomProjects[1].id}/scans/${this.sbomFiles[1].id}/components/${rootComponent[0].id}/0/overview`
    );

    assert.dom('[data-test-component-tree]').exists();

    assert
      .dom('[data-test-component-tree-nodeLabel]')
      .exists()
      .containsText('Root Component');

    // The root opens with its dependencies
    const nodes = findAll('[data-test-component-tree-node]');

    assert.strictEqual(nodes.length, 3); // Root + 2 level 2

    const expandButtons = findAll('[data-test-component-tree-nodeExpandIcon]');

    await click(expandButtons[0]);

    const newNodes = findAll('[data-test-component-tree-node]');

    assert.strictEqual(newNodes.length, 5); // Root + 2 level 2 + 2 level 3
  });

  test('test sbom component tree "View More" for children', async function (assert) {
    const rootComponent = this.server.createList('sbom-component', 1, {
      sb_file: this.sbomFiles[1].id,
      is_dependency: false,
      dependency_count: 20,
      is_outdated: false,
      name: 'Root Component',
    });

    // Initial batch of dependencies (first 15)
    const initialDependencies = this.server.createList('sbom-component', 15, {
      sb_file: this.sbomFiles[1].id,
      is_dependency: true,
      parentId: this.sbomComponents[0].id,
    });

    // Second batch of dependencies (next 5)
    const moreDependencies = this.server.createList('sbom-component', 5, {
      sb_file: this.sbomFiles[1].id,
      is_dependency: true,
      parentId: this.sbomComponents[0].id,
      name: (i) => `More Dependency ${i}`,
    });

    const BATCH_SIZE = 15;

    this.server.get('/v2/sb_file_component/:id', (schema, req) =>
      schema.sbomComponents.find(`${req.params.id}`)?.toJSON()
    );

    this.server.get(
      '/v2/sb_file_component/:comp_id/dependencies',
      (schema, request) => {
        const requestOffset = parseInt(request.queryParams.offset) || 0;
        const limit = BATCH_SIZE;

        const allDependencies = [...initialDependencies, ...moreDependencies];
        const results = allDependencies.slice(
          requestOffset,
          requestOffset + limit
        );

        return {
          count: allDependencies.length,
          next: requestOffset + limit < allDependencies.length ? 'next' : null,
          previous: null,
          results: results,
        };
      }
    );

    await visit(
      `/dashboard/sbom/apps/${this.sbomProjects[1].id}/scans/${this.sbomFiles[1].id}/components/${rootComponent[0].id}/0/overview`
    );

    // The root opens with its first dependencies
    const nodes = findAll('[data-test-component-tree-node]');

    assert.strictEqual(nodes.length, 16); // Root + 15 children

    assert.dom('[data-test-component-tree-child-viewMore]').exists();

    await click('[data-test-component-tree-child-viewMore]');

    const newNodes = findAll('[data-test-component-tree-node]');

    assert.strictEqual(newNodes.length, 21); // Root + 15 + 5 more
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

      await click(find(selectors.scanDetailsCrumb).firstElementChild);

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

      const items = findAll(
        '[data-test-sbomComponentVulnerabilities-listItem]'
      );

      await click(
        items[1].querySelector(
          '[data-test-sbomComponentVulnerabilities-toggleDetailsBtn]'
        )
      );

      await click(
        items[1].querySelector(
          '[data-test-sbomComponentVulnerabilities-insightLink]'
        )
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
