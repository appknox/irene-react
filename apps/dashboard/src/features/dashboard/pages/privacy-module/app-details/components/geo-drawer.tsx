import { akMT } from '@irene/translations/intl';
import { AkDrawer, AkDrawerBody, AkDrawerContent, AkDrawerHeader } from '@irene/ui/ak-drawer';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';

import type { GeoCountry, GeoHost } from '../utils/geo-countries';

interface GeoDrawerProps {
  country: GeoCountry | null;
  onClose: () => void;
}

/**
 * One country in full: its risk and every host the app connects to there.
 *
 * @param props.country - The country to render; `null` closes the drawer.
 * @param props.onClose - Closes the drawer.
 */
export function GeoDrawer({ country, onClose }: Readonly<GeoDrawerProps>) {
  return (
    <AkDrawer open={country !== null} onOpenChange={(open) => !open && onClose()}>
      <AkDrawerContent className="w-160.5" data-test-privacy-geo-drawer>
        <AkDrawerHeader
          title={akMT('privacyModule.serverLocationDetails')}
          closeLabel={akMT('close')}
        />

        <AkDrawerBody noGutter>
          {country?.isHighRisk && (
            <div
              className="flex items-center gap-2 shadow-6"
              data-test-privacy-geo-drawer-risk-note
            >
              <span className="flex h-11 items-center gap-1 bg-danger px-3.5 text-white">
                <AkIcon name="material-symbols:warning" className="size-4.5" />

                <AkTypography color="inherit">{akMT('high')}</AkTypography>
              </span>

              <AkTypography>{akMT('privacyModule.followingDomainsFound')}</AkTypography>
            </div>
          )}

          <div className="flex items-center gap-1 px-5 py-4.5">
            <AkTypography variant="h5" data-test-privacy-geo-drawer-country>
              {country?.name}
            </AkTypography>

            <span className="flex items-center gap-0.75 rounded-xs border border-divider p-1">
              <AkIcon name="material-symbols:language" className="size-3.75" />

              <AkTypography variant="body3" fontWeight="bold" data-test-privacy-geo-drawer-count>
                {country?.hosts.length}
              </AkTypography>
            </span>
          </div>

          <ul className="px-5" data-test-privacy-geo-drawer-hosts>
            {country?.hosts.map((host, index) => (
              <GeoHostCard key={`${host.domain}-${index}`} host={host} />
            ))}
          </ul>
        </AkDrawerBody>
      </AkDrawerContent>
    </AkDrawer>
  );
}

/**
 * One host in this country, with the scan source it was found by.
 *
 * @param props.host - The host and its source.
 */
function GeoHostCard({ host }: Readonly<{ host: GeoHost }>) {
  return (
    <li className="mb-5 border border-border" data-test-privacy-geo-drawer-host>
      <div className="bg-divider py-3 pr-2.5 pl-5">
        <AkTypography variant="h5" fontWeight="medium">
          {host.domain}
        </AkTypography>
      </div>

      <div className="flex flex-col gap-3.75 p-5">
        <div className="flex flex-col gap-1">
          <AkTypography color="textSecondary">{akMT('source')}</AkTypography>

          <AkTypography fontWeight="medium" className="wrap-anywhere">
            {host.source}
          </AkTypography>
        </div>
      </div>
    </li>
  );
}
