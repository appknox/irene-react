import { linkOptions, Outlet } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { RaspPage } from '@/features/rasp/components/rasp-page';
import { RaspSectionHeader } from '@/features/rasp/components/rasp-section-header';
import { RaspSectionTabs } from '@/features/rasp/components/rasp-section-tabs';

/**
 * The tabs of the Policy section. The app the member is working on travels
 * with them, so Messages opens on the app the policy was open on.
 *
 * @param app - The app in the address, if any.
 * @returns The tabs, in order.
 */
const policyTabs = (app: string | undefined) => {
  const search = app ? { app } : {};

  return [
    {
      id: 'policy',
      label: akMT('rasp.policy.tabs.policy'),
      link: linkOptions({ to: '/dashboard/rasp/policy', search }),
    },
    {
      id: 'messages',
      label: akMT('rasp.policy.tabs.messages'),
      link: linkOptions({ to: '/dashboard/rasp/policy/messages', search }),
    },
    {
      id: 'default',
      label: akMT('rasp.policy.tabs.default'),
      link: linkOptions({ to: '/dashboard/rasp/policy/default', search }),
    },
  ];
};

/**
 * The Policy section: one header for its three tabs, the tabs, and the tab
 * that is open. It has no freshness indicator: what it shows is what the
 * member is editing, not a stream.
 *
 * @param props.app - The app in the address (`?app=`), which the tabs keep.
 */
export function RaspPolicyLayout({ app }: Readonly<{ app?: string }>) {
  return (
    <RaspPage>
      <RaspSectionHeader
        title={akMT('rasp.policy.title')}
        subtitle={akMT('rasp.policy.subtitle')}
      />

      <RaspSectionTabs label={akMT('rasp.policy.sections')} tabs={policyTabs(app)} />

      <Outlet />
    </RaspPage>
  );
}
