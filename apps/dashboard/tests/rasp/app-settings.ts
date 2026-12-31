import { http, HttpResponse } from 'msw';

import {
  RaspEndpoints,
  type ApiRaspAppKeyRow,
  type ApiRaspAppSettings,
} from '@irene/api/services/rasp';

import { buildRaspAppKey, buildRaspAppSettings } from '@tests/factories';
import { raspUrl } from '@tests/rasp/common';
import { server } from '@tests/server';

/** The URL patterns of an app's settings and keys, for a test that overrides one. */
export const RASP_APP_SETTINGS_URLS = {
  settings: raspUrl(RaspEndpoints.appSettings('*', '*')),
  keys: raspUrl(RaspEndpoints.appKeys('*', '*')),
  key: raspUrl(RaspEndpoints.appKey('*', '*', '*')),
};

/** The key rasp-api answers a new one with. It opens nothing. */
export const FAKE_KEY = 'rasp_FAKE-KEY-NOT-REAL';

/** What there is at first; anything left out is as on a new app. */
interface RaspAppSettingsScenario {
  settings?: Partial<ApiRaspAppSettings>;
  keys?: ApiRaspAppKeyRow[];
}

/**
 * Answers an app's settings and keys for the current test, and keeps what the
 * page changes, so that a read after a change shows it.
 *
 * @param scenario - What there is at first.
 * @returns The changes asked for, by method and body.
 */
export function mockRaspAppSettings({ settings, keys = [] }: RaspAppSettingsScenario = {}) {
  let held = buildRaspAppSettings(settings);
  let rows = keys;
  const writes: Array<[string, unknown]> = [];

  server.use(
    http.get(RASP_APP_SETTINGS_URLS.settings, () => HttpResponse.json({ settings: held })),
    http.patch(RASP_APP_SETTINGS_URLS.settings, async ({ request }) => {
      const changes = (await request.json()) as Partial<ApiRaspAppSettings>;

      writes.push(['PATCH', changes]);
      held = { ...held, ...changes };

      return HttpResponse.json({ settings: held });
    }),
    http.get(RASP_APP_SETTINGS_URLS.keys, () => HttpResponse.json({ keys: rows })),
    http.post(RASP_APP_SETTINGS_URLS.keys, async ({ request }) => {
      const body = (await request.json()) as { name: string };
      const key = buildRaspAppKey({ name: body.name });

      writes.push(['POST', body]);
      rows = [key, ...rows];

      return HttpResponse.json({ key, secret: FAKE_KEY });
    }),
    http.delete(RASP_APP_SETTINGS_URLS.key, ({ request }) => {
      const id = new URL(request.url).pathname.split('/').at(-1);

      writes.push(['DELETE', id]);
      rows = rows.filter((row) => row.id !== id);

      return HttpResponse.json({ revoked: id });
    })
  );

  return writes;
}
