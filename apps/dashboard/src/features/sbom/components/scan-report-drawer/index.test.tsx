import { faker } from '@faker-js/faker';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Fragment, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ProjectEndpoints } from '@irene/api/services/project';
import { SBOM_REPORT_STATUS, SbomEndpoints, type SbomFile } from '@irene/api/services/sbom';
import { HTTP_STATUS_CODES } from '@irene/constants';
import { akMT } from '@irene/translations/intl';
import { akNotify } from '@irene/ui/notify';
import { raiseWebsocketSignal } from '@irene/websocket';

import {
  buildApiSbomAiSummary,
  buildApiSbomReport,
  buildProject,
  buildSbomFile,
  buildSbomProject,
} from '@tests/factories';

import { renderWithProviders } from '@tests/render';
import { mockSbomModule } from '@tests/sbom';
import { buildAPITestURL, server } from '@tests/server';

import { SbomScanReportDrawer } from './index';
import { SbomReportList } from './report-list';

const { PENDING, STARTED, IN_PROGRESS, COMPLETED, FAILED } = SBOM_REPORT_STATUS;

const file = buildSbomFile();

const sbomReport = (overrides = {}) =>
  buildApiSbomReport({ report_type: 'sbom', pdf_status: COMPLETED, ...overrides });

const aiBomReport = (overrides = {}) =>
  buildApiSbomReport({ report_type: 'ai_bom', pdf_status: COMPLETED, ...overrides });

const renderDrawer = (props: Partial<Parameters<typeof SbomScanReportDrawer>[0]> = {}) =>
  renderWithProviders(<SbomScanReportDrawer file={file} onClose={vi.fn()} {...props} />);

const items = () => screen.findAllByRole('listitem');

describe('SbomScanReportDrawer', () => {
  beforeEach(() => {
    vi.spyOn(akNotify, 'info').mockReturnValue('');
    vi.spyOn(akNotify, 'error').mockReturnValue('');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lists the SBOM PDF with its password, and the CycloneDX JSON', async () => {
    const report = sbomReport();

    mockSbomModule({ reports: [report], aiSummary: buildApiSbomAiSummary({ total: 0 }) });
    renderDrawer();

    const rows = await items();

    expect(rows).toHaveLength(2);

    expect(within(rows[0]).getByText(akMT('sbomModule.sbomDownloadPdfPrimaryText'))).toBeVisible();

    expect(
      within(rows[0]).getByText(akMT('reportPasswordDetail', { password: report.report_password }))
    ).toBeVisible();

    expect(within(rows[1]).getByText(akMT('sbomModule.sbomDownloadJsonPrimaryText'))).toBeVisible();

    expect(
      within(rows[1]).getByText(akMT('sbomModule.sbomDownloadJsonSecondaryText'))
    ).toBeVisible();

    expect(screen.getByText(akMT('sbomModule.scanReports'))).toBeVisible();
    expect(screen.getByText(akMT('sbomModule.sbomDownloadReportDescription'))).toBeVisible();
  });

  it.each([
    [
      'has components',
      buildApiSbomAiSummary({ total: faker.number.int({ min: 1, max: 9 }) }),
      true,
    ],
    ['has none', buildApiSbomAiSummary({ total: 0 }), false],
    ['could not be read', null, true],
  ])(
    'lists the AI-BOM PDF only when the AI summary has components or could not be read (%s)',
    async (_case, aiSummary, isListed) => {
      const aiBom = aiBomReport();
      const aiBomPrimary = akMT('sbomModule.aiBomDownloadPdfPrimaryText');

      const spies = mockSbomModule({ reports: [sbomReport(), aiBom], aiSummary });

      renderDrawer();

      await waitFor(() => expect(spies.aiSummary).toHaveBeenCalled());

      if (isListed) {
        const row = (await screen.findByText(aiBomPrimary)).closest('li');

        expect(row).not.toBeNull();

        /* The row reads the AI-BOM record, not the SBOM one. */
        expect(
          within(row as HTMLElement).getByText(
            akMT('reportPasswordDetail', { password: aiBom.report_password })
          )
        ).toBeVisible();

        expect(await items()).toHaveLength(3);
      } else {
        await waitFor(() => expect(screen.queryByText(aiBomPrimary)).not.toBeInTheDocument());

        expect(await items()).toHaveLength(2);
      }
    }
  );

  it('reads the reports again each time the drawer opens', async () => {
    const report = sbomReport({ pdf_status: IN_PROGRESS });
    const aiSummary = buildApiSbomAiSummary({ total: 0 });

    mockSbomModule({ reports: [report], aiSummary });

    const Harness = () => {
      const [open, setOpen] = useState<SbomFile | null>(file);

      return (
        <Fragment>
          <button type="button" onClick={() => setOpen(file)}>
            reopen
          </button>

          <SbomScanReportDrawer file={open} onClose={() => setOpen(null)} />
        </Fragment>
      );
    };

    renderWithProviders(<Harness />);

    expect(await screen.findByText(`${akMT('generating')}...`)).toBeVisible();

    await userEvent.click(screen.getByRole('button', { name: akMT('close') }));

    await waitFor(() => expect(screen.queryByText(akMT('sbomModule.scanReports'))).toBeNull());

    mockSbomModule({ reports: [{ ...report, pdf_status: COMPLETED }], aiSummary });

    await userEvent.click(screen.getByRole('button', { name: 'reopen' }));

    expect(
      await within((await items())[0]).findByRole('button', { name: akMT('download') })
    ).toBeEnabled();

    expect(screen.queryByText(`${akMT('generating')}...`)).toBeNull();
  });

  it("shows the app's own platform when the SBOM project has none", async () => {
    const app = buildProject();

    mockSbomModule({ reports: [sbomReport()], aiSummary: buildApiSbomAiSummary({ total: 0 }) });

    server.use(
      http.get(buildAPITestURL(ProjectEndpoints.detail('*')), () => HttpResponse.json(app))
    );

    renderDrawer({ project: buildSbomProject({ platform: null }), showAppDetails: true });

    expect(await screen.findByText(app.package_name)).toBeVisible();
    expect(document.querySelector('[data-test-sbom-app-platform]')).toBeInTheDocument();
  });

  it.each([
    ['pending', PENDING],
    ['failed', FAILED],
  ])('offers to generate a report that is %s, and posts to generate', async (_name, status) => {
    const report = sbomReport({ pdf_status: status });

    const spies = mockSbomModule({
      reports: [report],
      aiSummary: buildApiSbomAiSummary({ total: 0 }),
    });

    renderDrawer();

    expect(await screen.findByText(akMT('sbomModule.generateReportDescription'))).toBeVisible();

    await userEvent.click(screen.getByRole('button', { name: akMT('generateReport') }));

    await waitFor(() => expect(spies.reportGenerate).toHaveBeenCalledTimes(1));

    expect(spies.reportGenerate.mock.calls[0][0].url.pathname).toContain(
      SbomEndpoints.reportGenerate(report.id, 'pdf')
    );

    /* The list is read again, which is where the new state shows. */
    await waitFor(() => expect(spies.fileReports.mock.calls.length).toBeGreaterThan(1));
  });

  it('tells the user when generating fails', async () => {
    const report = sbomReport({ pdf_status: FAILED });

    mockSbomModule({ reports: [report], aiSummary: buildApiSbomAiSummary({ total: 0 }) });

    server.use(
      http.post(
        buildAPITestURL(SbomEndpoints.reportGenerate('*', 'pdf')),
        () => new HttpResponse(null, { status: HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR })
      )
    );

    renderDrawer();

    await userEvent.click(await screen.findByRole('button', { name: akMT('generateReport') }));

    await waitFor(() => expect(akNotify.error).toHaveBeenCalledWith(akMT('pleaseTryAgain')));
  });

  it('asks to try again when there is no report record to generate', async () => {
    mockSbomModule({
      reports: [aiBomReport({ pdf_status: PENDING })],
      aiSummary: buildApiSbomAiSummary({ total: 2 }),
    });

    renderDrawer();

    const buttons = await screen.findAllByRole('button', { name: akMT('generateReport') });

    await userEvent.click(buttons[0]);

    expect(akNotify.error).toHaveBeenCalledWith(akMT('pleaseTryAgain'));
  });

  it.each([STARTED, IN_PROGRESS])(
    'shows generating while the report is %s, and download once a SbomReportCounter arrives',
    async (status) => {
      const report = sbomReport({ pdf_status: status });

      mockSbomModule({ reports: [report], aiSummary: buildApiSbomAiSummary({ total: 0 }) });
      renderDrawer();

      expect(await screen.findByText(`${akMT('generating')}...`)).toBeVisible();

      const pdfRow = (await items())[0];

      expect(within(pdfRow).queryByRole('button', { name: akMT('download') })).toBeNull();
      expect(within(pdfRow).queryByText(report.report_password, { exact: false })).toBeNull();

      mockSbomModule({
        reports: [{ ...report, pdf_status: COMPLETED }],
        aiSummary: buildApiSbomAiSummary({ total: 0 }),
      });

      act(() => raiseWebsocketSignal('SbomReportCounter'));

      await waitFor(() => expect(screen.queryByText(`${akMT('generating')}...`)).toBeNull());

      expect(
        within((await items())[0]).getByRole('button', { name: akMT('download') })
      ).toBeEnabled();
    }
  );

  it('copies the password and confirms with passwordCopied', async () => {
    const user = userEvent.setup();
    const report = sbomReport();

    mockSbomModule({ reports: [report], aiSummary: buildApiSbomAiSummary({ total: 0 }) });
    renderDrawer();

    const pdfRow = (await items())[0];

    await user.click(within(pdfRow).getByRole('button', { name: akMT('copy') }));

    await expect(navigator.clipboard.readText()).resolves.toBe(report.report_password);
    expect(akNotify.info).toHaveBeenCalledWith(akMT('passwordCopied'));
  });

  it('opens the download URL in a new tab', async () => {
    const url = faker.internet.url();
    const open = vi.spyOn(window, 'open').mockReturnValue(null);

    mockSbomModule({
      reports: [sbomReport()],
      aiSummary: buildApiSbomAiSummary({ total: 0 }),
      reportDownloadUrl: { url },
    });

    renderDrawer();

    const pdfRow = (await items())[0];

    await userEvent.click(within(pdfRow).getByRole('button', { name: akMT('download') }));

    await waitFor(() => expect(open).toHaveBeenCalledWith(url, '_blank'));
  });

  it('tells the user when the download link cannot be read', async () => {
    mockSbomModule({ reports: [sbomReport()], aiSummary: buildApiSbomAiSummary({ total: 0 }) });

    server.use(
      http.get(
        buildAPITestURL(SbomEndpoints.reportDownloadUrl('*', 'pdf')),
        () => new HttpResponse(null, { status: HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR })
      )
    );

    renderDrawer();

    const pdfRow = (await items())[0];

    await userEvent.click(within(pdfRow).getByRole('button', { name: akMT('download') }));

    await waitFor(() => expect(akNotify.error).toHaveBeenCalledWith(akMT('pleaseTryAgain')));
  });

  it('asks to try again when downloading a row that has no report record', async () => {
    mockSbomModule({
      reports: [aiBomReport()],
      aiSummary: buildApiSbomAiSummary({ total: 0 }),
    });

    renderDrawer();

    /* Only an AI-BOM report exists, so the JSON row is listed with nothing to fetch. */
    const jsonRow = (await items())[1];

    await userEvent.click(within(jsonRow).getByRole('button', { name: akMT('download') }));

    expect(akNotify.error).toHaveBeenCalledWith(akMT('pleaseTryAgain'));
  });

  it('shows the empty state when the file has no reports', async () => {
    mockSbomModule({ reports: [] });
    renderDrawer();

    expect(await screen.findByText(akMT('sbomModule.scanReportEmptyText.title'))).toBeVisible();
    expect(screen.getByText(akMT('sbomModule.scanReportEmptyText.description'))).toBeVisible();
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });

  it('says the reports could not be loaded, and not that there are none, when they cannot be read', async () => {
    mockSbomModule();

    server.use(
      http.get(
        buildAPITestURL(SbomEndpoints.fileReports('*')),
        () => new HttpResponse(null, { status: HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR })
      )
    );

    renderDrawer();

    expect(await screen.findByText(akMT('errorCouldNotLoadData'))).toBeVisible();
    expect(screen.queryByText(akMT('sbomModule.scanReportEmptyText.title'))).toBeNull();
    expect(screen.queryByText(akMT('sbomModule.scanReportEmptyText.description'))).toBeNull();
    expect(akNotify.error).toHaveBeenCalledWith(akMT('pleaseTryAgain'));
  });

  it('leaves a rate limit to the countdown when the reports cannot be read', async () => {
    const limited = () => new HttpResponse(null, { status: HTTP_STATUS_CODES.TOO_MANY_REQUESTS });

    mockSbomModule();
    server.use(http.get(buildAPITestURL(SbomEndpoints.fileReports('*')), limited));
    renderDrawer();

    expect(await screen.findByText(akMT('errorCouldNotLoadData'))).toBeVisible();
    expect(akNotify.error).not.toHaveBeenCalled();
  });

  it('shows a loader while the reports load', () => {
    mockSbomModule({ reports: [sbomReport()] });
    renderDrawer();

    expect(document.querySelector('[data-test-sbom-report-list-loader]')).toBeInTheDocument();
  });

  it('shows app details only when asked', async () => {
    const sbomProject = buildSbomProject();
    const app = buildProject({ id: Number(sbomProject.projectId) });

    mockSbomModule({ reports: [sbomReport()], aiSummary: buildApiSbomAiSummary({ total: 0 }) });

    server.use(
      http.get(buildAPITestURL(ProjectEndpoints.detail(sbomProject.projectId)), () =>
        HttpResponse.json(app)
      )
    );

    const first = renderDrawer({ project: sbomProject, showAppDetails: true });

    expect(await screen.findByText(app.last_file?.name ?? '')).toBeVisible();
    expect(await screen.findByText(app.package_name)).toBeVisible();
    expect(document.querySelector('[data-test-sbom-app-logo]')).toBeInTheDocument();
    expect(document.querySelector('[data-test-sbom-app-platform]')).toBeInTheDocument();

    expect(screen.getAllByText(akMT('sbomModule.sbomDownloadReportDescription'))).toHaveLength(1);

    first.unmount();

    renderDrawer({ project: sbomProject });

    expect(screen.queryByText(app.package_name)).toBeNull();
    expect(screen.getByText(akMT('sbomModule.sbomDownloadReportDescription'))).toBeVisible();
  });

  it('lists the reports of the next scan when the drawer is handed another', async () => {
    const other = buildSbomFile();

    const spies = mockSbomModule({
      reports: [sbomReport()],
      aiSummary: buildApiSbomAiSummary({ total: 0 }),
    });

    const Harness = () => {
      const [current, setCurrent] = useState(file);

      return (
        <Fragment>
          <button type="button" onClick={() => setCurrent(other)}>
            next
          </button>

          <SbomScanReportDrawer file={current} onClose={vi.fn()} />
        </Fragment>
      );
    };

    renderWithProviders(<Harness />);

    await items();

    /* The drawer holds focus, so the control behind it is reached without a pointer. */
    act(() => screen.getByRole('button', { name: 'next', hidden: true }).click());

    await waitFor(() =>
      expect(
        spies.fileReports.mock.calls.some(([request]) =>
          request.url.pathname.includes(SbomEndpoints.fileReports(other.id))
        )
      ).toBe(true)
    );
  });

  it('stays closed without a scan and closes from its close button', async () => {
    const onClose = vi.fn();

    mockSbomModule({ reports: [sbomReport()] });

    const closed = renderWithProviders(<SbomScanReportDrawer file={null} onClose={onClose} />);

    expect(screen.queryByText(akMT('sbomModule.scanReports'))).toBeNull();

    closed.unmount();

    renderDrawer({ onClose });

    await userEvent.click(await screen.findByRole('button', { name: akMT('close') }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('SbomReportList', () => {
  it('lists the reports of the scan it is given', async () => {
    mockSbomModule({ reports: [sbomReport()], aiSummary: buildApiSbomAiSummary({ total: 0 }) });
    renderWithProviders(<SbomReportList fileId={file.id} />);

    expect(await items()).toHaveLength(2);
  });
});
