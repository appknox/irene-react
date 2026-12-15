import { akMT } from '@irene/translations/intl';
import { AkChip } from '@irene/ui/ak-chip';
import { AkTabs, AkTabsBadge, AkTabsList, AkTabsTrigger } from '@irene/ui/ak-tabs';
import { cn } from '@irene/ui/cn';

import { UnreadMark } from '../../components/unread-mark';
import { PRIVACY_TABS, type PrivacyTab } from '../utils/findings-tabs';

interface DetailsTabsProps {
  tab: PrivacyTab;
  onTabChange: (tab: PrivacyTab) => void;
  counts: { trackers: number; permissions: number; geo: number; pii: number };
  badges: { geo: boolean; pii: boolean };
  unread: { geo: boolean; pii: boolean };
  isPiiShown: boolean;
}

/**
 * The four sets of findings, and how many each holds.
 *
 * A badge is drawn only where the scan behind it produced something to count:
 * a zero where nothing ran would read as "none found", which is a different
 * thing from "not looked for".
 *
 * @param props.tab - Which set is being read.
 * @param props.onTabChange - Called with the set chosen.
 * @param props.counts - How many findings each set holds.
 * @param props.badges - Whether the two scans that can be absent produced findings.
 * @param props.unread - Which sets have changed since the reader last looked.
 * @param props.isPiiShown - Whether personal-data detection is on for this organization.
 */
export function DetailsTabs({
  tab,
  onTabChange,
  counts,
  badges,
  unread,
  isPiiShown,
}: Readonly<DetailsTabsProps>) {
  return (
    <AkTabs value={tab} onValueChange={(value) => onTabChange(value as PrivacyTab)}>
      <AkTabsList variant="shadow" data-test-privacy-details-tabs>
        <AkTabsTrigger value={PRIVACY_TABS.trackers} data-test-privacy-tab-trackers>
          {akMT('privacyModule.trackers')}

          <AkTabsBadge>{counts.trackers}</AkTabsBadge>
        </AkTabsTrigger>

        <AkTabsTrigger value={PRIVACY_TABS.dangerPerms} data-test-privacy-tab-danger-perms>
          {akMT('privacyModule.dangerPerms')}

          <AkTabsBadge>{counts.permissions}</AkTabsBadge>
        </AkTabsTrigger>

        <AkTabsTrigger value={PRIVACY_TABS.serverLocations} data-test-privacy-tab-server-locations>
          {unread.geo && <UnreadMark isUnread className="mr-1" />}

          {akMT('privacyModule.serverLocation')}

          {badges.geo && <AkTabsBadge>{counts.geo}</AkTabsBadge>}
        </AkTabsTrigger>

        {isPiiShown && (
          <AkTabsTrigger value={PRIVACY_TABS.pii} data-test-privacy-tab-pii>
            {unread.pii && <UnreadMark isUnread className="mr-1" />}

            {akMT('privacyModule.pii')}

            {badges.pii && <AkTabsBadge>{counts.pii}</AkTabsBadge>}

            <AkChip
              variant="outlined"
              size="small"
              label={akMT('beta')}
              className={cn(
                'ml-2.5 h-5',
                tab === PRIVACY_TABS.pii
                  ? 'border-beta-surface bg-beta-surface text-beta'
                  : 'border-neutral-200 bg-neutral-200 text-foreground-muted'
              )}
            />
          </AkTabsTrigger>
        )}
      </AkTabsList>
    </AkTabs>
  );
}
