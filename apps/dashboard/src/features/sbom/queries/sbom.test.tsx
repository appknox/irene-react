import { faker } from '@faker-js/faker';
import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';

import { queryClient } from '@irene/api/query-client';
import { SbomEndpoints, SbomService } from '@irene/api/services/sbom';
import { HTTP_STATUS_CODES } from '@irene/constants';

import {
  buildApiSbomAiSummary,
  buildApiSbomComponent,
  buildApiSbomComponentExport,
  buildApiSbomFile,
  buildApiSbomInventoryComponent,
  buildApiSbomProject,
  buildApiSbomReport,
  buildApiSbomScanSummary,
  buildApiSbomVulnerabilityAudit,
} from '@tests/factories';

import { mockSbomModule } from '@tests/sbom';
import { buildAPITestURL, server } from '@tests/server';

import {
  sbomAiSummaryQuery,
  sbomAllVulnerabilitiesQuery,
  sbomComponentQuery,
  sbomDependenciesQuery,
  sbomFileComponentsQuery,
  sbomFileQuery,
  sbomFileReportsQuery,
  sbomInventoryProjectsQuery,
  sbomInventoryQuery,
  sbomKeys,
  sbomParentsQuery,
  sbomProjectFilesQuery,
  sbomProjectQuery,
  sbomProjectsQuery,
  sbomSampleReportQuery,
  sbomScanSummaryQuery,
  sbomVulnerabilitiesQuery,
  useDownloadSbomReport,
  useExportInventoryComponent,
  useGenerateSbomReport,
  useRequestSbomFeature,
} from './sbom';

const wrapper = ({ children }: Readonly<{ children: ReactNode }>) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

describe('sbomKeys', () => {
  it('builds every key on sbomKeys.all()', () => {
    const page = { limit: 10, offset: 0 };

    const keys = [
      sbomKeys.projects({ ...page, q: '', platform: -1 }),
      sbomKeys.project(1),
      sbomKeys.projectFiles(1, page),
      sbomKeys.file(1),
      sbomKeys.scanSummary(1, 2),
      sbomKeys.fileComponents(1, page),
      sbomKeys.aiSummary(1),
      sbomKeys.component(1),
      sbomKeys.dependencies(1, page),
      sbomKeys.parents(1),
      sbomKeys.vulnerabilities(1, page),
      sbomKeys.allVulnerabilities(1),
      sbomKeys.fileReports(1),
      sbomKeys.sampleReport(),
      sbomKeys.inventory({ ...page, q: 'abc' }),
      sbomKeys.inventoryProjects(1, page),
    ];

    for (const key of keys) {
      expect(key.slice(0, sbomKeys.all().length)).toEqual(sbomKeys.all());
    }

    expect(new Set(keys.map((key) => JSON.stringify(key))).size).toBe(keys.length);
  });

  it('writes a numeric id and its text as the same key', () => {
    expect(sbomKeys.file(7)).toEqual(sbomKeys.file('7'));
  });
});

describe('queries', () => {
  it('reads the apps, one app, and its scans, normalised', async () => {
    const project = buildApiSbomProject();
    const file = buildApiSbomFile();
    const spies = mockSbomModule({ projects: [project], project, projectFiles: [file] });

    const projects = await queryClient.fetchQuery(
      sbomProjectsQuery({ limit: 10, offset: 0, q: 'abc', platform: 1 })
    );

    expect(projects.items[0]?.id).toBe(String(project.id));
    expect(spies.projects.mock.calls[0]?.[0].params.get('q')).toBe('abc');
    expect(spies.projects.mock.calls[0]?.[0].params.get('platform')).toBe('1');

    expect((await queryClient.fetchQuery(sbomProjectQuery(project.id))).packageName).toBe(
      project.package_name
    );

    const files = await queryClient.fetchQuery(
      sbomProjectFilesQuery(project.id, { limit: 10, offset: 0 })
    );

    expect(files.items[0]?.id).toBe(String(file.id));
  });

  it('reads one scan, its summary and its components', async () => {
    const file = buildApiSbomFile();
    const summary = buildApiSbomScanSummary();
    const component = buildApiSbomComponent({ sb_file: file.id });
    const spies = mockSbomModule({ file, scanSummary: summary, components: [component] });

    expect((await queryClient.fetchQuery(sbomFileQuery(file.id))).id).toBe(String(file.id));

    expect((await queryClient.fetchQuery(sbomScanSummaryQuery(1, file.id))).componentCount).toBe(
      summary.component_count
    );

    const components = await queryClient.fetchQuery(
      sbomFileComponentsQuery(file.id, { limit: 25, offset: 0, type: 1 })
    );

    expect(components.items[0]?.name).toBe(component.name);
    expect(spies.fileComponents.mock.calls[0]?.[0].params.get('type')).toBe('1');
  });

  it('reads a component, what it depends on, what depends on it and its vulnerabilities', async () => {
    const component = buildApiSbomComponent();
    const audit = buildApiSbomVulnerabilityAudit();

    mockSbomModule({
      component,
      dependencies: [component],
      parents: [component],
      vulnerabilities: [audit],
    });

    expect((await queryClient.fetchQuery(sbomComponentQuery(component.id))).name).toBe(
      component.name
    );

    expect(
      (await queryClient.fetchQuery(sbomDependenciesQuery(component.id, { limit: 10, offset: 0 })))
        .count
    ).toBe(1);

    expect(await queryClient.fetchQuery(sbomParentsQuery(component.id))).toHaveLength(1);

    const audits = await queryClient.fetchQuery(
      sbomVulnerabilitiesQuery(component.id, { limit: 10, offset: 0 })
    );

    expect(audits.items[0]?.vulnerability.vulnerabilityId).toBe(
      audit.sb_vulnerability.vulnerability_id
    );
  });

  it('reads the reports of a scan and the sample report', async () => {
    const report = buildApiSbomReport();
    const sample = buildApiSbomReport();

    mockSbomModule({ reports: [report], sampleReport: sample });

    expect((await queryClient.fetchQuery(sbomFileReportsQuery(1))).items[0]?.id).toBe(
      String(report.id)
    );

    expect((await queryClient.fetchQuery(sbomSampleReportQuery())).id).toBe(String(sample.id));
  });

  it('reads the components of the inventory and the apps holding one', async () => {
    const row = buildApiSbomInventoryComponent();
    const project = buildApiSbomProject();
    const spies = mockSbomModule({ inventory: [row], inventoryProjects: [project] });

    const inventory = await queryClient.fetchQuery(
      sbomInventoryQuery({ limit: 50, offset: 0, q: 'abc', component_type: 'library' })
    );

    expect(inventory.items[0]?.componentName).toBe(row.component_name);
    expect(spies.inventory.mock.calls[0]?.[0].params.get('component_type')).toBe('library');

    const apps = await queryClient.fetchQuery(
      sbomInventoryProjectsQuery(row.id, { limit: 10, offset: 0, history: true })
    );

    expect(apps.items[0]?.id).toBe(String(project.id));
    expect(spies.inventoryProjects.mock.calls[0]?.[0].params.get('history')).toBe('true');
  });

  it('does not ask for inventory below three characters', () => {
    const query = (q: string) => sbomInventoryQuery({ limit: 50, offset: 0, q }).enabled;

    expect(query('')).toBe(false);
    expect(query('ab')).toBe(false);
    expect(query('  ab  ')).toBe(false);
    expect(query('abc')).toBe(true);
  });

  it('abandons both requests for every vulnerability with the query', async () => {
    const list = vi.spyOn(SbomService, 'listVulnerabilityAudits');
    const query = sbomAllVulnerabilitiesQuery(1);

    /* The rest never arrives, so the query is still reading when it is cancelled. */
    server.use(
      http.get(buildAPITestURL(SbomEndpoints.vulnerabilityAudits(1)), ({ request }) =>
        new URL(request.url).searchParams.get('offset') === '0'
          ? HttpResponse.json({
              count: 2,
              next: null,
              previous: null,
              results: [buildApiSbomVulnerabilityAudit()],
            })
          : delay('infinite')
      )
    );

    const reading = queryClient.fetchQuery(query);

    await waitFor(() => expect(list).toHaveBeenCalledTimes(2));

    const signals = list.mock.calls.map(([, , signal]) => signal);

    expect(signals.map((signal) => signal?.aborted)).toEqual([false, false]);
    void queryClient.cancelQueries({ queryKey: query.queryKey });

    await expect(reading).rejects.toThrow();
    expect(signals.map((signal) => signal?.aborted)).toEqual([true, true]);
    list.mockRestore();
  });

  it.each([
    ['to the last', 25, 25, ['0', '10', '20']],
    ['until a page is empty, whatever the count says', 10, 25, ['0', '10']],
  ])('reads the parents %s', async (_, held, count, offsets) => {
    const parents = Array.from({ length: held }, () => buildApiSbomComponent());
    const asked: (string | null)[] = [];

    /* A server that gives ten at a time, however many are asked for. */
    server.use(
      http.get(buildAPITestURL(SbomEndpoints.componentParents(1)), ({ request }) => {
        const offset = new URL(request.url).searchParams.get('offset');
        const from = Number(offset);

        asked.push(offset);

        return HttpResponse.json({
          count,
          next: null,
          previous: null,
          results: parents.slice(from, from + 10),
        });
      })
    );

    const read = await queryClient.fetchQuery(sbomParentsQuery(1));

    expect(read.map(({ id }) => id)).toEqual(parents.map(({ id }) => String(id)));
    expect(asked).toEqual(offsets);
  });

  it('answers the AI summary when the request succeeds', async () => {
    const summary = buildApiSbomAiSummary();

    mockSbomModule({ aiSummary: summary });

    expect(await queryClient.fetchQuery(sbomAiSummaryQuery(1))).toEqual(
      expect.objectContaining({ total: summary.total, aibomSupported: summary.aibom_supported })
    );
  });

  it('answers null for the AI summary when the request fails', async () => {
    mockSbomModule({ aiSummary: null });

    await expect(queryClient.fetchQuery(sbomAiSummaryQuery(1))).resolves.toBeNull();
  });

  it('leaves an abandoned AI summary request abandoned rather than answering null', async () => {
    mockSbomModule();

    const request = queryClient.fetchQuery(sbomAiSummaryQuery(1));

    await queryClient.cancelQueries({ queryKey: sbomKeys.aiSummary(1) });

    await expect(request).rejects.toThrow();
  });
});

describe('mutations', () => {
  it("generates a report and reads the scan's reports again, and no other query", async () => {
    const spies = mockSbomModule();

    queryClient.setQueryData(sbomKeys.fileReports(5), { items: [] });
    queryClient.setQueryData(sbomKeys.file(5), { id: '5' });

    const { result } = renderHook(() => useGenerateSbomReport(5), { wrapper });

    result.current.mutate({ reportId: 9, type: 'pdf' });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(spies.reportGenerate).toHaveBeenCalledOnce();
    expect(queryClient.getQueryState(sbomKeys.fileReports(5))?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(sbomKeys.file(5))?.isInvalidated).toBe(false);
  });

  it('asks where a report can be downloaded', async () => {
    const url = faker.internet.url();

    mockSbomModule({ reportDownloadUrl: { url } });

    const { result } = renderHook(() => useDownloadSbomReport(), { wrapper });

    result.current.mutate({ reportId: 9, type: 'pdf' });

    await waitFor(() => expect(result.current.data).toEqual({ url }));
  });

  it("exports an inventory component and answers the export in the server's shape", async () => {
    const componentExport = buildApiSbomComponentExport();

    mockSbomModule({ componentExport });

    const { result } = renderHook(() => useExportInventoryComponent(), { wrapper });

    result.current.mutate(3);

    await waitFor(() => expect(result.current.data).toMatchObject(componentExport));
  });

  it('requests the feature', async () => {
    const spies = mockSbomModule();
    const { result } = renderHook(() => useRequestSbomFeature(), { wrapper });

    result.current.mutate();

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(spies.featureRequest).toHaveBeenCalledOnce();
  });

  it('reports a failed request', async () => {
    mockSbomModule();

    server.use(
      http.post(
        buildAPITestURL(SbomEndpoints.featureRequest()),
        () => new HttpResponse(null, { status: HTTP_STATUS_CODES.FORBIDDEN })
      )
    );

    const { result } = renderHook(() => useRequestSbomFeature(), { wrapper });

    result.current.mutate();

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
