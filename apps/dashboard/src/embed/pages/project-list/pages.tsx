import { ProjectListPage } from '@/features/projects/pages/project-list';

/**
 * The listing as the host renders it.
 *
 * The only router-aware file of the screen, and it reads nothing from the
 * router: the listing keeps what is filtered, sorted and paged in its own
 * state, so the host's address never changes as the reader works.
 */
export function ProjectListRoute() {
  return <ProjectListPage />;
}
