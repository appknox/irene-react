import { visit, click, findAll } from '@ember/test-helpers';
import { setupMirage } from 'ember-cli-mirage/test-support';
import { setupApplicationTest } from 'ember-qunit';
import Service from '@ember/service';
import { faker } from '@faker-js/faker';
import { t } from 'ember-intl/test-support';
import { module, test } from 'qunit';

import { setupRequiredEndpoints } from 'irene/tests/helpers/acceptance-utils';
import { assertBreadcrumbsUI } from 'irene/tests/helpers/breadcrumbs-utils';
import {
  openFromReact,
  setupReactEmbedStub,
} from 'irene/tests/helpers/react-embed-utils';
import { SbomScanStatus } from 'irene/models/sbom-file';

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

/* The trail irene records as it transitions, which the React screens read and draw. */
const assertRecordedTrail = (assert, expectedTitles) => {
  const { items } = JSON.parse(
    window.sessionStorage.getItem('lastBreadcrumbsState')
  );

  assert.deepEqual(
    items.map((item) => item.title),
    expectedTitles
  );
};

module('Acceptance | breadcrumbs/sbom', function (hooks) {
  setupApplicationTest(hooks);
  setupMirage(hooks);
  setupReactEmbedStub(hooks);

  hooks.beforeEach(async function () {
    const { organization } = await setupRequiredEndpoints(this.server);

    organization.update({
      features: {
        sbom: true,
      },
    });

    const files = this.server.createList('file', 5);

    files.map((file, i) =>
      this.server.create('project', {
        id: file.id,
        last_file: file,
        platform: i === 2 ? 0 : faker.helpers.arrayElement([0, 1]),
      })
    );

    const sbomFiles = this.server.createList('sbom-file', 5);

    sbomFiles[0].update({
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
      return schema.projects.find(`${req.params.id}`).toJSON();
    });

    this.server.get('/v3/files/:id', (schema, req) => {
      const file = schema.files.find(`${req.params.id}`)?.toJSON();

      return {
        ...file,
        project: file.project,
      };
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

    this.server.get('/v2/sb_file_component/:id', (schema, req) =>
      schema.sbomComponents.find(`${req.params.id}`)?.toJSON()
    );

    this.server.get('/v2/sb_projects/:id/sb_files', (schema) => {
      const results = schema.sbomFiles.all().models;

      return { count: results.length, next: null, previous: null, results };
    });

    // service stubs
    this.owner.register('service:notifications', NotificationsStub);
    this.owner.register('service:integration', IntegrationStub);
    this.owner.register('service:websocket', WebsocketStub);

    const pastAnalysesAddress = `/dashboard/sbom/apps/${sbomProjects[0].id}/scans`;
    const scanAddress = `${pastAnalysesAddress}/${sbomFiles[0].id}`;

    this.setProperties({
      scanAddress,
      pastAnalysesAddress,
      componentAddress: `${scanAddress}/components/${sbomComponents[0].id}/0/overview`,
    });

    await visit(`/dashboard/sbom/apps`);

    // Read once irene has loaded its translations
    this.setProperties({
      scanTitle: `${t('sbomModule.allComponentsAndVulnerabilities')} (${files[0].name})`,
      pastAnalysesTitle: `${t('sbomModule.pastSbomAnalyses')} (${files[0].name})`,
    });
  });

  test('it checks sbom page with tree nodes breadcrumbs', async function (assert) {
    assert.expect(9);

    await openFromReact(this.reactScreens, this.scanAddress);

    assertRecordedTrail(assert, [
      t('sbomModule.scaBreadcrumbTitle'),
      this.scanTitle,
    ]);

    await openFromReact(this.reactScreens, this.componentAddress);

    const componentTrail = [
      t('sbomModule.scaBreadcrumbTitle'),
      this.scanTitle,
      t('sbomModule.componentDetails'),
    ];

    assertBreadcrumbsUI(componentTrail, assert);

    const menuItems = findAll('[data-test-ak-tab-item]');

    await click(menuItems[1].querySelector('a'));

    assertBreadcrumbsUI(componentTrail, assert);
  });

  test('it checks past sbom flow breadcrumbs', async function (assert) {
    assert.expect(7);

    await openFromReact(this.reactScreens, this.scanAddress);

    assertRecordedTrail(assert, [
      t('sbomModule.scaBreadcrumbTitle'),
      this.scanTitle,
    ]);

    await openFromReact(this.reactScreens, this.pastAnalysesAddress);

    assertRecordedTrail(assert, [
      t('sbomModule.scaBreadcrumbTitle'),
      this.scanTitle,
      this.pastAnalysesTitle,
    ]);

    await openFromReact(this.reactScreens, this.scanAddress);

    assertRecordedTrail(assert, [
      t('sbomModule.scaBreadcrumbTitle'),
      this.scanTitle,
    ]);

    await openFromReact(this.reactScreens, this.componentAddress);

    assertBreadcrumbsUI(
      [
        t('sbomModule.scaBreadcrumbTitle'),
        this.scanTitle,
        t('sbomModule.componentDetails'),
      ],
      assert
    );
  });

  test('it checks past sbom flow directly from table breadcrumbs', async function (assert) {
    assert.expect(7);

    await openFromReact(this.reactScreens, this.pastAnalysesAddress);

    assertRecordedTrail(assert, [
      t('sbomModule.scaBreadcrumbTitle'),
      this.pastAnalysesTitle,
    ]);

    await openFromReact(this.reactScreens, this.scanAddress);

    const scanTrail = [
      t('sbomModule.scaBreadcrumbTitle'),
      this.pastAnalysesTitle,
      this.scanTitle,
    ];

    assertRecordedTrail(assert, scanTrail);

    await openFromReact(this.reactScreens, this.componentAddress);

    assertBreadcrumbsUI(
      [...scanTrail, t('sbomModule.componentDetails')],
      assert
    );
  });
});
