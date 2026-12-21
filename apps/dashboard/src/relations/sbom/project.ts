import { useQuery } from '@tanstack/react-query';

import { projectOptions } from '@/queries/project';
import { relationState } from '@/relations/relation-state';
import type { SbomProject } from '@irene/api/services/sbom';

/** Whether the app's latest scan found a vulnerability. */
export const isSbomProjectVulnerable = (project: Pick<SbomProject, 'status'>) =>
  project.status === 'VULNERABLE';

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
