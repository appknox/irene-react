import { faker } from '@faker-js/faker';
import { http, HttpResponse, type JsonBodyType } from 'msw';
import { vi, type Mock } from 'vitest';

import {
  SbomEndpoints,
  type ApiSbomAiSummary,
  type ApiSbomComponent,
  type ApiSbomComponentExport,
  type ApiSbomFile,
  type ApiSbomInventoryComponent,
  type ApiSbomProject,
  type ApiSbomReport,
  type ApiSbomScanSummary,
  type ApiSbomVulnerabilityAudit,
  type SbomReportDownloadUrl,
} from '@irene/api/services/sbom';

import { HTTP_STATUS_CODES } from '@irene/constants';

import {
  buildApiSbomAiSummary,
  buildApiSbomComponent,
  buildApiSbomComponentExport,
  buildApiSbomFile,
  buildApiSbomProject,
  buildApiSbomReport,
  buildApiSbomScanSummary,
} from '@tests/factories';

import { buildAPITestURL, server } from '@tests/server';

/** What the SBOM endpoints are answered with; a part left out answers empty or with a built record. */
export interface SbomFixture {
  projects: ApiSbomProject[];
  project: ApiSbomProject;
  projectFiles: ApiSbomFile[];
  file: ApiSbomFile;
  scanSummary: ApiSbomScanSummary;
  components: ApiSbomComponent[];
  /** `null` answers the AI summary with a server error. */
  aiSummary: ApiSbomAiSummary | null;
  component: ApiSbomComponent;
  dependencies: ApiSbomComponent[];
  parents: ApiSbomComponent[];
  vulnerabilities: ApiSbomVulnerabilityAudit[];
  reports: ApiSbomReport[];
  /** Any report other than the sample. */
  report: ApiSbomReport;
  sampleReport: ApiSbomReport;
  reportDownloadUrl: SbomReportDownloadUrl;
  inventory: ApiSbomInventoryComponent[];
  inventoryProjects: ApiSbomProject[];
  componentExport: ApiSbomComponentExport;
}

/** One request the module made: where it went and what it carried. */
export interface SbomRequest {
  url: URL;
  params: URLSearchParams;
}

export type SbomRequestSpy = Mock<(request: SbomRequest) => void>;

/** A spy per endpoint, called once for every request that endpoint answers. */
export type SbomSpies = Record<keyof typeof SbomEndpoints, SbomRequestSpy>;

/** Wraps a list in the envelope the server answers a page with, cut to the page asked for. */
function page<T>(results: T[], params: URLSearchParams) {
  const offset = Number(params.get('offset') ?? 0);
  const limit = Number(params.get('limit') ?? results.length);

  return {
    count: results.length,
    next: null,
    previous: null,
    results: results.slice(offset, offset + limit),
  };
}

/**
 * Answers every SBOM endpoint for the current test.
 *
 * Lists come back in the page envelope, sliced by `limit` and `offset`. A
 * record is answered whatever id it is asked for, since a test names the one
 * record it is about.
 *
 * @param fixture - What to answer with, in parts.
 * @returns A spy per endpoint, to read what was asked of it.
 */
export function mockSbomModule(fixture: Partial<SbomFixture> = {}) {
  const spies = Object.fromEntries(
    Object.keys(SbomEndpoints).map((name) => [name, vi.fn<(request: SbomRequest) => void>()])
  ) as SbomSpies;

  const answer = (name: keyof SbomSpies, request: Request) => {
    const url = new URL(request.url);

    spies[name]({ url, params: url.searchParams });

    return url.searchParams;
  };

  const list =
    <T>(name: keyof SbomSpies, rows: T[] | undefined) =>
    ({ request }: { request: Request }) =>
      HttpResponse.json(page(rows ?? [], answer(name, request)));

  const record =
    (name: keyof SbomSpies, body: JsonBodyType) =>
    ({ request }: { request: Request }) => {
      answer(name, request);

      return HttpResponse.json(body);
    };

  const at = buildAPITestURL;

  /* The longer paths come first: a wildcard id would otherwise answer the paths beneath it. */
  server.use(
    http.get(at(SbomEndpoints.projectFiles('*')), list('projectFiles', fixture.projectFiles)),
    http.get(
      at(SbomEndpoints.scanSummary('*', '*')),
      record('scanSummary', fixture.scanSummary ?? buildApiSbomScanSummary())
    ),
    http.get(at(SbomEndpoints.aiSummary('*')), ({ request }) => {
      answer('aiSummary', request);

      return fixture.aiSummary === null
        ? new HttpResponse(null, { status: HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR })
        : HttpResponse.json(fixture.aiSummary ?? buildApiSbomAiSummary());
    }),
    http.get(at(SbomEndpoints.fileComponents('*')), list('fileComponents', fixture.components)),
    http.get(at(SbomEndpoints.fileReports('*')), list('fileReports', fixture.reports)),
    http.get(
      at(SbomEndpoints.componentDependencies('*')),
      list('componentDependencies', fixture.dependencies)
    ),
    http.get(at(SbomEndpoints.componentParents('*')), list('componentParents', fixture.parents)),
    http.get(
      at(SbomEndpoints.vulnerabilityAudits('*')),
      list('vulnerabilityAudits', fixture.vulnerabilities)
    ),
    http.post(
      at(SbomEndpoints.reportGenerate('*', 'pdf')),
      record('reportGenerate', { success: true })
    ),
    http.post(
      at(SbomEndpoints.reportGenerate('*', 'cyclonedx_json_file')),
      record('reportGenerate', { success: true })
    ),
    http.get(
      at(SbomEndpoints.reportDownloadUrl('*', 'pdf')),
      record('reportDownloadUrl', fixture.reportDownloadUrl ?? { url: faker.internet.url() })
    ),
    http.get(
      at(SbomEndpoints.reportDownloadUrl('*', 'cyclonedx_json_file')),
      record('reportDownloadUrl', fixture.reportDownloadUrl ?? { url: faker.internet.url() })
    ),
    http.get(
      at(SbomEndpoints.inventoryProjects('*')),
      list('inventoryProjects', fixture.inventoryProjects)
    ),
    http.post(
      at(SbomEndpoints.inventoryExport('*')),
      record('inventoryExport', fixture.componentExport ?? buildApiSbomComponentExport())
    ),
    http.get(at(SbomEndpoints.inventory()), list('inventory', fixture.inventory)),
    http.post(at(SbomEndpoints.featureRequest()), record('featureRequest', {})),
    http.get(
      at(SbomEndpoints.report('sample')),
      record('report', fixture.sampleReport ?? buildApiSbomReport())
    ),
    http.get(
      at(SbomEndpoints.report('*')),
      record('report', fixture.report ?? buildApiSbomReport())
    ),
    http.get(
      at(SbomEndpoints.component('*')),
      record('component', fixture.component ?? buildApiSbomComponent())
    ),
    http.get(at(SbomEndpoints.file('*')), record('file', fixture.file ?? buildApiSbomFile())),
    http.get(at(SbomEndpoints.projects()), list('projects', fixture.projects)),
    http.get(
      at(SbomEndpoints.project('*')),
      record('project', fixture.project ?? buildApiSbomProject())
    )
  );

  return spies;
}
