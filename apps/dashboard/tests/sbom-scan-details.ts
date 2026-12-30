import { faker } from '@faker-js/faker';
import { waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, vi } from 'vitest';

import {
  SBOM_SCAN_STATUS,
  type ApiSbomComponent,
  type ApiSbomFile,
} from '@irene/api/services/sbom';

import { FileEndpoints } from '@irene/api/services/file';
import { ProjectEndpoints } from '@irene/api/services/project';
import { configurationStore } from '@irene/api/stores/configuration';
import { clearStoredSession, storeSession } from '@irene/api/utils/session';

import {
  buildApiSbomComponent,
  buildApiSbomFile,
  buildApiSbomProject,
  buildApiSbomScanSummary,
  buildFile,
  buildProject,
  buildProjectLastFile,
  buildServerConfiguration,
  buildSession,
} from '@tests/factories';

import { mockOrganizationFeatures } from '@tests/organization';
import { renderAtRoute } from '@tests/render';
import { mockSbomModule, type SbomFixture } from '@tests/sbom';
import { buildAPITestURL, server } from '@tests/server';

const { COMPLETED } = SBOM_SCAN_STATUS;

/** The first element carrying a `data-test-*` attribute, or nothing. */
export const query = (name: string, value?: string) =>
  document.querySelector<HTMLElement>(
    value === undefined ? `[data-test-${name}]` : `[data-test-${name}="${value}"]`
  );

/** Finds the one element carrying a `data-test-*` attribute, waiting for it. */
export const element = (name: string, value?: string) =>
  waitFor(() => {
    const found = query(name, value);

    if (!found) {
      throw new Error(`No element matches data-test-${name} ${value ?? ''}`);
    }

    return found;
  });

/** The body rows of the list's table. */
export const rows = () => document.querySelectorAll<HTMLElement>('tbody [data-slot="table-row"]');

/** The rows of the component table. */
export const listRows = () =>
  document.querySelectorAll('[data-test-sbom-component-table] tbody tr');

/** A scan of an app, with the records around it and its components. */
export function buildScan(
  overrides: Partial<ApiSbomFile> = {},
  components: ApiSbomComponent[] = [buildApiSbomComponent()]
) {
  const lastFile = buildProjectLastFile();
  const app = buildProject({ last_file: lastFile });
  const project = buildApiSbomProject({ project: app.id });
  const build = buildFile();

  const file = buildApiSbomFile({
    status: COMPLETED,
    file: build.id,
    sb_project: project.id,
    ...overrides,
  });

  const summary = buildApiSbomScanSummary();
  const path = `/dashboard/sbom/apps/${project.id}/scans/${file.id}`;

  return { app, lastFile, project, build, file, summary, components, path };
}

export type Scan = ReturnType<typeof buildScan>;

/** Answers every request the page makes for a scan; `fixture` adds to or replaces what the module answers. */
export function mockScan(
  { app, project, build, file, summary, components }: Scan,
  fixture: Partial<SbomFixture> = {}
) {
  const spies = mockSbomModule({
    project,
    file,
    scanSummary: summary,
    components,
    ...fixture,
  });

  server.use(
    http.get(buildAPITestURL(ProjectEndpoints.detail('*')), () => HttpResponse.json(app)),
    http.get(buildAPITestURL(FileEndpoints.file('*')), () => HttpResponse.json(build))
  );

  return spies;
}

/** The query of the newest component request. */
export const lastRequest = (spies: ReturnType<typeof mockScan>) =>
  Object.fromEntries(spies.fileComponents.mock.calls.at(-1)?.[0].params ?? []);

/** Every text the component requests searched for, in the order they were sent. */
export const searchesOf = (spies: ReturnType<typeof mockScan>) =>
  spies.fileComponents.mock.calls.flatMap(([{ params }]) => params.get('q') ?? []);

export async function openScan(scan: Scan, search = '') {
  const spies = mockScan(scan);
  const rendered = await renderAtRoute(`${scan.path}${search}`);

  await element('sbom-scan-details-page');

  return { spies, user: userEvent.setup(), ...rendered };
}

/** Chooses a value in a column's filter. */
export async function choose(
  user: ReturnType<typeof userEvent.setup>,
  filter: string,
  value: string
) {
  await user.click(await element('sbom-column-filter', filter));
  const option = await element('ak-filter-dropdown-option', value);

  await user.click(within(option).getByRole('radio'));
}

/** Signs in with the SBOM module on, around each test of the calling file. */
export function setUpScanDetailsSession() {
  beforeEach(() => {
    window.sessionStorage.clear();
    storeSession(buildSession());
    configurationStore.getState().setServerConfiguration(buildServerConfiguration());
    mockOrganizationFeatures({ sbom: true });
  });

  afterEach(() => {
    clearStoredSession();
    vi.restoreAllMocks();
  });
}

/** A component with a reachability finding of every kind. */
export const vulnerable = (overrides: Partial<ApiSbomComponent> = {}) => {
  const advisories = faker.number.int({ min: 1, max: 9 });

  return buildApiSbomComponent({
    vulnerabilities_count: advisories,
    reachability: {
      verdict: 'REACHABLE',
      path_found_count: faker.number.int({ min: 1, max: 9 }),
      potential_count: faker.number.int({ min: 1, max: 9 }),
      unknown_count: faker.number.int({ min: 1, max: 9 }),
      advisory_count: advisories,
    },
    ...overrides,
  });
};
