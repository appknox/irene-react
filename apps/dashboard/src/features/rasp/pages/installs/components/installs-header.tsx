import { linkOptions } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { RaspSectionHeader } from '@/features/rasp/components/rasp-section-header';
import { RaspSectionTabs } from '@/features/rasp/components/rasp-section-tabs';
import type { RaspFreshnessState } from '@/features/rasp/utils/freshness';

/**
 * The tabs of the Installs section: the registry, the quarantine and the
 * fleet's health, each its own route.
 *
 * @returns The tabs, in order.
 */
const installsTabs = () => [
  {
    id: 'installs',
    label: akMT('rasp.installs.tabs.installs'),
    link: linkOptions({ to: '/dashboard/rasp/installs' }),
  },
  {
    id: 'quarantine',
    label: akMT('rasp.installs.tabs.quarantine'),
    link: linkOptions({ to: '/dashboard/rasp/installs/quarantine' }),
  },
  {
    id: 'health',
    label: akMT('rasp.installs.tabs.health'),
    link: linkOptions({ to: '/dashboard/rasp/installs/health' }),
  },
];

/**
 * The head of every Installs tab: the section's title and subtitle, the open
 * tab's freshness, and the tab row under them.
 *
 * @param props.freshness - The open tab's data, from `raspFreshnessOf`.
 */
export function RaspInstallsHeader({ freshness }: Readonly<{ freshness: RaspFreshnessState }>) {
  return (
    <>
      <RaspSectionHeader
        title={akMT('rasp.installs.title')}
        subtitle={akMT('rasp.installs.subtitle')}
        freshness={freshness}
      />

      <RaspSectionTabs label={akMT('rasp.installs.sections')} tabs={installsTabs()} />
    </>
  );
}
