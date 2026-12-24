import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import {
  OrganizationAiSettingsEndpoints,
  ReportEndpoints,
  ReportService,
} from '@irene/api/services/report';

import { buildReport, buildReportPreview } from '@tests/factories';
import { buildAPITestURL, server } from '@tests/server';

describe('ReportService', () => {
  const report = buildReport();

  it('reads a report by id', async () => {
    server.use(
      http.get(buildAPITestURL(ReportEndpoints.detail(report.id)), () => HttpResponse.json(report))
    );

    await expect(ReportService.getReport(report.id)).resolves.toEqual(report);
  });

  it('posts the page and filters for a preview', async () => {
    const preview = buildReportPreview();
    const filters = [{ id: 'report', filter_details: { severity: 'High' } }];
    let body: unknown;

    server.use(
      http.post(buildAPITestURL(ReportEndpoints.preview(report.id)), async ({ request: sent }) => {
        body = await sent.json();

        return HttpResponse.json(preview);
      })
    );

    await expect(
      ReportService.previewReport(report.id, { limit: 10, offset: 0, filter_details: filters })
    ).resolves.toEqual(preview);

    expect(body).toEqual({ limit: 10, offset: 0, filter_details: filters });
  });

  it('asks for a file with the columns, format and filters, and returns its link', async () => {
    const download = { columns: [{ field: 'app', label: 'App' }], report_type: 'csv' as const };
    let body: unknown;

    server.use(
      http.post(
        buildAPITestURL(ReportEndpoints.downloadUrl(report.id)),
        async ({ request: sent }) => {
          body = await sent.json();

          return HttpResponse.json({ url: 'https://files.example/r.csv' });
        }
      )
    );

    await expect(ReportService.getReportDownloadUrl(report.id, download)).resolves.toBe(
      'https://files.example/r.csv'
    );

    expect(body).toEqual(download);
  });

  it('reads the organization’s AI settings', async () => {
    server.use(
      http.get(buildAPITestURL(OrganizationAiSettingsEndpoints.detail(7)), () =>
        HttpResponse.json({ reporting: true, pii: false })
      )
    );

    await expect(ReportService.getOrganizationAiSettings(7)).resolves.toEqual({
      reporting: true,
      pii: false,
    });
  });
});
