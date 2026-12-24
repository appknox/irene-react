import { faker } from '@faker-js/faker';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse, type HttpResponseResolver, type RequestHandler } from 'msw';

import {
  SbomEndpoints,
  type ApiSbomComponent,
  type ApiSbomVulnerability,
  type ApiSbomVulnerabilityAudit,
} from '@irene/api/services/sbom';

import {
  mockComponentPage,
  type buildComponentPage,
  type ComponentPage,
} from '@tests/sbom-component-details';

import { buildApiSbomVulnerabilityAudit } from '@tests/factories';
import { renderAtRoute } from '@tests/render';
import { element, query } from '@tests/sbom-scan-details';
import { buildAPITestURL, server } from '@tests/server';

/** A sequence, so no two CVE ids built in a test collide. */
let sequence = 1000;

/** A vulnerability under a CVE id, whose source names no advisory of its own. */
export function buildCveAudit(
  vulnerability: Partial<ApiSbomVulnerability> = {},
  overrides: Partial<ApiSbomVulnerabilityAudit> = {}
) {
  const audit = buildApiSbomVulnerabilityAudit(overrides);

  return {
    ...audit,
    sb_vulnerability: {
      ...audit.sb_vulnerability,
      vulnerability_id: `CVE-${faker.date.past().getFullYear()}-${sequence++}`,
      ...vulnerability,
    },
  };
}

/** Several of them. */
export const buildCveAudits = (count: number) =>
  Array.from({ length: count }, () => buildCveAudit());

/** The id a vulnerability is known by. */
export const idOf = (audit: ApiSbomVulnerabilityAudit | undefined) =>
  audit?.sb_vulnerability.vulnerability_id ?? '';

/** The address of a component's insights, under parent 0. */
export const insightsPath = ({ base }: Pick<ReturnType<typeof buildComponentPage>, 'base'>) =>
  `${base}/0/insights`;

/** The id heading the open vulnerability. */
export const shownId = () => query('sbom-insights-vulnerability-id')?.textContent;

/** The steps of the trail, by the words of each. */
export const trailSteps = () =>
  [...document.querySelectorAll('nav[aria-label="Breadcrumb"] li')].map(({ textContent }) =>
    textContent?.replace(/\/$/, '')
  );

/** The pager's number box. */
export const positionBox = async () => {
  const box = await element('sbom-finding-pager-position');

  if (!(box instanceof HTMLInputElement)) {
    throw new Error('The position is not an input');
  }

  return box;
};

/** Answers the vulnerabilities requests in place of the page's own records. */
export const answerAudits = (resolver: HttpResponseResolver) =>
  http.get(buildAPITestURL(SbomEndpoints.vulnerabilityAudits('*')), resolver);

/** Answers the component with some of its fields sent as `null`, or as `undefined` not sent at all. */
export const answerComponentWithout = (
  { component }: Pick<ComponentPage, 'component'>,
  fields: Partial<Record<keyof ApiSbomComponent, null | undefined>>
) =>
  http.get(buildAPITestURL(SbomEndpoints.component(component.id)), () =>
    HttpResponse.json({ ...component, ...fields })
  );

/** A page of vulnerabilities in the server's envelope; `count` is how many it says there are. */
export const auditsPage = (results: ApiSbomVulnerabilityAudit[], count = results.length) =>
  HttpResponse.json({ count, next: null, previous: null, results });

/**
 * Opens a component's insights, waiting until the page is drawn.
 *
 * @param page - The page's records.
 * @param options.search - What follows the path in the address.
 * @param options.handlers - Answers that win over the page's own.
 * @param options.strict - Whether React mounts everything twice.
 */
export async function openInsights(
  page: ComponentPage,
  {
    search = '',
    handlers = [],
    strict = false,
  }: { search?: string; handlers?: RequestHandler[]; strict?: boolean } = {}
) {
  const spies = mockComponentPage(page);

  server.use(...handlers);

  const rendered = await renderAtRoute(`${insightsPath(page)}${search}`, { strict });

  await element('sbom-insights-page');

  return { spies, user: userEvent.setup(), ...rendered };
}
