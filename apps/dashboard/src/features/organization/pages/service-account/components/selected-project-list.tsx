import { useQuery } from '@tanstack/react-query';
import { Fragment } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkPagination } from '@irene/ui/ak-pagination';
import { AkSpinner } from '@irene/ui/ak-spinner';
import { AkTypography } from '@irene/ui/ak-typography';
import OrgDataEmpty from '@irene/ui/svgs/org-data-empty.svg?react';

import { projectOptions } from '@/queries/project';

import { ProjectName } from './project-name';
import { PROJECT_PAGE_SIZES, type ListedProject } from './selected-project-rows';

interface ProjectRowProps {
  project: ListedProject;

  /** Absent while the list is read, which leaves each row with no control of its own. */
  onRemove?: (project: ListedProject, packageName: string) => void;
}

/** One row: the package under its platform's mark, and the way to take it off the account. */
function ProjectRow({ project, onRemove }: Readonly<ProjectRowProps>) {
  const { data } = useQuery(projectOptions(project.projectId));

  return (
    <li
      className="flex items-center justify-between gap-2.75 border-b border-divider px-3.5 py-2.75"
      data-test-service-account-project-item={project.projectId}
    >
      <ProjectName packageName={data?.package_name ?? ''} platform={data?.platform ?? 0} />

      {onRemove && (
        <AkIconButton
          size="small"
          title={akMT('remove')}
          aria-label={`${akMT('remove')} ${data?.package_name ?? ''}`}
          onClick={() => onRemove(project, data?.package_name ?? '')}
          data-test-service-account-remove-project={project.projectId}
        >
          <AkIcon name="material-symbols:delete" />
        </AkIconButton>
      )}
    </li>
  );
}

interface SelectedProjectListProps {
  projects: ListedProject[];
  totalCount: number;
  isLoading: boolean;

  /** Where the list is and how much of it is shown, which the section holds. */
  page: { limit: number; offset: number };
  onPageChange: (page: { limit: number; offset: number }) => void;

  /** Absent while the list is read, which draws neither the control to add nor the ones to remove. */
  onAdd?: () => void;
  onRemove?: (project: ListedProject, packageName: string) => void;
}

/**
 * The projects an account reaches.
 *
 * Read, it is the list alone; open for changes, it carries the way to add a
 * project and, on each row, the way to take one off.
 *
 * @param props.projects - The page of projects to draw.
 * @param props.totalCount - How many there are in all, which the pages are counted from.
 * @param props.isLoading - Whether the page is still being read.
 * @param props.page - Where the list is and how much of it is shown.
 * @param props.onPageChange - Called with the page to show.
 * @param props.onAdd - Called to open the picker; absent while the list is read.
 * @param props.onRemove - Called with the row to take off; absent while the list is read.
 */
export function SelectedProjectList({
  projects,
  totalCount,
  isLoading,
  page,
  onPageChange,
  onAdd,
  onRemove,
}: Readonly<SelectedProjectListProps>) {
  return (
    <div className="mt-5.25 rounded-xs border border-border" data-test-service-account-project-list>
      {isLoading && (
        <div className="flex items-center justify-center gap-2.75 py-12.25">
          <AkSpinner className="text-primary" />

          <AkTypography>{`${akMT('loading')}...`}</AkTypography>
        </div>
      )}

      {!isLoading && totalCount === 0 && (
        <div className="flex flex-col items-center gap-3.5 p-8.75">
          <OrgDataEmpty aria-hidden="true" />

          <div className="flex flex-col items-center gap-1">
            <AkTypography variant="h6">
              {akMT('serviceAccountModule.emptyProjectListTitle')}
            </AkTypography>

            <AkTypography color="textSecondary">
              {akMT('serviceAccountModule.emptyProjectListDescription')}
            </AkTypography>
          </div>

          {onAdd && (
            <AkButton
              className="mt-3.5"
              onClick={onAdd}
              data-test-service-account-add-project-empty
            >
              {akMT('addProject')}
            </AkButton>
          )}
        </div>
      )}

      {!isLoading && totalCount > 0 && (
        <Fragment>
          <div className="flex items-center justify-between gap-2.75 p-3.5">
            <div className="flex flex-col gap-1">
              <AkTypography tag="h4" variant="h6">
                {akMT('serviceAccountModule.selectedProjectListTitle')}
              </AkTypography>

              <AkTypography variant="body2" color="textSecondary">
                {akMT('serviceAccountModule.selectedProjectListDescription')}
              </AkTypography>
            </div>

            {onAdd && (
              <AkButton onClick={onAdd} data-test-service-account-add-project>
                {akMT('addProject')}
              </AkButton>
            )}
          </div>

          <ul className="flex flex-col border-t border-divider">
            {projects.map((project) => (
              <ProjectRow key={project.key} project={project} onRemove={onRemove} />
            ))}
          </ul>

          {totalCount > PROJECT_PAGE_SIZES[0] && (
            <AkPagination
              totalItems={totalCount}
              limit={page.limit}
              offset={page.offset}
              itemPerPageOptions={PROJECT_PAGE_SIZES}
              variant="compact"
              onPageChange={onPageChange}
              onItemPerPageChange={({ limit }) => onPageChange({ limit, offset: 0 })}
              tableItemLabel={akMT('projects')}
              perPageLabel={akMT('recordPerPage')}
            />
          )}
        </Fragment>
      )}
    </div>
  );
}
