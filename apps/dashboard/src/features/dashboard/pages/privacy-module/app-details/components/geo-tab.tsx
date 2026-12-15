import { useQuery } from '@tanstack/react-query';
import { lazy, Suspense, useMemo, useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';
import PrivacyUploadIllustration from '@irene/ui/svgs/privacy-upload.svg?react';
import type { ApiPrivacyScanRequest } from '@irene/api/services/privacy';

import { geoDataOptions, hasScanFindings } from '@/queries/privacy';

import { PrivacyLoader } from '../../components/privacy-loader';
import { PrivacyStatus } from '../../components/privacy-status';
import { toGeoCountry, type GeoCountry } from '../utils/geo-countries';
import { GeoDrawer } from './geo-drawer';
import { GeoTable } from './geo-table';

/*
  The map carries the world's outlines and the code that projects them, neither
  of which the table view reads, so the chunk is fetched the first time the map
  is drawn rather than with the page.
*/
const GeoMap = lazy(async () => ({
  default: (await import('./geo-map')).GeoMap,
}));

interface GeoTabProps {
  request?: ApiPrivacyScanRequest;
  isRequestPending?: boolean;
}

/**
 * Where in the world the app sends data.
 *
 * The same findings read two ways: a map, for whether anything lands somewhere
 * unexpected, and a table, for which countries and how many hosts in each.
 *
 * @param props.request - The server-location scan, absent until it has been read.
 * @param props.isRequestPending - Whether the scan itself is still being read.
 */
export function GeoTab({ request, isRequestPending }: Readonly<GeoTabProps>) {
  const [isMapView, setIsMapView] = useState(true);
  const [selected, setSelected] = useState<GeoCountry | null>(null);

  const { data: locations, isPending } = useQuery(
    geoDataOptions(request?.id, hasScanFindings(request?.status))
  );

  const countries = useMemo(() => (locations?.items ?? []).map(toGeoCountry), [locations]);

  if (isRequestPending || (request && isPending && hasScanFindings(request.status))) {
    return <PrivacyLoader />;
  }

  if (!request || countries.length === 0) {
    return (
      <PrivacyStatus
        illustration={<PrivacyUploadIllustration />}
        heading={akMT('privacyModule.serverLocation')}
        description={akMT('privacyModule.serverLocationReupload')}
      />
    );
  }

  return (
    <div className="flex flex-col" data-test-privacy-geo-tab>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-4">
        <AkTypography data-test-privacy-geo-description>
          {akMT('privacyModule.serverLocationDescPart1')}{' '}
          {akMT('privacyModule.serverLocationDescHighRisk')}{' '}
          {akMT('privacyModule.serverLocationDescPart2')}
        </AkTypography>

        <div className="flex">
          <AkTooltip title={akMT('privacyModule.mapView')} side="bottom" arrow>
            <AkIconButton
              variant="outlined"
              onClick={() => setIsMapView(true)}
              aria-pressed={isMapView}
              aria-label={akMT('privacyModule.mapView')}
              className={cn(
                'rounded-r-none border-r-0 border-border hover:shadow-none',
                isMapView && 'bg-primary/10 hover:bg-primary/10'
              )}
              data-test-privacy-geo-map-view
            >
              <AkIcon
                name="material-symbols:distance"
                className={isMapView ? 'text-primary' : undefined}
              />
            </AkIconButton>
          </AkTooltip>

          <AkTooltip title={akMT('privacyModule.tableView')} side="bottom" arrow>
            <AkIconButton
              variant="outlined"
              onClick={() => setIsMapView(false)}
              aria-pressed={!isMapView}
              aria-label={akMT('privacyModule.tableView')}
              className={cn(
                'rounded-l-none border-border hover:shadow-none',
                !isMapView && 'bg-primary/10 hover:bg-primary/10'
              )}
              data-test-privacy-geo-table-view
            >
              <AkIcon
                name="material-symbols:format-list-bulleted"
                className={isMapView ? undefined : 'text-primary'}
              />
            </AkIconButton>
          </AkTooltip>
        </div>
      </div>

      {isMapView ? (
        <div className="p-10">
          <Suspense fallback={<PrivacyLoader />}>
            <GeoMap countries={countries} onSelect={setSelected} />
          </Suspense>
        </div>
      ) : (
        <GeoTable countries={countries} onSelect={setSelected} />
      )}

      <GeoDrawer country={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
