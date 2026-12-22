import { queryClient } from '@irene/api';
import { sbomProjectQuery } from '@/features/sbom/queries/sbom';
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
