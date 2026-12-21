import { Fragment } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

import type { ProjectListParams } from '@/features/projects/pages/project-list/list-params';
import type { ProjectViewType } from '@/features/projects/schemas/column-preferences';

import { ListFilters } from './list-filters';
import { ProjectSearch } from './project-search';

interface ListHeaderProps {
  hasProjects: boolean;
  params: ProjectListParams;
  viewType: ProjectViewType;
  onParamsChange: (params: Partial<ProjectListParams>) => void;
  onViewTypeChange: (viewType: ProjectViewType) => void;
  onOpenColumnManager: () => void;
}

/**
 * The panel above the listing: what the page is, the search, the two views and
 * the way into the column manager, with the filters below them.
 *
 * Everything but the title is withheld from an organization that has never
 * uploaded an app, which has nothing to search or filter.
 *
 * @param props.hasProjects - Whether the organization holds any project at all.
 * @param props.params - What the listing is filtered and sorted by.
 * @param props.viewType - Which of the two listings is on screen.
 * @param props.onParamsChange - Called with what changed.
 * @param props.onViewTypeChange - Called with the view chosen.
 * @param props.onOpenColumnManager - Opens the panel that chooses the table's columns.
 */
export function ListHeader({
  hasProjects,
  params,
  viewType,
  onParamsChange,
  onViewTypeChange,
  onOpenColumnManager,
}: Readonly<ListHeaderProps>) {
  const isCardView = viewType === 'card';

  return (
    <div className="flex w-full flex-col rounded-xs border border-border-subtle bg-background">
      <div className="flex w-full items-center justify-between px-4.5 py-3.5">
        <div className="flex flex-col gap-0.5">
          <AkTypography variant="h5">{akMT('allProjects')}</AkTypography>

          <AkTypography variant="body2">{akMT('allProjectsDescription')}</AkTypography>
        </div>

        {hasProjects && (
          <div className="flex w-80 items-center justify-between">
            <ProjectSearch query={params.query} onSearch={(query) => onParamsChange({ query })} />

            <div className="flex items-center">
              <AkTooltip title={akMT('cardView')} side="bottom" arrow>
                <AkIconButton
                  variant="outlined"
                  size="medium"
                  aria-pressed={isCardView}
                  aria-label={akMT('cardView')}
                  className={cn(
                    'rounded-r-none border-r-0 border-border',
                    isCardView && 'bg-primary/10 hover:bg-primary/10'
                  )}
                  onClick={() => onViewTypeChange('card')}
                  data-test-project-list-card-view
                >
                  <AkIcon
                    name="material-symbols:cards-sharp"
                    className={cn(isCardView && 'text-primary')}
                  />
                </AkIconButton>
              </AkTooltip>

              <AkTooltip title={akMT('listView')} side="bottom" arrow>
                <AkIconButton
                  variant="outlined"
                  size="medium"
                  aria-pressed={!isCardView}
                  aria-label={akMT('listView')}
                  className={cn(
                    'rounded-l-none border-border',
                    !isCardView && 'bg-primary/10 hover:bg-primary/10'
                  )}
                  onClick={() => onViewTypeChange('list')}
                  data-test-project-list-list-view
                >
                  <AkIcon
                    name="material-symbols:format-list-bulleted"
                    className={cn(!isCardView && 'text-primary')}
                  />
                </AkIconButton>
              </AkTooltip>

              {!isCardView && (
                <Fragment>
                  <AkDivider direction="vertical" color="dark" className="mx-1.75 h-7.5" />

                  <AkTooltip title={akMT('projectList.manageColumns')} side="bottom" arrow>
                    <AkIconButton
                      variant="outlined"
                      className="border-border"
                      onClick={onOpenColumnManager}
                      aria-label={akMT('projectList.manageColumns')}
                      data-test-project-list-column-manager-trigger
                    >
                      <AkIcon
                        name="material-symbols:add-column-right-outline-rounded"
                        className="text-primary"
                      />
                    </AkIconButton>
                  </AkTooltip>
                </Fragment>
              )}
            </div>
          </div>
        )}
      </div>

      {hasProjects && (
        <Fragment>
          <AkDivider color="dark" />

          <ListFilters params={params} onParamsChange={onParamsChange} />
        </Fragment>
      )}
    </div>
  );
}
