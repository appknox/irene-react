import { akMT } from '@irene/translations/intl';
import type { IconName } from '@irene/ui/icons/sets';
import type { SideNavItemDefinition } from '@/components/side-nav/nav-item';
import type { FileRouteTypes } from '@/routeTree.gen';

/* Every page beneath RASP, read from the generated tree. */
export type RaspNavRoute = Extract<FileRouteTypes['to'], `/dashboard/rasp/${string}`>;

/** One entry in the RASP navigation, narrowed to the routes it leads to. */
export interface RaspNavItem extends SideNavItemDefinition {
  icon: IconName;
  to: RaspNavRoute;
}

/**
 * The RASP navigation, which is its own product's rather than the dashboard's.
 *
 * Every page comes with the product, so the list is fixed. It is built rather
 * than written inline so the labels follow the active locale.
 *
 * @returns One entry per page RASP offers, in the order they are shown.
 */
export function buildRaspNavItems(): RaspNavItem[] {
  return [
    {
      id: 'rasp-apps',
      label: akMT('rasp.apps.title'),
      icon: 'material-symbols:inventory-2',
      to: '/dashboard/rasp/apps',
    },
    {
      id: 'rasp-threats',
      label: akMT('rasp.threats.title'),
      icon: 'material-symbols:shield',
      to: '/dashboard/rasp/threats',
    },
    {
      id: 'rasp-installs',
      label: akMT('rasp.installs.title'),
      icon: 'material-symbols:mobile',
      to: '/dashboard/rasp/installs',
    },
    {
      id: 'rasp-policy',
      label: akMT('rasp.policy.title'),
      icon: 'material-symbols:assignment',
      to: '/dashboard/rasp/policy',
    },
    {
      id: 'rasp-approvals',
      label: akMT('rasp.approvals.title'),
      icon: 'material-symbols:beenhere',
      to: '/dashboard/rasp/approvals',
    },
    {
      id: 'rasp-integrations',
      label: akMT('rasp.integrations.title'),
      icon: 'material-symbols:integration-instructions',
      to: '/dashboard/rasp/integrations',
    },
    {
      id: 'rasp-assistant',
      label: akMT('rasp.assistant.title'),
      icon: 'material-symbols:auto-awesome',
      to: '/dashboard/rasp/assistant',
    },
    {
      id: 'rasp-settings',
      label: akMT('rasp.settings.title'),
      icon: 'material-symbols:settings',
      to: '/dashboard/rasp/settings',
    },
  ];
}
