import Service from '@ember/service';
import { click, findAll, render, waitUntil } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import { setupMirage } from 'ember-cli-mirage/test-support';
import { setupIntl, t } from 'ember-intl/test-support';
import { setupRenderingTest } from 'ember-qunit';
import { Response } from 'miragejs';
import { module, test } from 'qunit';

import { SbomReportStatus } from 'irene/models/sbom-report';

const selectors = {
  reportItem: '[data-test-sbomReportList-reportlistItem]',
  primaryText: '[data-test-sbomReportList-reportPrimaryText]',
  secondaryText: '[data-test-sbomReportList-reportSecondaryText]',
  copyBtn: '[data-test-sbomReportList-reportCopyBtn]',
  downloadBtn: '[data-test-sbomReportList-reportDownloadBtn]',
  generateBtn: '[data-test-sbomReportList-reportGenerateBtn]',
};

const PDF_ROW = 0;
const JSON_ROW = 1;
const CBOM_PDF_ROW = 2;
const CBOM_JSON_ROW = 3;

class NotificationsStub extends Service {
  errorMsg = null;

  error(msg) {
    this.errorMsg = msg;
  }
}

class WindowStub extends Service {
  url = null;

  open(url) {
    this.url = url;
  }
}

module(
  'Integration | Component | sbom/scan-report-drawer/report-types',
  function (hooks) {
    setupRenderingTest(hooks);
    setupMirage(hooks);
    setupIntl(hooks, 'en');

    hooks.beforeEach(function () {
      this.owner.register('service:notifications', NotificationsStub);
      this.owner.register('service:browser/window', WindowStub);

      const store = this.owner.lookup('service:store');
      const sbomFile = this.server.create('sbom-file');

      this.setProperties({
        sbomFile: store.push(store.normalize('sbom-file', sbomFile.toJSON())),
        onClose: () => {},
      });

      // No AI components, so the drawer holds the two SBOM rows alone.
      this.server.get('/v2/sb_files/:id/sb_file_components/ai_summary', () => ({
        total: 0,
        by_type: {},
        aibom_supported: true,
      }));

      /** Answers the CBOM summary with a scan that ended this way. */
      this.serveCbomScan = (scan_status) =>
        this.server.get('/v2/sb_files/:id/crypto_assets/summary', () => ({
          scan_status,
          total: 1,
        }));

      this.serveCbomScan('completed');

      this.server.get(
        '/v2/sb_reports/:id/:type/download_url',
        (schema, req) => {
          const report = schema.sbomReports.find(req.params.id);

          return { url: `${report.report_type}/${req.params.type}` };
        }
      );

      /** Answers the report list with one finished report per type, in this order. */
      this.serveReports = (reportTypes) => {
        const reports = reportTypes.map((report_type) =>
          this.server.create('sbom-report', {
            report_type,
            pdf_status: SbomReportStatus.COMPLETED,
            report_password: `password-of-${report_type}`,
          })
        );

        this.server.get('/v2/sb_files/:id/sb_reports', () => ({
          count: reports.length,
          next: null,
          previous: null,
          results: reports,
        }));
      };

      this.renderDrawer = () =>
        render(hbs`
          <Sbom::ScanReportDrawer
            @sbomFile={{this.sbomFile}}
            @open={{true}}
            @onClose={{this.onClose}}
          />
        `);
    });

    test.each(
      'it backs the SBOM rows with the SBOM report wherever it sits in the list',
      [
        ['cbom', 'ai_bom', 'sbom'],
        ['cbom', 'sbom'],
        ['ai_bom', 'cbom', 'sbom'],
        ['sbom', 'cbom'],
      ],
      async function (assert, reportTypes) {
        this.serveReports(reportTypes);

        await this.renderDrawer();

        const rows = findAll(selectors.reportItem);

        assert
          .dom(selectors.primaryText, rows[PDF_ROW])
          .hasText(t('sbomModule.sbomDownloadPdfPrimaryText'));

        assert
          .dom(selectors.secondaryText, rows[PDF_ROW])
          .hasText(t('reportPasswordDetail', { password: 'password-of-sbom' }));

        assert
          .dom(selectors.copyBtn, rows[PDF_ROW])
          .hasAttribute('data-clipboard-text', 'password-of-sbom');

        const window = this.owner.lookup('service:browser/window');

        await click(rows[PDF_ROW].querySelector(selectors.downloadBtn));

        assert.strictEqual(window.url, 'sbom/pdf');

        await click(rows[JSON_ROW].querySelector(selectors.downloadBtn));

        assert.strictEqual(window.url, 'sbom/cyclonedx_json_file');
      }
    );

    test('it hands out no other report where the file has no SBOM report', async function (assert) {
      this.serveReports(['cbom']);

      await this.renderDrawer();

      const rows = findAll(selectors.reportItem);

      // The PDF row offers to generate one rather than showing the CBOM report's password.
      assert.dom(selectors.generateBtn, rows[PDF_ROW]).exists();
      assert.dom(selectors.copyBtn, rows[PDF_ROW]).doesNotExist();

      await click(rows[JSON_ROW].querySelector(selectors.downloadBtn));

      const window = this.owner.lookup('service:browser/window');
      const notify = this.owner.lookup('service:notifications');

      assert.strictEqual(window.url, null);
      assert.strictEqual(notify.errorMsg, t('pleaseTryAgain'));
    });

    test('it offers the CBOM report as a PDF with its own password, and as CycloneDX JSON', async function (assert) {
      this.serveReports(['sbom', 'cbom']);

      await this.renderDrawer();

      const rows = findAll(selectors.reportItem);

      assert.strictEqual(rows.length, 4);

      assert
        .dom(selectors.primaryText, rows[CBOM_PDF_ROW])
        .hasText(t('sbomModule.cbomDownloadPdfPrimaryText'));

      assert
        .dom(selectors.copyBtn, rows[CBOM_PDF_ROW])
        .hasAttribute('data-clipboard-text', 'password-of-cbom');

      assert
        .dom(selectors.primaryText, rows[CBOM_JSON_ROW])
        .hasText(t('sbomModule.cbomDownloadJsonPrimaryText'));

      assert
        .dom(selectors.secondaryText, rows[CBOM_JSON_ROW])
        .hasText(t('sbomModule.sbomDownloadJsonSecondaryText'));

      const window = this.owner.lookup('service:browser/window');

      await click(rows[CBOM_PDF_ROW].querySelector(selectors.downloadBtn));

      assert.strictEqual(window.url, 'cbom/pdf');

      await click(rows[CBOM_JSON_ROW].querySelector(selectors.downloadBtn));

      assert.strictEqual(window.url, 'cbom/cyclonedx_json_file');
    });

    test('it generates the CBOM PDF, then offers it for download', async function (assert) {
      const report = this.server.create('sbom-report', {
        report_type: 'cbom',
        pdf_status: SbomReportStatus.PENDING,
      });

      this.server.get('/v2/sb_files/:id/sb_reports', () => ({
        count: 1,
        next: null,
        previous: null,
        results: [report],
      }));

      this.server.get('/v2/sb_reports/:id', (schema, req) =>
        schema.sbomReports.find(req.params.id).toJSON()
      );

      this.server.post('/v2/sb_reports/:id/pdf/generate', (schema, req) => {
        const generated = schema.sbomReports.find(req.params.id);

        generated.update({ pdf_status: SbomReportStatus.COMPLETED });

        return generated.toJSON();
      });

      await this.renderDrawer();

      const cbomPdfRow = () => findAll(selectors.reportItem)[CBOM_PDF_ROW];

      await click(cbomPdfRow().querySelector(selectors.generateBtn));

      assert.dom(selectors.downloadBtn, cbomPdfRow()).exists();
    });

    test.each(
      'it offers no CBOM report unless the scan completed and left one',
      [
        ['failed', ['sbom', 'cbom']],
        ['not_scanned', ['sbom', 'cbom']],
        ['completed', ['sbom', 'ai_bom']],
      ],
      async function (assert, [scanStatus, reportTypes]) {
        this.serveCbomScan(scanStatus);
        this.serveReports(reportTypes);

        await this.renderDrawer();

        assert.strictEqual(findAll(selectors.reportItem).length, 2);
      }
    );

    test('it lists the SBOM reports without waiting for the CBOM summary', async function (assert) {
      let answer;

      this.server.get(
        '/v2/sb_files/:id/crypto_assets/summary',
        () =>
          new Promise((resolve) => {
            answer = () => resolve({ scan_status: 'completed', total: 1 });
          })
      );

      this.serveReports(['sbom', 'cbom']);

      const rendered = this.renderDrawer();

      await waitUntil(
        () => answer && findAll(selectors.reportItem).length === 2
      );

      answer();
      await rendered;

      const rows = findAll(selectors.reportItem);

      // Added under the rows that were there, so none moves away from a click.
      assert.strictEqual(rows.length, 4);

      assert
        .dom(selectors.primaryText, rows[CBOM_PDF_ROW])
        .hasText(t('sbomModule.cbomDownloadPdfPrimaryText'));
    });

    test('it offers the CBOM report where only the summary cannot be read', async function (assert) {
      this.server.get(
        '/v2/sb_files/:id/crypto_assets/summary',
        () => new Response(500, {}, {})
      );

      this.serveReports(['sbom', 'cbom']);

      await this.renderDrawer();

      assert.strictEqual(findAll(selectors.reportItem).length, 4);

      const notify = this.owner.lookup('service:notifications');

      assert.strictEqual(notify.errorMsg, null);
    });
  }
);
