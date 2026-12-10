import { akMT } from '@irene/translations/intl';
import { AkDrawer, AkDrawerBody, AkDrawerContent, AkDrawerHeader } from '@irene/ui/ak-drawer';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';

import type { GeoCountry } from '../geo';

interface GeoDrawerProps {
  country: GeoCountry | null;
  onClose: () => void;
}

/**
 * One country in full: how it is regarded, and every host reached in it.
 *
 * @param props.country - The country being read; nothing closes the panel.
 * @param props.onClose - Closes the panel.
 */
export function GeoDrawer({ country, onClose }: Readonly<GeoDrawerProps>) {
  return (
    <AkDrawer open={country !== null} onOpenChange={(open) => !open && onClose()}>
      <AkDrawerContent className="w-120" data-test-privacy-geo-drawer>
        <AkDrawerHeader
          title={akMT('privacyModule.serverLocationDetails')}
          closeLabel={String(akMT('close'))}
        />

        <AkDrawerBody noGutter>
          {country?.isHighRisk && (
            <div
              className="flex items-center gap-2 bg-danger-surface px-5 py-3"
              data-test-privacy-geo-drawer-risk-note
            >
              <span className="flex items-center gap-1 text-danger">
                <AkIcon name="material-symbols:warning" className="size-4.5" />

                <AkTypography color="inherit">{akMT('high')}</AkTypography>
              </span>

              <AkTypography>{akMT('privacyModule.followingDomainsFound')}</AkTypography>
            </div>
          )}

          <div className="flex items-center gap-3 px-5 py-4">
            <AkTypography variant="h5" data-test-privacy-geo-drawer-country>
              {country?.name}
            </AkTypography>

            <span className="flex items-center gap-1 text-foreground-muted">
              <AkIcon name="material-symbols:language" className="size-4" />

              <AkTypography variant="body2" color="inherit" data-test-privacy-geo-drawer-count>
                {country?.hosts.length}
              </AkTypography>
            </span>
          </div>

          <ul data-test-privacy-geo-drawer-hosts>
            {country?.hosts.map((host, index) => (
              <li
                key={`${host.domain}-${index}`}
                className="flex flex-col gap-2 border-t border-divider px-5 py-3"
                data-test-privacy-geo-drawer-host
              >
                <AkTypography variant="h5" fontWeight="medium">
                  {host.domain}
                </AkTypography>

                <div className="flex flex-col gap-1">
                  <AkTypography color="textSecondary">{akMT('source')}</AkTypography>

                  <AkTypography fontWeight="medium" className="break-all">
                    {host.source}
                  </AkTypography>
                </div>
              </li>
            ))}
          </ul>
        </AkDrawerBody>
      </AkDrawerContent>
    </AkDrawer>
  );
}
