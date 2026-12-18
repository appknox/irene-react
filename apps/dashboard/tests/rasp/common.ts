import { http, HttpResponse } from 'msw';

import { RaspEndpoints, type ApiRaspMeRow } from '@irene/api/services/rasp';
import { buildRaspMe } from '@tests/factories';
import { server } from '@tests/server';

/**
 * A handler pattern for one RASP console path of whichever organization the
 * page selected. Pass the path with `*` for every id, so the handler answers
 * every organization, app or build: `raspUrl(RaspEndpoints.appOverview('*', '*'))`.
 *
 * @param path - The console path, from `RaspEndpoints`.
 * @returns The URL pattern MSW matches.
 */
export const raspUrl = (path: string) => `*/${path}`;

/**
 * The body rasp-api refuses with, as mycroft forwards it.
 *
 * @param status - The HTTP status.
 * @param reason - The machine-readable reason, e.g. `license_expired`.
 * @param detail - The sentence beside it.
 * @returns The response a handler answers with.
 */
export const raspRefusal = (status: number, reason: string, detail = '') =>
  HttpResponse.json({ reason, detail }, { status });

/**
 * Answers the console's `me` with this member, for the current test.
 *
 * @param overrides - Fields to pin over `buildRaspMe`, typically `scopes`.
 * @returns The member answered.
 */
export function mockRaspMe(overrides: Partial<ApiRaspMeRow> = {}) {
  const me = buildRaspMe(overrides);

  server.use(http.get(raspUrl(RaspEndpoints.me('*')), () => HttpResponse.json(me)));

  return me;
}
