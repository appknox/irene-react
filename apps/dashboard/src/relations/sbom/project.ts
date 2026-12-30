import { useQuery, type QueryClient } from '@tanstack/react-query';

import { SBOM_SCAN_STATUS, type SbomProject } from '@irene/api/services/sbom';
import { sbomFileQuery } from '@/features/sbom/queries/sbom';
import { projectOptions } from '@/queries/project';
import { relationState } from '@/relations/relation-state';

type LatestScan = Pick<SbomProject, 'latestSbFile' | 'latestSbFileId'>;

/** The id of the app's latest scan, which an older server sends without the scan itself. */
export const latestScanId = (project: LatestScan) =>
  project.latestSbFile?.id ?? project.latestSbFileId;

/** Whether the app has a latest scan. A record without an id counts as none. */
export const hasSbomScan = (project: LatestScan) => Boolean(latestScanId(project));

/** Whether the app has a latest scan of which only the id is known. */
export const isLatestScanUnread = (project: LatestScan) =>
  project.latestSbFile === null && hasSbomScan(project);

/** Whether the app's latest scan has completed. */
export const isSbomScanCompleted = (project: Pick<SbomProject, 'latestSbFile'>) =>
  project.latestSbFile?.status === SBOM_SCAN_STATUS.COMPLETED;

/** How the app depends on the component it is listed for, its first letter capitalised; a dash when unknown. */
export const dependencyTypeLabel = ({ dependencyType }: Pick<SbomProject, 'dependencyType'>) =>
  dependencyType ? dependencyType.charAt(0).toUpperCase() + dependencyType.slice(1) : '-';

/** When the app was last analysed: a past scan carries its own date, else the date of the latest analysis. */
export const lastAnalysedAt = (
  project: Pick<SbomProject, 'vulnerabilityScanCompletedAt' | 'lastScaAnalysisOn'>
) => project.vulnerabilityScanCompletedAt || project.lastScaAnalysisOn;

/**
 * Whether a field a list draws is missing from the SBOM project, so the app
 * itself has to be read for it: its platform, package name, file name or icon.
 */
export const sbomProjectNeedsApp = (
  project: Pick<SbomProject, 'platform' | 'latestFileName' | 'iconUrl' | 'latestFileIconUrl'>
) =>
  project.platform === null ||
  project.latestFileName === null ||
  (!project.iconUrl && project.latestFileIconUrl === null);

/**
 * An SBOM project with the related records a screen asks for.
 *
 * @param project - The SBOM project, or nothing while it loads.
 * @param relations.app - Reads the app the SBOM belongs to, for its package name, platform and last file.
 * @param relations.latestScan - Reads the latest scan of a project that came with only its
 *   id, and fills it in on the project returned.
 */
export function useSbomProject(
  project: SbomProject | undefined,
  relations: { app?: boolean; latestScan?: boolean } = {}
) {
  const fetchApp = relations.app === true && project !== undefined;

  const fetchScan =
    relations.latestScan === true && project !== undefined && isLatestScanUnread(project);

  const app = useQuery({
    ...projectOptions(project?.projectId ?? ''),
    enabled: fetchApp,
  });

  const scan = useQuery({
    ...sbomFileQuery(project?.latestSbFileId ?? ''),
    enabled: fetchScan,
  });

  return {
    project: fetchScan && scan.data ? { ...project, latestSbFile: scan.data } : project,
    app: app.data,
    ...relationState([app, scan]),
  };
}

/**
 * The name of the app's last file, for the places that need it before a
 * component renders, such as a route's trail. Reads the app through the query
 * `useSbomProject` uses, so what a page then renders is already cached.
 *
 * A request that fails rejects. An app with no uploaded file has no name, which
 * the trail prints as `undefined`.
 *
 * @param queryClient - The cache to read and fill.
 * @param project - The SBOM project.
 */
export async function ensureSbomAppName(queryClient: QueryClient, project: SbomProject) {
  const app = await queryClient.ensureQueryData(projectOptions(project.projectId));

  return app.last_file?.name;
}
