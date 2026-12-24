import { module, test } from 'qunit';
import { visit, currentURL, settled } from '@ember/test-helpers';
import { setupApplicationTest } from 'ember-qunit';
import { setupMirage } from 'ember-cli-mirage/test-support';
import { setupBrowserFakes } from 'ember-browser-services/test-support';
import Service from '@ember/service';
import { faker } from '@faker-js/faker';

import { setupRequiredEndpoints } from 'irene/tests/helpers/acceptance-utils';
import { setupReactEmbedStub } from 'irene/tests/helpers/react-embed-utils';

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

const scanAddress = (project, scan) =>
  `/dashboard/sbom/apps/${project.id}/scans/${scan.id}`;

module('Acceptance | sbom embed', function (hooks) {
  setupApplicationTest(hooks);
  setupMirage(hooks);
  setupBrowserFakes(hooks, { window: true });
  setupReactEmbedStub(hooks);

  hooks.beforeEach(async function () {
    const { organization } = await setupRequiredEndpoints(this.server);

    organization.update({ features: { sbom: true } });

    const scans = this.server.createList('sbom-file', 2);

    const projects = scans.map((scan) => {
      const lastFile = this.server.create('file');

      this.server.create('project', { last_file: lastFile });

      return this.server.create('sbom-project', { latest_sb_file: scan.id });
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
      schema.projects.find(req.params.id)?.toJSON()
    );

    this.server.get('/v3/files/:id', (schema, req) =>
      schema.files.find(req.params.id)?.toJSON()
    );

    this.server.get('/v2/sb_projects/:id/sb_files/:fileId/summary', (schema) =>
      schema.sbomScanSummaries.first()?.toJSON()
    );

    this.owner.register('service:integration', IntegrationStub);
    this.owner.register('service:websocket', WebsocketStub);

    this.setProperties({ scans, projects });
  });

  /*
    Moves to a scan with its records in hand. irene then has no model to wait for, so it
    enters no loading state and the route changes its model where it stands.
  */
  const moveWithoutLoading = async (owner, project, scan) => {
    const store = owner.lookup('service:store');

    const [sbomProject, sbomFile] = await Promise.all([
      store.findRecord('sbom-project', project.id),
      store.findRecord('sbom-file', scan.id),
    ]);

    await owner
      .lookup('service:router')
      .transitionTo('authenticated.dashboard.sbom.scan-details', {
        sbom_project_id: project.id,
        sbom_file_id: scan.id,
        sbomProject,
        sbomFile,
      });

    await settled();
  };

  /* What the address of the page irene is on holds. */
  const addressParams = () =>
    new URL(currentURL(), 'https://irene.test').searchParams;

  const assertMountedAgain = (assert, screens) => {
    assert.strictEqual(screens.length, 2, 'a second screen is mounted');
    assert.true(screens[0].destroyed, 'the first screen is destroyed');
    assert.false(screens[1].destroyed, 'the second screen stays');
    assert.true(screens[1].element.isConnected);
  };

  test('scan details mounts the screen again for another scan', async function (assert) {
    assert.expect(5);

    const [first, second] = this.scans;

    await visit(scanAddress(this.projects[0], first));

    assert.deepEqual(
      this.reactScreens.map((screen) => screen.name),
      ['Sbom']
    );

    await visit(scanAddress(this.projects[1], second));

    assertMountedAgain(assert, this.reactScreens);
  });

  /* With no loading state to take the old screen down, only the key in the template does. */
  test('scan details mounts the screen again where the move skips the loading state', async function (assert) {
    assert.expect(5);

    const [first, second] = this.scans;

    await visit(scanAddress(this.projects[0], first));
    await moveWithoutLoading(this.owner, this.projects[1], second);

    assert.strictEqual(currentURL(), scanAddress(this.projects[1], second));
    assertMountedAgain(assert, this.reactScreens);
  });

  test('past analyses mounts the screen again for another app', async function (assert) {
    assert.expect(5);

    await visit(`/dashboard/sbom/apps/${this.projects[0].id}/scans`);

    assert.strictEqual(this.reactScreens.length, 1);

    await visit(`/dashboard/sbom/apps/${this.projects[1].id}/scans`);

    assertMountedAgain(assert, this.reactScreens);
  });

  /*
    What React writes as the reader narrows the list, without telling irene. The stood-in
    window holds the address, so a test moves it as the browser would.
  */
  const writeAddress = (owner, address) => {
    owner.lookup('service:browser/window').location.href = address;
  };

  const openScanLink = (owner, project, scan, queryParams) =>
    owner
      .lookup('service:router')
      .transitionTo(
        'authenticated.dashboard.sbom.scan-details',
        project.id,
        scan.id,
        ...(queryParams ? [{ queryParams }] : [])
      );

  test('a view left in React is what irene links back to', async function (assert) {
    const [scan] = this.scans;
    const [project] = this.projects;
    const address = scanAddress(project, scan);
    const query = faker.lorem.word();

    await visit(address);
    writeAddress(
      this.owner,
      `${address}?component_query=${query}&view_type=list`
    );
    await visit('/dashboard/sbom/apps');

    /* The component page's crumb back to the scan, which names the tab alone. */
    await openScanLink(this.owner, project, scan, { tab: 'complete' });

    assert.strictEqual(addressParams().get('component_query'), query);
    assert.strictEqual(addressParams().get('tab'), 'complete');
    assert.strictEqual(addressParams().get('view_type'), 'list');
  });

  test('a search the React router quotes comes back through irene’s link unchanged', async function (assert) {
    assert.expect(3);

    const [scan] = this.scans;
    const [project] = this.projects;
    const address = scanAddress(project, scan);

    await visit(address);

    for (const search of ['1.10', 'null', '12345678901234567890']) {
      /* As React's router writes a text that reads as JSON. */
      const written = JSON.stringify(search);

      await openScanLink(this.owner, project, scan);
      writeAddress(
        this.owner,
        `${address}?component_query=${encodeURIComponent(written)}`
      );
      await visit('/dashboard/sbom/apps');
      await openScanLink(this.owner, project, scan);

      assert.strictEqual(addressParams().get('component_query'), written);
    }
  });

  test('the view survives leaving a component page by Back and Forward', async function (assert) {
    const [scan] = this.scans;
    const [project] = this.projects;
    const address = scanAddress(project, scan);
    const query = faker.lorem.word();
    const view = `${address}?component_query=${query}&tab=complete&view_type=list`;

    await visit(address);

    /* Filter, then open a component, which the apps list stands in for. */
    writeAddress(this.owner, view);
    await visit('/dashboard/sbom/apps');
    writeAddress(this.owner, '/dashboard/sbom/apps');

    /* Back: the browser is on the scan's address before irene enters it. */
    writeAddress(this.owner, view);
    await visit(view);

    /* Forward: the address is the component's before irene leaves the scan. */
    writeAddress(this.owner, '/dashboard/sbom/apps');
    await visit('/dashboard/sbom/apps');

    await openScanLink(this.owner, project, scan);

    assert.strictEqual(addressParams().get('component_query'), query);
    assert.strictEqual(addressParams().get('tab'), 'complete');
    assert.strictEqual(addressParams().get('view_type'), 'list');
  });

  test('the view of one scan does not follow the reader to another', async function (assert) {
    assert.expect(6);

    const [first, second] = this.scans;
    const query = faker.lorem.word();

    for (const move of [
      () => visit(scanAddress(this.projects[1], second)),
      () => moveWithoutLoading(this.owner, this.projects[1], second),
    ]) {
      const address = scanAddress(this.projects[0], first);

      await visit(address);
      writeAddress(
        this.owner,
        `${address}?component_query=${query}&tab=complete`
      );
      await move();

      const controller = this.owner.lookup(
        'controller:authenticated/dashboard/sbom/scan-details'
      );

      assert.strictEqual(controller.component_query, '');
      assert.strictEqual(controller.tab, null);
      assert.strictEqual(currentURL(), scanAddress(this.projects[1], second));
    }
  });
});
