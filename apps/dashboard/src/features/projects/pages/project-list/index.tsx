import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

import { requestHostNavigation } from '@irene/ember-bridge/host-navigation';
import { ENUMS } from '@irene/enums';
import { useWebsocketRecord } from '@irene/websocket';
import type { ApiProject } from '@irene/api/services/project';
import type { AkPaginationPage } from '@irene/ui/ak-pagination';

import {
  DEFAULT_PROJECT_LIST_PARAMS,
  hasFilters,
  isDefaultListing,
  isUnfiltered,
  toProjectListRequest,
  type ProjectListParams,
} from '@/features/projects/pages/project-list/list-params';

import { hostDrawsTheWait, useHoldScreenWhile } from '@/embed/screen-wait';
import { useColumnPreferences } from '@/features/projects/hooks/use-column-preferences';
import { useProjectListView } from '@/features/projects/hooks/use-project-list-view';
import { projectKeys, projectsOptions } from '@/features/projects/queries/projects';
import { useOrganization } from '@/hooks/use-organization';
import { useScrollToTop } from '@/hooks/use-scroll-to-top';

import { ClearFilterBar } from './components/clear-filter-bar';
import { ColumnManagerDrawer } from './components/column-manager-drawer';
import { ListHeader } from './components/list-header';
import { ProjectListResults } from './components/project-list-results';

interface ProjectListPageProps {
  params?: ProjectListParams;
  onParamsChange?: (params: ProjectListParams) => void;
}

/**
 * Every project the organization holds, as cards or as a table.
 *
 * What is filtered, sorted and paged lives in React state rather than in the
 * address, which is what irene does and what keeps the host's own route
 * untouched. A caller may hold that state instead by passing it in.
 *
 * @param props.params - What to show, for a caller that keeps the state itself.
 * @param props.onParamsChange - Called with the whole of the new state, for that same caller.
 */
export function ProjectListPage({ params, onParamsChange }: Readonly<ProjectListPageProps>) {
  const organization = useOrganization();
  const queryClient = useQueryClient();
  const [ownParams, setOwnParams] = useState(DEFAULT_PROJECT_LIST_PARAMS);
  const [isColumnManagerOpen, setIsColumnManagerOpen] = useState(false);
  const [unfilteredCount, setUnfilteredCount] = useState(0);

  const { columns, applyColumns } = useColumnPreferences();
  const { viewType, chooseViewType } = useProjectListView();

  const listParams = params ?? ownParams;
  const setParams = onParamsChange ?? setOwnParams;

  const projects = useQuery(projectsOptions(toProjectListRequest(listParams)));
  const totalCount = projects.data?.count ?? 0;

  /*
    An upload reaching `ANALYZING` is the point the server has a project for
    it, so the listing holding that project is read again. The project it
    creates is not sent, which is why the page is refetched rather than
    written to.
  */
  useWebsocketRecord('submission', (submission) => {
    if (submission.status === ENUMS.SUBMISSION_STATUS.ANALYZING && isDefaultListing(listParams)) {
      void queryClient.invalidateQueries({ queryKey: projectKeys.listAll() });
    }
  });

  /*
    How many projects there are in all, which the summary row measures the
    filtered count against. It is whatever the last unfiltered page counted,
    rather than a second request for a number the listing has already been told.
  */
  if (isUnfiltered(listParams) && !projects.isPending && totalCount !== unfilteredCount) {
    setUnfilteredCount(totalCount);
  }

  // Any change but the page itself returns to the first page, since the old offset may no longer exist.
  const changeParams = useCallback(
    (change: Partial<ProjectListParams>) => setParams({ ...listParams, ...change, offset: 0 }),
    [listParams, setParams]
  );

  const scrollToTop = useScrollToTop();

  // Moves to the chosen page and puts the listing back at the top of it.
  const goToPage = (page: AkPaginationPage) => {
    setParams({ ...listParams, limit: page.limit, offset: page.offset });
    scrollToTop();
  };

  // Opens the project's most recent scan, which the host still draws.
  const openLatestScan = (project: ApiProject) =>
    requestHostNavigation(`/dashboard/file/${project.last_file?.id}`);

  const isLoading = projects.isPending;
  const projectsOnPage = projects.data?.items ?? [];

  /*
    A host that drew a placeholder for this screen keeps it up until the first
    page of projects is here, so the reader waits once rather than watching
    this screen's own loader replace the host's.
  */
  useHoldScreenWhile(isLoading);

  /*
    The toolbar is withheld from an organization that has never uploaded an app.
    The count is read from the organization rather than from this page, so the
    toolbar does not come and go as a search narrows the list to nothing.
  */
  const hasProjects = organization.projectsCount() > 0 || projectsOnPage.length > 0;

  // Nothing is drawn under the host's placeholder: a frame below it is two loaders, not one.
  if (isLoading && hostDrawsTheWait()) {
    return null;
  }

  return (
    <div className="flex w-full flex-col py-2.5">
      <div className="mb-3.5 flex w-full flex-col">
        <ListHeader
          hasProjects={hasProjects}
          params={listParams}
          viewType={viewType}
          onParamsChange={changeParams}
          onViewTypeChange={chooseViewType}
          onOpenColumnManager={() => setIsColumnManagerOpen(true)}
        />

        {hasProjects && hasFilters(listParams) && (
          <ClearFilterBar
            shown={totalCount}
            total={unfilteredCount}
            onClear={() =>
              changeParams({
                team: DEFAULT_PROJECT_LIST_PARAMS.team,
                platform: DEFAULT_PROJECT_LIST_PARAMS.platform,
                scanType: DEFAULT_PROJECT_LIST_PARAMS.scanType,
              })
            }
          />
        )}
      </div>

      {viewType === 'list' && (
        <ColumnManagerDrawer
          open={isColumnManagerOpen}
          columns={columns}
          onOpenChange={setIsColumnManagerOpen}
          onApply={applyColumns}
        />
      )}

      <ProjectListResults
        hasProjects={hasProjects}
        isLoading={isLoading}
        projects={projectsOnPage}
        columns={columns}
        viewType={viewType}
        dimmed={projects.isPlaceholderData}
        params={listParams}
        totalCount={totalCount}
        onRowClick={openLatestScan}
        onPageChange={goToPage}
      />
    </div>
  );
}
