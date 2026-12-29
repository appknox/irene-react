import {
  click,
  currentURL,
  find,
  findAll,
  settled,
  visit,
} from '@ember/test-helpers';
import { setupMirage } from 'ember-cli-mirage/test-support';
import { t } from 'ember-intl/test-support';
import { setupApplicationTest } from 'ember-qunit';
import { module, test } from 'qunit';

import { setupCbomScan } from 'irene/tests/helpers/cbom-scan-utils';
import { stubReactEmbed } from 'irene/tests/helpers/react-embed-utils';

const selectors = {
  page: '[data-test-sbomCryptoAssetDetails-container]',
  cbomContainer: '[data-test-sbomScanDetails-cbom-container]',
  sbomTab: '[data-test-sbomScanDetails-sbomTab]',
  crumb: '[data-test-ak-breadcrumbs-auto-trail-item]',
};

const LAST_TRAIL = 'lastBreadcrumbsState';

const crumbLinks = () => findAll(`${selectors.crumb} a`);

module('Acceptance | sbom/crypto asset details', function (hooks) {
  setupApplicationTest(hooks);
  setupMirage(hooks);
  stubReactEmbed(hooks);
  setupCbomScan(hooks);

  hooks.beforeEach(function () {
    window.sessionStorage.removeItem(LAST_TRAIL);

    this.assetUrl = `${this.scanUrl}/crypto-assets/7`;
  });

  test('it opens the page of the asset the url names', async function (assert) {
    await visit(this.assetUrl);

    assert.dom(selectors.page).exists();

    const { name, props } = this.embeds.at(-1);
    const { onTabChange, ...values } = props;

    assert.strictEqual(name, 'SbomCryptoAsset');
    assert.strictEqual(typeof onTabChange, 'function');

    assert.deepEqual(values, {
      sbFileId: this.sbomFileId,
      assetId: '7',
      packageName: this.packageName,
      tab: 'overview',
      listAddress: `${this.scanUrl}?bom=cbom`,
    });

    assert.true(document.title.includes(t('sbomModule.cryptoAssetDetails')));
  });

  test('it leads back to the list where it was opened from a link', async function (assert) {
    await visit(this.assetUrl);

    assert
      .dom(findAll(selectors.crumb).at(-1))
      .containsText(t('sbomModule.cryptoAssetDetails'));

    assert.strictEqual(crumbLinks().length, 3);

    await click(crumbLinks().at(-2));

    assert.strictEqual(currentURL(), `${this.scanUrl}?bom=cbom`);
    assert.dom(selectors.cbomContainer).exists();
  });

  test('it leads back to the list after a reload of the page', async function (assert) {
    const [projectId, fileId] = this.scanUrl.match(/\d+/g);
    const crumb = { query: {}, routeGroup: 'sbom' };

    // A reload keeps the trail of the tab, and forgets the params of the pages before it.
    window.sessionStorage.setItem(
      LAST_TRAIL,
      JSON.stringify({
        route: 'authenticated.dashboard.sbom.crypto-asset-details',
        items: [
          {
            ...crumb,
            title: 'SBOM',
            route: 'authenticated.dashboard.sbom.apps',
            models: [],
          },
          {
            ...crumb,
            title: 'Scan',
            route: 'authenticated.dashboard.sbom.scan-details',
            models: [projectId, fileId],
          },
          {
            ...crumb,
            title: 'Crypto Asset',
            route: 'authenticated.dashboard.sbom.crypto-asset-details',
            models: [projectId, fileId, '7'],
          },
        ],
      })
    );

    await visit(this.assetUrl);

    assert.strictEqual(crumbLinks().length, 3);

    await click(crumbLinks().at(-2));

    assert.strictEqual(currentURL(), `${this.scanUrl}?bom=cbom`);
    assert.dom(selectors.cbomContainer).exists();
  });

  test('it leaves the way back to the other tabs as it is', async function (assert) {
    await visit(this.assetUrl);
    await click(crumbLinks().at(-2));
    await click(find(selectors.sbomTab).firstElementChild);

    const { items } = JSON.parse(window.sessionStorage.getItem(LAST_TRAIL));

    assert.notPropContains(items.at(-1), { query: { bom: 'cbom' } });

    const { pathname, searchParams } = new URL(crumbLinks().at(-1).href);

    assert.strictEqual(pathname, this.scanUrl);
    assert.false(searchParams.has('bom'));
  });

  test('it opens the scan instead where the organization has no CBOM', async function (assert) {
    this.organization.update({ features: { sbom: true, cbom: false } });

    await visit(this.assetUrl);

    assert.strictEqual(currentURL(), this.scanUrl);
    assert.dom(selectors.page).doesNotExist();
    assert.strictEqual(this.embeds.length, 0);
  });

  test('it names the app that the file is of, whatever the url says', async function (assert) {
    const other = this.server.create('project');

    const otherSbomProject = this.server.create('sbom-project', {
      project: other.id,
    });

    await visit(
      this.assetUrl.replace(/apps\/\d+/, `apps/${otherSbomProject.id}`)
    );

    assert.propContains(this.embeds.at(-1).props, {
      packageName: this.packageName,
      listAddress: `${this.scanUrl}?bom=cbom`,
    });
  });

  test('it leads back to the list as it was left', async function (assert) {
    const listUrl = `${this.scanUrl}?bom=cbom&crypto_query=aes&crypto_offset=25`;

    await visit(listUrl);

    const address = this.embeds.at(-1).props.assetAddress(7);

    assert.strictEqual(address, this.assetUrl);

    await visit(address);
    await click(crumbLinks().at(-2));

    assert.strictEqual(
      new URL(currentURL(), 'https://irene.test').searchParams.get(
        'crypto_query'
      ),
      'aes'
    );

    assert.propContains(this.embeds.at(-1).props.request, {
      q: 'aes',
      offset: '25',
    });
  });

  test('it keeps the open tab in the url, without opening the page again', async function (assert) {
    await visit(this.assetUrl);

    const embed = this.embeds.at(-1);

    embed.props.onTabChange('quantum');
    await settled();

    assert.strictEqual(currentURL(), `${this.assetUrl}?tab=quantum`);
    assert.strictEqual(embed.props.tab, 'quantum');

    embed.props.onTabChange('overview');
    await settled();

    assert.strictEqual(currentURL(), this.assetUrl);
    assert.strictEqual(embed.props.tab, 'overview');
    assert.strictEqual(this.embeds.length, 1);
  });

  test('it opens on the tab the url names, for that asset alone', async function (assert) {
    await visit(`${this.assetUrl}?tab=quantum`);

    assert.strictEqual(this.embeds.at(-1).props.tab, 'quantum');

    const { currentRouteName, currentRoute } =
      this.owner.lookup('service:router');

    const { sbom_project_id, sbom_file_id } = currentRoute.params;

    this.owner
      .lookup('service:router')
      .transitionTo(currentRouteName, sbom_project_id, sbom_file_id, '8');

    await settled();

    assert.propContains(this.embeds.at(-1).props, {
      assetId: '8',
      tab: 'overview',
    });
  });
});
