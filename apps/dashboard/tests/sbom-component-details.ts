import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { vi } from 'vitest';

import {
  SbomEndpoints,
  type ApiSbomComponent,
  type ApiSbomFile,
  type ApiSbomVulnerabilityAudit,
} from '@irene/api/services/sbom';

import { HTTP_STATUS_CODES } from '@irene/constants';

import { buildApiSbomComponent } from '@tests/factories';
import { renderAtRoute } from '@tests/render';
import { buildScan, element, mockScan } from '@tests/sbom-scan-details';
import { buildAPITestURL, server } from '@tests/server';

/** What a component's page is drawn from. */
export interface ComponentPageOptions {
  component?: Partial<ApiSbomComponent>;
  file?: Partial<ApiSbomFile>;
  parents?: ApiSbomComponent[];
  vulnerabilities?: ApiSbomVulnerabilityAudit[];
}

/** A component of a completed scan, with its parents and vulnerabilities and the address of its page. */
export function buildComponentPage({
  component: overrides = {},
  file = {},
  parents = [],
  vulnerabilities = [],
}: ComponentPageOptions = {}) {
  const scan = buildScan(file);

  const component = buildApiSbomComponent({
    sb_file: scan.file.id,
    dependency_count: 0,
    ...overrides,
  });

  const base = `${scan.path}/components/${component.id}`;

  return { scan, component, parents, vulnerabilities, base, path: `${base}/0/overview` };
}

export type ComponentPage = ReturnType<typeof buildComponentPage>;

/** The address of an endpoint of one component, with the id left for the handler to read. */
const endpointOf = (path: (id: string) => string) =>
  buildAPITestURL(path('COMPONENT')).replace('COMPONENT', ':id');

/** How many parents the server answers with when the request does not say. */
const DEFAULT_PARENT_PAGE = 10;

const refusal = () => new HttpResponse(null, { status: HTTP_STATUS_CODES.NOT_FOUND });

/**
 * Answers every request the page makes. Each component is answered by its own
 * id, its parents a page at a time; `parents` of `null` refuses the parents request.
 *
 * @param page - The page's records.
 * @param others - Further components, the parents among them, and whose parents are theirs.
 */
export function mockComponentPage(
  page: ComponentPage,
  others: {
    parents?: ApiSbomComponent[] | null;
    parentsById?: Map<string, ApiSbomComponent[]>;
  } = {}
) {
  const { scan, component, vulnerabilities } = page;
  const parents = others.parents === undefined ? page.parents : others.parents;
  const spies = mockScan(scan, { component, vulnerabilities });
  const componentSpy = vi.fn<(componentId: string) => void>();
  const parentsSpy = vi.fn<(componentId: string) => void>();
  const known = [component, ...(parents ?? [])];

  server.use(
    http.get(endpointOf(SbomEndpoints.component), ({ params }) => {
      componentSpy(String(params.id));

      const found = known.find(({ id }) => String(id) === params.id);

      return found ? HttpResponse.json(found) : refusal();
    }),
    http.get(endpointOf(SbomEndpoints.componentParents), ({ params, request }) => {
      parentsSpy(String(params.id));

      if (parents === null) {
        return refusal();
      }

      const own = others.parentsById?.get(String(params.id)) ?? parents;

      const asked = new URL(request.url).searchParams;
      const offset = Number(asked.get('offset') ?? 0);
      const limit = Number(asked.get('limit') ?? DEFAULT_PARENT_PAGE);

      return HttpResponse.json({
        count: own.length,
        next: null,
        previous: null,
        results: own.slice(offset, offset + limit),
      });
    })
  );

  return { ...spies, component: componentSpy, componentParents: parentsSpy };
}

/** Opens a component's page, waiting until it is drawn. */
export async function openComponent(
  page: ComponentPage,
  path = page.path,
  others: Parameters<typeof mockComponentPage>[1] = {}
) {
  const spies = mockComponentPage(page, others);
  const rendered = await renderAtRoute(path);

  await element('sbom-component-page');

  return { spies, user: userEvent.setup(), ...rendered };
}
