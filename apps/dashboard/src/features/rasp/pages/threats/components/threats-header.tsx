import { linkOptions } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { RaspSectionHeader } from '@/features/rasp/components/rasp-section-header';
import { RaspSectionTabs } from '@/features/rasp/components/rasp-section-tabs';
import type { RaspFreshnessState } from '@/features/rasp/utils/freshness';

/**
 * The head of both Threats tabs: the section's one title and subtitle, the
 * freshness of the tab's own data, and the Events and Patterns tabs.
 *
 * @param props.freshness - The open tab's freshness, from `raspFreshnessOf`.
 */
export function RaspThreatsHeader({ freshness }: Readonly<{ freshness: RaspFreshnessState }>) {
  return (
    <>
      <RaspSectionHeader
        title={akMT('rasp.threats.title')}
        subtitle={akMT('rasp.threats.subtitle')}
        freshness={freshness}
      />

      <RaspSectionTabs
        label={akMT('rasp.threats.sections')}
        tabs={[
          {
            id: 'events',
            label: akMT('rasp.threats.tabs.events'),
            link: linkOptions({ to: '/dashboard/rasp/threats' }),
          },
          {
            id: 'patterns',
            label: akMT('rasp.threats.tabs.patterns'),
            link: linkOptions({ to: '/dashboard/rasp/threats/patterns' }),
          },
        ]}
      />
    </>
  );
}
