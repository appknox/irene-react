import { AkMessageTranslate } from '@irene/translations/ak-message-translate';
import { formatDateTime } from '@irene/translations/date-time';
import { akMT } from '@irene/translations/intl';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkSkeleton } from '@irene/ui/ak-skeleton';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiSkApp } from '@irene/api/services/storeknox';

import { useSkApp } from '@/relations/storeknox/sk-app';

/**
 * Who asked for an app: the member's email for a manual search, or "System"
 * for one auto-discovery found. The time and source are behind the info icon.
 *
 * @param props.app - Absent while its row loads.
 */
export function RequestedByCell({ app }: Readonly<{ app?: ApiSkApp }>) {
  const { requester, isManuallyAdded: isManual } = useSkApp(app, { requester: true });

  if (!app) {
    return <AkSkeleton width="120px" height="16px" />;
  }

  return (
    <div className="flex items-center gap-1">
      <AkTypography noWrap data-test-sk-requested-by>
        {isManual ? requester?.email : akMT('system')}
      </AkTypography>

      <AkTooltip
        color="light"
        arrow
        side="bottom"
        title={
          <div className="p-2">
            <div className="mb-1 flex flex-col gap-1">
              <AkTypography color="inherit" fontWeight="medium">
                <AkMessageTranslate id="requestedOn" />
              </AkTypography>

              <AkTypography color="inherit">
                {formatDateTime(app.added_on, 'longDateTime')}
              </AkTypography>
            </div>

            <AkDivider color="dark" className="my-2" />

            <div className="mt-1 flex flex-col gap-1">
              <AkTypography color="inherit" fontWeight="medium">
                <AkMessageTranslate id="type" />
              </AkTypography>

              <AkTypography color="inherit">
                {isManual ? akMT('storeknox.manualDiscovery') : akMT('storeknox.autoDiscovery')}
              </AkTypography>
            </div>
          </div>
        }
      >
        <button type="button" className="inline-flex" aria-label={akMT('requestedOn')}>
          <AkIcon name="material-symbols:info" className="size-4 text-foreground-muted" />
        </button>
      </AkTooltip>
    </div>
  );
}
