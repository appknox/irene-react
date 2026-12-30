import { waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { expect } from 'vitest';

import {
  SbomEndpoints,
  type ApiSbomComponent,
  type ApiSbomInventoryComponent,
  type ApiSbomProject,
} from '@irene/api/services/sbom';

import { FileEndpoints } from '@irene/api/services/file';
import { ProjectEndpoints } from '@irene/api/services/project';

import { buildApiSbomComponent, buildFile, buildProject } from '@tests/factories';
import { renderAtRoute } from '@tests/render';
import { mockSbomModule, type SbomFixture } from '@tests/sbom';
import { element, rows } from '@tests/sbom-scan-details';
import { buildAPITestURL, server } from '@tests/server';

/** The address of the component inventory. */
export const INVENTORY = '/dashboard/sbom/component-inventory';

/** The address of the inventory searched for a text, with whatever else it holds. */
export const inventoryPath = (query: string, rest: Record<string, string> = {}) =>
  `${INVENTORY}?${new URLSearchParams({ component_query: query, ...rest }).toString()}`;

/** Opens the inventory at an address, with the module answering from a fixture. */
export async function openInventory(path = INVENTORY, fixture: Partial<SbomFixture> = {}) {
  const spies = mockSbomModule(fixture);
  const rendered = await renderAtRoute(path);

  await element('sbom-inventory-page');

  return { spies, user: userEvent.setup(), ...rendered };
}

/** The words of the inventory search box. */
export const searchBox = () => element('sbom-inventory-search-input');

/** The rows of the apps listed in the drawer. */
export const appRows = () =>
  document.querySelectorAll<HTMLElement>('[data-test-sbom-inventory-apps-table] tbody tr');

/** Presses the row of the first component listed, and answers the drawer it opens. */
export async function pressFirstComponent(user: ReturnType<typeof userEvent.setup>) {
  await waitFor(() => expect(rows().length).toBeGreaterThan(0));
  await user.click(rows()[0]);

  return element('sbom-inventory-drawer');
}

/** Opens the inventory searched for one component, and that component's drawer. */
export async function openInventoryDrawer(
  component: ApiSbomInventoryComponent,
  fixture: Partial<SbomFixture> = {}
) {
  const opened = await openInventory(inventoryPath(component.component_name || component.name), {
    inventory: [component],
    ...fixture,
  });

  return { ...opened, drawer: await pressFirstComponent(opened.user) };
}

/** A scan's component that stands for an inventory row: the same bom-ref and version. */
export const sameAs = (
  { bom_ref, version }: ApiSbomInventoryComponent,
  overrides: Partial<ApiSbomComponent> = {}
) => buildApiSbomComponent({ bom_ref, version, ...overrides });

/** Answers any app and its file, which the page an app's row leads to reads. */
export const answerAppRecords = () =>
  server.use(
    http.get(buildAPITestURL(ProjectEndpoints.detail('*')), () =>
      HttpResponse.json(buildProject())
    ),
    http.get(buildAPITestURL(FileEndpoints.file('*')), () => HttpResponse.json(buildFile()))
  );

/** Opens the drawer of a component on the apps given, and waits for them. */
export async function openApps(
  component: ApiSbomInventoryComponent,
  inventoryProjects: ApiSbomProject[],
  components: ApiSbomComponent[] = []
) {
  answerAppRecords();

  const opened = await openInventoryDrawer(component, { inventoryProjects, components });

  await waitFor(() => expect(appRows()).toHaveLength(inventoryProjects.length));

  return opened;
}

/** Answers the component lookup with whatever a handler gives for each request. */
export function answerLookup(
  answer: (request: { fileId: string; params: URLSearchParams }) => unknown
) {
  server.use(
    http.get(
      buildAPITestURL(SbomEndpoints.fileComponents('ID')).replace('ID', ':id'),
      async ({ params, request }) =>
        HttpResponse.json(
          Object(
            await answer({ fileId: String(params.id), params: new URL(request.url).searchParams })
          )
        )
    )
  );
}

/** A page of a scan's components in the server's envelope. */
export const componentPageOf = (results: ApiSbomComponent[], count = results.length) => ({
  count,
  next: null,
  previous: null,
  results,
});

/** The address of a component's overview, opened under no parent. */
export const overviewOf = (projectId: unknown, fileId: unknown, componentId: unknown) =>
  `/dashboard/sbom/apps/${String(projectId)}/scans/${String(fileId)}/components/${String(componentId)}/0/overview`;
