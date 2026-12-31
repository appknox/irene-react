import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkInput } from '@irene/ui/ak-input';
import { AkTypography } from '@irene/ui/ak-typography';

import {
  RASP_APP_PLATFORMS,
  RASP_APP_PROTECTED_VIA,
  type RaspAppListFilters,
} from '@/features/rasp/utils/app-list';

/** The value of a filter that narrows nothing, since a select's item cannot be empty. */
const ANY = 'any';

/** The one order the list has. */
const LAST_ACTIVITY = 'lastActivity';

/** One of the toolbar's selects, with its first option narrowing nothing. */
function ToolbarFilter({
  label,
  anyLabel,
  value,
  options,
  onChange,
}: Readonly<{
  label: string;
  anyLabel: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}>) {
  return (
    <AkSelect value={value || ANY} onValueChange={(next) => onChange(next === ANY ? '' : next)}>
      <AkSelectTrigger aria-label={label} className="h-9 w-44">
        <AkSelectValue />
      </AkSelectTrigger>

      <AkSelectContent position="popper">
        <AkSelectItem value={ANY}>{anyLabel}</AkSelectItem>

        {options.map((option) => (
          <AkSelectItem key={option.value} value={option.value}>
            {option.label}
          </AkSelectItem>
        ))}
      </AkSelectContent>
    </AkSelect>
  );
}

/** Props for `RaspAppsToolbar`. */
interface RaspAppsToolbarProps {
  filters: RaspAppListFilters;
  onChange: (next: Partial<RaspAppListFilters>) => void;
  onClear: () => void;
  shown?: { count: number; total: number };
}

/**
 * What narrows and orders the list of apps.
 *
 * Last activity is the only order there is, so the sort states it and offers
 * nothing else yet.
 *
 * @param props.filters - What the list is narrowed by now.
 * @param props.onChange - Called with the filter that changed.
 * @param props.onClear - Called to narrow the list by nothing.
 * @param props.shown - How many of the apps match, given only while the list is narrowed.
 */
export function RaspAppsToolbar({
  filters,
  onChange,
  onClear,
  shown,
}: Readonly<RaspAppsToolbarProps>) {
  return (
    <div className="flex flex-col gap-3 px-4 py-3" data-test-rasp-apps-toolbar>
      <div className="flex flex-wrap items-center gap-3">
        <AkInput
          type="search"
          wrapperClassName="w-80"
          aria-label={akMT('rasp.apps.list.searchLabel')}
          placeholder={akMT('rasp.apps.list.searchPlaceholder')}
          value={filters.query}
          onChange={(event) => onChange({ query: event.target.value })}
          rightAdornment={
            <AkIcon
              name="material-symbols:search"
              className="mr-2 size-4.5 text-foreground-muted"
            />
          }
        />

        <ToolbarFilter
          label={akMT('rasp.apps.list.platformLabel')}
          anyLabel={akMT('rasp.apps.list.allPlatforms')}
          value={filters.platform}
          options={RASP_APP_PLATFORMS.map((value) => ({ value, label: akMT(value) }))}
          onChange={(platform) => onChange({ platform })}
        />

        <ToolbarFilter
          label={akMT('rasp.apps.list.protectedViaLabel')}
          anyLabel={akMT('rasp.apps.list.allProtectedVia')}
          value={filters.protectedVia}
          options={RASP_APP_PROTECTED_VIA.map((value) => ({
            value,
            label: akMT(`rasp.apps.list.protectedVia.${value}`),
          }))}
          onChange={(protectedVia) => onChange({ protectedVia })}
        />

        <AkSelect value={LAST_ACTIVITY}>
          <AkSelectTrigger
            aria-label={akMT('rasp.apps.list.sortLabel')}
            className="ml-auto h-9 w-44"
          >
            <AkSelectValue />
          </AkSelectTrigger>

          <AkSelectContent position="popper">
            <AkSelectItem value={LAST_ACTIVITY}>
              {akMT('rasp.apps.list.sortLastActivity')}
            </AkSelectItem>
          </AkSelectContent>
        </AkSelect>
      </div>

      {shown && (
        <div className="flex items-center gap-3">
          <AkTypography tag="span" color="textSecondary" aria-live="polite">
            {akMT('rasp.apps.list.showing', shown)}
          </AkTypography>

          <AkButton variant="text" color="primary" size="sm" onClick={onClear}>
            {akMT('rasp.apps.list.clearFilter')}
          </AkButton>
        </div>
      )}
    </div>
  );
}
