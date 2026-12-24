import {
  sbomComponentQuery,
  sbomFileQuery,
  sbomProjectQuery,
  sbomScanSummaryQuery,
} from '@/features/sbom/queries/sbom';

import { queryClient } from '@irene/api';
import { ensureSbomAppName } from '@/relations/sbom';

/**
 * Reads the SBOM project and the name of its app's last file before the past
 * analyses route paints, so the trail names the page. Both stay cached for the
 * page to read again.
 *
 * @param projectId - The SBOM project.
 */
export async function loadSbomAppName(projectId: string) {
  const project = await queryClient.ensureQueryData(sbomProjectQuery(projectId));

  return ensureSbomAppName(queryClient, project);
}

/**
 * Reads what the scan details are drawn from before its route paints: the scan,
 * its component counts, the project and the app's name. They are requested
 * together and stay cached for the page to read again; a refused one rejects.
 *
 * @param projectId - The SBOM project.
 * @param fileId - The scan.
 */
export async function loadSbomScanDetails(projectId: string, fileId: string) {
  const [appName] = await Promise.all([
    loadSbomAppName(projectId),
    queryClient.ensureQueryData(sbomFileQuery(fileId)),
    queryClient.ensureQueryData(sbomScanSummaryQuery(projectId, fileId)),
  ]);

  return appName;
}

/**
 * Reads what the component details are drawn from before the route paints: the
 * component, the scan it belongs to and the name of that scan's app. A refused
 * one rejects.
 *
 * The component is requested on every call, however recently it was read; the
 * route's loader decides when a call is made.
 *
 * @param componentId - The component.
 */
export async function loadSbomComponentDetails(componentId: string) {
  const component = await queryClient.fetchQuery({
    ...sbomComponentQuery(componentId),
    staleTime: 0,
  });

  const file = await queryClient.ensureQueryData(sbomFileQuery(component.fileId));
  const appName = await loadSbomAppName(file.projectId);

  return { appName, recordProjectId: file.projectId, recordFileId: file.id };
}
