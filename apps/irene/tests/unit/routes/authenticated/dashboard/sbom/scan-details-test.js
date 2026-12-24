import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';
import { faker } from '@faker-js/faker';
import Service from '@ember/service';

const id = () => String(faker.number.int({ min: 1, max: 9999 }));

const scanAddress = (projectId, fileId) =>
  `/dashboard/sbom/apps/${projectId}/scans/${fileId}`;

/* Every query param the controller declares, at a value none of them defaults to. */
const buildView = () => ({
  component_limit: faker.helpers.arrayElement([10, 50]),
  component_offset: faker.number.int({ min: 1, max: 99 }),
  component_query: faker.lorem.word(),
  is_dependency: 'true',
  component_type: String(faker.number.int({ min: 1, max: 9 })),
  view_type: 'list',
  is_ai_component: 'false',
  ai_artifact_class: faker.lorem.word(),
  ai_confidence: faker.lorem.word(),
  ordering: faker.lorem.word(),
  reachability: faker.lorem.word(),
  tab: 'complete',
});

const DEFAULTS = {
  component_limit: 25,
  component_offset: 0,
  component_query: '',
  is_dependency: null,
  component_type: -1,
  view_type: 'tree',
  is_ai_component: null,
  ai_artifact_class: null,
  ai_confidence: null,
  ordering: null,
  reachability: null,
  tab: null,
};

const viewOf = (controller) =>
  Object.fromEntries(
    Object.keys(DEFAULTS).map((key) => [key, controller.get(key)])
  );

module(
  'Unit | Route | authenticated/dashboard/sbom/scan-details',
  function (hooks) {
    setupTest(hooks);

    hooks.beforeEach(function () {
      const location = { pathname: '/', search: '' };

      this.owner.register(
        'service:browser/window',
        class extends Service {
          location = location;
        }
      );

      const projectId = id();
      const fileId = id();
      const route = this.owner.lookup(
        'route:authenticated/dashboard/sbom/scan-details'
      );
      const controller = this.owner.lookup(
        'controller:authenticated/dashboard/sbom/scan-details'
      );

      controller.model = {
        sbomProject: { id: projectId },
        sbomFile: { id: fileId },
      };

      this.setProperties({ location, projectId, fileId, route, controller });
    });

    test('it exists', function (assert) {
      assert.ok(this.route);
    });

    test('model reads the scan, its project and its summary together and returns what the trail needs', async function (assert) {
      const projectId = id();
      const fileId = id();
      const lastFileName = faker.system.fileName();
      const requested = [];

      const app = { get: () => ({ name: lastFileName }) };
      const sbomProject = { id: projectId, get: async () => app };
      const sbomFile = { id: fileId };

      this.route.store = {
        findRecord: async (type, recordId) => {
          requested.push([type, recordId]);

          return type === 'sbom-project' ? sbomProject : sbomFile;
        },
        queryRecord: async (type, query) => {
          requested.push([type, query]);

          return {};
        },
      };

      const model = await this.route.model({
        sbom_project_id: projectId,
        sbom_file_id: fileId,
      });

      assert.deepEqual(requested, [
        ['sbom-project', projectId],
        ['sbom-file', fileId],
        ['sbom-scan-summary', { sbomProjectId: projectId, sbomFileId: fileId }],
      ]);

      assert.deepEqual(model, {
        projectLastFileName: lastFileName,
        sbomProject,
        sbomFile,
      });
    });

    test('model fails when the scan summary is refused', async function (assert) {
      const refusal = new Error(faker.lorem.sentence());

      this.route.store = {
        findRecord: async () => ({}),
        queryRecord: async () => {
          throw refusal;
        },
      };

      await assert.rejects(
        this.route.model({ sbom_project_id: id(), sbom_file_id: id() }),
        (error) => error === refusal
      );
    });

    test('keeps the view the address holds while the address is still this scan', function (assert) {
      const view = buildView();

      this.location.pathname = scanAddress(this.projectId, this.fileId);
      this.location.search = `?${new URLSearchParams(view)}`;

      this.route.resetController(this.controller, true);

      assert.deepEqual(viewOf(this.controller), view);
    });

    test('takes the default for a key the address leaves out', function (assert) {
      this.controller.setProperties(buildView());
      this.location.pathname = scanAddress(this.projectId, this.fileId);
      this.location.search = '?tab=complete';

      this.route.resetController(this.controller, true);

      assert.deepEqual(viewOf(this.controller), {
        ...DEFAULTS,
        tab: 'complete',
      });
    });

    /* The React router quotes a text that reads as JSON, so that it is read back as text. */
    test('keeps a text as the address holds it, so a link writes the same query', function (assert) {
      assert.expect(3);

      const searches = [
        `${faker.number.int({ min: 1, max: 9 })}.10`,
        'null',
        faker.string.numeric({ length: 20, allowLeadingZeros: false }),
      ];

      this.location.pathname = scanAddress(this.projectId, this.fileId);

      for (const search of searches) {
        const written = new URLSearchParams({
          component_query: JSON.stringify(search),
        }).toString();

        this.location.search = `?${written}`;
        this.route.resetController(this.controller, true);

        assert.strictEqual(
          new URLSearchParams({
            component_query: this.controller.component_query,
          }).toString(),
          written,
          search
        );
      }
    });

    test('keeps the default for a number the address cannot be read as', function (assert) {
      this.location.pathname = scanAddress(this.projectId, this.fileId);
      this.location.search = '?component_limit=many&component_offset=';

      this.route.resetController(this.controller, true);

      assert.strictEqual(this.controller.component_limit, 25);
      assert.strictEqual(this.controller.component_offset, 0);
    });

    test('reads an address ending in a slash as this scan', function (assert) {
      const view = buildView();

      this.location.pathname = `${scanAddress(this.projectId, this.fileId)}/`;
      this.location.search = `?${new URLSearchParams(view)}`;

      this.route.resetController(this.controller, true);

      assert.deepEqual(viewOf(this.controller), view);
    });

    /* Back and Forward change the address before the route is left. */
    test('leaves the values it holds once the address is no longer this scan', function (assert) {
      const held = buildView();

      this.controller.setProperties(held);
      this.location.pathname = scanAddress(this.projectId, `${this.fileId}0`);
      this.location.search = `?${new URLSearchParams(buildView())}`;

      this.route.resetController(this.controller, true);

      assert.deepEqual(viewOf(this.controller), held);
    });
  }
);
