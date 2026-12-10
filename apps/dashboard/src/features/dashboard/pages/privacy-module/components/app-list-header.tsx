import { Fragment } from 'react';

import { AkSelect, AkSelectContent, AkSelectItem, AkSelectTrigger } from '@irene/ui/ak-select';

import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkInput } from '@irene/ui/ak-input';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';

import { useOrganization } from '@/hooks/use-organization';

import { ALL_PLATFORMS } from '../list-params';

interface AppListHeaderProps {
  query: string;
  onQueryChange: (query: string) => void;
  platform: number;
  onPlatformChange: (platform: number) => void;
  onOpenSettings: () => void;
}

/**
 * What the page is, and the two ways of narrowing the list below it.
 *
 * The search box holds the text as typed; the page debounces it before asking
 * the server, so a reader is never a keystroke ahead of the rows.
 *
 * @param props.query - The package name being searched for.
 * @param props.onQueryChange - Called with the text as it is typed.
 * @param props.platform - The platform the list is filtered to.
 * @param props.onPlatformChange - Called with the platform chosen.
 * @param props.onOpenSettings - Opens what the scans look for, which only an owner may change.
 */
export function AppListHeader({
  query,
  onQueryChange,
  platform,
  onPlatformChange,
  onOpenSettings,
}: Readonly<AppListHeaderProps>) {
  const isOwner = useOrganization().isOwner();

  const platforms = [
    { value: ALL_PLATFORMS, label: akMT('all') },
    { value: ENUMS.PLATFORM.ANDROID, label: akMT('android') },
    { value: ENUMS.PLATFORM.IOS, label: akMT('iOS') },
  ];

  const selectedPlatform = platforms.find((option) => option.value === platform) ?? platforms[0];
  const isFiltered = platform !== ALL_PLATFORMS;

  return (
    <header className="flex w-full flex-col" data-test-privacy-app-list-header>
      <div className="flex w-full flex-wrap items-center justify-between gap-2.5 px-4.5 py-3.5">
        <div className="flex flex-col gap-1">
          <AkTypography tag="h1" fontWeight="bold" data-test-privacy-app-list-heading>
            {akMT('privacyModule.title')}
          </AkTypography>

          <AkTypography color="textSecondary">{akMT('privacyModule.description')}</AkTypography>
        </div>

        <div className="flex items-center">
          <div className="relative w-50">
            {/*
              The mark sits over the field's leading edge, where the field itself
              carries no slot for one, and the text is padded clear of it.
            */}
            <AkIcon
              name="material-symbols:search"
              className={`
                pointer-events-none absolute top-1/2 left-2 size-4.5 -translate-y-1/2
                text-foreground-muted
              `}
            />

            <AkInput
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder={akMT('searchQuery')}
              aria-label={akMT('searchQuery')}
              /* The box drawn around the field is what carries the height, not the wrapper. */
              wrapperClassName={`
                h-8
                [&_[data-slot=input-field]]:h-8 [&_[data-slot=input-field]]:rounded-xs
                [&_[data-slot=input-field]]:border-border-strong
                [&_[data-slot=input-field]]:shadow-none
              `}
              className="py-0 pr-0 pl-8 text-sm placeholder:text-sm"
              rightAdornment={
                query && (
                  <AkIconButton
                    size="small"
                    onClick={() => onQueryChange('')}
                    aria-label={akMT('clear')}
                    className="mr-0.75 text-foreground-muted"
                    data-test-privacy-app-list-search-clear
                  >
                    <AkIcon name="material-symbols:close" className="size-4.5" />
                  </AkIconButton>
                )
              }
              data-test-privacy-app-list-search
            />
          </div>

          {isOwner && (
            <AkIconButton
              variant="outlined"
              size="small"
              onClick={onOpenSettings}
              aria-label={akMT('privacyModule.settings')}
              className="ml-1.75 size-8 [&_svg]:size-4.5"
              data-test-privacy-app-list-settings
            >
              <AkIcon name="material-symbols:settings" />
            </AkIconButton>
          )}
        </div>
      </div>

      <AkDivider color="dark" />

      <div className="flex items-center px-4.5 py-2.75">
        <AkSelect
          value={String(platform)}
          onValueChange={(value) => onPlatformChange(Number(value))}
        >
          <AkSelectTrigger
            aria-label={akMT('platform')}
            /* The filter names what it filters, so the caret beside it is dropped. */
            className={`
              h-8 gap-1 rounded-xs border-border px-2 py-0
              hover:border-border-strong
              [&>svg:last-child]:hidden
            `}
            data-test-privacy-app-list-platform-filter
          >
            <span className="flex items-center gap-1.75">
              <AkIcon name="material-symbols:filter-list" className="size-4.5 text-primary" />

              <AkTypography tag="span" className="text-sm">
                {akMT('platform')} -
              </AkTypography>
            </span>

            <AkTypography tag="span" fontWeight="medium" className="text-sm">
              {selectedPlatform?.label}
            </AkTypography>
          </AkSelectTrigger>

          <AkSelectContent
            align="start"
            /* Named because a bare border takes the text colour, not the border token. */
            className="min-w-max rounded-xs border-border p-0 [&_[data-radix-select-viewport]]:p-0"
          >
            {platforms.map(({ value, label }) => (
              <AkSelectItem
                key={value}
                value={String(value)}
                className={`
                  gap-1.75 rounded-none border-divider px-2.5 py-1.75
                  not-last:border-b
                  focus:bg-hover-light
                  [&_[data-slot=select-item-indicator]]:hidden
                `}
              >
                {/* The ring states which platform the list is filtered to, as irene's does. */}
                <AkIcon
                  name={
                    value === platform
                      ? 'mdi:radio-button-checked'
                      : 'mdi:radio-button-unchecked'
                  }
                  className={cn('size-5.25', value === platform && 'text-success')}
                />

                {label}
              </AkSelectItem>
            ))}
          </AkSelectContent>
        </AkSelect>

        {isFiltered && (
          <Fragment>
            <AkDivider direction="vertical" color="dark" className="ml-2.5 h-8" />

            <AkButton
              variant="text"
              color="textSecondary"
              onClick={() => onPlatformChange(ALL_PLATFORMS)}
              leftIcon={<AkIcon name="material-symbols:close" className="size-4" />}
              className={`
                ml-2.5 h-auto min-w-20 gap-2.5 rounded-xs px-2.5 py-1.5 text-sm underline
                hover:text-primary
              `}
              data-test-privacy-app-list-clear-filter
            >
              {akMT('clearFilter')}
            </AkButton>
          </Fragment>
        )}
      </div>
    </header>
  );
}
