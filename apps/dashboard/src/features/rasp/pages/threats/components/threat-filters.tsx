import { useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';

import { RASP_THREAT_RANGES, RASP_THREAT_SEVERITIES } from '@irene/api/services/rasp';
import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkInput } from '@irene/ui/ak-input';
import { AkTabs, AkTabsList, AkTabsTrigger } from '@irene/ui/ak-tabs';

import { RaspFilterSelect } from '@/features/rasp/components/rasp-filter-select';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { RASP_DETECTIONS, raspDetectionName } from '@/features/rasp/pages/threats/utils';
import { raspAppsOptions } from '@/features/rasp/queries/common';
import { RASP_APP_PLATFORMS } from '@/features/rasp/utils/app-list';

import { useThreatsSearch } from '../use-threats-search';

/**
 * The search field. It shows its own text, since the address follows a
 * keystroke only once the router has navigated and a field that waits for it
 * drops letters; an address that loses its search empties the field.
 */
function ThreatSearch() {
  const { search, changeFilters } = useThreatsSearch();
  const inAddress = search.query ?? '';
  const [text, setText] = useState(inAddress);
  const [seen, setSeen] = useState(inAddress);

  if (seen !== inAddress) {
    setSeen(inAddress);

    if (!inAddress) {
      setText('');
    }
  }

  return (
    <AkInput
      type="search"
      wrapperClassName="w-72"
      aria-label={akMT('rasp.threats.filters.search')}
      placeholder={akMT('rasp.threats.filters.searchPlaceholder')}
      maxLength={128}
      value={text}
      onChange={({ target }) => {
        setText(target.value);
        changeFilters({ query: target.value.trim() || undefined });
      }}
      rightAdornment={
        <AkIcon name="material-symbols:search" className="mr-2 size-4.5 text-foreground-muted" />
      }
    />
  );
}

/** How far back the page looks. */
export function ThreatRange() {
  const { range, changeRange } = useThreatsSearch();

  return (
    <AkTabs
      value={range}
      onValueChange={(next) => {
        const chosen = RASP_THREAT_RANGES.find((offered) => offered === next);

        if (chosen) {
          changeRange(chosen);
        }
      }}
    >
      <AkTabsList variant="segmented" aria-label={akMT('rasp.threats.rangeLabel')}>
        {RASP_THREAT_RANGES.map((offered) => (
          <AkTabsTrigger key={offered} value={offered}>
            {akMT(`rasp.threats.range.${offered}`)}
          </AkTabsTrigger>
        ))}
      </AkTabsList>
    </AkTabs>
  );
}

/**
 * The range and the filters. The app and platform narrow every tab; severity,
 * detection and the search narrow the two lists alone.
 *
 * An app's own page is narrowed to that app already, so it offers neither the
 * app nor the platform.
 *
 * @param props.isList - Whether a list is shown rather than the Overview.
 * @param props.children - A control that comes before the range.
 */
export function ThreatFilters({
  isList,
  children,
}: Readonly<{ isList: boolean; children?: ReactNode }>) {
  const { search, ofApp, changeFilters } = useThreatsSearch();
  const apps = useQuery(raspAppsOptions(useRaspOrganizationId()));
  const appIds = [...new Set(apps.data?.map((app) => app.appId))];

  return (
    <div className="flex flex-wrap items-center gap-3" data-test-rasp-threat-filters>
      {children}

      <ThreatRange />

      {!ofApp && (
        <>
          <RaspFilterSelect
            label={akMT('rasp.threats.filters.app')}
            anyLabel={akMT('rasp.threats.filters.allApps')}
            value={search.app ?? ''}
            options={appIds.map((appId) => ({ value: appId, label: appId }))}
            onChange={(app) => changeFilters({ app: app || undefined })}
          />

          <RaspFilterSelect
            label={akMT('rasp.threats.filters.platform')}
            anyLabel={akMT('rasp.threats.filters.allPlatforms')}
            value={search.platform ?? ''}
            options={RASP_APP_PLATFORMS.map((value) => ({ value, label: akMT(value) }))}
            onChange={(platform) => changeFilters({ platform: platform || undefined })}
          />
        </>
      )}

      {isList && (
        <>
          <RaspFilterSelect
            label={akMT('rasp.threats.filters.severity')}
            anyLabel={akMT('rasp.threats.filters.anySeverity')}
            value={search.severity ?? ''}
            options={RASP_THREAT_SEVERITIES.map((value) => ({
              value,
              label: akMT(`rasp.common.severity.${value}`),
            }))}
            onChange={(severity) => changeFilters({ severity: severity || undefined })}
          />

          <RaspFilterSelect
            label={akMT('rasp.threats.filters.detection')}
            anyLabel={akMT('rasp.threats.filters.anyDetection')}
            value={search.detection ?? ''}
            options={RASP_DETECTIONS.map((value) => ({ value, label: raspDetectionName(value) }))}
            onChange={(detection) => changeFilters({ detection: detection || undefined })}
          />

          <ThreatSearch />
        </>
      )}
    </div>
  );
}
