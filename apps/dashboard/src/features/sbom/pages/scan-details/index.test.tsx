import { act, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SBOM_REACHABILITY_SCAN_STATUS, SBOM_SCAN_STATUS } from '@irene/api/services/sbom';
import { formatDateTime } from '@irene/translations/date-time';
import { akMT } from '@irene/translations/intl';
import { publishWebsocketRecord } from '@irene/websocket/signals';

import {
  buildScan,
  element,
  mockScan,
  openScan,
  query,
  setUpScanDetailsSession,
} from '@tests/sbom-scan-details';

import { buildApiSbomScanSummary } from '@tests/factories';

const { PENDING, IN_PROGRESS, COMPLETED, FAILED } = SBOM_SCAN_STATUS;
const REACHABILITY = SBOM_REACHABILITY_SCAN_STATUS;

setUpScanDetailsSession();

describe('SBOM scan details header', () => {
  it('names the app in the trail and links to its past analyses', async () => {
    const scan = buildScan({ is_stale: true });

    await openScan(scan);

    const trail = screen.getByRole('navigation', { name: 'Breadcrumb' });

    expect(
      within(trail).getByText(
        `${akMT('sbomModule.allComponentsAndVulnerabilities')} (${scan.lastFile.name})`
      )
    ).toBeVisible();

    expect(await element('sbom-scan-package-name')).toHaveTextContent(scan.app.package_name);

    expect(await element('sbom-scan-stale-icon')).toHaveAccessibleName(
      akMT('sbomModule.staleFileTooltip')
    );

    expect(await element('sbom-scan-past-analyses')).toHaveAttribute(
      'href',
      `/dashboard/sbom/apps/${scan.project.id}/scans`
    );
  });

  it('reads undefined in the trail for an app with no uploaded file', async () => {
    const scan = buildScan();

    scan.app.last_file = null;

    await openScan(scan);

    expect(
      within(screen.getByRole('navigation', { name: 'Breadcrumb' })).getByText(
        `${akMT('sbomModule.allComponentsAndVulnerabilities')} (undefined)`
      )
    ).toBeVisible();
  });

  it('shows the generated date only for a completed scan, formatted MMM DD, YYYY', async () => {
    const scan = buildScan();
    const { user } = await openScan(scan);

    await user.click(await element('sbom-summary-header-toggle'));

    const row = await element('sbom-scan-summary-row', akMT('sbomModule.generatedDate'));

    expect(row).toHaveTextContent(formatDateTime(scan.file.completed_at, 'monthDayYear'));

    await waitFor(() =>
      expect(query('sbom-scan-summary-row', akMT('version'))).toHaveTextContent(scan.build.version)
    );
  });

  it('leaves the status and generated date out of an unfinished scan', async () => {
    const scan = buildScan({ status: IN_PROGRESS });
    const { user } = await openScan(scan);

    await user.click(await element('sbom-summary-header-toggle'));
    await element('sbom-scan-summary-row', akMT('version'));

    expect(query('sbom-scan-summary-row', akMT('sbomModule.generatedDate'))).toBeNull();
    expect(query('sbom-scan-summary-row', akMT('status'))).toBeNull();
    expect(query('sbom-scan-view-report')).toBeNull();
  });

  it('links the file name to the file page', async () => {
    const scan = buildScan();
    const { user, router } = await openScan(scan);

    await user.click(await element('sbom-summary-header-toggle'));

    const link = await element('sbom-scan-file-link');

    expect(link).toHaveTextContent(String(scan.file.file));
    expect(link).toHaveAttribute('href', `/dashboard/file/${scan.file.file}`);

    await user.click(link);

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/dashboard/file/${scan.file.file}`)
    );
  });
});

describe('SBOM scan status', () => {
  it.each([PENDING, IN_PROGRESS])(
    'shows the in-progress panel instead of the tabs while the status is %s',
    async (status) => {
      const spies = (await openScan(buildScan({ status }))).spies;

      expect(await element('sbom-scan-status-title')).toHaveTextContent(
        akMT('sbomModule.sbomScanStatusProgress.title')
      );

      expect(query('sbom-scan-tab')).toBeNull();
      expect(spies.fileComponents).not.toHaveBeenCalled();
    }
  );

  it('shows the failed panel when the scan failed', async () => {
    await openScan(buildScan({ status: FAILED }));

    expect(await element('sbom-scan-status-panel', 'failed')).toHaveTextContent(
      akMT('sbomModule.sbomScanStatusError.title')
    );
  });

  it("shows each scan stage's status on the status panel, with its error on hover", async () => {
    const error = 'Analysis ran out of memory';

    const { user } = await openScan(
      buildScan({
        status: IN_PROGRESS,
        composition_status: null,
        reachability_status: REACHABILITY.TIMED_OUT,
        reachability_error: error,
      })
    );

    expect(
      await element('sbom-scan-stage', akMT('sbomModule.scanStages.composition'))
    ).toHaveTextContent(akMT('notStarted'));

    expect(
      query('sbom-scan-stage', akMT('sbomModule.scanStages.vulnerabilityScan'))
    ).toHaveTextContent(akMT('chipStatus.inProgress'));

    const reachability = await element('sbom-scan-stage', akMT('sbomModule.reachability.title'));

    expect(reachability).toHaveTextContent(akMT('chipStatus.timedOut'));

    await user.hover(reachability);

    expect(await screen.findByRole('tooltip')).toHaveTextContent(error);
  });

  it('shows the reachability stage only with a record', async () => {
    await openScan(buildScan({ status: PENDING }));
    await element('sbom-scan-stage', akMT('sbomModule.scanStages.composition'));

    expect(query('sbom-scan-stage', akMT('sbomModule.reachability.title'))).toBeNull();
  });

  it('reads the scan again when the server pushes it, so a finished scan shows', async () => {
    const scan = buildScan({ status: IN_PROGRESS });

    await openScan(scan);
    await element('sbom-scan-status-panel', 'in-progress');

    const summary = buildApiSbomScanSummary();

    mockScan({ ...scan, summary, file: { ...scan.file, status: COMPLETED } });
    act(() => publishWebsocketRecord('sbom-file', { id: scan.file.id }));

    expect(await element('sbom-scan-overview')).toBeVisible();

    await waitFor(async () =>
      expect(
        await element('sbom-summary-bar-item', akMT('sbomModule.totalComponents'))
      ).toHaveTextContent(`-${summary.component_count}`)
    );
  });

  it('reads a pushed scan once while its file summary is open', async () => {
    const scan = buildScan({ status: IN_PROGRESS });
    const { user } = await openScan(scan);

    await user.click(await element('sbom-summary-header-toggle'));
    await element('sbom-scan-summary-row', akMT('version'));

    const after = mockScan(scan);

    act(() => publishWebsocketRecord('sbom-file', { id: scan.file.id }));

    await waitFor(() => expect(after.file).toHaveBeenCalledTimes(1));
    expect(after.scanSummary).toHaveBeenCalledTimes(1);
  });
});
