import { faker } from '@faker-js/faker';
import { focusManager, onlineManager } from '@tanstack/react-query';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Fragment, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  StoreReleaseReadinessEndpoints,
  type ApiStoreReleaseReadinessReport,
} from '@irene/api/services/store-release-readiness';

import { HTTP_STATUS_CODES } from '@irene/constants';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';

import { ReportDrawer } from '@/features/store-release-readiness/components/report-drawer';
import { buildStoreReleaseReadinessReport } from '@tests/factories';
import { renderWithProviders } from '@tests/render';
import { buildAPITestURL, server } from '@tests/server';

const REPORT_STATUS = ENUMS.STORE_RELEASE_REPORT_STATUS;

/** Finds the one element carrying a `data-test-*` attribute. */
const element = (name: string) => {
  const found = document.querySelector<HTMLElement>(`[data-test-${name}]`);

  if (!found) {
    throw new Error(`No element matches [data-test-${name}]`);
  }

  return found;
};

/** Whether any element carries a `data-test-*` attribute. */
const exists = (name: string) => document.querySelector(`[data-test-${name}]`) !== null;

/**
 * Answers the file's report and counts the requests for it.
 *
 * @param fileId - The file asked about.
 * @param reports - What each request in turn answers; the last repeats.
 * @returns The count of requests so far.
 */
const mockReports = (fileId: number, ...reports: ApiStoreReleaseReadinessReport[]) => {
  const requests = { count: 0 };

  server.use(
    http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.fileReport(fileId)), () => {
      const report = reports[Math.min(requests.count, reports.length - 1)];

      requests.count += 1;

      return HttpResponse.json(report);
    })
  );

  return requests;
};

/** Renders the drawer, open. */
const renderDrawer = (fileId: number) =>
  renderWithProviders(<ReportDrawer fileId={fileId} open onOpenChange={vi.fn()} />);

/** A drawer that starts closed and is opened by a button beside it. */
function ClosedThenOpened({ fileId }: Readonly<{ fileId: number }>) {
  const [open, setOpen] = useState(false);

  return (
    <Fragment>
      <button type="button" onClick={() => setOpen(true)}>
        open
      </button>

      <ReportDrawer fileId={fileId} open={open} onOpenChange={setOpen} />
    </Fragment>
  );
}

/** Waits long enough for a request that was started to reach its handler. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 200));

describe('ReportDrawer', () => {
  const fileId = faker.number.int({ min: 1, max: 9999 });

  beforeEach(() => {
    vi.spyOn(akNotify, 'error').mockReturnValue('');
    vi.spyOn(akNotify, 'success').mockReturnValue('');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('does not ask for the report until the drawer opens', async () => {
    const requests = mockReports(fileId, buildStoreReleaseReadinessReport());

    renderWithProviders(<ClosedThenOpened fileId={fileId} />);

    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(requests.count).toBe(0);
    expect(screen.queryByText(akMT('downloadReport'))).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'open' }));

    await waitFor(() => expect(requests.count).toBe(1));
  });

  it('titles the drawer and describes what it holds', async () => {
    mockReports(fileId, buildStoreReleaseReadinessReport());

    renderDrawer(fileId);

    expect(await screen.findByText(akMT('downloadReport'))).toBeInTheDocument();

    expect(
      screen.getByText(akMT('storeReleaseReadiness.downloadReportDescription'))
    ).toBeInTheDocument();
  });

  it('shows a loader while the report is first read', async () => {
    mockReports(fileId, buildStoreReleaseReadinessReport());

    renderDrawer(fileId);

    expect(await screen.findByRole('status')).toBeInTheDocument();
    expect(exists('store-release-readiness-report-loader')).toBe(true);

    await waitFor(() => expect(exists('store-release-readiness-report-loader')).toBe(false));
  });

  it('offers to generate when no PDF exists yet', async () => {
    mockReports(
      fileId,
      buildStoreReleaseReadinessReport({
        pdf_status: REPORT_STATUS.PENDING,
        refresh_available: false,
      })
    );

    renderDrawer(fileId);

    const button = await screen.findByRole('button', { name: akMT('generateReport') });

    expect(button).toBeEnabled();
    expect(exists('store-release-readiness-report-download-button')).toBe(false);

    /* The message carries its own markup, which renders as an element rather than as text. */
    const description = document.querySelector(
      '[data-test-store-release-readiness-report-generate-description]'
    );

    expect(description?.querySelector('strong')).not.toBeNull();
    expect(description).not.toHaveTextContent('<strong>');
  });

  it('shows generating after the request is accepted', async () => {
    const report = buildStoreReleaseReadinessReport({
      pdf_status: REPORT_STATUS.PENDING,
      refresh_available: false,
    });

    const requests = mockReports(
      fileId,
      report,
      buildStoreReleaseReadinessReport({ ...report, pdf_status: REPORT_STATUS.IN_PROGRESS })
    );

    let generated = 0;

    server.use(
      http.post(buildAPITestURL(StoreReleaseReadinessEndpoints.reportGenerate(report.id)), () => {
        generated += 1;

        return HttpResponse.json({ success: true });
      })
    );

    renderDrawer(fileId);

    await userEvent.click(await screen.findByRole('button', { name: akMT('generateReport') }));

    const generating = await screen.findByRole('button', { name: akMT('reportModule.generating') });

    expect(generated).toBe(1);
    expect(requests.count).toBe(2);
    expect(generating).toHaveAttribute('data-loading');
    expect(generating).toBeDisabled();
  });

  it.each([REPORT_STATUS.STARTED, REPORT_STATUS.IN_PROGRESS])(
    'shows generating for a report whose PDF status is %s',
    async (status) => {
      mockReports(
        fileId,
        buildStoreReleaseReadinessReport({ pdf_status: status, refresh_available: false })
      );

      renderDrawer(fileId);

      expect(
        await screen.findByRole('button', { name: akMT('reportModule.generating') })
      ).toBeDisabled();

      expect(exists('store-release-readiness-report-download-button')).toBe(false);
    }
  );

  it('tells the user when the request to generate is refused', async () => {
    const report = buildStoreReleaseReadinessReport({
      pdf_status: REPORT_STATUS.PENDING,
    });

    mockReports(fileId, report);

    server.use(
      http.post(buildAPITestURL(StoreReleaseReadinessEndpoints.reportGenerate(report.id)), () =>
        HttpResponse.json({ detail: 'nope' }, { status: 500 })
      )
    );

    renderDrawer(fileId);

    await userEvent.click(await screen.findByRole('button', { name: akMT('generateReport') }));

    await waitFor(() => expect(akNotify.error).toHaveBeenCalled());

    expect(screen.getByRole('button', { name: akMT('generateReport') })).toBeEnabled();
  });

  it('leaves a rate-limited request to generate to the countdown', async () => {
    const report = buildStoreReleaseReadinessReport({ pdf_status: REPORT_STATUS.PENDING });
    let refused = false;

    mockReports(fileId, report);

    server.use(
      http.post(buildAPITestURL(StoreReleaseReadinessEndpoints.reportGenerate(report.id)), () => {
        refused = true;

        return HttpResponse.json(
          { detail: faker.lorem.sentence() },
          { status: HTTP_STATUS_CODES.TOO_MANY_REQUESTS }
        );
      })
    );

    renderDrawer(fileId);

    await userEvent.click(await screen.findByRole('button', { name: akMT('generateReport') }));

    await waitFor(() => expect(refused).toBe(true));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: akMT('generateReport') })).toBeEnabled()
    );

    expect(akNotify.error).not.toHaveBeenCalled();
  });

  it('leaves a rate-limited download to the countdown', async () => {
    const report = buildStoreReleaseReadinessReport({ pdf_status: REPORT_STATUS.COMPLETED });
    let refused = false;

    mockReports(fileId, report);

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.reportDownloadUrl(report.id)), () => {
        refused = true;

        return HttpResponse.json(
          { detail: faker.lorem.sentence() },
          { status: HTTP_STATUS_CODES.TOO_MANY_REQUESTS }
        );
      })
    );

    renderDrawer(fileId);

    await screen.findByText(akMT('storeReleaseReadiness.downloadPdfPrimaryText'));
    await userEvent.click(element('store-release-readiness-report-download-button'));

    await waitFor(() => expect(refused).toBe(true));

    await waitFor(() =>
      expect(element('store-release-readiness-report-download-button')).toBeEnabled()
    );

    expect(akNotify.error).not.toHaveBeenCalled();
  });

  it('tells the user when the report cannot be read', async () => {
    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.fileReport(fileId)), () =>
        HttpResponse.json({ detail: 'nope' }, { status: 500 })
      )
    );

    renderDrawer(fileId);

    await waitFor(() => expect(akNotify.error).toHaveBeenCalled());

    expect(exists('store-release-readiness-report-generate-button')).toBe(false);
  });

  it('falls back to a generic message when the report cannot be read and the server says nothing', async () => {
    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.fileReport(fileId)), () =>
        HttpResponse.json(null, { status: 500 })
      )
    );

    renderDrawer(fileId);

    await waitFor(() => expect(akNotify.error).toHaveBeenCalledWith(akMT('pleaseTryAgain')));
  });

  it('falls back to a generic message when generating is refused and the server says nothing', async () => {
    const report = buildStoreReleaseReadinessReport({ pdf_status: REPORT_STATUS.PENDING });

    mockReports(fileId, report);

    server.use(
      http.post(buildAPITestURL(StoreReleaseReadinessEndpoints.reportGenerate(report.id)), () =>
        HttpResponse.json(null, { status: 500 })
      )
    );

    renderDrawer(fileId);

    await userEvent.click(await screen.findByRole('button', { name: akMT('generateReport') }));

    await waitFor(() => expect(akNotify.error).toHaveBeenCalledWith(akMT('pleaseTryAgain')));
  });

  it('falls back to a generic message when the download url is refused and the server says nothing', async () => {
    const report = buildStoreReleaseReadinessReport({ pdf_status: REPORT_STATUS.COMPLETED });

    mockReports(fileId, report);

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.reportDownloadUrl(report.id)), () =>
        HttpResponse.json(null, { status: 500 })
      )
    );

    renderDrawer(fileId);

    await screen.findByText(akMT('storeReleaseReadiness.downloadPdfPrimaryText'));

    await userEvent.click(element('store-release-readiness-report-download-button'));

    await waitFor(() => expect(akNotify.error).toHaveBeenCalledWith(akMT('pleaseTryAgain')));
  });

  it('offers a completed report for download without offering to generate it', async () => {
    const report = buildStoreReleaseReadinessReport({
      pdf_status: REPORT_STATUS.COMPLETED,
      refresh_available: false,
    });

    mockReports(fileId, report);

    renderDrawer(fileId);

    expect(
      await screen.findByText(akMT('storeReleaseReadiness.downloadPdfPrimaryText'))
    ).toBeInTheDocument();

    expect(
      screen.getByText(akMT('reportPasswordDetail', { password: report.report_password }))
    ).toBeInTheDocument();

    expect(exists('store-release-readiness-report-generate-button')).toBe(false);
  });

  it('offers to regenerate a completed report that has a refresh available', async () => {
    mockReports(
      fileId,
      buildStoreReleaseReadinessReport({
        pdf_status: REPORT_STATUS.COMPLETED,
        refresh_available: true,
      })
    );

    renderDrawer(fileId);

    expect(await screen.findByRole('button', { name: akMT('generateReport') })).toBeEnabled();
    expect(exists('store-release-readiness-report-download-button')).toBe(true);
  });

  it('opens the download url in a new tab', async () => {
    const report = buildStoreReleaseReadinessReport({ pdf_status: REPORT_STATUS.COMPLETED });
    const url = faker.internet.url();

    mockReports(fileId, report);

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.reportDownloadUrl(report.id)), () =>
        HttpResponse.json({ url })
      )
    );

    const open = vi.spyOn(window, 'open').mockReturnValue(null);

    renderDrawer(fileId);

    await screen.findByText(akMT('storeReleaseReadiness.downloadPdfPrimaryText'));

    await userEvent.click(element('store-release-readiness-report-download-button'));

    await waitFor(() => expect(open).toHaveBeenCalledWith(url, '_blank', 'noopener'));
  });

  it('disables the download button while the url is being fetched', async () => {
    const report = buildStoreReleaseReadinessReport({ pdf_status: REPORT_STATUS.COMPLETED });
    let release: () => void = () => undefined;

    mockReports(fileId, report);

    server.use(
      http.get(
        buildAPITestURL(StoreReleaseReadinessEndpoints.reportDownloadUrl(report.id)),
        async () => {
          await new Promise<void>((resolve) => {
            release = resolve;
          });

          return HttpResponse.json({ url: faker.internet.url() });
        }
      )
    );

    vi.spyOn(window, 'open').mockReturnValue(null);

    renderDrawer(fileId);

    await screen.findByText(akMT('storeReleaseReadiness.downloadPdfPrimaryText'));

    await userEvent.click(element('store-release-readiness-report-download-button'));

    await waitFor(() =>
      expect(element('store-release-readiness-report-download-button')).toBeDisabled()
    );

    release();

    await waitFor(() =>
      expect(element('store-release-readiness-report-download-button')).toBeEnabled()
    );
  });

  it('tells the user when the download url cannot be fetched', async () => {
    const report = buildStoreReleaseReadinessReport({ pdf_status: REPORT_STATUS.COMPLETED });

    mockReports(fileId, report);

    server.use(
      http.get(buildAPITestURL(StoreReleaseReadinessEndpoints.reportDownloadUrl(report.id)), () =>
        HttpResponse.json({ detail: 'nope' }, { status: 500 })
      )
    );

    const open = vi.spyOn(window, 'open').mockReturnValue(null);

    renderDrawer(fileId);

    await screen.findByText(akMT('storeReleaseReadiness.downloadPdfPrimaryText'));

    await userEvent.click(element('store-release-readiness-report-download-button'));

    await waitFor(() => expect(akNotify.error).toHaveBeenCalled());

    expect(open).not.toHaveBeenCalled();
  });

  it('copies the report password', async () => {
    const report = buildStoreReleaseReadinessReport({
      pdf_status: REPORT_STATUS.COMPLETED,
      report_password: faker.internet.password(),
    });

    mockReports(fileId, report);

    /* Installs the clipboard jsdom does not have. */
    userEvent.setup();

    renderDrawer(fileId);

    await screen.findByText(akMT('storeReleaseReadiness.downloadPdfPrimaryText'));

    await userEvent.click(screen.getByRole('button', { name: akMT('copyPassword') }));

    await expect(navigator.clipboard.readText()).resolves.toBe(report.report_password);
    expect(akNotify.success).toHaveBeenCalledWith(akMT('passwordCopied'));
  });

  it('tells the user when the password cannot be copied', async () => {
    mockReports(fileId, buildStoreReleaseReadinessReport({ pdf_status: REPORT_STATUS.COMPLETED }));

    /* Installs the clipboard jsdom does not have. */
    userEvent.setup();

    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));

    renderDrawer(fileId);

    await screen.findByText(akMT('storeReleaseReadiness.downloadPdfPrimaryText'));

    await userEvent.click(element('store-release-readiness-report-copy-button'));

    await waitFor(() => expect(akNotify.error).toHaveBeenCalledWith(akMT('pleaseTryAgain')));
  });

  it('offers no copy button when the report has no password', async () => {
    mockReports(
      fileId,
      buildStoreReleaseReadinessReport({ pdf_status: REPORT_STATUS.COMPLETED, report_password: '' })
    );

    renderDrawer(fileId);

    await screen.findByText(akMT('storeReleaseReadiness.downloadPdfPrimaryText'));

    expect(exists('store-release-readiness-report-copy-button')).toBe(false);
  });

  it('does not poll a report that is generating', async () => {
    const requests = mockReports(
      fileId,
      buildStoreReleaseReadinessReport({
        pdf_status: REPORT_STATUS.IN_PROGRESS,
        refresh_available: false,
      })
    );

    vi.useFakeTimers({ shouldAdvanceTime: true });

    renderDrawer(fileId);

    await screen.findByRole('button', { name: akMT('reportModule.generating') });

    expect(requests.count).toBe(1);

    await vi.advanceTimersByTimeAsync(5 * 60 * 1000);

    /* Hands the clock back so the request a timer started can reach the handler. */
    vi.useRealTimers();

    await settle();

    expect(requests.count).toBe(1);
  });

  it('does not read a generating report again when the window regains focus or the network returns', async () => {
    const requests = mockReports(
      fileId,
      buildStoreReleaseReadinessReport({
        pdf_status: REPORT_STATUS.IN_PROGRESS,
        refresh_available: false,
      })
    );

    renderDrawer(fileId);

    await screen.findByRole('button', { name: akMT('reportModule.generating') });

    act(() => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
      onlineManager.setOnline(false);
      onlineManager.setOnline(true);
    });

    await settle();

    expect(requests.count).toBe(1);
  });
});
