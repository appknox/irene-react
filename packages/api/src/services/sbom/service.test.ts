import { delay, http, HttpResponse, type JsonBodyType } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { HTTP_STATUS_CODES } from '@irene/constants';

import {
  SBOM_REPORT_STATUS,
  SBOM_SCAN_STATUS,
  SBOM_VULNERABILITY_SEVERITY,
  SbomEndpoints,
  SbomService,
} from '@irene/api/services/sbom';

import {
  buildApiSbomAiComponent,
  buildApiSbomAiSummary,
  buildApiSbomComponent,
  buildApiSbomFile,
  buildApiSbomInventoryComponent,
  buildApiSbomProject,
  buildApiSbomReport,
  buildApiSbomScanSummary,
  buildApiSbomVulnerabilityAudit,
} from '@tests/factories';

import { API_RECORD_TYPE_FIELD } from '@irene/api/normalization';
import { getApiErrorStatus, isAbortedRequest } from '@irene/api/utils/errors';
import { buildAPITestURL, server } from '@tests/server';
import { recordRequestConfigs } from '@tests/utils';

const envelope = <T>(results: T[], count = results.length) => ({
  count,
  next: null,
  previous: null,
  results,
});

/** Serves a GET and records the URL it was called with. */
const serveGet = (path: string, body: JsonBodyType) => {
  const calls: URL[] = [];

  server.use(
    http.get(buildAPITestURL(path), ({ request }) => {
      calls.push(new URL(request.url));

      return HttpResponse.json(body);
    })
  );

  return calls;
};

/** Serves a POST and records the URL it was called with. */
const servePost = (path: string, body: JsonBodyType) => {
  const calls: URL[] = [];

  server.use(
    http.post(buildAPITestURL(path), ({ request }) => {
      calls.push(new URL(request.url));

      return HttpResponse.json(body);
    })
  );

  return calls;
};

describe('SbomEndpoints', () => {
  it('builds every path off the v2 namespace', () => {
    expect(SbomEndpoints.projects()).toBe('api/v2/sb_projects');
    expect(SbomEndpoints.scanSummary(1, 2)).toBe('api/v2/sb_projects/1/sb_files/2/summary');

    expect(SbomEndpoints.reportDownloadUrl('sample', 'pdf')).toBe(
      'api/v2/sb_reports/sample/pdf/download_url'
    );

    expect(SbomEndpoints.featureRequest()).toBe('api/v2/feature_request/sbom');
  });

  it('encodes an id that is not a plain number', () => {
    expect(SbomEndpoints.reportDownloadUrl('a/b', 'pdf')).toBe(
      'api/v2/sb_reports/a%2Fb/pdf/download_url'
    );
  });
});

describe('the status constants', () => {
  it('match the values the server sends', () => {
    expect(SBOM_SCAN_STATUS).toEqual({ PENDING: 1, IN_PROGRESS: 2, COMPLETED: 3, FAILED: 4 });

    expect(SBOM_REPORT_STATUS).toEqual({
      PENDING: 1,
      STARTED: 2,
      IN_PROGRESS: 3,
      COMPLETED: 4,
      FAILED: 5,
    });

    expect(SBOM_VULNERABILITY_SEVERITY.CRITICAL).toBe(7);
  });
});

describe('SbomService projects', () => {
  it('lists SBOM projects with the platform only when it is not -1', async () => {
    const page = envelope([buildApiSbomProject()]);
    const calls = serveGet(SbomEndpoints.projects(), page);

    await SbomService.listProjects({ limit: 10, offset: 0, q: '', platform: -1 });
    await SbomService.listProjects({ limit: 10, offset: 20, q: 'bank', platform: 1 });

    expect(calls[0]?.searchParams.has('platform')).toBe(false);
    expect(calls[0]?.searchParams.get('limit')).toBe('10');
    expect(calls[1]?.searchParams.get('platform')).toBe('1');
    expect(calls[1]?.searchParams.get('q')).toBe('bank');
    expect(calls[1]?.searchParams.get('offset')).toBe('20');
  });

  it('reads a project row, with its embedded latest file already normalised', async () => {
    const latestFile = buildApiSbomFile();
    const project = buildApiSbomProject({ latest_sb_file_detail: latestFile });

    serveGet(SbomEndpoints.projects(), envelope([project], 31));

    const page = await SbomService.listProjects({ limit: 10, offset: 0 });
    const [row] = page.items;

    expect(page.count).toBe(31);

    expect(row).toMatchObject({
      id: String(project.id),
      name: project.name,
      packageName: project.package_name,
      iconUrl: project.icon_url,
      platform: project.platform,
      latestFileName: project.latest_file_name,
      projectId: String(project.project),
      latestSbFileId: String(project.latest_sb_file),
    });

    expect(row?.latestSbFile).toMatchObject({
      id: String(latestFile.id),
      status: latestFile.status,
      isOutdated: latestFile.is_outdated,
    });
  });

  it('reads a project with no embedded file and no history fields', async () => {
    const project = buildApiSbomProject({
      latest_sb_file_detail: undefined,
      latest_sb_file: null,
      platform: undefined,
    });

    serveGet(SbomEndpoints.project(project.id), project);

    const result = await SbomService.getProject(project.id);

    expect(result.latestSbFile).toBeNull();
    expect(result.latestSbFileId).toBeNull();
    expect(result.platform).toBeNull();
    expect(result.status).toBeNull();
  });

  it('lists the scans of a project and reads the summary of one', async () => {
    const project = buildApiSbomProject();
    const file = buildApiSbomFile();
    const summary = buildApiSbomScanSummary();

    const fileCalls = serveGet(SbomEndpoints.projectFiles(project.id), envelope([file]));
    serveGet(SbomEndpoints.scanSummary(project.id, file.id), summary);

    const page = await SbomService.listProjectFiles(project.id, { limit: 10, offset: 10 });

    expect(fileCalls[0]?.searchParams.get('offset')).toBe('10');
    expect(page.items[0]).toMatchObject({ id: String(file.id), createdAt: file.created_at });

    await expect(SbomService.getScanSummary(project.id, file.id)).resolves.toEqual({
      componentCount: summary.component_count,
      applicationCount: summary.application_count,
      libraryCount: summary.library_count,
      frameworkCount: summary.framework_count,
      fileCount: summary.file_count,
      machineLearningModelCount: summary.machine_learning_model_count,
    });
  });

  it('reads one file', async () => {
    const file = buildApiSbomFile({ reachability_status: null, composition_status: null });

    serveGet(SbomEndpoints.file(file.id), file);

    await expect(SbomService.getFile(file.id)).resolves.toMatchObject({
      id: String(file.id),
      fileId: String(file.file),
      projectId: String(file.sb_project),
      completedAt: file.completed_at,
      isStale: file.is_stale,
      reachabilityStatus: null,
      compositionStatus: null,
    });
  });
});

describe('SbomService with fields an older backend leaves out', () => {
  it('reads a project and a file that carry none of the optional fields', async () => {
    const file = buildApiSbomFile();

    const bare = {
      id: 1,
      project: 2,
      name: 'App',
      package_name: 'app.test',
      icon_url: 'https://x.test/i.png',
      last_sca_analysis_on: null,
    };

    serveGet(SbomEndpoints.project(1), bare);

    serveGet(SbomEndpoints.file(file.id), {
      id: file.id,
      file: file.file,
      sb_project: file.sb_project,
      status: file.status,
      created_at: file.created_at,
      is_outdated: false,
    });

    await expect(SbomService.getProject(1)).resolves.toMatchObject({
      lastScaAnalysisOn: null,
      latestFileName: null,
      latestFileIconUrl: null,
      dependencyType: null,
      sbFileId: null,
      vulnerabilitiesCount: null,
      compositionScanCompletedAt: null,
      vulnerabilityScanCompletedAt: null,
    });

    await expect(SbomService.getFile(file.id)).resolves.toMatchObject({
      completedAt: null,
      isStale: false,
      compositionStatus: null,
      reachabilityStatus: null,
      reachabilityError: null,
    });
  });

  it('reads a list envelope that has no results, and an audit that has no versions or reachability', async () => {
    const audit = buildApiSbomVulnerabilityAudit();

    serveGet(SbomEndpoints.fileReports(1), {});

    serveGet(SbomEndpoints.vulnerabilityAudits(1), {
      results: [{ ...audit, versions: undefined, reachability: undefined }],
    });

    await expect(SbomService.listFileReports(1)).resolves.toMatchObject({ items: [], count: 0 });

    const page = await SbomService.listVulnerabilityAudits(1, { limit: 10, offset: 0 });

    expect(page.items[0]?.versions).toEqual([]);
    expect(page.items[0]?.reachability).toBeNull();
  });

  it('reads a project whose history fields are filled', async () => {
    const project = buildApiSbomProject({
      sb_file: 55,
      vulnerabilities_count: 3,
      status: 'VULNERABLE',
      composition_scan_completed_at: '2026-01-01T00:00:00Z',
      vulnerability_scan_completed_at: '2026-01-02T00:00:00Z',
    });

    serveGet(SbomEndpoints.project(project.id), project);

    await expect(SbomService.getProject(project.id)).resolves.toMatchObject({
      sbFileId: '55',
      vulnerabilitiesCount: 3,
      status: 'VULNERABLE',
      compositionScanCompletedAt: '2026-01-01T00:00:00Z',
      vulnerabilityScanCompletedAt: '2026-01-02T00:00:00Z',
    });
  });
});

describe('SbomService components', () => {
  it('sends the list filters only in list view and only type=1 in tree view', async () => {
    const fileId = 7;

    const calls = serveGet(
      SbomEndpoints.fileComponents(fileId),
      envelope([buildApiSbomComponent()])
    );

    await SbomService.listFileComponents(fileId, { type: 1, limit: 25, offset: 0 });

    await SbomService.listFileComponents(fileId, {
      limit: 25,
      offset: 50,
      q: 'okhttp',
      is_dependency: true,
      component_type: 'library',
      is_ai_component: false,
      ai_artifact_class: 'model',
      ai_confidence: 'high',
      ordering: '-vulnerabilities_count',
      reachability: 'REACHABLE',
      has_reachability: true,
    });

    await SbomService.listFileComponents(fileId, { limit: 25, offset: 0 });

    const [tree, list, bare] = calls.map((url) => url.searchParams);

    expect(tree?.get('type')).toBe('1');
    expect(tree?.has('q')).toBe(false);
    expect([...(tree?.keys() ?? [])].sort()).toEqual(['limit', 'offset', 'type']);

    expect(list?.get('q')).toBe('okhttp');
    expect(list?.get('is_dependency')).toBe('true');
    expect(list?.get('component_type')).toBe('library');
    expect(list?.get('is_ai_component')).toBe('false');
    expect(list?.get('ai_artifact_class')).toBe('model');
    expect(list?.get('ai_confidence')).toBe('high');
    expect(list?.get('ordering')).toBe('-vulnerabilities_count');
    expect(list?.get('reachability')).toBe('REACHABLE');
    expect(list?.get('has_reachability')).toBe('true');
    expect(list?.has('type')).toBe(false);

    expect([...(bare?.keys() ?? [])].sort()).toEqual(['limit', 'offset']);
  });

  it('never sends the ids Ember leaks into its query string', async () => {
    const calls = serveGet(SbomEndpoints.fileComponents(7), envelope([]));

    await SbomService.listFileComponents(7, { type: 1, limit: 25, offset: 0, q: '' });

    expect(calls[0]?.searchParams.has('sbomFileId')).toBe(false);
    expect(calls[0]?.searchParams.has('componentId')).toBe(false);
    expect(calls[0]?.searchParams.has('q')).toBe(false);
  });

  it('reads a plain component, an AI component and the fields a ML model carries', async () => {
    const plain = buildApiSbomComponent();
    const ai = buildApiSbomAiComponent();

    serveGet(SbomEndpoints.component(plain.id), plain);
    serveGet(SbomEndpoints.component(ai.id), ai);

    await expect(SbomService.getComponent(plain.id)).resolves.toMatchObject({
      id: String(plain.id),
      fileId: String(plain.sb_file),
      name: plain.name,
      bomRef: plain.bom_ref,
      dependencyCount: plain.dependency_count,
      vulnerabilitiesCount: plain.vulnerabilities_count,
      isDependency: plain.is_dependency,
      isAiComponent: false,
    });

    await expect(SbomService.getComponent(ai.id)).resolves.toMatchObject({
      isAiComponent: true,
      aiArtifactClass: ai.ai_artifact_class,
      aiModelName: ai.ai_model_name,
      aiFrameworkName: ai.ai_framework_name,
      aiPurpose: ai.ai_purpose,
      aiAssociatedModelPath: ai.ai_associated_model_path,
      isStaleVulnData: ai.is_stale_vuln_data,
      isStaleVersionData: ai.is_stale_version_data,
    });
  });

  it('lists dependencies and parents with only the page', async () => {
    const child = buildApiSbomComponent();
    const dependencies = serveGet(SbomEndpoints.componentDependencies(5), envelope([child], 40));
    const parents = serveGet(SbomEndpoints.componentParents(5), [child]);

    const page = await SbomService.listComponentDependencies(5, { limit: 15, offset: 15 });
    const parentPage = await SbomService.listComponentParents(5, { limit: 100, offset: 0 });

    expect([...(dependencies[0]?.searchParams.keys() ?? [])].sort()).toEqual(['limit', 'offset']);
    expect(page.count).toBe(40);
    expect(page.items[0]?.id).toBe(String(child.id));
    expect([...(parents[0]?.searchParams.keys() ?? [])].sort()).toEqual(['limit', 'offset']);
    expect(parentPage.items).toHaveLength(1);
  });

  it('reads the parents of a component when the server pages them', async () => {
    serveGet(SbomEndpoints.componentParents(5), envelope([buildApiSbomComponent()], 9));

    const page = await SbomService.listComponentParents(5, { limit: 100, offset: 0 });

    expect(page.count).toBe(9);
  });

  it('reads the AI summary', async () => {
    const summary = buildApiSbomAiSummary();

    serveGet(SbomEndpoints.aiSummary(3), summary);

    await expect(SbomService.getAiSummary(3)).resolves.toEqual({
      total: summary.total,
      byType: summary.by_type,
      aibomSupported: summary.aibom_supported,
    });
  });

  it("turns a vulnerability audit's version ranges into objects and drops duplicates", async () => {
    const range = JSON.stringify({ version: '1.0.0', less_than: '2.0.0' });

    const audit = buildApiSbomVulnerabilityAudit({
      versions: [
        { version: null, version_range: range },
        { version: null, version_range: range },
        { version: '3', version_range: 'not json' },
      ],
    });

    serveGet(SbomEndpoints.vulnerabilityAudits(9), envelope([audit], 12));

    const page = await SbomService.listVulnerabilityAudits(9, { limit: 10, offset: 0 });
    const [row] = page.items;

    expect(page.count).toBe(12);

    expect(row?.versions).toEqual([
      { version: null, versionRange: { version: '1.0.0', less_than: '2.0.0' } },
      { version: '3', versionRange: null },
    ]);

    expect(row?.vulnerability).toMatchObject({
      vulnerabilityId: audit.sb_vulnerability.vulnerability_id,
      sourceName: audit.sb_vulnerability.source_name,
      severity: audit.sb_vulnerability.severity,
      score: audit.sb_vulnerability.score,
    });

    expect(row?.reachability).toBe(audit.reachability);
  });

  it('keeps a version whose range is JSON that is not an object as unparsable', async () => {
    const audit = buildApiSbomVulnerabilityAudit({
      versions: [{ version: null, version_range: 'null' }],
    });

    serveGet(SbomEndpoints.vulnerabilityAudits(9), envelope([audit]));

    const page = await SbomService.listVulnerabilityAudits(9, { limit: 10, offset: 0 });

    expect(page.items[0]?.versions).toEqual([{ version: null, versionRange: null }]);
  });
});

describe('SbomService records the server leaves a part out of', () => {
  it('keeps an audit without a vulnerability as an unnamed one of unknown severity', async () => {
    const named = buildApiSbomVulnerabilityAudit();
    const unnamed = { ...buildApiSbomVulnerabilityAudit(), sb_vulnerability: null };

    serveGet(SbomEndpoints.vulnerabilityAudits(9), {
      count: 2,
      next: null,
      previous: null,
      results: [JSON.parse(JSON.stringify(unnamed)), JSON.parse(JSON.stringify(named))],
    });

    const { items } = await SbomService.listVulnerabilityAudits(9, { limit: 10, offset: 0 });

    expect(items[0]).toMatchObject({
      id: String(unnamed.id),
      vulnerability: {
        vulnerabilityId: '',
        sourceUrl: '',
        ratings: [],
        score: '',
        severity: SBOM_VULNERABILITY_SEVERITY.UNKNOWN,
      },
    });

    expect(items[1]?.vulnerability.vulnerabilityId).toBe(named.sb_vulnerability.vulnerability_id);
  });

  it('reads a component without a type as one of an empty type', async () => {
    const component = { ...buildApiSbomComponent(), type: null };

    serveGet(SbomEndpoints.component(component.id), JSON.parse(JSON.stringify(component)));

    await expect(SbomService.getComponent(component.id)).resolves.toMatchObject({
      id: String(component.id),
      type: '',
    });
  });
});

describe('SbomService reports', () => {
  it('lists the reports of a file, whether the server pages them or not', async () => {
    const report = buildApiSbomReport();

    serveGet(SbomEndpoints.fileReports(4), [report]);

    const page = await SbomService.listFileReports(4);

    expect(page.items[0]).toMatchObject({
      id: String(report.id),
      fileId: String(report.sb_file),
      language: report.language,
      pdfProgress: report.pdf_progress,
      pdfStatus: report.pdf_status,
      reportPassword: report.report_password,
      reportType: report.report_type,
      generatedOn: report.generated_on,
    });
  });

  it('reads a report of no scan that has not been generated', async () => {
    serveGet(SbomEndpoints.fileReports(4), [
      buildApiSbomReport({ sb_file: null, generated_on: null }),
    ]);

    const page = await SbomService.listFileReports(4);

    expect(page.items[0]).toMatchObject({ fileId: null, generatedOn: null });
  });

  it('asks for the download URL of a report by type', async () => {
    const calls = serveGet('api/v2/sb_reports/12/pdf/download_url', {
      url: 'https://x.test/r.pdf',
    });

    await expect(SbomService.getReportDownloadUrl(12, 'pdf')).resolves.toEqual({
      url: 'https://x.test/r.pdf',
    });

    expect(calls).toHaveLength(1);
  });

  it('asks the server to generate a report of the given type', async () => {
    const calls = servePost('api/v2/sb_reports/12/cyclonedx_json_file/generate', { success: true });

    await expect(SbomService.generateReport(12, 'cyclonedx_json_file')).resolves.toEqual({
      success: true,
    });

    expect(calls).toHaveLength(1);
  });
});

describe('SbomService inventory', () => {
  it('sends the component type only when one is chosen', async () => {
    const row = buildApiSbomInventoryComponent();
    const calls = serveGet(SbomEndpoints.inventory(), envelope([row], 60));

    await SbomService.listInventory({ limit: 50, offset: 0, q: 'okh' });

    const page = await SbomService.listInventory({
      limit: 50,
      offset: 0,
      q: 'okh',
      component_type: 'library',
    });

    expect(calls[0]?.searchParams.has('component_type')).toBe(false);
    expect(calls[1]?.searchParams.get('component_type')).toBe('library');
    expect(calls[1]?.searchParams.get('q')).toBe('okh');
    expect(page.count).toBe(60);

    expect(page.items[0]).toMatchObject({
      id: String(row.id),
      name: row.name,
      componentName: row.component_name,
      componentType: row.component_type,
      purlType: row.purl_type,
      bomRef: row.bom_ref,
      latestVersion: row.latest_version,
      status: row.status,
    });
  });

  it('lists the apps holding a component, with history only when asked', async () => {
    const project = buildApiSbomProject();
    const calls = serveGet(SbomEndpoints.inventoryProjects(8), envelope([project]));

    await SbomService.listInventoryProjects(8, { limit: 10, offset: 0 });
    await SbomService.listInventoryProjects(8, { limit: 10, offset: 0, history: true });

    expect(calls[0]?.searchParams.has('history')).toBe(false);
    expect(calls[1]?.searchParams.get('history')).toBe('true');
  });

  it('starts an export with a POST and tags the response for the cache', async () => {
    const calls = servePost(SbomEndpoints.inventoryExport(8), {
      id: 31,
      status: 1,
      download_url: null,
    });

    const result = await SbomService.exportInventoryComponent(8);

    expect(calls).toHaveLength(1);

    expect(result).toEqual({
      id: 31,
      status: 1,
      download_url: null,
      [API_RECORD_TYPE_FIELD]: 'sbom-component-export',
    });
  });
});

describe('SbomService.requestFeature', () => {
  it('posts to the SBOM feature request endpoint with no body', async () => {
    let body = 'unset';

    server.use(
      http.post(buildAPITestURL(SbomEndpoints.featureRequest()), async ({ request }) => {
        body = await request.text();

        return HttpResponse.json({});
      })
    );

    await SbomService.requestFeature();

    expect(body).toBe('');
  });
});

describe('SbomService writes carry a signal', () => {
  it('gives every POST a timeout signal, which the caller signal aborts when there is one', async () => {
    servePost(SbomEndpoints.reportGenerate(1, 'pdf'), { success: true });
    servePost(SbomEndpoints.inventoryExport(1), { id: 1, status: 1, download_url: null });
    servePost(SbomEndpoints.featureRequest(), {});

    const controller = new AbortController();
    const recorder = recordRequestConfigs();

    await SbomService.generateReport(1, 'pdf', controller.signal);
    await SbomService.exportInventoryComponent(1, controller.signal);
    await SbomService.requestFeature(controller.signal);
    const withSignal = recorder.configs.map((config) => config.signal);

    await SbomService.generateReport(1, 'pdf');
    await SbomService.exportInventoryComponent(1);
    await SbomService.requestFeature();
    const withDefault = recorder.configs.slice(3).map((config) => config.signal);
    recorder.stop();

    controller.abort();

    expect(withSignal.map((signal) => signal?.aborted)).toEqual([true, true, true]);
    expect(withDefault.map((signal) => signal?.aborted)).toEqual([false, false, false]);
  });
});

describe('SbomService errors and cancellation', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reports a refused request through getApiErrorStatus', async () => {
    server.use(
      http.get(buildAPITestURL(SbomEndpoints.component(404)), () =>
        HttpResponse.json({}, { status: HTTP_STATUS_CODES.NOT_FOUND })
      )
    );

    const error = await SbomService.getComponent(404).catch((reason: unknown) => reason);

    expect(getApiErrorStatus(error)).toBe(HTTP_STATUS_CODES.NOT_FOUND);
  });

  it.each(['the caller cancels it', 'the timeout runs out'])(
    'gives up on a request the server never answers when %s',
    async (reason) => {
      const caller = new AbortController();
      const timeout = new AbortController();
      const asked = vi.fn();

      vi.spyOn(AbortSignal, 'timeout').mockReturnValue(timeout.signal);

      server.use(
        http.get(buildAPITestURL(SbomEndpoints.component('*')), async () => {
          asked();
          await delay('infinite');
        })
      );

      const component = SbomService.getComponent(buildApiSbomComponent().id, caller.signal).catch(
        (error: unknown) => error
      );

      await vi.waitFor(() => expect(asked).toHaveBeenCalled());
      (reason === 'the caller cancels it' ? caller : timeout).abort();

      expect(isAbortedRequest(await component)).toBe(true);
    }
  );

  it('falls back to a timeout signal when the caller passes none', async () => {
    const component = buildApiSbomComponent();

    serveGet(SbomEndpoints.component(component.id), component);

    const recorder = recordRequestConfigs();

    await SbomService.getComponent(component.id);
    recorder.stop();

    expect(recorder.latest()?.signal).toBeInstanceOf(AbortSignal);
  });
});
