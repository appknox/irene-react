import { redirect } from '@tanstack/react-router';

import { AccountSettingsLayout } from '@/features/account-settings';
import { CyodSettingsPage } from '@/features/account-settings/pages/cyod-settings';
import { DeveloperSettingsPage } from '@/features/account-settings/pages/developer-settings';
import { GeneralSettingsPage } from '@/features/account-settings/pages/general';
import { NotificationSettingsPage } from '@/features/account-settings/pages/notification-settings';
import { SecuritySettingsPage } from '@/features/account-settings/pages/security';

import { createEmbeddedScreen } from '../create-screen';

/** The address every tab of the screen sits under. */
const SETTINGS_BASE = '/dashboard/settings';

/** The tab it opens when the address names none of its own. */
const DEFAULT_TAB = `${SETTINGS_BASE}/general`;

/**
 * Account settings, as a screen drawn inside the host's own route.
 *
 * The host serves every tab from that one route, so `hostRouteOf` is left at
 * its default: moving between tabs replaces the address rather than pushing it,
 * and Back leaves the screen instead of stepping through the tabs.
 *
 * No tab names the browser tab, so the title the host set is what stays.
 */
export const AccountSettings = createEmbeddedScreen({
  basePath: SETTINGS_BASE,
  defaultPath: DEFAULT_TAB,
  layout: AccountSettingsLayout,

  pages: [
    /* The screen has no landing pane; asked for the base alone, it opens the general tab. */
    {
      path: '/',
      beforeLoad: () => {
        throw redirect({ to: DEFAULT_TAB, replace: true });
      },
    },

    { path: 'general', component: GeneralSettingsPage },
    { path: 'security', component: SecuritySettingsPage },
    { path: 'developersettings', component: DeveloperSettingsPage },
    { path: 'cyod-settings', component: CyodSettingsPage },
    { path: 'notification-settings', component: NotificationSettingsPage },
  ],
});
