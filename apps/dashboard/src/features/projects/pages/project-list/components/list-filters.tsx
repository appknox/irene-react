import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import {
  AkFilterDropdown,
  AkFilterDropdownContent,
  AkFilterDropdownHeading,
  AkFilterDropdownItem,
  AkFilterDropdownList,
  AkFilterDropdownSearch,
  AkFilterDropdownTrigger,
} from '@irene/ui/ak-filter-dropdown';

import { akMT } from '@irene/translations/intl';

import {
  platformOptions,
  scanTypeOptions,
  sortOptions,
} from '@/features/projects/pages/project-list/components/filter-options';

import { projectTeamsOptions } from '@/features/projects/queries/projects';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useOrganization } from '@/hooks/use-organization';
import { type ProjectListParams } from '@/features/projects/pages/project-list/list-params';

/** How long typing has to stop before the teams are searched. */
const TEAM_SEARCH_DEBOUNCE_MS = 500;

/** How many teams the filter offers before one is searched for. */
const TEAM_PAGE_SIZE = 10;

interface ListFiltersProps {
  params: ProjectListParams;
  onParamsChange: (params: Partial<ProjectListParams>) => void;
}

/**
 * The row of filters under the listing's title: platform, team and scan type
 * on one side, the order the list is read in on the other.
 *
 * @param props.params - What the listing is filtered and sorted by.
 * @param props.onParamsChange - Called with what changed; the caller returns to the first page.
 */
export function ListFilters({ params, onParamsChange }: Readonly<ListFiltersProps>) {
  const organization = useOrganization();

  return (
    <div className="flex w-full items-center justify-between px-4.5 py-2.75">
      <div className="flex items-center">
        <PlatformFilter
          value={params.platform}
          onChange={(platform) => onParamsChange({ platform })}
        />

        <TeamFilter
          className="ml-2.5"
          value={params.team}
          onChange={(team) => onParamsChange({ team })}
        />

        <ScanTypeFilter
          className="ml-2.5"
          value={params.scanType}
          hasManualScan={Boolean(organization.features().manualscan)}
          onChange={(scanType) => onParamsChange({ scanType })}
        />
      </div>

      <SortFilter value={params.sortKey} onChange={(sortKey) => onParamsChange({ sortKey })} />
    </div>
  );
}

interface FilterProps<TValue> {
  value: TValue;
  onChange: (value: TValue) => void;
  className?: string;
}

/** Which platform the apps were built for. */
function PlatformFilter({ value, onChange, className }: Readonly<FilterProps<number>>) {
  const options = platformOptions();
  const label = akMT('platform');

  return (
    <AkFilterDropdown
      testId="platform"
      value={String(value)}
      onValueChange={(platform) => onChange(Number(platform))}
    >
      <AkFilterDropdownTrigger
        label={label}
        display={options.find((option) => option.value === value)?.label}
        className={className}
      />

      <AkFilterDropdownContent>
        <AkFilterDropdownHeading>{label}</AkFilterDropdownHeading>

        <AkFilterDropdownList label={label}>
          {options.map((option) => (
            <AkFilterDropdownItem key={option.value} value={String(option.value)}>
              {option.label}
            </AkFilterDropdownItem>
          ))}
        </AkFilterDropdownList>
      </AkFilterDropdownContent>
    </AkFilterDropdown>
  );
}

/**
 * Which team owns the projects.
 *
 * The teams are fetched when the filter is first opened rather than with the
 * page, because most readers never open it.
 */
function TeamFilter({ value, onChange, className }: Readonly<FilterProps<string>>) {
  const organization = useOrganization();
  const [hasOpened, setHasOpened] = useState(false);
  const [typedTeamSearch, setTypedTeamSearch] = useState('');

  const teamSearch = useDebouncedValue(typedTeamSearch, TEAM_SEARCH_DEBOUNCE_MS);
  const label = akMT('team');

  /*
    Clearing the search widens the list back out to every team, so the filter
    widens with it: leaving one team applied under a list that no longer names
    it reads as a listing filtered by nothing.
  */
  const searchTeams = (text: string) => {
    setTypedTeamSearch(text);

    if (text === '' && value !== '') {
      onChange('');
    }
  };

  const teams = useQuery({
    ...projectTeamsOptions(organization.selectedId(), {
      limit: TEAM_PAGE_SIZE,
      ...(teamSearch ? { q: teamSearch } : {}),
    }),
    enabled: hasOpened && organization.selectedId() !== '',
  });

  const fetchedTeams = (teams.data?.items ?? []).map((team) => ({
    label: team.name,
    value: String(team.id),
  }));

  // `All` is offered only once there is a team to narrow to.
  const options =
    fetchedTeams.length > 0 ? [{ label: akMT('all'), value: '' }, ...fetchedTeams] : [];

  return (
    <AkFilterDropdown
      testId="team"
      value={value}
      onValueChange={onChange}
      onOpen={() => setHasOpened(true)}
    >
      <AkFilterDropdownTrigger
        label={label}
        display={options.find((option) => option.value === value)?.label ?? akMT('all')}
        className={className}
      />

      <AkFilterDropdownContent>
        <AkFilterDropdownHeading>{label}</AkFilterDropdownHeading>

        <AkFilterDropdownSearch
          placeholder={akMT('searchTeamByName')}
          value={typedTeamSearch}
          onSearch={searchTeams}
        />

        <AkFilterDropdownList
          label={label}
          emptyMessage={teams.isPending ? akMT('loadingTeam') : akMT('noResultsFound')}
        >
          {options.map((option) => (
            <AkFilterDropdownItem key={option.value} value={option.value}>
              {option.label}
            </AkFilterDropdownItem>
          ))}
        </AkFilterDropdownList>
      </AkFilterDropdownContent>
    </AkFilterDropdown>
  );
}

interface ScanTypeFilterProps extends FilterProps<number> {
  hasManualScan: boolean;
}

/**
 * Which kind of scan the projects have been through.
 *
 * @param props.hasManualScan - Whether the organization has manual scans, which are offered only then.
 */
function ScanTypeFilter({
  value,
  onChange,
  hasManualScan,
  className,
}: Readonly<ScanTypeFilterProps>) {
  const options = scanTypeOptions(hasManualScan);
  const label = akMT('scanType');

  return (
    <AkFilterDropdown
      testId="scan-type"
      value={String(value)}
      onValueChange={(scanType) => onChange(Number(scanType))}
    >
      <AkFilterDropdownTrigger
        label={label}
        display={options.find((option) => option.value === value)?.label}
        className={className}
      />

      <AkFilterDropdownContent>
        <AkFilterDropdownHeading>{label}</AkFilterDropdownHeading>

        <AkFilterDropdownList label={label}>
          {options.map((option) => (
            <AkFilterDropdownItem key={option.value} value={String(option.value)}>
              {option.label}
            </AkFilterDropdownItem>
          ))}
        </AkFilterDropdownList>
      </AkFilterDropdownContent>
    </AkFilterDropdown>
  );
}

/** The order the listing is read in. The trigger reads the order alone, since the mark says what it is. */
function SortFilter({ value, onChange, className }: Readonly<FilterProps<string>>) {
  const options = sortOptions();
  const label = akMT('sortBy');

  return (
    <AkFilterDropdown testId="sort" value={value} onValueChange={onChange}>
      <AkFilterDropdownTrigger
        label={label}
        display={options.find((option) => option.value === value)?.label}
        icon="material-symbols:sort"
        showLabel={false}
        className={className}
      />

      <AkFilterDropdownContent>
        <AkFilterDropdownHeading>{label}</AkFilterDropdownHeading>

        <AkFilterDropdownList label={label}>
          {options.map((option) => (
            <AkFilterDropdownItem key={option.value} value={option.value}>
              {option.label}
            </AkFilterDropdownItem>
          ))}
        </AkFilterDropdownList>
      </AkFilterDropdownContent>
    </AkFilterDropdown>
  );
}
