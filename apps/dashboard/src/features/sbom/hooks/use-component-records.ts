import { useQuery } from '@tanstack/react-query';

import { sbomComponentQuery, sbomFileQuery, sbomProjectQuery } from '@/features/sbom/queries/sbom';
import { useSbomFile, useSbomProject } from '@/relations/sbom';

/**
 * The records a component's pages are drawn from: the component, its own scan,
 * that scan's project and the app. Each waits on the one before it.
 *
 * @param componentId - The component.
 * @returns The records, each absent until it is read.
 */
export function useSbomComponentRecords(componentId: string) {
  const component = useQuery(sbomComponentQuery(componentId));

  const file = useQuery({
    ...sbomFileQuery(component.data?.fileId ?? ''),
    enabled: component.data !== undefined,
  });

  const project = useQuery({
    ...sbomProjectQuery(file.data?.projectId ?? ''),
    enabled: file.data !== undefined,
  });

  const { app } = useSbomProject(project.data, { app: true });

  /* A pushed scan is read again, so one that has become outdated loses its tree at once. */
  useSbomFile(file.data, { updates: true });

  return { component: component.data, file: file.data, project: project.data, app };
}
