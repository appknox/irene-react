import { tagRecordForCaching } from '@irene/api/normalization';
import { apiRequest, REQUEST_ABORT_TIMEOUT_MS } from '@irene/api/request';
import type { ApiPageEnvelope } from '@irene/api/utils/pagination';

import {
  transformSbomAiSummary,
  transformSbomComponent,
  transformSbomFile,
  transformSbomInventoryComponent,
  transformSbomList,
  transformSbomProject,
  transformSbomReport,
  transformSbomScanSummary,
  transformSbomVulnerabilityAudit,
} from './transforms';

import { SbomEndpoints } from './endpoints';

import type {
  ApiSbomAiSummary,
  ApiSbomComponent,
  ApiSbomComponentExport,
  ApiSbomFile,
  ApiSbomInventoryComponent,
  ApiSbomProject,
  ApiSbomReport,
  ApiSbomScanSummary,
  ApiSbomVulnerabilityAudit,
  SbomComponentListQuery,
  SbomInventoryListParams,
  SbomInventoryProjectsParams,
  SbomPageParams,
  SbomProjectListParams,
  SbomReportDownloadUrl,
  SbomReportType,
} from './types';

type Id = number | string;

/** The caller's signal, or the default timeout when a screen is blocked on the call. */
const signalOf = (signal?: AbortSignal) => signal ?? AbortSignal.timeout(REQUEST_ABORT_TIMEOUT_MS);

/**
 * Drops a filter that is unset, null or empty, so the server hears only what
 * the user chose. `false` and `0` are values and are kept.
 */
const withoutBlanks = (params: object) =>
  Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  );

/** Talks to the SBOM (software composition analysis) endpoints. */
export default class SbomService {
  /**
   * Fetches a page of apps with an SBOM.
   *
   * @param params - The page, the search text, and the platform (-1 for all).
   * @param signal - Cancels the request, in place of the default timeout.
   * @returns The apps, each with its latest scan already embedded.
   */
  public static readonly listProjects = async (
    { platform, ...params }: SbomProjectListParams,
    signal?: AbortSignal
  ) =>
    transformSbomList(
      await apiRequest.get<ApiPageEnvelope<ApiSbomProject>>(SbomEndpoints.projects(), {
        params: { ...params, ...(platform !== undefined && platform !== -1 ? { platform } : {}) },
        signal: signalOf(signal),
      }),
      transformSbomProject
    );

  /** Fetches one app with an SBOM. */
  public static readonly getProject = async (projectId: Id, signal?: AbortSignal) =>
    transformSbomProject(
      await apiRequest.get<ApiSbomProject>(SbomEndpoints.project(projectId), {
        signal: signalOf(signal),
      })
    );

  /** Fetches a page of the scans of one app. */
  public static readonly listProjectFiles = async (
    projectId: Id,
    params: SbomPageParams,
    signal?: AbortSignal
  ) =>
    transformSbomList(
      await apiRequest.get<ApiPageEnvelope<ApiSbomFile>>(SbomEndpoints.projectFiles(projectId), {
        params,
        signal: signalOf(signal),
      }),
      transformSbomFile
    );

  /** Fetches one scan. */
  public static readonly getFile = async (fileId: Id, signal?: AbortSignal) =>
    transformSbomFile(
      await apiRequest.get<ApiSbomFile>(SbomEndpoints.file(fileId), { signal: signalOf(signal) })
    );

  /** Fetches the component counts of one scan. */
  public static readonly getScanSummary = async (projectId: Id, fileId: Id, signal?: AbortSignal) =>
    transformSbomScanSummary(
      await apiRequest.get<ApiSbomScanSummary>(SbomEndpoints.scanSummary(projectId, fileId), {
        signal: signalOf(signal),
      })
    );

  /**
   * Fetches a page of the components of one scan.
   *
   * @param fileId - The scan.
   * @param query - The page and whichever filters are set; blanks are not sent.
   */
  public static readonly listFileComponents = async (
    fileId: Id,
    query: SbomComponentListQuery,
    signal?: AbortSignal
  ) =>
    transformSbomList(
      await apiRequest.get<ApiPageEnvelope<ApiSbomComponent>>(
        SbomEndpoints.fileComponents(fileId),
        {
          params: withoutBlanks(query),
          signal: signalOf(signal),
        }
      ),
      transformSbomComponent
    );

  /** Fetches a page of the components one component depends on. */
  public static readonly listComponentDependencies = async (
    componentId: Id,
    params: SbomPageParams,
    signal?: AbortSignal
  ) =>
    transformSbomList(
      await apiRequest.get<ApiPageEnvelope<ApiSbomComponent>>(
        SbomEndpoints.componentDependencies(componentId),
        { params, signal: signalOf(signal) }
      ),
      transformSbomComponent
    );

  /**
   * Fetches a page of the components that depend on one component. A server
   * that answers with a bare list is read as one page.
   */
  public static readonly listComponentParents = async (
    componentId: Id,
    params: SbomPageParams,
    signal?: AbortSignal
  ) =>
    transformSbomList(
      await apiRequest.get<ApiPageEnvelope<ApiSbomComponent> | ApiSbomComponent[]>(
        SbomEndpoints.componentParents(componentId),
        { params, signal: signalOf(signal) }
      ),
      transformSbomComponent
    );

  /** Fetches the AI-BOM counts of one scan, and whether the scan looked for AI components. */
  public static readonly getAiSummary = async (fileId: Id, signal?: AbortSignal) =>
    transformSbomAiSummary(
      await apiRequest.get<ApiSbomAiSummary>(SbomEndpoints.aiSummary(fileId), {
        signal: signalOf(signal),
      })
    );

  /** Fetches one component. */
  public static readonly getComponent = async (componentId: Id, signal?: AbortSignal) =>
    transformSbomComponent(
      await apiRequest.get<ApiSbomComponent>(SbomEndpoints.component(componentId), {
        signal: signalOf(signal),
      })
    );

  /** Fetches a page of the vulnerabilities found on one component. */
  public static readonly listVulnerabilityAudits = async (
    componentId: Id,
    params: SbomPageParams,
    signal?: AbortSignal
  ) =>
    transformSbomList(
      await apiRequest.get<ApiPageEnvelope<ApiSbomVulnerabilityAudit>>(
        SbomEndpoints.vulnerabilityAudits(componentId),
        { params, signal: signalOf(signal) }
      ),
      transformSbomVulnerabilityAudit
    );

  /** Fetches the reports of one scan. The server may or may not page them. */
  public static readonly listFileReports = async (fileId: Id, signal?: AbortSignal) =>
    transformSbomList(
      await apiRequest.get<ApiPageEnvelope<ApiSbomReport> | ApiSbomReport[]>(
        SbomEndpoints.fileReports(fileId),
        { signal: signalOf(signal) }
      ),
      transformSbomReport
    );

  /** Fetches the sample report every account can open. */
  public static readonly getSampleReport = async (signal?: AbortSignal) =>
    transformSbomReport(
      await apiRequest.get<ApiSbomReport>(SbomEndpoints.report('sample'), {
        signal: signalOf(signal),
      })
    );

  /** Asks the server to build a report of one type. */
  public static readonly generateReport = (
    reportId: Id,
    type: SbomReportType,
    signal?: AbortSignal
  ) =>
    apiRequest.post<{ success: boolean }>(SbomEndpoints.reportGenerate(reportId, type), undefined, {
      signal: signalOf(signal),
    });

  /** Fetches where a finished report of one type can be downloaded. */
  public static readonly getReportDownloadUrl = (
    reportId: Id,
    type: SbomReportType,
    signal?: AbortSignal
  ) =>
    apiRequest.get<SbomReportDownloadUrl>(SbomEndpoints.reportDownloadUrl(reportId, type), {
      signal: signalOf(signal),
    });

  /** Fetches a page of components across every app. */
  public static readonly listInventory = async (
    params: SbomInventoryListParams,
    signal?: AbortSignal
  ) =>
    transformSbomList(
      await apiRequest.get<ApiPageEnvelope<ApiSbomInventoryComponent>>(SbomEndpoints.inventory(), {
        params: withoutBlanks(params),
        signal: signalOf(signal),
      }),
      transformSbomInventoryComponent
    );

  /**
   * Starts an export of one inventory component's apps. The answer is tagged
   * in the server's own shape, because the websocket's progress updates arrive
   * in it, and a record in the cache has to read the same whichever sent it.
   */
  public static readonly exportInventoryComponent = async (componentId: Id, signal?: AbortSignal) =>
    tagRecordForCaching(
      'sbom-component-export',
      await apiRequest.post<ApiSbomComponentExport>(
        SbomEndpoints.inventoryExport(componentId),
        undefined,
        { signal: signalOf(signal) }
      )
    );

  /** Fetches a page of the apps holding one component, or of their past scans with `history`. */
  public static readonly listInventoryProjects = async (
    componentId: Id,
    { history, ...params }: SbomInventoryProjectsParams,
    signal?: AbortSignal
  ) =>
    transformSbomList(
      await apiRequest.get<ApiPageEnvelope<ApiSbomProject>>(
        SbomEndpoints.inventoryProjects(componentId),
        { params: { ...params, ...(history ? { history: true } : {}) }, signal: signalOf(signal) }
      ),
      transformSbomProject
    );

  /** Asks for the SBOM feature to be switched on for the account. */
  public static readonly requestFeature = (signal?: AbortSignal) =>
    apiRequest.post(SbomEndpoints.featureRequest(), undefined, { signal: signalOf(signal) });
}
