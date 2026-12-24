import { formatDateTime } from '@irene/translations/date-time';
import { akMT } from '@irene/translations/intl';
import { AkNotificationBanner } from '@irene/ui/ak-notification-banner';
import { isArchived, isDecommissioned, useSkApp } from '@/relations/storeknox/sk-app';
import { type ApiSkInventoryApp } from '@irene/api/services/storeknox';

/** The banner's message, decommissioned first, then archived, then monitoring off. */
function _bannerMessage(app: ApiSkInventoryApp) {
  if (isDecommissioned(app)) {
    return app.decommissioned_on
      ? akMT('storeknox.decommissionedBannerMessage', {
          decommissionedDate: formatDateTime(app.decommissioned_on, 'mediumDate'),
        })
      : akMT('storeknox.decommissionedBannerMessageNoDate');
  }

  if (isArchived(app)) {
    return akMT('storeknox.archivedBannerMessage', {
      archivedDate: formatDateTime(app.archived_on, 'mediumDate'),
      unarchiveDate: formatDateTime(app.unarchive_available_on, 'mediumDate'),
    });
  }

  return akMT('storeknox.monitoringDisabledBannerMessage');
}

/** The warning above an app's details when it is decommissioned, archived or has monitoring off. */
export function DetailsBanner({ app }: Readonly<{ app: ApiSkInventoryApp }>) {
  const { showsDetailsBanner } = useSkApp(app);

  if (!showsDetailsBanner) {
    return null;
  }

  return (
    <AkNotificationBanner
      messages={[
        {
          id: 'sk-details-banner',
          icon: 'material-symbols:warning',
          color: 'error',
          message: _bannerMessage(app),
        },
      ]}
      role="status"
      data-test-sk-details-banner
    />
  );
}
