import { Link } from '@tanstack/react-router';

import { formatDateTime } from '@irene/translations/date-time';
import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkLink } from '@irene/ui/ak-link';
import { AkNotificationBanner } from '@irene/ui/ak-notification-banner';
import { type ApiSkFakeApp } from '@irene/api/services/storeknox';

import { useSkFakeApp } from '@/relations/storeknox/fake-app';

/**
 * The note above an ignored copy: when it was ignored, and a link to the inventory app when it was
 * added to the inventory. The wording follows the status; the link needs the inventory app's id.
 *
 * @param props.fakeApp - The copy; nothing renders unless it has been ignored.
 */
export function IgnoredBanner({ fakeApp }: Readonly<{ fakeApp: ApiSkFakeApp }>) {
  const { isIgnored, isAddedToInventory: addedToInventory } = useSkFakeApp(fakeApp);

  if (!isIgnored) {
    return null;
  }

  const message = (
    <span className="inline-flex items-center">
      <span>
        {addedToInventory
          ? akMT('storeknox.fakeApps.ignoredBannerIgnoredAndAddedToInventory')
          : akMT('storeknox.fakeApps.ignoredBannerIgnored')}{' '}
        <strong>{formatDateTime(fakeApp.reviewed_on, 'mediumDate')}</strong>
        {addedToInventory && '.'}
      </span>

      {addedToInventory && fakeApp.added_to_inventory_app !== null && (
        <AkLink color="textPrimary" underline="none" asChild>
          <Link
            to="/dashboard/storeknox/inventory-details/$id"
            params={{ id: String(fakeApp.added_to_inventory_app) }}
            className="
              ml-3.5 inline-flex items-center gap-1 rounded-xs bg-neutral-200 px-2 pt-1 pb-1.5
            "
          >
            {akMT('storeknox.viewInInventory')}

            <AkIcon name="material-symbols:arrow-right-alt" className="size-3.5" />
          </Link>
        </AkLink>
      )}
    </span>
  );

  return (
    <AkNotificationBanner
      messages={[
        { id: 'sk-fake-app-ignored', icon: 'material-symbols:warning', color: 'error', message },
      ]}
      role="status"
      data-test-sk-fake-app-ignored-banner
    />
  );
}
