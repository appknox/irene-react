import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FileEndpoints } from '@irene/api/services/file';
import { OrganizationEndpoints } from '@irene/api/services/organization/endpoints';
import { PrivacyEndpoints } from '@irene/api/services/privacy';
import { ProjectEndpoints } from '@irene/api/services/project';
import { configurationStore } from '@irene/api/stores/configuration';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { raiseWebsocketSignal } from '@irene/websocket/signals';
import { WEBSOCKET_EVENTS } from '@irene/websocket/testing';

import {
  buildGeoSettings,
  buildPiiSettings,
  buildPrivacyProject,
  buildPrivacyReport,
  buildPrivacyRowFile,
  buildPrivacyRowProject,
  buildPrivacyScanRequest,
  buildServerConfiguration,
  buildSession,
} from '@tests/factories';

import { mockOrganizationFeatures, mockOrganizationMe } from '@tests/organization';
import { mockPrivacyAppDetails } from '@tests/privacy';
import { renderAtRoute } from '@tests/render';
import { buildAPITestURL, server } from '@tests/server';
import { websocketTransport } from '@tests/setup';

const PRIVACY_MODULE = '/dashboard/privacy-module';

/** An app whose scan finished, which is the only state the report is offered in. */
const completedApp = buildPrivacyProject({
  id: 7,
  project: 11,
  latest_file: 22,
  latest_file_privacy_analysis_status: ENUMS.PM_STATUS.COMPLETED,
});

/**
 * Answers the list with one completed app, and the project and file it names.
 */
function mockOneApp() {
  server.use(
    http.get(buildAPITestURL(PrivacyEndpoints.projects()), () =>
      HttpResponse.json({ count: 1, next: null, previous: null, results: [completedApp] })
    ),

    http.get(buildAPITestURL(ProjectEndpoints.detail(11)), () =>
      HttpResponse.json(buildPrivacyRowProject({ id: 11, package_name: 'com.appknox.ledger' }))
    ),

    http.get(buildAPITestURL(FileEndpoints.detail(22)), () =>
      HttpResponse.json(buildPrivacyRowFile({ id: 22, name: 'Ledger' }))
    ),

    http.get(`*/${OrganizationEndpoints.aiFeatures('*')}`, () =>
      HttpResponse.json({ reporting: false, pii: false, knoxiq: false, ai_dast: false })
    )
  );
}

const openRowMenu = async () =>
  userEvent.click(await screen.findByRole('button', { name: akMT('actions') }));

describe('privacy app list actions', () => {
  beforeEach(() => {
    storeSession(buildSession());
    configurationStore.getState().setServerConfiguration(buildServerConfiguration());
    mockOrganizationFeatures({ privacy: true });
    mockOneApp();
  });

  afterEach(() => {
    clearStoredSession();
    vi.restoreAllMocks();
  });

  it('points at the scan behind a row', async () => {
    await renderAtRoute(PRIVACY_MODULE);
    await openRowMenu();

    expect(
      await screen.findByRole('menuitem', { name: akMT('privacyModule.viewScanDetails') })
    ).toHaveAttribute('href', '/file/22');
  });

  it('offers the report for an app whose scan finished', async () => {
    await renderAtRoute(PRIVACY_MODULE);
    await openRowMenu();

    expect(await screen.findByRole('menuitem', { name: akMT('viewReport') })).toBeInTheDocument();
  });

  /* The list endpoint serialises the scan state as a string. */
  it('offers the report for a completed scan whose state arrives as a string', async () => {
    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.projects()), () =>
        HttpResponse.json({
          count: 1,
          next: null,
          previous: null,

          results: [
            {
              ...completedApp,
              latest_file_privacy_analysis_status: String(ENUMS.PM_STATUS.COMPLETED),
            },
          ],
        })
      )
    );

    await renderAtRoute(PRIVACY_MODULE);
    await openRowMenu();

    expect(await screen.findByRole('menuitem', { name: akMT('viewReport') })).toBeInTheDocument();
  });

  it('withholds the report for an app still being scanned', async () => {
    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.projects()), () =>
        HttpResponse.json({
          count: 1,
          next: null,
          previous: null,

          results: [
            {
              ...completedApp,
              latest_file_privacy_analysis_status: ENUMS.PM_STATUS.IN_PROGRESS,
            },
          ],
        })
      )
    );

    await renderAtRoute(PRIVACY_MODULE);
    await openRowMenu();

    await waitFor(() =>
      expect(screen.queryByRole('menuitem', { name: akMT('viewReport') })).not.toBeInTheDocument()
    );
  });

  it('offers the built report for download, with its password', async () => {
    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.fileReport(22)), () =>
        HttpResponse.json(buildPrivacyReport({ id: 5, report_password: 'hunter2' }))
      )
    );

    await renderAtRoute(PRIVACY_MODULE);
    await openRowMenu();

    await userEvent.click(await screen.findByRole('menuitem', { name: akMT('viewReport') }));

    expect(
      await screen.findByText(akMT('privacyModule.downloadPdfPrimaryText'))
    ).toBeInTheDocument();

    expect(
      screen.getByText(akMT('reportPasswordDetail', { password: 'hunter2' }))
    ).toBeInTheDocument();
  });

  it('names the app the report is for', async () => {
    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.fileReport(22)), () =>
        HttpResponse.json(buildPrivacyReport({ id: 5 }))
      )
    );

    await renderAtRoute(PRIVACY_MODULE);
    await openRowMenu();

    await userEvent.click(await screen.findByRole('menuitem', { name: akMT('viewReport') }));

    expect(document.querySelector('[data-test-privacy-report-app-name]')).toHaveTextContent(
      'Ledger'
    );
  });

  it('asks the server to build a report that has none', async () => {
    const generated = vi.fn();

    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.fileReport(22)), () =>
        HttpResponse.json(buildPrivacyReport({ id: 5, pdf_status: ENUMS.PM_REPORT_STATUS.PENDING }))
      ),

      http.post(buildAPITestURL(PrivacyEndpoints.generateReport(5)), () => {
        generated();

        return HttpResponse.json({ success: true });
      })
    );

    await renderAtRoute(PRIVACY_MODULE);
    await openRowMenu();

    await userEvent.click(await screen.findByRole('menuitem', { name: akMT('viewReport') }));

    await userEvent.click(await screen.findByRole('button', { name: akMT('generateReport') }));

    await waitFor(() => expect(generated).toHaveBeenCalled());
  });

  it('reads a report being built as generating', async () => {
    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.fileReport(22)), () =>
        HttpResponse.json(
          buildPrivacyReport({ id: 5, pdf_status: ENUMS.PM_REPORT_STATUS.IN_PROGRESS })
        )
      )
    );

    await renderAtRoute(PRIVACY_MODULE);
    await openRowMenu();

    await userEvent.click(await screen.findByRole('menuitem', { name: akMT('viewReport') }));

    expect(await screen.findByRole('button', { name: `${akMT('generating')}...` })).toBeDisabled();
  });

  it('shows the built report once the server names it rebuilt', async () => {
    let reads = 0;

    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.fileReport(22)), () => {
        reads += 1;

        return HttpResponse.json(
          buildPrivacyReport({
            id: 5,
            report_password: 'hunter2',
            pdf_status:
              reads === 1 ? ENUMS.PM_REPORT_STATUS.IN_PROGRESS : ENUMS.PM_REPORT_STATUS.COMPLETED,
          })
        );
      })
    );

    await renderAtRoute(PRIVACY_MODULE);
    await openRowMenu();

    await userEvent.click(await screen.findByRole('menuitem', { name: akMT('viewReport') }));

    await screen.findByRole('button', { name: `${akMT('generating')}...` });

    /* The server names the report rather than sending it, as it does while building the PDF. */
    act(() => {
      websocketTransport.emit(WEBSOCKET_EVENTS.object, { id: 5, type: 'privacy-report' });
    });

    expect(
      await screen.findByText(akMT('reportPasswordDetail', { password: 'hunter2' }))
    ).toBeInTheDocument();
  });

  it('holds the report back while personal data is still being looked for', async () => {
    mockOrganizationFeatures({ privacy: true }, { pii: true });

    server.use(
      http.get(`*/${OrganizationEndpoints.aiFeatures('*')}`, () =>
        HttpResponse.json({ reporting: false, pii: true, knoxiq: false, ai_dast: false })
      ),

      http.get(buildAPITestURL(PrivacyEndpoints.fileReport(22)), () =>
        HttpResponse.json(buildPrivacyReport({ id: 5, pdf_status: ENUMS.PM_REPORT_STATUS.PENDING }))
      ),

      http.get(buildAPITestURL(PrivacyEndpoints.piiRequest(22)), () =>
        HttpResponse.json(buildPrivacyScanRequest({ status: ENUMS.PM_PII_STATUS.PENDING }))
      )
    );

    await renderAtRoute(PRIVACY_MODULE);
    await openRowMenu();

    await userEvent.click(await screen.findByRole('menuitem', { name: akMT('viewReport') }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: akMT('generateReport') })).toBeDisabled()
    );
  });

  it('opens the built report in a new tab', async () => {
    const opened = vi.spyOn(window, 'open').mockReturnValue(null);

    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.fileReport(22)), () =>
        HttpResponse.json(buildPrivacyReport({ id: 5 }))
      ),

      http.get(buildAPITestURL(PrivacyEndpoints.reportDownloadUrl(5)), () =>
        HttpResponse.json({ url: 'https://files.example.com/report.pdf' })
      )
    );

    await renderAtRoute(PRIVACY_MODULE);
    await openRowMenu();

    await userEvent.click(await screen.findByRole('menuitem', { name: akMT('viewReport') }));

    await userEvent.click(await screen.findByRole('button', { name: akMT('downloadReport') }));

    await waitFor(() =>
      expect(opened).toHaveBeenCalledWith(
        'https://files.example.com/report.pdf',
        '_blank',
        'noopener,noreferrer'
      )
    );
  });

  it('says so when the download cannot be prepared', async () => {
    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.fileReport(22)), () =>
        HttpResponse.json(buildPrivacyReport({ id: 5 }))
      ),

      http.get(buildAPITestURL(PrivacyEndpoints.reportDownloadUrl(5)), () =>
        HttpResponse.json({ detail: 'nope' }, { status: 500 })
      )
    );

    await renderAtRoute(PRIVACY_MODULE);
    await openRowMenu();

    await userEvent.click(await screen.findByRole('menuitem', { name: akMT('viewReport') }));

    await userEvent.click(await screen.findByRole('button', { name: akMT('downloadReport') }));

    expect(await screen.findByText(akMT('pleaseTryAgain'))).toBeInTheDocument();
  });

  it('copies the password to the clipboard', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);

    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.fileReport(22)), () =>
        HttpResponse.json(buildPrivacyReport({ id: 5, report_password: 'hunter2' }))
      )
    );

    await renderAtRoute(PRIVACY_MODULE);
    await openRowMenu();

    await userEvent.click(await screen.findByRole('menuitem', { name: akMT('viewReport') }));

    await userEvent.click(await screen.findByRole('button', { name: akMT('copyPassword') }));

    await waitFor(() => expect(writeText).toHaveBeenCalledWith('hunter2'));

    expect(await screen.findByText(akMT('passwordCopied'))).toBeInTheDocument();
  });

  it('says so when the clipboard refuses', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
      configurable: true,
    });

    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.fileReport(22)), () =>
        HttpResponse.json(buildPrivacyReport({ id: 5, report_password: 'hunter2' }))
      )
    );

    await renderAtRoute(PRIVACY_MODULE);
    await openRowMenu();

    await userEvent.click(await screen.findByRole('menuitem', { name: akMT('viewReport') }));

    await userEvent.click(await screen.findByRole('button', { name: akMT('copyPassword') }));

    expect(await screen.findByText(akMT('pleaseTryAgain'))).toBeInTheDocument();
  });

  it('closes the report it opened', async () => {
    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.fileReport(22)), () =>
        HttpResponse.json(buildPrivacyReport({ id: 5 }))
      )
    );

    await renderAtRoute(PRIVACY_MODULE);
    await openRowMenu();

    await userEvent.click(await screen.findByRole('menuitem', { name: akMT('viewReport') }));

    await screen.findByText(akMT('privacyModule.downloadPdfPrimaryText'));

    await userEvent.click(screen.getByRole('button', { name: akMT('close') }));

    await waitFor(() =>
      expect(document.querySelector('[data-test-privacy-report-drawer]')).toBeNull()
    );
  });

  it('opens the findings of the app whose row is pressed', async () => {
    mockPrivacyAppDetails({ privacyProject: completedApp, fileName: 'Ledger' });

    await renderAtRoute(PRIVACY_MODULE);

    await userEvent.click(await screen.findByText('Ledger'));

    expect(
      await screen.findByRole('tab', { name: new RegExp(akMT('privacyModule.trackers')) })
    ).toBeInTheDocument();
  });

  it('leaves the row where it is when its menu is used', async () => {
    mockPrivacyAppDetails({ privacyProject: completedApp, fileName: 'Ledger' });

    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.fileReport(22)), () =>
        HttpResponse.json(buildPrivacyReport({ id: 5 }))
      )
    );

    await renderAtRoute(PRIVACY_MODULE);
    await openRowMenu();

    await userEvent.click(await screen.findByRole('menuitem', { name: akMT('viewReport') }));

    expect(
      await screen.findByText(akMT('privacyModule.downloadPdfPrimaryText'))
    ).toBeInTheDocument();

    expect(
      screen.queryByRole('tab', { name: new RegExp(akMT('privacyModule.trackers')) })
    ).not.toBeInTheDocument();
  });

  it('offers no password for a report that carries none', async () => {
    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.fileReport(22)), () =>
        HttpResponse.json(buildPrivacyReport({ id: 5, report_password: '' }))
      )
    );

    await renderAtRoute(PRIVACY_MODULE);
    await openRowMenu();

    await userEvent.click(await screen.findByRole('menuitem', { name: akMT('viewReport') }));

    await screen.findByText(akMT('privacyModule.downloadPdfPrimaryText'));

    expect(screen.queryByRole('button', { name: akMT('copyPassword') })).not.toBeInTheDocument();
  });

  it('offers to build a report the file has never had', async () => {
    const generated = vi.fn();

    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.fileReport(22)), () =>
        HttpResponse.json(null, { status: 404 })
      ),

      http.post(buildAPITestURL(PrivacyEndpoints.generateReport('')), () => {
        generated();

        return HttpResponse.json({ success: true });
      })
    );

    await renderAtRoute(PRIVACY_MODULE);
    await openRowMenu();

    await userEvent.click(await screen.findByRole('menuitem', { name: akMT('viewReport') }));

    await userEvent.click(await screen.findByRole('button', { name: akMT('generateReport') }));

    await waitFor(() => expect(generated).toHaveBeenCalled());
  });

  it('reads the report again when the server says it was rebuilt', async () => {
    let reads = 0;

    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.fileReport(22)), () => {
        reads += 1;

        return HttpResponse.json(buildPrivacyReport({ id: 5 }));
      })
    );

    await renderAtRoute(PRIVACY_MODULE);
    await openRowMenu();

    await userEvent.click(await screen.findByRole('menuitem', { name: akMT('viewReport') }));

    await screen.findByText(akMT('privacyModule.downloadPdfPrimaryText'));

    const readsBefore = reads;

    act(() => {
      raiseWebsocketSignal('PrivacyReportCounter');
    });

    await waitFor(() => expect(reads).toBeGreaterThan(readsBefore));
  });

  it('reads no report while none is open', async () => {
    let reads = 0;

    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.fileReport(22)), () => {
        reads += 1;

        return HttpResponse.json(buildPrivacyReport({ id: 5 }));
      })
    );

    await renderAtRoute(PRIVACY_MODULE);

    await screen.findByText('Ledger');

    act(() => {
      raiseWebsocketSignal('PrivacyReportCounter');
    });

    await waitFor(() => expect(reads).toBe(0));
  });

  it('says so when the report cannot be built', async () => {
    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.fileReport(22)), () =>
        HttpResponse.json(buildPrivacyReport({ id: 5, pdf_status: ENUMS.PM_REPORT_STATUS.PENDING }))
      ),

      http.post(buildAPITestURL(PrivacyEndpoints.generateReport(5)), () =>
        HttpResponse.json({ detail: 'nope' }, { status: 500 })
      )
    );

    await renderAtRoute(PRIVACY_MODULE);
    await openRowMenu();

    await userEvent.click(await screen.findByRole('menuitem', { name: akMT('viewReport') }));

    await userEvent.click(screen.getByRole('button', { name: akMT('generateReport') }));

    expect(await screen.findByText(akMT('pleaseTryAgain'))).toBeInTheDocument();
  });
});

describe('privacy settings', () => {
  beforeEach(() => {
    storeSession(buildSession());
    configurationStore.getState().setServerConfiguration(buildServerConfiguration());
    mockOrganizationFeatures({ privacy: true });
    mockOrganizationMe({ is_owner: true });
    mockOneApp();

    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.piiSettings()), () =>
        HttpResponse.json(buildPiiSettings())
      ),

      http.get(buildAPITestURL(PrivacyEndpoints.geoSettings()), () =>
        HttpResponse.json(buildGeoSettings({ id: 3, custom_countries: ['IN'] }))
      )
    );
  });

  afterEach(() => {
    clearStoredSession();
    vi.restoreAllMocks();
  });

  const openSettings = async () => {
    await renderAtRoute(PRIVACY_MODULE);

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('privacyModule.settings') })
    );
  };

  it('is offered only to an owner', async () => {
    mockOrganizationMe({ is_owner: false });

    await renderAtRoute(PRIVACY_MODULE);

    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: akMT('privacyModule.settings') })
      ).not.toBeInTheDocument()
    );
  });

  it('opens on the server locations where personal data is not on', async () => {
    await openSettings();

    expect(await screen.findByText(akMT('privacyModule.defaultHighRisk'))).toBeInTheDocument();
  });

  it('saves nothing until something is changed', async () => {
    await openSettings();

    expect(await screen.findByRole('button', { name: akMT('save') })).toBeDisabled();
  });

  it('sends the countries that were ticked', async () => {
    const saved = vi.fn();

    server.use(
      http.put(buildAPITestURL(PrivacyEndpoints.geoSetting(3)), async ({ request }) => {
        saved(await request.json());

        return HttpResponse.json({ success: true });
      })
    );

    await openSettings();

    await userEvent.click(await screen.findByRole('checkbox'));

    await userEvent.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() => expect(saved).toHaveBeenCalledWith({ geo_in: false }));
  });

  it('drops a change when it is cancelled', async () => {
    await openSettings();

    await userEvent.click(await screen.findByRole('checkbox'));

    expect(screen.getByRole('button', { name: akMT('save') })).toBeEnabled();

    await userEvent.click(screen.getByRole('button', { name: akMT('cancel') }));

    await waitFor(() => expect(screen.getByRole('button', { name: akMT('save') })).toBeDisabled());
  });

  it('clears a country search that was typed but never chosen', async () => {
    await openSettings();

    const search = await screen.findByRole('combobox');

    await userEvent.click(screen.getByRole('checkbox'));

    await userEvent.type(search, 'ind');

    await userEvent.click(screen.getByRole('button', { name: akMT('cancel') }));

    await waitFor(() => expect(screen.getByRole('combobox')).toHaveValue(''));
  });

  it('closes the panel when there is nothing to cancel', async () => {
    await openSettings();

    await userEvent.click(await screen.findByRole('button', { name: akMT('cancel') }));

    await waitFor(() =>
      expect(document.querySelector('[data-test-privacy-settings-drawer]')).toBeNull()
    );
  });

  it('removes a country that was added by hand', async () => {
    const saved = vi.fn();

    server.use(
      http.put(buildAPITestURL(PrivacyEndpoints.geoSetting(3)), async ({ request }) => {
        saved(await request.json());

        return HttpResponse.json({ success: true });
      })
    );

    await openSettings();

    await userEvent.click(await screen.findByRole('button', { name: 'Remove' }));

    await userEvent.click(screen.getByRole('button', { name: akMT('save') }));

    await waitFor(() => expect(saved).toHaveBeenCalledWith({ geo_custom_countries: [] }));
  });

  it('draws no tabs until the organization AI features arrive', async () => {
    mockOrganizationFeatures({ privacy: true }, { pii: true });

    let answer = () => {};

    const answered = new Promise<void>((resolve) => {
      answer = resolve;
    });

    server.use(
      http.get(`*/${OrganizationEndpoints.aiFeatures('*')}`, async () => {
        await answered;

        return HttpResponse.json({ reporting: false, pii: true, knoxiq: false, ai_dast: false });
      })
    );

    await openSettings();

    expect(screen.queryByRole('tab')).not.toBeInTheDocument();

    answer();

    const piiTab = await screen.findByRole('tab', {
      name: akMT('privacyModule.pii'),
    });

    expect(piiTab).toHaveAttribute('aria-selected', 'true');
  });

  it('stands in for the personal-data switches while they load', async () => {
    mockOrganizationFeatures({ privacy: true }, { pii: true });

    let answer = () => {};

    const answered = new Promise<void>((resolve) => {
      answer = resolve;
    });

    server.use(
      http.get(`*/${OrganizationEndpoints.aiFeatures('*')}`, () =>
        HttpResponse.json({ reporting: false, pii: true, knoxiq: false, ai_dast: false })
      ),

      http.get(buildAPITestURL(PrivacyEndpoints.piiSettings()), async () => {
        await answered;

        return HttpResponse.json(buildPiiSettings());
      })
    );

    await openSettings();

    await waitFor(() =>
      expect(
        document.querySelector('[data-test-privacy-settings-option-list-skeleton]')
      ).toBeInTheDocument()
    );

    expect(screen.queryByRole('switch')).not.toBeInTheDocument();

    answer();

    expect(await screen.findByRole('switch')).toBeInTheDocument();

    expect(document.querySelector('[data-test-privacy-settings-option-list-skeleton]')).toBeNull();
  });

  it('stands in for the country field while the server locations load', async () => {
    let answer = () => {};

    const answered = new Promise<void>((resolve) => {
      answer = resolve;
    });

    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.geoSettings()), async () => {
        await answered;

        return HttpResponse.json(buildGeoSettings({ id: 3, custom_countries: ['IN'] }));
      })
    );

    await openSettings();

    await waitFor(() =>
      expect(
        document.querySelector('[data-test-privacy-settings-field-skeleton]')
      ).toBeInTheDocument()
    );

    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();

    answer();

    expect(await screen.findByRole('combobox')).toBeInTheDocument();
  });

  it('objects to leaving a tab with a change pending', async () => {
    mockOrganizationFeatures({ privacy: true }, { pii: true });

    server.use(
      http.get(`*/${OrganizationEndpoints.aiFeatures('*')}`, () =>
        HttpResponse.json({ reporting: false, pii: true, knoxiq: false, ai_dast: false })
      )
    );

    await openSettings();

    await userEvent.click(await screen.findByRole('checkbox'));

    await userEvent.click(screen.getByRole('tab', { name: akMT('privacyModule.serverLocation') }));

    expect(await screen.findByRole('button', { name: akMT('yesContinue') })).toBeInTheDocument();
  });

  it('drops a pending change when the panel is closed', async () => {
    await openSettings();

    await userEvent.click(await screen.findByRole('checkbox'));

    await userEvent.click(screen.getByRole('button', { name: akMT('close') }));

    await waitFor(() =>
      expect(document.querySelector('[data-test-privacy-settings-drawer]')).toBeNull()
    );

    await userEvent.click(screen.getByRole('button', { name: akMT('privacyModule.settings') }));

    await waitFor(() => expect(screen.getByRole('button', { name: akMT('save') })).toBeDisabled());
  });
});
