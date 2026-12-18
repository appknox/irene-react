import { linkOptions, Outlet } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { RaspPage } from '@/features/rasp/components/rasp-page';
import { RaspSectionHeader } from '@/features/rasp/components/rasp-section-header';
import { RaspSectionTabs } from '@/features/rasp/components/rasp-section-tabs';

/**
 * The tabs of Settings, each its own route.
 *
 * @returns The tabs, in order.
 */
const settingsTabs = () => [
  {
    id: 'sdk-enrollment',
    label: akMT('rasp.settings.tabs.sdkEnrollment'),
    link: linkOptions({ to: '/dashboard/rasp/settings' }),
  },
  {
    id: 'licensing',
    label: akMT('rasp.settings.tabs.licensing'),
    link: linkOptions({ to: '/dashboard/rasp/settings/licensing' }),
  },
  {
    id: 'audit',
    label: akMT('rasp.settings.tabs.audit'),
    link: linkOptions({ to: '/dashboard/rasp/settings/audit' }),
  },
  {
    id: 'evaluations',
    label: akMT('rasp.settings.tabs.evaluations'),
    link: linkOptions({ to: '/dashboard/rasp/settings/evaluations' }),
  },
];

/**
 * Settings: the section's header and tabs around whichever tab is open. It is
 * not a data section, so the header carries no freshness (STANDARDS.md 3).
 */
export function RaspSettingsLayout() {
  return (
    <RaspPage>
      <RaspSectionHeader
        title={akMT('rasp.settings.title')}
        subtitle={akMT('rasp.settings.subtitle')}
      />

      <RaspSectionTabs label={akMT('rasp.settings.sections')} tabs={settingsTabs()} />

      <Outlet />
    </RaspPage>
  );
}
