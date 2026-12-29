import Service from '@ember/service';
import { click, currentURL, find, visit } from '@ember/test-helpers';
import { setupMirage } from 'ember-cli-mirage/test-support';
import { setupApplicationTest } from 'ember-qunit';
import { module, test } from 'qunit';

import { ReachabilityScanStatus, SbomScanStatus } from 'irene/models/sbom-file';
import { setupRequiredEndpoints } from 'irene/tests/helpers/acceptance-utils';
import { stubReactEmbed } from 'irene/tests/helpers/react-embed-utils';

const selectors = {
  sbomTab: '[data-test-sbomScanDetails-sbomTab]',
  aibomTab: '[data-test-sbomScanDetails-aibomTab]',
  cbomTab: '[data-test-sbomScanDetails-cbomTab]',
  cbomContainer: '[data-test-sbomScanDetails-cbom-container]',
  overview: '[data-test-sbomScanDetails-overview-container]',
  aiBomList: '[data-test-sbomScanDetails-aiBomComponentList]',
};

const clickTab = (selector) => click(find(selector).firstElementChild);

/** The query params the address bar holds, without the ones left at their defaults. */
const urlParams = () =>
  Object.fromEntries(new URL(currentURL(), 'https://irene.test').searchParams);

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

module('Acceptance | sbom/cbom tab', function (hooks) {
  setupApplicationTest(hooks);
  setupMirage(hooks);
  stubReactEmbed(hooks);

  hooks.beforeEach(async function () {
    const { organization } = await setupRequiredEndpoints(this.server);

    organization.update({ features: { sbom: true, cbom: true } });

    this.owner.register('service:integration', IntegrationStub);
    this.owner.register('service:websocket', WebsocketStub);

    const file = this.server.create('file');

    this.server.create('project', { id: file.id, last_file: file });

    const sbomFile = this.server.create('sbom-file', {
      file: file.id,
      status: SbomScanStatus.COMPLETED,

      // Without it the page has no use for `tab`, and drops it from the url.
      reachability_status: ReachabilityScanStatus.COMPLETED,
      is_outdated: false,
    });

    const sbomProject = this.server.create('sbom-project', {
      project: file.id,
      latest_sb_file: sbomFile.id,
    });

    this.server.create('sbom-scan-summary');

    this.server.get('/v2/server_configuration', () => ({ enterprise: false }));

    this.server.get('/v2/sb_projects/:id', (schema, req) =>
      schema.sbomProjects.find(req.params.id)?.toJSON()
    );

    this.server.get('/v2/sb_files/:id', (schema, req) =>
      schema.sbomFiles.find(req.params.id)?.toJSON()
    );

    this.server.get('/v3/projects/:id', (schema, req) =>
      schema.projects.find(req.params.id).toJSON()
    );

    this.server.get('/v3/files/:id', (schema, req) =>
      schema.files.find(req.params.id)?.toJSON()
    );

    this.server.get('/v2/sb_projects/:id/sb_files/:fileId/summary', (schema) =>
      schema.sbomScanSummaries.first()?.toJSON()
    );

    this.server.get('/v2/sb_files/:id/sb_file_components', () => ({
      count: 0,
      next: null,
      previous: null,
      results: [],
    }));

    this.server.get('/v2/sb_files/:id/sb_file_components/ai_summary', () => ({
      total: 0,
      by_type: {},
      aibom_supported: true,
    }));

    this.server.get('/v2/sb_files/:id/crypto_assets/summary', () => ({
      scan_status: 'completed',
      total: 1,
    }));

    this.scanUrl = `/dashboard/sbom/apps/${sbomProject.id}/scans/${sbomFile.id}`;
  });

  test('it adds only its own param to the url, and takes it away on leaving', async function (assert) {
    await visit(`${this.scanUrl}?tab=complete`);

    assert.dom(selectors.overview).exists();

    await clickTab(selectors.cbomTab);

    assert.dom(selectors.cbomContainer).exists();
    assert.deepEqual(urlParams(), { tab: 'complete', bom: 'cbom' });

    await clickTab(selectors.sbomTab);

    assert.dom(selectors.overview).exists();
    assert.strictEqual(urlParams().bom, undefined);
    assert.strictEqual(urlParams().tab, 'complete');
  });

  test('it opens on the CBOM tab from the url, as a reload does', async function (assert) {
    await visit(`${this.scanUrl}?bom=cbom&is_ai_component=true`);

    assert.dom(selectors.cbomContainer).exists();
    assert.strictEqual(this.embeds.at(-1).name, 'SbomCbom');
    assert.deepEqual(urlParams(), { bom: 'cbom', is_ai_component: 'true' });
  });

  test('it follows the url back out of the tab, and in again', async function (assert) {
    await visit(`${this.scanUrl}?is_ai_component=true`);
    await visit(`${this.scanUrl}?is_ai_component=true&bom=cbom`);

    assert.dom(selectors.cbomContainer).exists();

    await visit(`${this.scanUrl}?is_ai_component=true`);

    assert.dom(selectors.cbomContainer).doesNotExist();
    assert.dom(selectors.aiBomList).exists();

    await visit(`${this.scanUrl}?is_ai_component=true&bom=cbom`);

    assert.dom(selectors.cbomContainer).exists();
  });

  test('it goes back past the tab to SBOM where AI BoM was open since', async function (assert) {
    await visit(this.scanUrl);
    await clickTab(selectors.cbomTab);
    await clickTab(selectors.aibomTab);

    // One step back, then another.
    await visit(`${this.scanUrl}?bom=cbom`);
    await visit(this.scanUrl);

    assert.dom(selectors.cbomContainer).doesNotExist();
    assert.dom(selectors.overview).exists();

    const service = this.owner.lookup('service:sbom-scan-details');

    assert.false(service.isAiComponentFilter, 'the list is the SBOM one');
    assert.strictEqual(urlParams().bom, undefined);
  });
});
