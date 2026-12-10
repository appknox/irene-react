import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import PrivacyUploadIllustration from '@irene/ui/svgs/privacy-upload.svg?react';
import type { ApiPrivacyScanRequest } from '@irene/api/services/privacy';

import { geoDataOptions, hasScanFindings } from '@/queries/privacy';

import { PrivacyLoader } from '../../components/privacy-loader';
import { PrivacyStatus } from '../../components/privacy-status';
import { toGeoCountry, type GeoCountry } from '../geo';

import { GeoDrawer } from './geo-drawer';
import { GeoMap } from './geo-map';
import { GeoTable } from './geo-table';

interface GeoTabProps {
  request?: ApiPrivacyScanRequest;
}

/**
 * Where in the world the app sends data.
 *
 * The same findings read two ways: a map, for whether anything lands somewhere
 * unexpected, and a table, for which countries and how many hosts in each.
 *
 * @param props.request - The server-location scan, absent until it has been read.
 */
export function GeoTab({ request }: Readonly<GeoTabProps>) {
  const [isMapView, setIsMapView] = useState(true);
  const [selected, setSelected] = useState<GeoCountry | null>(null);

  const { data: locations, isPending } = useQuery(
    geoDataOptions(request?.id, hasScanFindings(request?.status))
  );

  const countries = useMemo(() => (locations?.items ?? []).map(toGeoCountry), [locations]);

  if (request && isPending && hasScanFindings(request.status)) {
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
    <div className="flex flex-col gap-3 p-3" data-test-privacy-geo-tab>
      <div className="flex flex-wrap items-center justify-between gap-2">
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
              aria-label={String(akMT('privacyModule.mapView'))}
              className="rounded-r-none"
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
              aria-label={String(akMT('privacyModule.tableView'))}
              className="rounded-l-none border-l-0"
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
        <GeoMap countries={countries} onSelect={setSelected} />
      ) : (
        <GeoTable countries={countries} onSelect={setSelected} />
      )}

      <GeoDrawer country={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
