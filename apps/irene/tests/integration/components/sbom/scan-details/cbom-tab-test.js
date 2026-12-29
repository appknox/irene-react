import Service from '@ember/service';
import { click, find, findAll, render, settled } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import { setupMirage } from 'ember-cli-mirage/test-support';
import { setupIntl, t } from 'ember-intl/test-support';
import { setupRenderingTest } from 'ember-qunit';
import { Response } from 'miragejs';
import { module, test } from 'qunit';

import { SbomScanStatus } from 'irene/models/sbom-file';
import { stubReactEmbed } from 'irene/tests/helpers/react-embed-utils';
import { NO_CBOM_LIST_PARAMS } from 'irene/utils/cbom-list-params';

const selectors = {
  tabs: '[data-test-sbomScanDetails-bomTabs] [data-test-ak-tab-item]',
  sbomTab: '[data-test-sbomScanDetails-sbomTab]',
  aibomTab: '[data-test-sbomScanDetails-aibomTab]',
  cbomTab: '[data-test-sbomScanDetails-cbomTab]',
  cbomNewBadge: '[data-test-sbomScanDetails-cbomNewBadge]',
  cbomContainer: '[data-test-sbomScanDetails-cbom-container]',
  cbomSkeleton: '[data-test-sbomScanDetails-cbomSkeleton]',
  overview: '[data-test-sbomScanDetails-overview-container]',
  aiBomList: '[data-test-sbomScanDetails-aiBomComponentList]',
};

const TEMPLATE = hbs`
  <Sbom::ScanDetails
    @sbomProject={{this.sbomProject}}
    @sbomFile={{this.sbomFile}}
    @sbomScanSummary={{this.sbomScanSummary}}
    @queryParams={{this.queryParams}}
    @tab={{this.tab}}
    @bom={{this.bom}}
    @isAiComponent={{this.isAiComponent}}
    @cbomRequest={{this.cbomRequest}}
  />
`;

const clickTab = (selector) => click(find(selector).firstElementChild);

class RouterStub extends Service {
  currentRouteName = 'authenticated.dashboard.sbom.scan-details';
  transitions = [];
  replacements = [];

  transitionTo(options) {
    this.transitions.push(options.queryParams);
  }

  replaceWith(...args) {
    this.replacements.push(args.at(-1).queryParams);
  }

  urlFor(...args) {
    return args.join('/');
  }
}

class OrganizationStub extends Service {
  selected = { features: { sbom: true, cbom: true } };
}

class NotificationsStub extends Service {
  errors = [];

  error(message) {
    this.errors.push(message);
  }
}

module(
  'Integration | Component | sbom/scan-details/cbom-tab',
  function (hooks) {
    setupRenderingTest(hooks);
    setupMirage(hooks);
    setupIntl(hooks, 'en');
    stubReactEmbed(hooks);

    hooks.beforeEach(function () {
      this.owner.unregister('service:router');
      this.owner.register('service:router', RouterStub);
      this.owner.register('service:notifications', NotificationsStub);
      this.owner.register('service:organization', OrganizationStub);

      const store = this.owner.lookup('service:store');
      const file = this.server.create('file', 1);

      const project = this.server.create('project', 1, { last_file: file });

      const sbomProject = this.server.create('sbom-project', 1, {
        project: project.id,
      });

      const sbomFile = this.server.create('sbom-file', 1, {
        file: file.id,
        sb_project: sbomProject.id,
        status: SbomScanStatus.COMPLETED,
        is_outdated: false,
      });

      const sbomScanSummary = this.server.create('sbom-scan-summary', 1);

      const push = (modelName, record) =>
        store.push(store.normalize(modelName, record.toJSON()));

      this.setProperties({
        sbomProject: push('sbom-project', sbomProject),
        sbomFile: push('sbom-file', sbomFile),
        sbomScanSummary: push('sbom-scan-summary', sbomScanSummary),
        tab: null,
        bom: null,
        isAiComponent: null,
        cbomRequest: undefined,
        queryParams: {
          component_limit: 25,
          component_offset: 0,
          component_query: '',
          view_type: 'tree',
          component_type: -1,
          is_dependency: null,
          is_ai_component: null,
          bom: null,
        },
      });

      this.server.get('/v3/projects/:id', (schema, req) =>
        schema.projects.find(`${req.params.id}`)?.toJSON()
      );

      this.server.get('/v3/files/:id', (schema, req) =>
        schema.files.find(`${req.params.id}`)?.toJSON()
      );

      this.listRequests = [];

      this.server.get('/v2/sb_files/:id/sb_file_components', (schema, req) => {
        this.listRequests.push(req.queryParams);

        return { count: 0, next: null, previous: null, results: [] };
      });

      this.server.get('/v2/sb_files/:id/sb_file_components/ai_summary', () => ({
        total: 0,
        by_type: {},
        aibom_supported: true,
      }));

      this.summaryRequests = [];

      /** Answers the CBOM summary with a scan that ended this way. */
      this.serveCbomScan = (scan_status, options) => {
        this.server.get(
          '/v2/sb_files/:id/crypto_assets/summary',
          (schema, req) => {
            this.summaryRequests.push(req.params.id);

            return { scan_status, total: 0 };
          },
          options
        );
      };

      /** Refuses the CBOM summary with this status. */
      this.refuseCbomSummary = (status) =>
        this.server.get(
          '/v2/sb_files/:id/crypto_assets/summary',
          () => new Response(status, {}, {})
        );

      /** Renders the page as a link with these query params would open it. */
      this.openWith = (params = {}) => {
        this.setProperties({
          queryParams: { ...this.queryParams, ...params },
          bom: params.bom ?? null,
          isAiComponent: params.is_ai_component ?? null,
          tab: params.tab ?? null,
        });

        return render(TEMPLATE);
      };

      this.router = this.owner.lookup('service:router');
    });

    // ─── Whether there is a tab ───

    test.each(
      'it offers the tab last, marked as new, for a scan that completed or failed',
      ['completed', 'failed'],
      async function (assert, scanStatus) {
        this.serveCbomScan(scanStatus);

        await this.openWith();

        assert.strictEqual(
          findAll(selectors.tabs).at(-1),
          find(selectors.cbomTab)
        );

        assert
          .dom(selectors.cbomTab)
          .containsText(t('sbomModule.cbomComponents'));

        assert
          .dom(selectors.cbomNewBadge)
          .hasText(t('sbomModule.cbomNewBadge'));

        // The page still opens on the tab it always did.
        assert.dom(selectors.overview).exists();
        assert.dom(selectors.cbomContainer).doesNotExist();
      }
    );

    test('it offers no tab for a file the cryptography scan never ran on', async function (assert) {
      this.serveCbomScan('not_scanned');

      await this.openWith();

      assert.dom(selectors.aibomTab).exists();
      assert.dom(selectors.cbomTab).doesNotExist();
    });

    test.each(
      'it offers no tab, and asks for nothing, where the organization has CBOM turned off',
      [{ sbom: true, cbom: false }, { sbom: true }],
      async function (assert, features) {
        this.serveCbomScan('completed');
        this.owner.lookup('service:organization').selected = { features };

        await this.openWith({ bom: 'cbom' });

        assert.dom(selectors.sbomTab).exists();
        assert.dom(selectors.overview).exists();
        assert.dom(selectors.cbomTab).doesNotExist();
        assert.dom(selectors.cbomContainer).doesNotExist();
        assert.deepEqual(this.summaryRequests, []);
      }
    );

    test('it offers no tab where the server knows of no CBOM', async function (assert) {
      this.refuseCbomSummary(404);

      await this.openWith();

      assert.dom(selectors.cbomTab).doesNotExist();
      assert.dom(selectors.sbomTab).exists();
      assert.dom(selectors.overview).exists();
    });

    test('it keeps the tab, whose screen offers a retry, where the summary cannot be read', async function (assert) {
      this.refuseCbomSummary(500);

      await this.openWith();

      assert.dom(selectors.cbomTab).exists();
      assert.dom(selectors.sbomTab).exists();
      assert.dom(selectors.overview).exists();

      const notify = this.owner.lookup('service:notifications');

      assert.deepEqual(notify.errors, [], 'the reader is not told of a tab');
    });

    test('it leaves an outdated file as it was: no tabs, and nothing asked for', async function (assert) {
      this.serveCbomScan('completed');
      this.sbomFile.isOutdated = true;

      await this.openWith({ bom: 'cbom' });

      assert.dom(selectors.sbomTab).doesNotExist();
      assert.dom(selectors.cbomTab).doesNotExist();
      assert.dom(selectors.cbomContainer).doesNotExist();
      assert.dom(selectors.overview).exists();
      assert.deepEqual(this.summaryRequests, []);
    });

    test('it asks for nothing while the SBOM scan is still running', async function (assert) {
      this.serveCbomScan('completed');
      this.sbomFile.status = SbomScanStatus.IN_PROGRESS;

      await this.openWith({ bom: 'cbom' });

      assert.dom(selectors.cbomContainer).doesNotExist();
      assert.deepEqual(this.summaryRequests, []);
    });

    // ─── Opening and leaving it ───

    test('it opens the CBOM screen for this file, and names it in the url alone', async function (assert) {
      this.serveCbomScan('completed');

      await this.openWith({ tab: 'complete' });
      await clickTab(selectors.cbomTab);

      assert.dom(selectors.cbomContainer).exists();
      assert.dom(selectors.overview).doesNotExist();

      assert.strictEqual(this.embeds.length, 1);
      assert.strictEqual(this.embeds[0].name, 'SbomCbom');
      assert.strictEqual(this.embeds[0].props.sbFileId, this.sbomFile.id);

      // `tab` and `is_ai_component` are left as they were.
      assert.deepEqual(this.router.transitions, [{ bom: 'cbom' }]);
    });

    test.each(
      'it leaves for another tab, and takes itself out of the url',
      [
        [selectors.sbomTab, selectors.overview, 'false'],
        [selectors.aibomTab, selectors.aiBomList, 'true'],
      ],
      async function (assert, [tab, content, isAiComponent]) {
        this.serveCbomScan('completed');

        await this.openWith({ bom: 'cbom' });
        await clickTab(tab);

        assert.dom(selectors.cbomContainer).doesNotExist();
        assert.dom(content).exists();

        const { bom, is_ai_component, ...others } =
          this.router.transitions.at(-1);

        assert.strictEqual(bom, null);
        assert.propContains(others, NO_CBOM_LIST_PARAMS);
        assert.strictEqual(is_ai_component, isAiComponent);
        assert.true(this.embeds[0].isDestroyed, 'the screen is taken down');
      }
    );

    // ─── What the list is on, and where it leads ───

    test('it opens the list on the page and the filters the url has', async function (assert) {
      this.serveCbomScan('completed');

      this.set('cbomRequest', { q: 'aes', strength: 'weak', offset: '25' });
      await this.openWith({ bom: 'cbom' });

      assert.deepEqual(this.embeds[0].props.request, {
        q: 'aes',
        strength: 'weak',
        offset: '25',
      });
    });

    test('it puts what the list is changed to in the url, in place of the last', async function (assert) {
      this.serveCbomScan('completed');

      await this.openWith({ bom: 'cbom' });

      const { onRequestChange } = this.embeds[0].props;

      onRequestChange({ q: 'rsa', source: 'embedded', limit: 50, offset: 50 });
      await settled();

      onRequestChange({ limit: 25, offset: 0 });
      await settled();

      assert.deepEqual(this.router.replacements, [
        {
          ...NO_CBOM_LIST_PARAMS,
          crypto_query: 'rsa',
          crypto_source: 'embedded',
          crypto_limit: 50,
          crypto_offset: 50,
        },
        NO_CBOM_LIST_PARAMS,
      ]);

      assert.deepEqual(this.router.transitions, []);
    });

    test('it tells the list where the page of an asset is', async function (assert) {
      this.serveCbomScan('completed');

      await this.openWith({ bom: 'cbom' });

      assert.strictEqual(
        this.embeds[0].props.assetAddress(7),
        [
          'authenticated.dashboard.sbom.crypto-asset-details',
          this.sbomProject.id,
          this.sbomFile.id,
          '7',
        ].join('/')
      );
    });

    // ─── From the url ───

    test('it holds the place of the screen until the summary is read', async function (assert) {
      let answer;

      this.server.get(
        '/v2/sb_files/:id/crypto_assets/summary',
        () =>
          new Promise((resolve) => {
            answer = () => resolve({ scan_status: 'completed', total: 1 });
          })
      );

      const rendered = this.openWith({ bom: 'cbom' });

      await new Promise((resolve) => {
        const poll = () => (answer ? resolve() : setTimeout(poll, 10));

        poll();
      });

      assert.dom(selectors.cbomSkeleton).exists();
      assert.dom(selectors.overview).doesNotExist();
      assert.strictEqual(this.embeds.length, 0);

      answer();
      await rendered;

      assert.dom(selectors.cbomTab).exists();
      assert.dom(selectors.cbomSkeleton).doesNotExist();
      assert.strictEqual(this.embeds.length, 1);
    });

    test.each(
      'it falls back to the component tab the url names where there is no CBOM',
      [
        ['not_scanned', null, selectors.overview],
        ['not_scanned', 'true', selectors.aiBomList],
      ],
      async function (assert, [scanStatus, is_ai_component, content]) {
        this.serveCbomScan(scanStatus);

        await this.openWith({ bom: 'cbom', is_ai_component });

        assert.dom(content).exists();
        assert.dom(selectors.cbomContainer).doesNotExist();
        assert.strictEqual(this.embeds.length, 0);
        assert.deepEqual(this.router.replacements, [
          { bom: null, ...NO_CBOM_LIST_PARAMS },
        ]);
      }
    );

    test('it falls back where the server knows of no CBOM', async function (assert) {
      this.refuseCbomSummary(404);

      await this.openWith({ bom: 'cbom' });

      assert.dom(selectors.overview).exists();
      assert.deepEqual(this.router.replacements, [
        { bom: null, ...NO_CBOM_LIST_PARAMS },
      ]);
    });

    test('it opens the screen the url names where the summary cannot be read', async function (assert) {
      this.refuseCbomSummary(500);

      await this.openWith({ bom: 'cbom' });

      assert.dom(selectors.cbomContainer).exists();
      assert.strictEqual(this.embeds.length, 1);
      assert.deepEqual(this.router.replacements, []);
    });

    test('it follows Back and Forward, without asking for the same list again', async function (assert) {
      this.serveCbomScan('completed');

      await this.openWith({ is_ai_component: 'true' });

      this.set('bom', 'cbom');
      await settled();

      assert.dom(selectors.cbomContainer).exists();

      const requestsBefore = this.listRequests.length;

      this.set('bom', null);
      await settled();

      assert.dom(selectors.cbomContainer).doesNotExist();
      assert
        .dom(selectors.aiBomList)
        .exists('back on the tab it was opened from');
      assert.strictEqual(this.listRequests.length, requestsBefore);
      assert.deepEqual(this.router.transitions, []);
    });

    test('it reads the list again on Back where the other tab was open since', async function (assert) {
      this.serveCbomScan('completed');

      // SBOM, then CBOM, then AI BoM...
      await this.openWith({ is_ai_component: 'false' });
      await clickTab(selectors.cbomTab);
      await clickTab(selectors.aibomTab);

      this.setProperties({ bom: 'cbom', isAiComponent: 'false' });
      await settled();

      assert.dom(selectors.cbomContainer).exists('one step back');

      this.set('bom', null);
      await settled();

      assert.dom(selectors.overview).exists('two steps back');

      const service = this.owner.lookup('service:sbom-scan-details');

      assert.false(
        service.isAiComponentFilter,
        'the list is the SBOM one again'
      );

      // Read afresh, so the filters it was left with are taken out of the url too.
      const { bom, is_ai_component, component_query } =
        this.router.replacements.at(-1);

      assert.strictEqual(bom, null);
      assert.strictEqual(is_ai_component, 'false');
      assert.strictEqual(component_query, '');
    });
  }
);
