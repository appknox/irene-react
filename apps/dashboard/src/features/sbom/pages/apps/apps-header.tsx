import { Fragment } from 'react';

import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkInput } from '@irene/ui/ak-input';
import { AkSelect, AkSelectContent, AkSelectItem, AkSelectTrigger } from '@irene/ui/ak-select';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

import { useSbomNavigation } from '@/features/sbom/contexts/navigation-context';

/** The platform value that lists every app. */
const ALL_PLATFORMS = -1;

/** Props for the `SbomAppsHeader` component. */
interface SbomAppsHeaderProps {
  /** The search as typed, before it is debounced into the address. */
  query: string;
  platform: number;
  onQueryChange: (query: string) => void;
  /** Called when the search box is emptied with its clear button, which does not wait for typing to stop. */
  onQueryClear: () => void;
  onPlatformChange: (platform: number) => void;
}

/**
 * The page's title and description, the button to the component inventory, the
 * platform filter and the package-name search.
 *
 * "Clear filter" shows only while a platform is chosen and sets it back to every
 * platform.
 *
 * @param props.query - The search as typed.
 * @param props.platform - The platform the list is narrowed to; -1 is every platform.
 * @param props.onQueryChange - Called with the text as it is typed.
 * @param props.onQueryClear - Called when the search is cleared with its button.
 * @param props.onPlatformChange - Called with the platform chosen.
 */
export function SbomAppsHeader({
  query,
  platform,
  onQueryChange,
  onQueryClear,
  onPlatformChange,
}: Readonly<SbomAppsHeaderProps>) {
  const navigation = useSbomNavigation();

  const platforms = [
    { value: ALL_PLATFORMS, label: akMT('all') },
    { value: ENUMS.PLATFORM.ANDROID, label: akMT('android') },
    { value: ENUMS.PLATFORM.IOS, label: akMT('ios') },
  ];

  const selected = platforms.find((option) => option.value === platform) ?? platforms[0];
  const hasFilter = platform !== ALL_PLATFORMS;

  return (
    <header
      className="mb-3.5 flex w-full flex-col rounded-xs border border-border bg-background"
      data-test-sbom-apps-header
    >
      <div className="flex w-full items-center justify-between px-4.5 py-3.5">
        <div className="flex flex-col gap-0.88">
          <AkTypography variant="h5" tag="h1" data-test-sbom-apps-title>
            {akMT('sbomModule.sbomAppTitle')}
          </AkTypography>

          <AkTypography variant="body2" data-test-sbom-apps-description>
            {akMT('sbomModule.sbomAppDescription')}
          </AkTypography>
        </div>

        <AkButton
          onClick={() => navigation.open({ page: 'inventory' })}
          data-test-sbom-apps-component-inventory-button
        >
          {akMT('sbomModule.componentInventory.title')}
        </AkButton>
      </div>

      <AkDivider color="dark" />

      <div className="flex w-full items-center justify-between px-4.5 py-2.75">
        <div className="flex items-center">
          <AkSelect
            value={String(selected.value)}
            onValueChange={(value) => onPlatformChange(Number(value))}
          >
            <AkSelectTrigger
              aria-label={akMT('platform')}
              className="
                h-8 w-auto gap-0.88 rounded-xs border-border px-2 py-0
                hover:border-border-strong
                [&>svg:last-child]:hidden
              "
              data-test-sbom-apps-platform-select
            >
              <span className="flex items-center gap-1.75">
                <AkIcon name="material-symbols:filter-list" className="size-4.5 text-primary" />

                <AkTypography tag="span" className="text-sm">
                  {akMT('platform')} -
                </AkTypography>
              </span>

              <AkTypography tag="span" fontWeight="medium" className="text-sm">
                {selected.label}
              </AkTypography>
            </AkSelectTrigger>

            <AkSelectContent
              align="start"
              className="min-w-max rounded-xs border-border p-0 **:data-radix-select-viewport:p-0"
            >
              {platforms.map(({ value, label }) => (
                <AkSelectItem
                  key={value}
                  value={String(value)}
                  className="
                    gap-1.75 rounded-none px-2.75 py-1.75
                    focus:bg-hover-light
                    **:data-[slot=select-item-indicator]:hidden
                  "
                >
                  <AkIcon
                    name={
                      value === platform ? 'mdi:radio-button-checked' : 'mdi:radio-button-unchecked'
                    }
                    className={cn('size-5.25', value === platform && 'text-success')}
                  />

                  {label}
                </AkSelectItem>
              ))}
            </AkSelectContent>
          </AkSelect>

          {hasFilter && (
            <Fragment>
              <AkDivider direction="vertical" color="dark" className="ml-2.5 h-8" />

              <AkButton
                variant="text"
                color="textSecondary"
                onClick={() => onPlatformChange(ALL_PLATFORMS)}
                leftIcon={<AkIcon name="material-symbols:close" className="mr-0.75 size-4" />}
                className="ml-1.75 shadow-none hover:text-primary"
                data-test-sbom-apps-clear-filter
              >
                <AkTypography tag="span" className="text-sm underline">
                  {akMT('clearFilter')}
                </AkTypography>
              </AkButton>
            </Fragment>
          )}
        </div>

        <div className="relative w-50">
          <AkIcon
            name="material-symbols:search"
            className="
              pointer-events-none absolute top-1/2 left-2 size-4.5 -translate-y-1/2
              text-foreground-muted
            "
          />

          <AkInput
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder={akMT('searchQuery')}
            aria-label={akMT('searchQuery')}
            wrapperClassName="
              h-8
              [&_[data-slot=input-field]]:h-8 [&_[data-slot=input-field]]:rounded-xs
            "
            className="py-0 pr-0 pl-8 text-sm placeholder:text-sm"
            rightAdornment={
              query && (
                <AkIconButton
                  size="small"
                  aria-label={akMT('clear')}
                  onClick={onQueryClear}
                  data-test-sbom-apps-search-clear
                >
                  <AkIcon name="material-symbols:close" className="text-foreground-muted" />
                </AkIconButton>
              )
            }
            data-test-sbom-apps-search-input
          />
        </div>
      </div>
    </header>
  );
}
