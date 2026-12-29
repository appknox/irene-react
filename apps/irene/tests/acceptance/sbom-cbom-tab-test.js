import { click, currentURL, find, settled, visit } from '@ember/test-helpers';
import { setupMirage } from 'ember-cli-mirage/test-support';
import { setupApplicationTest } from 'ember-qunit';
import { module, test } from 'qunit';

import { setupCbomScan } from 'irene/tests/helpers/cbom-scan-utils';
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

module('Acceptance | sbom/cbom tab', function (hooks) {
  setupApplicationTest(hooks);
  setupMirage(hooks);
  stubReactEmbed(hooks);
  setupCbomScan(hooks);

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

  test('it keeps the page and the filters of the list in the url, and takes them out on leaving', async function (assert) {
    await visit(`${this.scanUrl}?bom=cbom`);

    const { props } = this.embeds.at(-1);

    props.onRequestChange({
      q: 'aes',
      strength: 'weak',
      limit: 10,
      offset: 20,
    });
    await settled();

    assert.deepEqual(urlParams(), {
      bom: 'cbom',
      crypto_query: 'aes',
      crypto_strength: 'weak',
      crypto_limit: '10',
      crypto_offset: '20',
    });

    assert.strictEqual(this.embeds.length, 1, 'the list is not opened again');

    await clickTab(selectors.sbomTab);

    assert.deepEqual(
      Object.keys(urlParams()).filter((param) => param.startsWith('crypto_')),
      []
    );

    await clickTab(selectors.cbomTab);

    assert.deepEqual(this.embeds.at(-1).props.request, {
      q: null,
      asset_type: null,
      source: null,
      strength: null,
      limit: null,
      offset: null,
    });
  });

  test('it opens the list on the page and the filters of the url, as a reload does', async function (assert) {
    await visit(
      `${this.scanUrl}?bom=cbom&crypto_type=algorithm&crypto_source=embedded&crypto_offset=25`
    );

    assert.propContains(this.embeds.at(-1).props.request, {
      asset_type: 'algorithm',
      source: 'embedded',
      offset: '25',
    });
  });
});
