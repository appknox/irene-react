import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { HTTP_STATUS_CODES } from '@irene/constants';
import { ENUMS } from '@irene/enums';

import {
  StoreReleaseReadinessEndpoints,
  StoreReleaseReadinessService,
} from '@irene/api/services/store-release-readiness';

import {
  buildStoreReleaseReadinessFinding,
  buildStoreReleaseReadinessReport,
  buildStoreReleaseReadinessScan,
  buildStoreReleaseReadinessScanFinding,
} from '@tests/factories';

import { API_RECORD_TYPE_FIELD } from '@irene/api/normalization';
import { getApiErrorStatus } from '@irene/api/utils/errors';
import { buildAPITestURL, server } from '@tests/server';
import { buildDrfPage, recordRequestConfigs } from '@tests/utils';

describe('StoreReleaseReadinessService.listScans', () => {
  it('lists scans with only the filters that are set', async () => {
    const scan = buildStoreReleaseReadinessScan();
    let requested: URL | undefined;

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.scans()), ({ request }) => {
        requested = new URL(request.url);

        return HttpResponse.json(buildDrfPage([scan]));
      })
    );

    const page = await StoreReleaseReadinessService.listScans({ limit: 12, offset: 0 });

    expect(requested?.searchParams.get('limit')).toBe('12');
    expect(requested?.searchParams.get('offset')).toBe('0');
    expect(requested?.searchParams.has('search')).toBe(false);
    expect(requested?.searchParams.has('platform')).toBe(false);
    expect(requested?.searchParams.has('verdict')).toBe(false);
    expect(page.items.map(({ id }) => id)).toEqual([scan.id]);
    expect(page.count).toBe(1);
  });

  it('sends every filter that is set, including a platform and verdict of zero', async () => {
    let requested: URL | undefined;

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.scans()), ({ request }) => {
        requested = new URL(request.url);

        return HttpResponse.json(buildDrfPage([]));
      })
    );

    await StoreReleaseReadinessService.listScans({
      limit: 5,
      offset: 10,
      search: 'bank',
      platform: ENUMS.PLATFORM.ANDROID,
      verdict: ENUMS.STORE_RELEASE_VERDICT.HIGH_REJECTION_RISK,
    });

    expect(requested?.searchParams.get('search')).toBe('bank');
    expect(requested?.searchParams.get('platform')).toBe(String(ENUMS.PLATFORM.ANDROID));

    expect(requested?.searchParams.get('verdict')).toBe(
      String(ENUMS.STORE_RELEASE_VERDICT.HIGH_REJECTION_RISK)
    );
  });

  it('keeps the paging the server reports', async () => {
    const next = 'https://example.test/next';

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.scans()), () =>
        HttpResponse.json(buildDrfPage([buildStoreReleaseReadinessScan()], { count: 30, next }))
      )
    );

    const page = await StoreReleaseReadinessService.listScans({ limit: 1, offset: 0 });

    expect(page).toMatchObject({ count: 30, hasNext: true, nextUrl: next, hasPrevious: false });
  });

  it("normalises a scan's dates and file id", async () => {
    const scan = buildStoreReleaseReadinessScan();

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.scans()), () =>
        HttpResponse.json(buildDrfPage([scan]))
      )
    );

    const [normalised] = (await StoreReleaseReadinessService.listScans({ limit: 1, offset: 0 }))
      .items;

    expect(normalised?.createdAt).toEqual(new Date(scan.created_at ?? ''));
    expect(normalised?.completedAt).toEqual(new Date(scan.completed_at ?? ''));
    expect(normalised?.updatedAt).toEqual(new Date(scan.updated_at ?? ''));
    expect(normalised?.fileId).toBe(String(scan.file));
    expect(normalised?.fileName).toBe(scan.file_name);
    expect(normalised?.verdictDisplay).toBe(scan.verdict_display);
    expect(normalised?.findings).toBeUndefined();
  });

  it('reads a scan that has not finished as having no dates', async () => {
    const scan = buildStoreReleaseReadinessScan({
      created_at: null,
      completed_at: null,
      updated_at: null,
    });

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.scans()), () =>
        HttpResponse.json(buildDrfPage([scan]))
      )
    );

    const [normalised] = (await StoreReleaseReadinessService.listScans({ limit: 1, offset: 0 }))
      .items;

    expect(normalised).toMatchObject({ createdAt: null, completedAt: null, updatedAt: null });
  });

  it('carries the caller signal in place of the default timeout', async () => {
    const controller = new AbortController();

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.scans()), () =>
        HttpResponse.json(buildDrfPage([]))
      )
    );

    const recorder = recordRequestConfigs();

    await StoreReleaseReadinessService.listScans({ limit: 1, offset: 0 }, controller.signal);
    recorder.stop();

    expect(recorder.latest()?.signal).toBe(controller.signal);
  });

  it('abandons a request after the default timeout when no signal is given', async () => {
    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.scans()), () =>
        HttpResponse.json(buildDrfPage([]))
      )
    );

    const recorder = recordRequestConfigs();

    await StoreReleaseReadinessService.listScans({ limit: 1, offset: 0 });
    recorder.stop();

    expect(recorder.latest()?.signal).toBeInstanceOf(AbortSignal);
    expect(recorder.latest()?.signal?.aborted).toBe(false);
  });

  it('rejects when the request is refused', async () => {
    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.scans()), () =>
        HttpResponse.json({}, { status: HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR })
      )
    );

    const error = await StoreReleaseReadinessService.listScans({ limit: 1, offset: 0 }).catch(
      (reason: unknown) => reason
    );

    expect(getApiErrorStatus(error)).toBe(HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR);
  });
});

describe('StoreReleaseReadinessService.getScan', () => {
  it("reads a scan's own fields", async () => {
    const scan = buildStoreReleaseReadinessScan();

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.scan(scan.id)), () =>
        HttpResponse.json(scan)
      )
    );

    const result = await StoreReleaseReadinessService.getScan(scan.id);

    expect(result.id).toBe(scan.id);
    expect(result.packageName).toBe(scan.package_name);
  });

  /* The server names a scan as it progresses, and only a tagged scan is found to be read again. */
  it('tags the scan so a change the server names reaches it', async () => {
    const scan = buildStoreReleaseReadinessScan();

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.scan(scan.id)), () =>
        HttpResponse.json(scan)
      )
    );

    const result = await StoreReleaseReadinessService.getScan(scan.id);

    expect(result[API_RECORD_TYPE_FIELD]).toBe('store-release-readiness-scan');
  });

  it("normalises each finding on a scan's detail", async () => {
    const finding = buildStoreReleaseReadinessScanFinding({
      is_overridden: true,
      overridden_at: new Date().toISOString(),
    });

    const scan = buildStoreReleaseReadinessScan({ findings: [finding] });

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.scan(scan.id)), () =>
        HttpResponse.json(scan)
      )
    );

    const [normalised] = (await StoreReleaseReadinessService.getScan(scan.id)).findings ?? [];

    expect(normalised?.checkId).toBe(finding.check_id);
    expect(normalised?.isOverridden).toBe(finding.is_overridden);
    expect(normalised?.guidelineReference).toBe(finding.guideline_reference);
    expect(normalised?.overrideComment).toBe(finding.override_comment);
    expect(normalised?.overriddenAt).toEqual(new Date(finding.overridden_at ?? ''));
    expect(normalised?.createdAt).toEqual(new Date(finding.created_at));
  });
});

describe('StoreReleaseReadinessService.getFinding', () => {
  it('reads a finding with camelCase names', async () => {
    const finding = buildStoreReleaseReadinessFinding();

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.finding(finding.id)), () =>
        HttpResponse.json(finding)
      )
    );

    await expect(StoreReleaseReadinessService.getFinding(finding.id)).resolves.toEqual({
      id: finding.id,
      checkId: finding.check_id,
      title: finding.title,
      category: finding.category,
      severity: finding.severity,
      passed: finding.passed,
      isOverridden: finding.is_overridden,
      overrideComment: finding.override_comment,
      evidence: finding.evidence,
      remediationSteps: finding.remediation_steps,
      guidelineReference: finding.guideline_reference,
      explanation: finding.explanation,
      source: finding.source,
      fieldChecked: finding.field_checked,
      expected: finding.expected,
    });
  });
});

describe('StoreReleaseReadinessService.overrideFinding', () => {
  it('sends the override comment as the PUT body', async () => {
    const finding = buildStoreReleaseReadinessFinding();
    const comment = '  accepted by the release manager  ';
    let body: unknown;

    server.use(
      http.put(
        buildAPITestURL(StoreReleaseReadinessEndpoints.findingOverride(finding.id)),
        async ({ request }) => {
          body = await request.json();

          return HttpResponse.json(finding);
        }
      )
    );

    await StoreReleaseReadinessService.overrideFinding(finding.id, comment);

    expect(body).toEqual({ comment });
  });

  it('rejects when the override is refused', async () => {
    const finding = buildStoreReleaseReadinessFinding();

    server.use(
      http.put(buildAPITestURL(StoreReleaseReadinessEndpoints.findingOverride(finding.id)), () =>
        HttpResponse.json({}, { status: HTTP_STATUS_CODES.FORBIDDEN })
      )
    );

    const error = await StoreReleaseReadinessService.overrideFinding(finding.id, 'why').catch(
      (reason: unknown) => reason
    );

    expect(getApiErrorStatus(error)).toBe(HTTP_STATUS_CODES.FORBIDDEN);
  });
});

describe('StoreReleaseReadinessService.getFileReport', () => {
  it("reads a file's report by file id", async () => {
    const report = buildStoreReleaseReadinessReport();
    const fileId = 4321;

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.fileReport(fileId)), () =>
        HttpResponse.json(report)
      )
    );

    await expect(StoreReleaseReadinessService.getFileReport(fileId)).resolves.toEqual({
      [API_RECORD_TYPE_FIELD]: 'store-release-readiness-report',
      id: report.id,
      language: report.language,
      pdfProgress: report.pdf_progress,
      pdfStatus: report.pdf_status,
      reportPassword: report.report_password,
      generatedOn: new Date(report.generated_on ?? ''),
      refreshAvailable: report.refresh_available,
    });
  });

  it('reads a report that was never generated as having no generation date', async () => {
    const report = buildStoreReleaseReadinessReport({ generated_on: null });

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.fileReport(1)), () =>
        HttpResponse.json(report)
      )
    );

    const result = await StoreReleaseReadinessService.getFileReport(1);

    expect(result.generatedOn).toBeNull();
  });
});

describe('StoreReleaseReadinessService.generateReport', () => {
  it('asks the server to build the PDF and returns its answer', async () => {
    const report = buildStoreReleaseReadinessReport();
    let method: string | undefined;

    server.use(
      http.post(
        buildAPITestURL(StoreReleaseReadinessEndpoints.reportGenerate(report.id)),
        ({ request }) => {
          method = request.method;

          return HttpResponse.json({ success: true });
        }
      )
    );

    await expect(StoreReleaseReadinessService.generateReport(report.id)).resolves.toEqual({
      success: true,
    });

    expect(method).toBe('POST');
  });
});

describe('StoreReleaseReadinessService.getReportDownloadUrl', () => {
  it('returns the download url the server gives', async () => {
    const report = buildStoreReleaseReadinessReport();
    const url = 'https://files.example.test/report.pdf';

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.reportDownloadUrl(report.id)), () =>
        HttpResponse.json({ url })
      )
    );

    await expect(StoreReleaseReadinessService.getReportDownloadUrl(report.id)).resolves.toEqual({
      url,
    });
  });
});

describe('StoreReleaseReadinessService.requestFeature', () => {
  it('posts the feature request and resolves with nothing', async () => {
    let received = false;

    server.use(
      http.post(buildAPITestURL(StoreReleaseReadinessEndpoints.featureRequest()), () => {
        received = true;

        return HttpResponse.json({ success: true });
      })
    );

    await expect(StoreReleaseReadinessService.requestFeature()).resolves.toBeUndefined();

    expect(received).toBe(true);
  });
});

describe('StoreReleaseReadinessEndpoints', () => {
  it('encodes an id that is not path-safe', () => {
    expect(StoreReleaseReadinessEndpoints.scan('a/b')).toBe(
      'api/v2/store-release-readiness/scans/a%2Fb'
    );
  });
});
