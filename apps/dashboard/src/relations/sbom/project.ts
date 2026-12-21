import { useQuery } from '@tanstack/react-query';

import { SBOM_SCAN_STATUS, type SbomProject } from '@irene/api/services/sbom';
import { projectOptions } from '@/queries/project';
import { relationState } from '@/relations/relation-state';

/** Whether the app's latest scan found a vulnerability. */
export const isSbomProjectVulnerable = (project: Pick<SbomProject, 'status'>) =>
  project.status === 'VULNERABLE';

/** Whether the app has a latest scan. A record without an id counts as none, as irene's `isEmpty` does. */
export const hasSbomScan = (project: Pick<SbomProject, 'latestSbFile'>) =>
  Boolean(project.latestSbFile?.id);

/** Whether the app's latest scan has completed. */
export const isSbomScanCompleted = (project: Pick<SbomProject, 'latestSbFile'>) =>
  project.latestSbFile?.status === SBOM_SCAN_STATUS.COMPLETED;

/**
 * Whether a field a list draws is missing from the SBOM project, so the app
 * itself has to be read for it: its platform, package name, file name or icon.
 */
export const sbomProjectNeedsApp = (
  project: Pick<
    SbomProject,
    'platform' | 'latestFileName' | 'iconUrl' | 'latestFileIconUrl'
  >
) =>
  project.platform === null ||
  project.latestFileName === null ||
  (!project.iconUrl && project.latestFileIconUrl === null);

/**
 * An SBOM project with the related records a screen asks for.
 *
 * @param project - The SBOM project, or nothing while it loads.
 * @param relations.app - Reads the app the SBOM belongs to, for its package name, platform and last file.
 */
export function useSbomProject(
  project: SbomProject | undefined,
  relations: { app?: boolean } = {}
) {
  const fetchApp = relations.app === true && project !== undefined;

  const app = useQuery({
    ...projectOptions(project?.projectId ?? ''),
    enabled: fetchApp,
  });

  return { project, app: app.data, ...relationState([app]) };
}
