import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import {
  buildPrivacyGeoSettings,
  buildPrivacyPiiSettings,
  buildPrivacyProject,
  buildPrivacyReport,
} from '@tests/factories';

import { PrivacyEndpoints, PrivacyService } from '@irene/api/services/privacy';
import { buildAPITestURL, server } from '@tests/server';
import { buildDrfPage } from '@tests/utils';

const LIST_URL = buildAPITestURL(PrivacyEndpoints.projects());
const PII_SETTINGS_URL = buildAPITestURL(PrivacyEndpoints.piiSettings());
const GEO_SETTINGS_URL = buildAPITestURL(PrivacyEndpoints.geoSettings());

/** Captures the query string msw received, so assertions can read the params. */
function interceptList(respond: () => Response) {
  const seen: { params: URLSearchParams } = { params: new URLSearchParams() };

  server.use(
    http.get(LIST_URL, ({ request }) => {
      seen.params = new URL(request.url).searchParams;

      return respond();
    })
  );

  return seen;
}

/** Captures the body msw received, so assertions can read what was sent. */
function interceptPut(url: string, respond: () => Response) {
  const seen: { body: unknown } = { body: null };

  server.use(
    http.put(url, async ({ request }) => {
      seen.body = await request.json();

      return respond();
    })
  );

  return seen;
}

describe('PrivacyService.getPrivacyProjects', () => {
  it('returns the rows and the total count', async () => {
    const projects = [buildPrivacyProject(), buildPrivacyProject()];

    interceptList(() => HttpResponse.json(buildDrfPage(projects, { count: 42 })));

    const page = await PrivacyService.getPrivacyProjects({ limit: 10, offset: 0 });

    expect(page.items).toEqual(projects);
    expect(page.count).toBe(42);
  });

  /* The list endpoint serialises the scan state as a string, which the enums are numbers. */
  it("reads each row's scan state as a number", async () => {
    interceptList(() =>
      HttpResponse.json(
        buildDrfPage([{ ...buildPrivacyProject(), latest_file_privacy_analysis_status: '1' }])
      )
    );

    const page = await PrivacyService.getPrivacyProjects({ limit: 10, offset: 0 });

    expect(page.items[0]?.latest_file_privacy_analysis_status).toBe(1);
  });

  it('sends limit and offset as query params', async () => {
    const seen = interceptList(() => HttpResponse.json(buildDrfPage([])));

    await PrivacyService.getPrivacyProjects({ limit: 10, offset: 20 });

    expect(seen.params.get('limit')).toBe('10');
    expect(seen.params.get('offset')).toBe('20');
  });

  it('sends the package name and platform only when they are given', async () => {
    const unfiltered = interceptList(() => HttpResponse.json(buildDrfPage([])));
    await PrivacyService.getPrivacyProjects({ limit: 10, offset: 0 });

    expect(unfiltered.params.has('package_name')).toBe(false);
    expect(unfiltered.params.has('platform')).toBe(false);

    const filtered = interceptList(() => HttpResponse.json(buildDrfPage([])));

    await PrivacyService.getPrivacyProjects({
      limit: 10,
      offset: 0,
      package_name: 'appknox',
      platform: 1,
    });

    expect(filtered.params.get('package_name')).toBe('appknox');
    expect(filtered.params.get('platform')).toBe('1');
  });
});

describe('PrivacyService.getPrivacyProject', () => {
  it('returns one app record', async () => {
    const project = buildPrivacyProject({ id: 5 });

    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.project('5')), () => HttpResponse.json(project))
    );

    await expect(PrivacyService.getPrivacyProject(5)).resolves.toEqual(project);
  });

  it('reads the scan state as a number', async () => {
    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.project('5')), () =>
        HttpResponse.json({
          ...buildPrivacyProject({ id: 5 }),
          latest_file_privacy_analysis_status: '2',
        })
      )
    );

    const project = await PrivacyService.getPrivacyProject(5);

    expect(project.latest_file_privacy_analysis_status).toBe(2);
  });
});

describe('PrivacyService.updatePrivacyProject', () => {
  it('sends the marks to clear', async () => {
    const project = buildPrivacyProject({ id: 5, pii_highlight: false });
    const seen: { body: unknown } = { body: null };

    server.use(
      http.patch(buildAPITestURL(PrivacyEndpoints.project('5')), async ({ request }) => {
        seen.body = await request.json();

        return HttpResponse.json(project);
      })
    );

    await PrivacyService.updatePrivacyProject(5, { pii_highlight: false });

    expect(seen.body).toEqual({ pii_highlight: false });
  });

  it('reads the scan state of the record it answers with as a number', async () => {
    server.use(
      http.patch(buildAPITestURL(PrivacyEndpoints.project('5')), () =>
        HttpResponse.json({
          ...buildPrivacyProject({ id: 5 }),
          latest_file_privacy_analysis_status: '0',
        })
      )
    );

    const project = await PrivacyService.updatePrivacyProject(5, { highlight: false });

    expect(project.latest_file_privacy_analysis_status).toBe(0);
  });
});

describe('PrivacyService report endpoints', () => {
  it('reads the report for a file', async () => {
    const report = buildPrivacyReport({ file: 3 });

    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.fileReport('3')), () => HttpResponse.json(report))
    );

    /* Tagged on the way in, so the socket can name it rather than send it. */
    await expect(PrivacyService.getFilePrivacyReport(3)).resolves.toEqual({
      ...report,
      __record: 'privacy-report',
    });
  });

  it('creates the report for a file that has none', async () => {
    const report = buildPrivacyReport({ file: 3 });

    server.use(
      http.post(buildAPITestURL(PrivacyEndpoints.fileReport('3')), () => HttpResponse.json(report))
    );

    await expect(PrivacyService.createFilePrivacyReport(3)).resolves.toEqual(report);
  });

  it('asks for the PDF to be built', async () => {
    server.use(
      http.post(buildAPITestURL(PrivacyEndpoints.generateReport('9')), () =>
        HttpResponse.json({ success: true })
      )
    );

    await expect(PrivacyService.generatePrivacyReport(9)).resolves.toEqual({ success: true });
  });

  it('reads the link the built PDF is downloaded from', async () => {
    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.reportDownloadUrl('9')), () =>
        HttpResponse.json({ url: 'https://files.example/report.pdf' })
      )
    );

    await expect(PrivacyService.getPrivacyReportDownloadUrl(9)).resolves.toEqual({
      url: 'https://files.example/report.pdf',
    });
  });
});

describe('PrivacyService settings endpoints', () => {
  it('reads the PII settings', async () => {
    const settings = buildPrivacyPiiSettings();

    server.use(http.get(PII_SETTINGS_URL, () => HttpResponse.json(settings)));

    await expect(PrivacyService.getPiiSettings()).resolves.toEqual(settings);
  });

  it('puts a PII settings change under the settings id', async () => {
    const seen = interceptPut(buildAPITestURL(PrivacyEndpoints.piiSetting('4')), () =>
      HttpResponse.json({ success: true })
    );

    await PrivacyService.savePiiSettings(4, { mask_pii: true, pii_email: false });

    expect(seen.body).toEqual({ mask_pii: true, pii_email: false });
  });

  it('reads the server-location settings', async () => {
    const settings = buildPrivacyGeoSettings();

    server.use(http.get(GEO_SETTINGS_URL, () => HttpResponse.json(settings)));

    await expect(PrivacyService.getGeoSettings()).resolves.toEqual(settings);
  });

  it('puts a server-location settings change under the settings id', async () => {
    const seen = interceptPut(buildAPITestURL(PrivacyEndpoints.geoSetting('4')), () =>
      HttpResponse.json({ success: true })
    );

    await PrivacyService.saveGeoSettings(4, { geo_custom_countries: ['IN'] });

    expect(seen.body).toEqual({ geo_custom_countries: ['IN'] });
  });
});

describe('PrivacyService scan requests', () => {
  it('reads whether the tracker scan has run for a file', async () => {
    const request = { id: 3, status: 2 };

    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.trackerRequest(7)), () =>
        HttpResponse.json(request)
      )
    );

    await expect(PrivacyService.getTrackerRequest(7)).resolves.toEqual(request);
  });

  it('reads whether the permission scan has run for a file', async () => {
    const request = { id: 4, status: 2 };

    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.permissionRequest(7)), () =>
        HttpResponse.json(request)
      )
    );

    await expect(PrivacyService.getPermissionRequest(7)).resolves.toEqual(request);
  });

  it('reads whether the personal-data scan has run for a file', async () => {
    const request = { id: 5, status: 2, settings_outdated: false };

    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.piiRequest(7)), () => HttpResponse.json(request))
    );

    await expect(PrivacyService.getPiiRequest(7)).resolves.toEqual(request);
  });

  it('reads whether the server-location scan has run for a file', async () => {
    const request = { id: 6, status: 2, settings_outdated: false };

    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.geoRequest(7)), () => HttpResponse.json(request))
    );

    await expect(PrivacyService.getGeoRequest(7)).resolves.toEqual(request);
  });

  it('reads the state of a personal-data scan as a number', async () => {
    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.piiRequest(7)), () =>
        HttpResponse.json({ id: 5, status: '3', settings_outdated: false })
      )
    );

    await expect(PrivacyService.getPiiRequest(7)).resolves.toMatchObject({ status: 3 });
  });

  it('reads the state of a server-location scan as a number', async () => {
    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.geoRequest(7)), () =>
        HttpResponse.json({ id: 6, status: '3', settings_outdated: false })
      )
    );

    await expect(PrivacyService.getGeoRequest(7)).resolves.toMatchObject({ status: 3 });
  });
});

describe('PrivacyService findings', () => {
  const page = { limit: 10, offset: 0 };

  it('reads a page of trackers as items with a count', async () => {
    const trackers = [{ id: 1, name: 'Firebase', categories: [], url: '' }];

    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.trackerData(3)), () =>
        HttpResponse.json(buildDrfPage(trackers, { count: 12 }))
      )
    );

    const result = await PrivacyService.getTrackers(3, page);

    expect(result.items).toEqual(trackers);
    expect(result.count).toBe(12);
  });

  it('sends the page it wants of the trackers', async () => {
    let seen = new URLSearchParams();

    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.trackerData(3)), ({ request }) => {
        seen = new URL(request.url).searchParams;

        return HttpResponse.json(buildDrfPage([]));
      })
    );

    await PrivacyService.getTrackers(3, { limit: 25, offset: 50 });

    expect(seen.get('limit')).toBe('25');
    expect(seen.get('offset')).toBe('50');
  });

  it('reads a page of dangerous permissions as items with a count', async () => {
    const permissions = [{ id: 1, name: 'CAMERA', description: '', title: '' }];

    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.permissionData(4)), () =>
        HttpResponse.json(buildDrfPage(permissions, { count: 3 }))
      )
    );

    const result = await PrivacyService.getDangerousPermissions(4, page);

    expect(result.items).toEqual(permissions);
    expect(result.count).toBe(3);
  });

  it('reads a tracker scan state the server sent as text, so a finished scan reads as one', async () => {
    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.trackerRequest(9)), () =>
        HttpResponse.json({ id: 3, status: '2', created_at: '', updated_at: '' })
      )
    );

    const request = await PrivacyService.getTrackerRequest(9);

    expect(request.status).toBe(2);
  });

  it('reads a permission scan state the server sent as text the same way', async () => {
    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.permissionRequest(9)), () =>
        HttpResponse.json({ id: 4, status: '2', created_at: '', updated_at: '' })
      )
    );

    const request = await PrivacyService.getPermissionRequest(9);

    expect(request.status).toBe(2);
  });

  it('counts the personal data a scan found, which it answers as a plain list', async () => {
    const pii = [{ id: 1, sources: 'BINARY', type: 'Email', highlight: false, pii_data: [] }];

    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.piiData(5)), () => HttpResponse.json(pii))
    );

    const result = await PrivacyService.getPiiData(5);

    expect(result.items).toEqual(pii);
    expect(result.count).toBe(1);
  });

  it('counts the server locations a scan found, which it answers as a plain list', async () => {
    const locations = [
      {
        is_high_risk_region: false,
        high_risk_reason: '',
        countryCode: 'IN',
        country_name: 'India',
        hostUrls: [],
      },
    ];

    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.geoData(6)), () => HttpResponse.json(locations))
    );

    const result = await PrivacyService.getGeoData(6);

    expect(result.items).toEqual(locations);
    expect(result.count).toBe(1);
  });

  it('leaves out a host the scan could not place, which the map has nowhere to draw', async () => {
    const locations = [
      {
        is_high_risk_region: false,
        high_risk_reason: '',
        countryCode: '--',
        country_name: 'Unknown',
        hostUrls: [],
      },
      {
        is_high_risk_region: false,
        high_risk_reason: '',
        countryCode: 'IN',
        country_name: 'India',
        hostUrls: [],
      },
    ];

    server.use(
      http.get(buildAPITestURL(PrivacyEndpoints.geoData(6)), () => HttpResponse.json(locations))
    );

    const result = await PrivacyService.getGeoData(6);

    expect(result.count).toBe(1);
    expect(result.items[0]?.countryCode).toBe('IN');
  });
});

describe('PrivacyService marks', () => {
  it('says an app has been seen', async () => {
    let posted = false;

    server.use(
      http.post(buildAPITestURL(PrivacyEndpoints.markProjectSeen(7)), () => {
        posted = true;

        return HttpResponse.json({ success: true });
      })
    );

    await PrivacyService.markPrivacyProjectSeen(7);

    expect(posted).toBe(true);
  });

  it('says which category of personal data has been read', async () => {
    let body: unknown = null;

    server.use(
      http.post(buildAPITestURL(PrivacyEndpoints.markPiiTypeSeen(5)), async ({ request }) => {
        body = await request.json();

        return HttpResponse.json({ success: true });
      })
    );

    await PrivacyService.markPiiTypeSeen(5, 'Email Address');

    expect(body).toEqual({ type: 'Email Address' });
  });

  it('asks support about the module', async () => {
    let posted = false;

    server.use(
      http.post(buildAPITestURL(PrivacyEndpoints.featureRequest()), () => {
        posted = true;

        return HttpResponse.json({ success: true });
      })
    );

    await PrivacyService.requestPrivacyModule();

    expect(posted).toBe(true);
  });
});
