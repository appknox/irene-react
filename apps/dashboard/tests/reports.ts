import { http, HttpResponse } from 'msw';

import {
  OrganizationAiSettingsEndpoints,
  ReportEndpoints,
} from '@irene/api/services/report/endpoints';

import { ConversationEndpoints } from '@irene/api/services/conversation/endpoints';
import { ReportingSettingsEndpoints } from '@irene/api/services/reporting-settings/endpoints';
import { SavedReportEndpoints } from '@irene/api/services/saved-report/endpoints';
import type { ApiReport, ApiReportPreview } from '@irene/api/services/report';
import type { ApiSavedReport, ApiSavedReportSummary } from '@irene/api/services/saved-report';

import type {
  ApiReportingSettings,
  ReportingCapability,
} from '@irene/api/services/reporting-settings';

import { buildReportPreview, buildSavedReportPreview } from '@tests/factories';
import { mockOrganizationFeatures } from '@tests/organization';
import { buildAPITestURL, server } from '@tests/server';

/** Every request body a handler received, in order. */
export type SeenBodies = unknown[];

/** What Basic mode grants: generating, previewing and downloading, nothing more. */
export const BASIC_CAPABILITIES: ReportingCapability[] = ['generate', 'preview', 'download'];

/** What Advanced mode grants: Basic, plus charts and saving. */
export const ADVANCED_CAPABILITIES: ReportingCapability[] = [
  ...BASIC_CAPABILITIES,
  'visualize',
  'save',
];

/**
 * Answers the organization's AI reporting settings for a mode.
 *
 * @param mode - The mode staff set for the organization.
 */
export function mockReportingSettings(mode: ApiReportingSettings['mode']) {
  const settings: ApiReportingSettings = {
    mode,
    capabilities: mode === 'advanced' ? ADVANCED_CAPABILITIES : BASIC_CAPABILITIES,
    monthly_report_limit: 100,
    usage_left: 87,
  };

  server.use(
    http.get(buildAPITestURL(ReportingSettingsEndpoints.detail()), () =>
      HttpResponse.json(settings)
    )
  );
}

/**
 * Signs into an organization with AI reporting, its own AI setting switched
 * on, in Advanced mode unless told otherwise, and saved reports with an empty
 * list.
 *
 * @param options.reportingSetting - The organization's own AI reporting setting.
 * @param options.mode - The mode staff set for AI reporting.
 */
export function mockReporting({
  reportingSetting = true,
  mode = 'advanced',
}: { reportingSetting?: boolean; mode?: ApiReportingSettings['mode'] } = {}) {
  mockOrganizationFeatures({}, { reporting: true });

  server.use(
    http.get(`*/${OrganizationAiSettingsEndpoints.detail('ORG').replace('ORG', ':id')}`, () =>
      HttpResponse.json({ reporting: reportingSetting, pii: false })
    )
  );

  mockReportingSettings(mode);
  mockSavedReportList([]);
}

/**
 * Answers the Saved reports list with these reports.
 *
 * @param reports - The reports the account has.
 * @returns The searches it was asked for.
 */
export function mockSavedReportList(reports: ApiSavedReportSummary[]) {
  const searches: (string | null)[] = [];

  server.use(
    http.get(buildAPITestURL(SavedReportEndpoints.list()), ({ request }) => {
      searches.push(new URL(request.url).searchParams.get('search'));

      return HttpResponse.json({
        count: reports.length,
        next: null,
        previous: null,
        results: reports,
        max_saved_reports: 50,
      });
    })
  );

  return searches;
}

/**
 * Answers a report and its preview.
 *
 * @param report - The report.
 * @param preview - The page its preview answers with.
 * @returns The preview request bodies received.
 */
export function mockReport(report: ApiReport, preview: ApiReportPreview = buildReportPreview()) {
  const bodies: SeenBodies = [];

  server.use(
    http.get(buildAPITestURL(ReportEndpoints.detail(report.id)), () => HttpResponse.json(report)),
    http.post(buildAPITestURL(ReportEndpoints.preview(report.id)), async ({ request: sent }) => {
      bodies.push(await sent.json());

      return HttpResponse.json(preview);
    })
  );

  return bodies;
}

/**
 * Answers a saved report and its preview.
 *
 * @param report - The report.
 * @returns The preview request bodies received.
 */
export function mockSavedReport(report: ApiSavedReport) {
  const bodies: SeenBodies = [];

  server.use(
    http.get(buildAPITestURL(SavedReportEndpoints.detail(report.id)), () =>
      HttpResponse.json(report)
    ),
    http.post(buildAPITestURL(SavedReportEndpoints.preview(report.id)), async ({ request }) => {
      bodies.push(await request.json());

      return HttpResponse.json(buildSavedReportPreview(report));
    })
  );

  return bodies;
}

/** A Luna refusal, worded for the reader. */
export const lunaRefusal = (message: string, status = 400) =>
  HttpResponse.json({ error: true, message, status_code: status }, { status });

/**
 * Answers every conversation's event stream with a 404, as a deployment without
 * the stream does, so the chat polls the events from the start. For tests about
 * what the events do rather than how they arrive.
 */
export function mockEventStreamMissing() {
  server.use(
    http.get(`*/${ConversationEndpoints.stream('ID').replace('ID', ':id')}`, () =>
      HttpResponse.json({ message: 'Not found.' }, { status: 404 })
    )
  );
}
