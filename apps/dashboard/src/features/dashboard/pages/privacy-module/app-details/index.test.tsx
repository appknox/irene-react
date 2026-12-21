import { faker } from '@faker-js/faker';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FileEndpoints } from '@irene/api/services/file';
import { OrganizationEndpoints } from '@irene/api/services/organization/endpoints';
import { PrivacyEndpoints } from '@irene/api/services/privacy';
import { ProjectEndpoints } from '@irene/api/services/project';
import { SubmissionEndpoints } from '@irene/api/services/submission';
import { configurationStore } from '@irene/api/stores/configuration';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';
import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';

import {
  buildDangerousPermission,
  buildGeoLocation,
  buildPii,
  buildPrivacyProject,
  buildPrivacyReport,
  buildPrivacyRowFile,
  buildPrivacyRowProject,
  buildPrivacyScanRequest,
  buildServerConfiguration,
  buildSession,
  buildSubmission,
  buildTracker,
} from '@tests/factories';

import { mockOrganizationFeatures, mockOrganizationMe } from '@tests/organization';
import { mockPrivacyAppDetails } from '@tests/privacy';
import { renderAtRoute, renderWithRouterContext } from '@tests/render';
import { buildAPITestURL, server } from '@tests/server';

import { PrivacyAppDetailsPage } from '.';

/** An app whose scan finished, which is what the tabs are only drawn for. */
const scannedApp = () =>
  buildPrivacyProject({
    id: 42,
    latest_file_privacy_analysis_status: ENUMS.PM_STATUS.COMPLETED,
  });

const openAppDetails = (privacyProjectId: number, tab = 'trackers') =>
  renderAtRoute(`/dashboard/privacy-module/${privacyProjectId}/${tab}`);

describe('PrivacyAppDetailsPage', () => {
  beforeEach(() => {
    storeSession(buildSession());
    configurationStore.getState().setServerConfiguration(buildServerConfiguration());
    mockOrganizationFeatures({ privacy: true }, { pii: true });
  });

  afterEach(() => {
    clearStoredSession();
    vi.restoreAllMocks();
  });

  it('names the app the findings are about', async () => {
    mockPrivacyAppDetails({ privacyProject: scannedApp(), fileName: 'Ledger' });

    await openAppDetails(42);

    await waitFor(() =>
      expect(document.querySelector('[data-test-privacy-app-summary-name]')).toHaveTextContent(
        'Ledger'
      )
    );

    expect(screen.getByText('com.appknox.test')).toBeInTheDocument();
  });

  it('names the app in the trail above the findings, under the module it belongs to', async () => {
    mockPrivacyAppDetails({ privacyProject: scannedApp(), fileName: 'Ledger' });

    await openAppDetails(42);

    const trail = await screen.findByRole('navigation', { name: 'Breadcrumb' });

    await waitFor(() => expect(trail).toHaveTextContent('Ledger'));

    expect(trail).toHaveTextContent(akMT('privacyModule.title'));
    expect(within(trail).getByRole('link')).toHaveAttribute('href', '/dashboard/privacy-module');
  });

  it('shows the version and version code once the summary is expanded', async () => {
    mockPrivacyAppDetails({ privacyProject: scannedApp() });

    await openAppDetails(42);

    expect(screen.queryByTestId).toBeDefined();
    expect(document.querySelector('[data-test-privacy-app-summary-details]')).toBeNull();

    await userEvent.click(await screen.findByRole('button', { name: akMT('showMore') }));

    await waitFor(() =>
      expect(document.querySelector('[data-test-privacy-app-summary-details]')).not.toBeNull()
    );
  });

  it('lists the trackers the scan found', async () => {
    mockPrivacyAppDetails({
      privacyProject: scannedApp(),
      trackers: [buildTracker({ name: 'Firebase Analytics' })],
    });

    await openAppDetails(42);

    expect(await screen.findByText('Firebase Analytics')).toBeInTheDocument();
  });

  it('says so where the app carries no trackers', async () => {
    mockPrivacyAppDetails({ privacyProject: scannedApp(), trackers: [] });

    await openAppDetails(42);

    expect(await screen.findByText(akMT('privacyModule.emptyTrackersHeader'))).toBeInTheDocument();
  });

  it('opens one tracker in full', async () => {
    mockPrivacyAppDetails({
      privacyProject: scannedApp(),

      trackers: [
        buildTracker({
          name: 'Firebase Analytics',
          findings: { code_signature: ['com.google.firebase'], network_signature: [] },
        }),
      ],
    });

    await openAppDetails(42);

    await userEvent.click(await screen.findByText('Firebase Analytics'));

    expect(await screen.findByText(akMT('privacyModule.trackerDrawerHeader'))).toBeInTheDocument();

    expect(screen.getByText('com.google.firebase')).toBeInTheDocument();
  });

  it('reads a tracker with no network signature as unavailable', async () => {
    mockPrivacyAppDetails({
      privacyProject: scannedApp(),

      trackers: [
        buildTracker({
          name: 'Firebase Analytics',
          findings: { code_signature: ['com.google.firebase'], network_signature: [] },
        }),
      ],
    });

    await openAppDetails(42);

    await userEvent.click(await screen.findByText('Firebase Analytics'));

    expect(await screen.findByText(akMT('unavailable'))).toBeInTheDocument();
  });

  it('lists the dangerous permissions the scan found', async () => {
    mockPrivacyAppDetails({
      privacyProject: scannedApp(),

      permissions: [
        buildDangerousPermission({
          permission_name: 'android.permission.READ_CONTACTS',
          category: 'Contacts',
        }),
      ],
    });

    await openAppDetails(42, 'danger-perms');

    expect(await screen.findByText('android.permission.READ_CONTACTS')).toBeInTheDocument();
    expect(screen.getByText('Contacts')).toBeInTheDocument();
  });

  it('lists the countries the app sends data to', async () => {
    mockPrivacyAppDetails({
      privacyProject: scannedApp(),
      geoData: [buildGeoLocation({ country_name: 'India', countryCode: 'IN' })],
    });

    await openAppDetails(42, 'server-locations');

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('privacyModule.tableView') })
    );

    expect(await screen.findByText('India')).toBeInTheDocument();
  });

  it('marks a country the organization treats as a concern', async () => {
    mockPrivacyAppDetails({
      privacyProject: scannedApp(),
      geoData: [buildGeoLocation({ country_name: 'India', is_high_risk_region: true })],
    });

    await openAppDetails(42, 'server-locations');

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('privacyModule.tableView') })
    );

    expect(await screen.findByText(akMT('high'))).toBeInTheDocument();
  });

  it('opens one country and lists the hosts reached there', async () => {
    mockPrivacyAppDetails({
      privacyProject: scannedApp(),

      geoData: [
        buildGeoLocation({
          country_name: 'India',

          hostUrls: [
            {
              ip: faker.internet.ipv4(),
              cidr: '0.0.0.0/0',
              domain: 'api.example.in',
              source: 'BINARY',
              source_location: ['classes.dex'],
            },
          ],
        }),
      ],
    });

    await openAppDetails(42, 'server-locations');

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('privacyModule.tableView') })
    );

    await userEvent.click(await screen.findByText('India'));

    expect(await screen.findByText('api.example.in')).toBeInTheDocument();
  });

  it('lists the personal data the scan found', async () => {
    mockPrivacyAppDetails({
      privacyProject: scannedApp(),

      piiData: [
        buildPii({
          type: 'Email Address',
          pii_data: [
            { value: 'someone@example.com', source: 'BINARY', url: '', text_source: 'strings.xml' },
          ],
        }),
      ],
    });

    await openAppDetails(42, 'pii');

    expect(await screen.findByText('Email Address')).toBeInTheDocument();
    expect(screen.getByText('someone@example.com')).toBeInTheDocument();
  });

  it('says where the personal data came from', async () => {
    mockPrivacyAppDetails({
      privacyProject: scannedApp(),
      piiData: [buildPii({ type: 'Email Address' })],
    });

    await openAppDetails(42, 'pii');

    await userEvent.click(await screen.findByText('Email Address'));

    expect(await screen.findByText(akMT('privacyModule.piiDetails'))).toBeInTheDocument();
    expect(screen.getByText(akMT('appBinary'))).toBeInTheDocument();
  });

  it('tells the server a category has been seen once it is opened', async () => {
    const piiRequest = buildPrivacyScanRequest({ id: 77 });
    const seen = vi.fn();

    mockPrivacyAppDetails({
      privacyProject: scannedApp(),
      piiRequest,
      piiData: [buildPii({ type: 'Email Address', highlight: true })],
    });

    server.use(
      http.post(buildAPITestURL(PrivacyEndpoints.markPiiTypeSeen(77)), async ({ request }) => {
        seen(await request.json());

        return HttpResponse.json({ success: true });
      })
    );

    await openAppDetails(42, 'pii');

    await userEvent.click(await screen.findByText('Email Address'));

    await waitFor(() => expect(seen).toHaveBeenCalledWith({ type: 'Email Address' }));
  });

  it('says the personal-data scan is still running', async () => {
    mockPrivacyAppDetails({
      privacyProject: scannedApp(),
      piiRequest: buildPrivacyScanRequest({ status: ENUMS.PM_PII_STATUS.PENDING }),
    });

    await openAppDetails(42, 'pii');

    expect(await screen.findByText(akMT('privacyModule.piiInProgressHeading'))).toBeInTheDocument();
  });

  it('says the personal-data scan failed', async () => {
    mockPrivacyAppDetails({
      privacyProject: scannedApp(),
      piiRequest: buildPrivacyScanRequest({ status: ENUMS.PM_PII_STATUS.FAILED }),
    });

    await openAppDetails(42, 'pii');

    expect(await screen.findByText(akMT('privacyModule.piiFailedHeading'))).toBeInTheDocument();
  });

  it('points an owner at the organization settings where detection is off', async () => {
    mockOrganizationFeatures({ privacy: true }, { pii: false });

    mockPrivacyAppDetails({ privacyProject: scannedApp(), piiRequest: null });

    await openAppDetails(42, 'pii');

    expect(await screen.findByText(akMT('turnOnFeatureOrgSettings'))).toBeInTheDocument();
  });

  it('loads before saying which state the scan is in', async () => {
    mockPrivacyAppDetails({ privacyProject: scannedApp() });

    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.project(42)), async () => {
        await delay(200);

        return HttpResponse.json(scannedApp());
      })
    );

    renderWithRouterContext(<PrivacyAppDetailsPage privacyProjectId={42} />);

    await waitFor(() =>
      expect(document.querySelector('[data-test-privacy-loader]')).not.toBeNull()
    );

    expect(screen.queryByText(akMT('privacyModule.inProgressHeading'))).not.toBeInTheDocument();
  });

  it('says the scan is still running rather than drawing empty tabs', async () => {
    mockPrivacyAppDetails({
      privacyProject: buildPrivacyProject({
        id: 42,
        latest_file_privacy_analysis_status: ENUMS.PM_STATUS.IN_PROGRESS,
      }),
    });

    await openAppDetails(42);

    expect(await screen.findByText(akMT('privacyModule.inProgressHeading'))).toBeInTheDocument();
  });

  it('says the scan failed and that the app should be uploaded again', async () => {
    mockPrivacyAppDetails({
      privacyProject: buildPrivacyProject({
        id: 42,
        latest_file_privacy_analysis_status: ENUMS.PM_STATUS.FAILED,
      }),
    });

    await openAppDetails(42);

    expect(await screen.findByText(akMT('privacyModule.failedNote'))).toBeInTheDocument();
    expect(screen.getByText(akMT('privacyModule.failedHeading'))).toBeInTheDocument();
  });

  it('warns that the findings answer settings that have since changed', async () => {
    mockPrivacyAppDetails({
      privacyProject: scannedApp(),
      piiRequest: buildPrivacyScanRequest({ settings_outdated: true }),
    });

    await openAppDetails(42);

    expect(await screen.findByText(akMT('privacyModule.checkPii'))).toBeInTheDocument();
  });

  it('asks for the API scan where only part of the personal data was found', async () => {
    mockPrivacyAppDetails({
      privacyProject: scannedApp(),
      piiRequest: buildPrivacyScanRequest({ status: ENUMS.PM_PII_STATUS.PARTIAL_SUCCESS }),
    });

    await openAppDetails(42);

    expect(await screen.findByText(akMT('privacyModule.completeApiScanNote'))).toBeInTheDocument();
  });

  it('takes the banner down when it is dismissed', async () => {
    mockPrivacyAppDetails({
      privacyProject: scannedApp(),
      piiRequest: buildPrivacyScanRequest({ settings_outdated: true }),
    });

    await openAppDetails(42);

    expect(await screen.findByText(akMT('privacyModule.checkPii'))).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: akMT('close') }));

    await waitFor(() =>
      expect(screen.queryByText(akMT('privacyModule.checkPii'))).not.toBeInTheDocument()
    );
  });

  it('counts the findings on each tab', async () => {
    mockPrivacyAppDetails({
      privacyProject: scannedApp(),
      trackers: [buildTracker(), buildTracker()],
      permissions: [buildDangerousPermission()],
    });

    await openAppDetails(42);

    const trackersTab = await screen.findByRole('tab', {
      name: new RegExp(akMT('privacyModule.trackers')),
    });

    await waitFor(() => expect(trackersTab).toHaveTextContent('2'));
  });

  it('hides the personal-data tab where the organization is not entitled to it', async () => {
    mockOrganizationFeatures({ privacy: true }, { pii: false });

    mockPrivacyAppDetails({ privacyProject: scannedApp() });

    await openAppDetails(42);

    await waitFor(() =>
      expect(
        screen.queryByRole('tab', { name: new RegExp(akMT('privacyModule.pii')) })
      ).not.toBeInTheDocument()
    );
  });

  it('draws its loading state while the map and the world outlines are being read', async () => {
    mockPrivacyAppDetails({
      privacyProject: scannedApp(),
      geoData: [buildGeoLocation({ countryCode: 'IN', country_name: 'India' })],
    });

    server.use(
      http.get('*/world.json', async () => {
        await delay('infinite');

        return HttpResponse.json({ features: [] });
      })
    );

    await openAppDetails(42, 'server-locations');

    await waitFor(() =>
      expect(document.querySelector('[data-test-privacy-loader]')).toBeInTheDocument()
    );

    expect(document.querySelector('[data-test-privacy-geo-map]')).not.toBeInTheDocument();
  });

  it('draws every country the map holds, marking the ones the app reaches', async () => {
    mockPrivacyAppDetails({
      privacyProject: scannedApp(),
      geoData: [buildGeoLocation({ countryCode: 'IN', country_name: 'India' })],
    });

    await openAppDetails(42, 'server-locations');

    await waitFor(() =>
      expect(document.querySelectorAll('[data-test-privacy-geo-map-country]')).toHaveLength(2)
    );
  });

  it('names the country under the pointer and how many hosts it holds', async () => {
    mockPrivacyAppDetails({
      privacyProject: scannedApp(),

      geoData: [
        buildGeoLocation({
          countryCode: 'IN',
          country_name: 'India',
          hostUrls: [
            {
              ip: faker.internet.ipv4(),
              cidr: '0.0.0.0/0',
              domain: 'api.example.com',
              source: 'BINARY',
              source_location: [],
            },
          ],
        }),
      ],
    });

    await openAppDetails(42, 'server-locations');

    const india = await waitFor(() => {
      const path = document.querySelector('[data-test-privacy-geo-map-country="IN"]');

      expect(path).not.toBeNull();

      return path as Element;
    });

    await userEvent.hover(india);

    const tooltip = await waitFor(() => {
      const panel = document.querySelector('[data-test-privacy-geo-map-tooltip]');

      expect(panel).not.toBeNull();

      return panel as HTMLElement;
    });

    expect(within(tooltip).getByText('India')).toBeInTheDocument();
    expect(within(tooltip).getByText('1')).toBeInTheDocument();
  });

  it('opens the hosts from the panel the country raises', async () => {
    mockPrivacyAppDetails({
      privacyProject: scannedApp(),

      geoData: [
        buildGeoLocation({
          countryCode: 'IN',
          country_name: 'India',
          hostUrls: [
            {
              ip: faker.internet.ipv4(),
              cidr: '0.0.0.0/0',
              domain: 'api.example.com',
              source: 'BINARY',
              source_location: [],
            },
          ],
        }),
      ],
    });

    await openAppDetails(42, 'server-locations');

    const india = await waitFor(() => {
      const path = document.querySelector('[data-test-privacy-geo-map-country="IN"]');

      expect(path).not.toBeNull();

      return path as Element;
    });

    fireEvent.mouseEnter(india);

    const knowMore = await waitFor(() => {
      const button = document.querySelector('[data-test-privacy-geo-map-know-more]');

      expect(button).not.toBeNull();

      return button as HTMLElement;
    });

    fireEvent.click(knowMore);

    expect(await screen.findByText('api.example.com')).toBeInTheDocument();
  });

  it('opens the hosts for a country picked off the map', async () => {
    mockPrivacyAppDetails({
      privacyProject: scannedApp(),

      geoData: [
        buildGeoLocation({
          countryCode: 'IN',
          country_name: 'India',
          hostUrls: [
            {
              ip: faker.internet.ipv4(),
              cidr: '0.0.0.0/0',
              domain: 'api.example.com',
              source: 'BINARY',
              source_location: [],
            },
          ],
        }),
      ],
    });

    await openAppDetails(42, 'server-locations');

    const india = await waitFor(() => {
      const path = document.querySelector('[data-test-privacy-geo-map-country="IN"]');

      expect(path).not.toBeNull();

      return path as Element;
    });

    await userEvent.click(india);

    expect(await screen.findByText('api.example.com')).toBeInTheDocument();
  });

  it('leaves a country the app never reaches unopenable', async () => {
    mockPrivacyAppDetails({
      privacyProject: scannedApp(),
      geoData: [buildGeoLocation({ countryCode: 'IN', country_name: 'India' })],
    });

    await openAppDetails(42, 'server-locations');

    const brazil = await waitFor(() => {
      const path = document.querySelector('[data-test-privacy-geo-map-country="BR"]');

      expect(path).not.toBeNull();

      return path as Element;
    });

    await userEvent.click(brazil);

    expect(document.querySelector('[data-test-privacy-geo-map-tooltip]')).toBeNull();
  });

  it('marks the personal-data findings seen once they are read', async () => {
    const seen = vi.fn();
    const cleared = vi.fn();

    const privacyProject = buildPrivacyProject({
      id: 42,
      latest_file_privacy_analysis_status: ENUMS.PM_STATUS.COMPLETED,
      pii_highlight: true,
      geo_highlight: false,
    });

    mockPrivacyAppDetails({
      privacyProject,
      piiRequest: buildPrivacyScanRequest({ status: ENUMS.PM_PII_STATUS.SUCCESS }),
      piiData: [buildPii({ type: 'Email Address' })],
    });

    server.use(
      http.patch(buildAPITestURL(PrivacyEndpoints.project(42)), async ({ request }) => {
        cleared(await request.json());

        return HttpResponse.json(privacyProject);
      }),

      http.post(buildAPITestURL(PrivacyEndpoints.markProjectSeen(42)), () => {
        seen();

        return HttpResponse.json({ success: true });
      })
    );

    await openAppDetails(42, 'pii');

    await waitFor(() => expect(cleared).toHaveBeenCalledWith({ pii_highlight: false }));

    await waitFor(() => expect(seen).toHaveBeenCalled());
  });

  it('leaves the row new while the other half is still unread', async () => {
    const seen = vi.fn();

    const privacyProject = buildPrivacyProject({
      id: 42,
      latest_file_privacy_analysis_status: ENUMS.PM_STATUS.COMPLETED,
      pii_highlight: true,
      geo_highlight: true,
    });

    mockPrivacyAppDetails({
      privacyProject,
      piiRequest: buildPrivacyScanRequest({ status: ENUMS.PM_PII_STATUS.SUCCESS }),
      piiData: [buildPii({ type: 'Email Address' })],
    });

    server.use(
      http.patch(buildAPITestURL(PrivacyEndpoints.project(42)), () =>
        HttpResponse.json(privacyProject)
      ),

      http.post(buildAPITestURL(PrivacyEndpoints.markProjectSeen(42)), () => {
        seen();

        return HttpResponse.json({ success: true });
      })
    );

    await openAppDetails(42, 'pii');

    await screen.findByText(akMT('privacyModule.piiUpdatedNote'));

    expect(seen).not.toHaveBeenCalled();
  });

  it('leaves the mark alone where the scan found only part of what it looks for', async () => {
    const cleared = vi.fn();

    mockPrivacyAppDetails({
      privacyProject: buildPrivacyProject({
        id: 42,
        latest_file_privacy_analysis_status: ENUMS.PM_STATUS.COMPLETED,
        pii_highlight: true,
      }),

      piiRequest: buildPrivacyScanRequest({ status: ENUMS.PM_PII_STATUS.PARTIAL_SUCCESS }),
      piiData: [buildPii({ type: 'Email Address' })],
    });

    server.use(
      http.patch(buildAPITestURL(PrivacyEndpoints.project(42)), () => {
        cleared();

        return HttpResponse.json({ success: true });
      })
    );

    await openAppDetails(42, 'pii');

    await screen.findByText(akMT('privacyModule.completeApiScanNote'));

    expect(cleared).not.toHaveBeenCalled();
  });

  it('counts the values in a category holding several', async () => {
    mockPrivacyAppDetails({
      privacyProject: scannedApp(),

      piiData: [
        buildPii({
          type: 'Email Address',

          pii_data: [
            { value: 'a@example.com', source: 'BINARY', url: '', text_source: 'res/values.xml' },
            {
              value: 'b@example.com',
              source: 'API',
              url: 'https://api.example.com',
              text_source: '',
            },
          ],
        }),
      ],
    });

    await openAppDetails(42, 'pii');

    await userEvent.click(await screen.findByRole('row', { name: /Email Address/ }));

    const drawer = await waitFor(() => {
      const panel = document.querySelector('[data-test-privacy-pii-drawer]');

      expect(panel).not.toBeNull();

      return panel as HTMLElement;
    });

    expect(drawer.querySelectorAll('[data-test-privacy-pii-entry]')).toHaveLength(2);
    expect(within(drawer).getByText('2')).toBeInTheDocument();
  });

  it('names the api a value came from where it was not in the binary', async () => {
    mockPrivacyAppDetails({
      privacyProject: scannedApp(),

      piiData: [
        buildPii({
          type: 'Email Address',

          pii_data: [
            {
              value: 'b@example.com',
              source: 'API',
              url: 'https://api.example.com',
              text_source: '',
            },
          ],
        }),
      ],
    });

    await openAppDetails(42, 'pii');

    await userEvent.click(await screen.findByRole('row', { name: /Email Address/ }));

    expect(await screen.findByText(akMT('privacyModule.piiApiUrl'))).toBeInTheDocument();
    expect(screen.getByText('https://api.example.com')).toBeInTheDocument();
    expect(screen.getByText(akMT('api'))).toBeInTheDocument();
  });

  it('shows no origin for a value the scan could not place', async () => {
    mockPrivacyAppDetails({
      privacyProject: scannedApp(),

      piiData: [
        buildPii({
          type: 'Email Address',
          pii_data: [{ value: 'b@example.com', source: 'BINARY', url: '', text_source: '' }],
        }),
      ],
    });

    await openAppDetails(42, 'pii');

    await userEvent.click(await screen.findByRole('row', { name: /Email Address/ }));

    const drawer = await waitFor(() => {
      const panel = document.querySelector('[data-test-privacy-pii-drawer]');

      expect(panel).not.toBeNull();

      return panel as HTMLElement;
    });

    expect(within(drawer).queryByText(akMT('source'))).not.toBeInTheDocument();
    expect(within(drawer).queryByText(akMT('privacyModule.piiApiUrl'))).not.toBeInTheDocument();
  });

  it('copies where a value was found', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);

    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });

    mockPrivacyAppDetails({
      privacyProject: scannedApp(),

      piiData: [
        buildPii({
          type: 'Email Address',

          pii_data: [
            { value: 'a@example.com', source: 'BINARY', url: '', text_source: 'res/values.xml' },
          ],
        }),
      ],
    });

    await openAppDetails(42, 'pii');

    await userEvent.click(await screen.findByRole('row', { name: /Email Address/ }));

    await userEvent.click(await screen.findByRole('button', { name: akMT('copyToClipboard') }));

    await waitFor(() => expect(writeText).toHaveBeenCalledWith('res/values.xml'));

    expect(await screen.findByText(akMT('copiedToClipboard'))).toBeInTheDocument();
  });

  it('says so when the clipboard refuses a value', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
      configurable: true,
    });

    mockPrivacyAppDetails({
      privacyProject: scannedApp(),

      piiData: [
        buildPii({
          type: 'Email Address',

          pii_data: [
            { value: 'a@example.com', source: 'BINARY', url: '', text_source: 'res/values.xml' },
          ],
        }),
      ],
    });

    await openAppDetails(42, 'pii');

    await userEvent.click(await screen.findByRole('row', { name: /Email Address/ }));

    await userEvent.click(await screen.findByRole('button', { name: akMT('copyToClipboard') }));

    expect(await screen.findByText(akMT('somethingWentWrong'))).toBeInTheDocument();
  });

  it('warns on the hosts of a country the organization treats as a risk', async () => {
    mockPrivacyAppDetails({
      privacyProject: scannedApp(),

      geoData: [
        buildGeoLocation({
          countryCode: 'IN',
          country_name: 'India',
          is_high_risk_region: true,
        }),
      ],
    });

    await openAppDetails(42, 'server-locations');

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('privacyModule.tableView') })
    );

    await userEvent.click(await screen.findByRole('row', { name: /India/ }));

    expect(
      await screen.findByText(akMT('privacyModule.followingDomainsFound'))
    ).toBeInTheDocument();
  });

  it('links to the store a file was pulled from', async () => {
    const privacyProject = scannedApp();

    mockPrivacyAppDetails({ privacyProject });

    server.use(
      http.get(buildAPITestURL(FileEndpoints.detail(privacyProject.latest_file)), () =>
        HttpResponse.json(buildPrivacyRowFile({ id: privacyProject.latest_file, submission: 77 }))
      ),

      http.get(buildAPITestURL(SubmissionEndpoints.detail(77)), () =>
        HttpResponse.json(buildSubmission({ id: 77, url: 'https://play.example.com/app' }))
      )
    );

    await openAppDetails(42);

    await waitFor(() =>
      expect(document.querySelector('[data-test-privacy-app-summary-store-link]')).toHaveAttribute(
        'href',
        'https://play.example.com/app'
      )
    );
  });

  it('marks a file that is no longer active', async () => {
    const privacyProject = scannedApp();

    mockPrivacyAppDetails({ privacyProject });

    server.use(
      http.get(buildAPITestURL(FileEndpoints.detail(privacyProject.latest_file)), () =>
        HttpResponse.json(buildPrivacyRowFile({ id: privacyProject.latest_file, is_active: false }))
      )
    );

    await openAppDetails(42);

    await waitFor(() =>
      expect(document.querySelector('[data-test-privacy-app-summary-inactive]')).not.toBeNull()
    );
  });

  it('opens the report from the summary', async () => {
    const privacyProject = scannedApp();

    mockPrivacyAppDetails({ privacyProject });

    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.fileReport(privacyProject.latest_file)), () =>
        HttpResponse.json(buildPrivacyReport({ id: 5 }))
      )
    );

    await openAppDetails(42);

    await userEvent.click(
      await screen.findByRole('button', { name: new RegExp(akMT('viewReport')) })
    );

    expect(
      await screen.findByText(akMT('privacyModule.downloadPdfPrimaryText'))
    ).toBeInTheDocument();
  });

  it('closes the tracker it opened', async () => {
    mockPrivacyAppDetails({
      privacyProject: scannedApp(),
      trackers: [buildTracker({ name: 'Firebase Analytics' })],
    });

    await openAppDetails(42);

    const tracker = await waitFor(() => {
      const button = document.querySelector('[data-test-privacy-tracker]');

      expect(button).not.toBeNull();

      return button as HTMLElement;
    });

    await userEvent.click(tracker);

    await screen.findByText(akMT('privacyModule.trackerDrawerHeader'));

    await userEvent.click(screen.getByRole('button', { name: akMT('close') }));

    await waitFor(() =>
      expect(document.querySelector('[data-test-privacy-tracker-drawer]')).toBeNull()
    );
  });

  it('closes the country it opened', async () => {
    mockPrivacyAppDetails({
      privacyProject: scannedApp(),
      geoData: [buildGeoLocation({ countryCode: 'IN', country_name: 'India' })],
    });

    await openAppDetails(42, 'server-locations');

    await userEvent.click(
      await screen.findByRole('button', { name: akMT('privacyModule.tableView') })
    );

    await userEvent.click(await screen.findByRole('row', { name: /India/ }));

    await screen.findByText(akMT('privacyModule.serverLocationDetails'));

    await userEvent.click(screen.getByRole('button', { name: akMT('close') }));

    await waitFor(() =>
      expect(document.querySelector('[data-test-privacy-geo-drawer]')).toBeNull()
    );
  });

  it('closes the category it opened', async () => {
    mockPrivacyAppDetails({
      privacyProject: scannedApp(),
      piiData: [buildPii({ type: 'Email Address' })],
    });

    await openAppDetails(42, 'pii');

    await userEvent.click(await screen.findByRole('row', { name: /Email Address/ }));

    await screen.findByText(akMT('privacyModule.piiDetails'));

    await userEvent.click(screen.getByRole('button', { name: akMT('close') }));

    await waitFor(() =>
      expect(document.querySelector('[data-test-privacy-pii-drawer]')).toBeNull()
    );
  });

  it('leaves a category that was already read unmarked', async () => {
    const marked = vi.fn();

    const piiRequest = buildPrivacyScanRequest({ status: ENUMS.PM_PII_STATUS.SUCCESS });

    mockPrivacyAppDetails({
      privacyProject: scannedApp(),
      piiRequest,
      piiData: [buildPii({ type: 'Email Address', highlight: false })],
    });

    server.use(
      http.post(buildAPITestURL(PrivacyEndpoints.markPiiTypeSeen(piiRequest.id)), () => {
        marked();

        return HttpResponse.json({ success: true });
      })
    );

    await openAppDetails(42, 'pii');

    await userEvent.click(await screen.findByRole('row', { name: /Email Address/ }));

    await screen.findByText(akMT('privacyModule.piiDetails'));

    expect(marked).not.toHaveBeenCalled();
  });

  it('says so when a category cannot be marked read', async () => {
    const piiRequest = buildPrivacyScanRequest({ status: ENUMS.PM_PII_STATUS.SUCCESS });

    mockPrivacyAppDetails({
      privacyProject: scannedApp(),
      piiRequest,
      piiData: [buildPii({ type: 'Email Address', highlight: true })],
    });

    server.use(
      http.post(buildAPITestURL(PrivacyEndpoints.markPiiTypeSeen(piiRequest.id)), () =>
        HttpResponse.json({ detail: 'nope' }, { status: 500 })
      )
    );

    await openAppDetails(42, 'pii');

    await userEvent.click(await screen.findByRole('row', { name: /Email Address/ }));

    expect(await screen.findByText(akMT('pleaseTryAgain'))).toBeInTheDocument();
  });

  it('explains what reads the personal data', async () => {
    mockPrivacyAppDetails({
      privacyProject: scannedApp(),
      piiData: [buildPii({ type: 'Email Address' })],
    });

    await openAppDetails(42, 'pii');

    await userEvent.click(await screen.findByRole('button', { name: akMT('aiPoweredFeatures') }));

    expect(await screen.findByText(akMT('aiPoweredFeatures'))).toBeInTheDocument();
  });

  it('says so where the scan found no personal data', async () => {
    mockPrivacyAppDetails({ privacyProject: scannedApp(), piiData: [] });

    await openAppDetails(42, 'pii');

    expect(await screen.findByText(akMT('privacyModule.emptyPiiHeader'))).toBeInTheDocument();
  });

  it('closes the report it opened', async () => {
    const privacyProject = scannedApp();

    mockPrivacyAppDetails({ privacyProject });

    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.fileReport(privacyProject.latest_file)), () =>
        HttpResponse.json(buildPrivacyReport({ id: 5 }))
      )
    );

    await openAppDetails(42);

    await userEvent.click(
      await screen.findByRole('button', { name: new RegExp(akMT('viewReport')) })
    );

    await screen.findByText(akMT('privacyModule.downloadPdfPrimaryText'));

    await userEvent.click(screen.getByRole('button', { name: akMT('close') }));

    await waitFor(() =>
      expect(document.querySelector('[data-test-privacy-report-drawer]')).toBeNull()
    );
  });

  it('links an ios app to its store listing', async () => {
    const privacyProject = scannedApp();

    mockPrivacyAppDetails({ privacyProject });

    server.use(
      http.get(buildAPITestURL(ProjectEndpoints.detail(privacyProject.project)), () =>
        HttpResponse.json(
          buildPrivacyRowProject({ id: privacyProject.project, platform: ENUMS.PLATFORM.IOS })
        )
      ),

      http.get(buildAPITestURL(FileEndpoints.detail(privacyProject.latest_file)), () =>
        HttpResponse.json(buildPrivacyRowFile({ id: privacyProject.latest_file, submission: 77 }))
      ),

      http.get(buildAPITestURL(SubmissionEndpoints.detail(77)), () =>
        HttpResponse.json(buildSubmission({ id: 77, url: 'https://apps.example.com/app' }))
      )
    );

    await openAppDetails(42);

    await waitFor(() =>
      expect(document.querySelector('[data-test-privacy-app-summary-store-link]')).toHaveAttribute(
        'href',
        'https://apps.example.com/app'
      )
    );
  });

  it('waits to say whether the report can be built', async () => {
    mockPrivacyAppDetails({ privacyProject: scannedApp(), piiRequest: null });

    server.use(
      http.get(`*/${OrganizationEndpoints.aiFeatures('*')}`, async () => {
        await delay(200);

        return HttpResponse.json({ reporting: false, pii: true, knoxiq: false, ai_dast: false });
      })
    );

    await openAppDetails(42);

    await waitFor(() =>
      expect(
        document.querySelector('[data-test-privacy-app-summary-report-skeleton]')
      ).not.toBeNull()
    );
  });

  it('points an owner at the setting that turns personal data on', async () => {
    mockOrganizationMe({ is_owner: true });
    mockOrganizationFeatures({ privacy: true }, { pii: false });

    mockPrivacyAppDetails({ privacyProject: scannedApp(), piiRequest: null });

    server.use(
      http.get(`*/${OrganizationEndpoints.aiFeatures('*')}`, () =>
        HttpResponse.json({ reporting: false, pii: false, knoxiq: false, ai_dast: false })
      )
    );

    await openAppDetails(42, 'pii');

    expect(await screen.findByRole('link', { name: akMT('goToOrgSettings') })).toBeInTheDocument();
  });

  it('shows a member no setting they cannot change', async () => {
    mockOrganizationMe({ is_owner: false });
    mockOrganizationFeatures({ privacy: true }, { pii: false });

    mockPrivacyAppDetails({ privacyProject: scannedApp(), piiRequest: null });

    server.use(
      http.get(`*/${OrganizationEndpoints.aiFeatures('*')}`, () =>
        HttpResponse.json({ reporting: false, pii: false, knoxiq: false, ai_dast: false })
      )
    );

    await openAppDetails(42, 'pii');

    await screen.findByText(akMT('turnOnFeatureOrgSettings'));

    expect(screen.queryByRole('link', { name: akMT('goToOrgSettings') })).not.toBeInTheDocument();
  });

  it('marks the server-location findings seen once they are read', async () => {
    const cleared = vi.fn();

    const privacyProject = buildPrivacyProject({
      id: 42,
      latest_file_privacy_analysis_status: ENUMS.PM_STATUS.COMPLETED,
      pii_highlight: false,
      geo_highlight: true,
    });

    mockPrivacyAppDetails({
      privacyProject,
      geoRequest: buildPrivacyScanRequest({ status: ENUMS.PM_PII_STATUS.SUCCESS }),
      geoData: [buildGeoLocation({ countryCode: 'IN', country_name: 'India' })],
    });

    server.use(
      http.patch(buildAPITestURL(PrivacyEndpoints.project(42)), async ({ request }) => {
        cleared(await request.json());

        return HttpResponse.json(privacyProject);
      }),

      http.post(buildAPITestURL(PrivacyEndpoints.markProjectSeen(42)), () =>
        HttpResponse.json({ success: true })
      )
    );

    await openAppDetails(42, 'server-locations');

    await waitFor(() => expect(cleared).toHaveBeenCalledWith({ geo_highlight: false }));
  });
});
