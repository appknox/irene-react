import { akMT } from '@irene/translations/intl';
import { AkPagination, type AkPaginationPage } from '@irene/ui/ak-pagination';
import type { ApiProject } from '@irene/api/services/project';

import {
  PAGE_SIZES,
  type ProjectListParams,
} from '@/features/projects/pages/project-list/list-params';

import type { ProjectViewType } from '@/features/projects/schemas/column-preferences';
import type { ProjectColumn } from '@/features/projects/utils/columns';

import { ListEmpty } from './list-empty';
import { ListLoader } from './list-loader';
import { ProjectCards } from './project-cards';
import { ProjectTable } from './project-table';

/**
 * What the listing shows under its toolbar: the projects, or why there are none.
 *
 * An organization that has never uploaded an app is told to upload one. A
 * filter that matches nothing is told to widen it. The two read differently
 * because only the second is the reader's own doing.
 *
 * @param props.hasProjects - Whether the organization holds any project at all.
 * @param props.isLoading - Whether the first page is still on its way.
 * @param props.projects - The page of projects to draw.
 * @param props.params - What is filtered, sorted and paged, which the pager reports against.
 * @param props.totalCount - Projects matching the filters, across every page.
 */
export function ProjectListResults({
  hasProjects,
  isLoading,
  projects,
  columns,
  viewType,
  dimmed,
  params,
  totalCount,
  onRowClick,
  onPageChange,
}: Readonly<{
  hasProjects: boolean;
  isLoading: boolean;
  projects: ApiProject[];
  columns: ProjectColumn[];
  viewType: ProjectViewType;
  dimmed: boolean;
  params: ProjectListParams;
  totalCount: number;
  onRowClick: (project: ApiProject) => void;
  onPageChange: (page: AkPaginationPage) => void;
}>) {
  if (!hasProjects) {
    return (
      <ListEmpty
        testId="no-projects"
        header={akMT('uploadAnApp')}
        subText={akMT('noProjectExists')}
      />
    );
  }

  if (isLoading) {
    return <ListLoader />;
  }

  if (projects.length === 0) {
    return (
      <ListEmpty
        testId="no-results"
        header={akMT('noResultsFound')}
        subText={akMT('tryAdjustingFilter')}
      />
    );
  }

  return (
    <div className="flex w-full flex-col">
      {viewType === 'card' ? (
        <ProjectCards projects={projects} dimmed={dimmed} />
      ) : (
        <ProjectTable
          projects={projects}
          columns={columns}
          dimmed={dimmed}
          onRowClick={onRowClick}
        />
      )}

      <AkPagination
        totalItems={totalCount}
        limit={params.limit}
        offset={params.offset}
        itemPerPageOptions={PAGE_SIZES}
        onPageChange={onPageChange}
        onItemPerPageChange={onPageChange}
        tableItemLabel={akMT('projects')}
        perPageLabel={akMT('recordPerPage')}
      />
    </div>
  );
}
