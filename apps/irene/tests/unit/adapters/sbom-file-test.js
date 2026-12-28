import { module, test } from 'qunit';
import { setupMirage } from 'ember-cli-mirage/test-support';
import { setupTest } from 'ember-qunit';
import { Response } from 'miragejs';

module('Unit | Adapter | sbom file', function (hooks) {
  setupTest(hooks);
  setupMirage(hooks);

  const SUMMARY_PATH = '/v2/sb_files/:id/crypto_assets/summary';

  // Replace this with your real tests.
  test('it exists', function (assert) {
    const adapter = this.owner.lookup('adapter:sbom-file');
    assert.ok(adapter);
  });

  test('it reads how the CBOM scan of this file ended', async function (assert) {
    const asked = [];

    this.server.get(SUMMARY_PATH, (schema, req) => {
      asked.push(req.params.id);

      return { scan_status: 'completed', total: 3 };
    });

    const adapter = this.owner.lookup('adapter:sbom-file');
    const summary = await adapter.getCbomSummary(42);

    assert.strictEqual(summary.scan_status, 'completed');
    assert.deepEqual(asked, ['42']);
  });

  test.each(
    'it has no CBOM summary where the server has none',
    [{}, { detail: 'Not found.' }],
    async function (assert, body) {
      this.server.get(SUMMARY_PATH, () => new Response(404, {}, body));

      const adapter = this.owner.lookup('adapter:sbom-file');

      assert.strictEqual(await adapter.getCbomSummary(42), null);
    }
  );

  test('it passes on any other failure, which says nothing about the CBOM', async function (assert) {
    this.server.get(SUMMARY_PATH, () => new Response(500, {}, {}));

    const adapter = this.owner.lookup('adapter:sbom-file');

    await assert.rejects(adapter.getCbomSummary(42));
  });
});
