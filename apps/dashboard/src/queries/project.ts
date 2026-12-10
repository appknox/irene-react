import { queryOptions } from '@tanstack/react-query';
import { ProjectService } from '@irene/api/services/project';

/** The cache keys for the projects an organization scans. */
export const projectKeys = {
  all: () => ['project'] as const,
  detail: (id: number | string) => [...projectKeys.all(), 'detail', id] as const,
};

/**
 * Builds the query for one project.
 *
 * @param id - The project id.
 * @returns Query options resolving to the project.
 */
export const projectOptions = (id: number | string) =>
  queryOptions({
    queryKey: projectKeys.detail(id),
    queryFn: () => ProjectService.getProject(id),
    staleTime: Infinity,
  });
