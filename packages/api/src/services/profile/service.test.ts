import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { HTTP_STATUS_CODES } from '@irene/constants';

import {
  buildApiScanAutomation,
  buildApiScanOptions,
  buildProfile,
  buildProxySettings,
  buildVaNotifEmail,
  buildVulnerabilityPreference,
} from '@tests/factories';

import { ProfileEndpoints, ProfileService } from '@irene/api/services/profile';
import { getApiErrorStatus } from '@irene/api/utils/errors';
import { buildAPITestURL, server } from '@tests/server';

const PROFILE_ID = 42;

const proxyUrl = buildAPITestURL(ProfileEndpoints.proxySettings(PROFILE_ID));
const optionsUrl = buildAPITestURL(ProfileEndpoints.apiScanOptions(PROFILE_ID));
const automationUrl = buildAPITestURL(ProfileEndpoints.apiScanAutomation(PROFILE_ID));

/** The body a write carried, read as the form fields or the JSON it was sent as. */
const bodyOf = async (request: Request) => {
  const contentType = request.headers.get('content-type') ?? '';

  if (contentType.includes('application/x-www-form-urlencoded')) {
    return Object.fromEntries(new URLSearchParams(await request.text()));
  }

  return request.json();
};

/** Captures the body msw received, so assertions can read what was sent. */
function recordBody(method: 'put' | 'delete', url: string, respond: () => Response) {
  const seen: { body: unknown } = { body: undefined };

  server.use(
    http[method](url, async ({ request }) => {
      seen.body = method === 'delete' ? null : await bodyOf(request);

      return respond();
    })
  );

  return seen;
}

describe('ProfileService proxy settings', () => {
  it('reads the proxy of one profile', async () => {
    const proxy = buildProxySettings();

    server.use(http.get(proxyUrl, () => HttpResponse.json(proxy)));

    await expect(ProfileService.getProxySettings(PROFILE_ID)).resolves.toEqual(proxy);
  });

  it('sends the host, port and enabled flag when saving', async () => {
    const proxy = buildProxySettings({ host: 'proxy.internal', port: '8080', enabled: true });
    const seen = recordBody('put', proxyUrl, () => HttpResponse.json(proxy));

    await ProfileService.updateProxySettings(PROFILE_ID, {
      host: proxy.host,
      port: proxy.port,
      enabled: proxy.enabled,
    });

    expect(seen.body).toEqual({ host: proxy.host, port: proxy.port, enabled: proxy.enabled });
  });

  it('deletes the proxy rather than saving an empty one', async () => {
    const seen = recordBody('delete', proxyUrl, () => new HttpResponse(null, { status: 204 }));

    await ProfileService.deleteProxySettings(PROFILE_ID);

    expect(seen.body).toBeNull();
  });

  it('rejects with the status when the proxy cannot be read', async () => {
    server.use(
      http.get(proxyUrl, () => new HttpResponse(null, { status: HTTP_STATUS_CODES.FORBIDDEN }))
    );

    await expect(ProfileService.getProxySettings(PROFILE_ID)).rejects.toSatisfy(
      (error: unknown) => getApiErrorStatus(error) === HTTP_STATUS_CODES.FORBIDDEN
    );
  });
});

describe('ProfileService API scan options', () => {
  it('reads the capture filters of one profile', async () => {
    const options = buildApiScanOptions();

    server.use(http.get(optionsUrl, () => HttpResponse.json(options)));

    await expect(ProfileService.getApiScanOptions(PROFILE_ID)).resolves.toEqual(options);
  });

  it('sends the whole filter list when saving', async () => {
    const options = buildApiScanOptions({ ds_api_capture_filters: ['one.test', 'two.test'] });
    const seen = recordBody('put', optionsUrl, () => HttpResponse.json(options));

    await ProfileService.updateApiScanOptions(PROFILE_ID, options.ds_api_capture_filters);

    expect(seen.body).toEqual({ ds_api_capture_filters: options.ds_api_capture_filters });
  });
});

describe('ProfileService API scan automation', () => {
  it('reads whether an API scan follows a dynamic scan', async () => {
    const preference = buildApiScanAutomation();

    server.use(http.get(automationUrl, () => HttpResponse.json(preference)));

    await expect(ProfileService.getApiScanAutomation(PROFILE_ID)).resolves.toEqual(preference);
  });

  it('sends the new value when saving', async () => {
    const preference = buildApiScanAutomation({ api_scan_automation_enabled: true });
    const seen = recordBody('put', automationUrl, () => HttpResponse.json(preference));

    await ProfileService.updateApiScanAutomation(PROFILE_ID, true);

    expect(seen.body).toEqual({ api_scan_automation_enabled: true });
  });
});

const profileUrl = buildAPITestURL(ProfileEndpoints.detail(PROFILE_ID));
const unknownAnalysisUrl = buildAPITestURL(ProfileEndpoints.unknownAnalysisStatus(PROFILE_ID));
const reportPreferenceUrl = buildAPITestURL(ProfileEndpoints.reportPreference(PROFILE_ID));
const knoxiqUrl = buildAPITestURL(ProfileEndpoints.knoxiqAutomatedTrigger(PROFILE_ID));
const pcidssUrl = buildAPITestURL(ProfileEndpoints.showPreference(PROFILE_ID, 'pcidss'));
const preferencesUrl = buildAPITestURL(ProfileEndpoints.vulnerabilityPreferences(PROFILE_ID));
const emailsUrl = buildAPITestURL(ProfileEndpoints.vaNotifEmails(PROFILE_ID));

/** What the server sends for a list endpoint. */
const page = <T>(results: T[]) => ({ count: results.length, next: null, previous: null, results });

describe('ProfileService analysis settings', () => {
  it('reads one profile', async () => {
    const profile = buildProfile();

    server.use(http.get(profileUrl, () => HttpResponse.json(profile)));

    await expect(ProfileService.getProfile(PROFILE_ID)).resolves.toEqual(profile);
  });

  it('sends the status when saving whether untested findings are counted', async () => {
    const seen = recordBody(
      'put',
      unknownAnalysisUrl,
      () => new HttpResponse(null, { status: 204 })
    );

    await ProfileService.updateUnknownAnalysisStatus(PROFILE_ID, true);

    expect(seen.body).toEqual({ status: true });
  });

  it('sends the whole scan set when saving the report preference', async () => {
    const seen = recordBody(
      'put',
      reportPreferenceUrl,
      () => new HttpResponse(null, { status: 204 })
    );

    await ProfileService.updateReportPreference(PROFILE_ID, {
      show_dynamic_scan: true,
      show_api_scan: false,
      show_manual_scan: false,
      show_needs_review_analyses: true,
    });

    expect(seen.body).toEqual({
      show_dynamic_scan: true,
      show_api_scan: false,
      show_manual_scan: false,
      show_needs_review_analyses: true,
    });
  });

  it('sends the status when saving whether KnoxIQ reviews on its own', async () => {
    const seen = recordBody('put', knoxiqUrl, () => new HttpResponse(null, { status: 204 }));

    await ProfileService.updateKnoxiqAutomatedTrigger(PROFILE_ID, false);

    expect(seen.body).toEqual({ status: false });
  });

  it('sets one regulation on the profile', async () => {
    const seen = recordBody('put', pcidssUrl, () => new HttpResponse(null, { status: 204 }));

    await ProfileService.setRegulatoryPreference(PROFILE_ID, 'pcidss', true);

    expect(seen.body).toEqual({ value: true });
  });

  it('clears one regulation, so the organization answers it again', async () => {
    const seen = recordBody('delete', pcidssUrl, () => new HttpResponse(null, { status: 204 }));

    await ProfileService.unsetRegulatoryPreference(PROFILE_ID, 'pcidss');

    expect(seen.body).toBeNull();
  });
});

describe('ProfileService overridden severities', () => {
  it('returns every override the profile holds', async () => {
    const preference = buildVulnerabilityPreference();

    server.use(http.get(preferencesUrl, () => HttpResponse.json(page([preference]))));

    await expect(ProfileService.getVulnerabilityPreferences(PROFILE_ID)).resolves.toEqual([
      preference,
    ]);
  });

  it('asks for no page, so the server answers the whole list', async () => {
    let asked: string | null = null;

    server.use(
      http.get(preferencesUrl, ({ request }) => {
        asked = new URL(request.url).search;

        return HttpResponse.json(page([buildVulnerabilityPreference()]));
      })
    );

    await ProfileService.getVulnerabilityPreferences(PROFILE_ID);

    expect(asked).toBe('');
  });

  it('reads a list the server does not page as all of its rows', async () => {
    const preference = buildVulnerabilityPreference();

    server.use(http.get(preferencesUrl, () => HttpResponse.json([preference])));

    await expect(ProfileService.getVulnerabilityPreferences(PROFILE_ID)).resolves.toEqual([
      preference,
    ]);
  });

  it('sends the severity and the reason when saving an override', async () => {
    const preference = buildVulnerabilityPreference({ id: 7, risk: 3, comment: 'Accepted' });
    const url = buildAPITestURL(ProfileEndpoints.vulnerabilityPreference(PROFILE_ID, 7));
    const seen = recordBody('put', url, () => HttpResponse.json(preference));

    await ProfileService.updateVulnerabilityPreference(PROFILE_ID, 7, {
      risk: 3,
      comment: 'Accepted',
    });

    expect(seen.body).toEqual({ risk: '3', comment: 'Accepted' });
  });

  it('sends both fields empty to clear an override', async () => {
    const url = buildAPITestURL(ProfileEndpoints.vulnerabilityPreference(PROFILE_ID, 7));
    const seen = recordBody('put', url, () => HttpResponse.json(buildVulnerabilityPreference()));

    await ProfileService.updateVulnerabilityPreference(PROFILE_ID, 7, {
      risk: null,
      comment: null,
    });

    expect(seen.body).toEqual({ risk: '', comment: '' });
  });

  it('rejects when the override is refused', async () => {
    const url = buildAPITestURL(ProfileEndpoints.vulnerabilityPreference(PROFILE_ID, 7));

    server.use(http.put(url, () => HttpResponse.json({}, { status: HTTP_STATUS_CODES.FORBIDDEN })));

    const error = await ProfileService.updateVulnerabilityPreference(PROFILE_ID, 7, {
      risk: 1,
      comment: 'x',
    }).catch((reason: unknown) => reason);

    expect(getApiErrorStatus(error)).toBe(HTTP_STATUS_CODES.FORBIDDEN);
  });
});

describe('ProfileService notification addresses', () => {
  it('returns the page without the envelope', async () => {
    const email = buildVaNotifEmail();

    server.use(http.get(emailsUrl, () => HttpResponse.json(page([email]))));

    await expect(
      ProfileService.getVaNotifEmails(PROFILE_ID, { limit: 100 })
    ).resolves.toMatchObject({ items: [email], count: 1 });
  });

  it('sends the address when adding one', async () => {
    const email = buildVaNotifEmail({ email: 'alerts@test.com' });
    const seen: { body: unknown } = { body: undefined };

    server.use(
      http.post(emailsUrl, async ({ request }) => {
        seen.body = await request.json();

        return HttpResponse.json(email);
      })
    );

    await ProfileService.addVaNotifEmail(PROFILE_ID, email.email);

    expect(seen.body).toEqual({ email: 'alerts@test.com' });
  });

  it('removes one address by id', async () => {
    const url = buildAPITestURL(ProfileEndpoints.vaNotifEmail(PROFILE_ID, 5));
    const seen = recordBody('delete', url, () => new HttpResponse(null, { status: 204 }));

    await ProfileService.deleteVaNotifEmail(PROFILE_ID, 5);

    expect(seen.body).toBeNull();
  });
});
