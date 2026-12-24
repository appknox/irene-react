import type { QueryClient } from '@tanstack/react-query';

import { configurationStore } from '@irene/api/stores/configuration';
import { organizationStore } from '@irene/api/stores/organization';
import { vulnerabilityStore } from '@irene/api/stores/vulnerability';
import { isPluginEnabled } from '@irene/config';
import { akMT, setLocale } from '@irene/translations/intl';
import { isSupportedLocale, storeLocale } from '@irene/translations/locale';
import { akNotify } from '@irene/ui/notify';
import type { ApiOrganization } from '@irene/api/services/organization';
import type { ApiUser } from '@irene/api/services/user';
import type { ApiPage } from '@irene/api/utils/pagination';

import {
  organizationMembershipOptions,
  organizationMeOptions,
  organizationsOptions,
  storeknoxOrganizationOptions,
} from '@/queries/organization';

import { dashboardConfigurationOptions } from '@/queries/configuration';
import { userOptions } from '@/queries/user';
import { vulnerabilitiesOptions } from '@/queries/vulnerability';
import { installFreshchat } from '@/scripts/freshchat';
import { installFreshdesk } from '@/scripts/freshdesk';
import { identifyForProductGuides, installProductGuides } from '@/scripts/pendo';

/**
 * Records the organization the account works in, and its standing there.
 *
 * An account belongs to one organization in practice, and the first is the one
 * the product shows. An account with none is told so and left where it is.
 *
 * @param queryClient - The cache to load through.
 * @param organizations - The organizations the account belongs to.
 */
async function _selectOrganization(
  queryClient: QueryClient,
  organizations: ApiPage<ApiOrganization>,
  userId: number
) {
  const [selected] = organizations.items;

  if (!selected) {
    akNotify.error(akMT('organizationMissingContactSupport'));

    return;
  }

  // This loads more information about the user and their organization membership.
  const [me] = await Promise.all([
    queryClient.query(organizationMeOptions(selected.id)),
    queryClient.query(organizationMembershipOptions(selected.id, userId)),
  ]);

  organizationStore.getState().select(selected, me);
}

/**
 * Warms the StoreKnox organization, tolerating a deployment without one.
 *
 * @param queryClient - The cache to load through.
 */
async function _loadStoreknoxOrganization(queryClient: QueryClient) {
  try {
    await queryClient.query(storeknoxOrganizationOptions());
  } catch {
    // A deployment without StoreKnox does nothing.
  }
}

/**
 * Renders the interface in the account's own language, which outranks whatever
 * the browser was last set to and replaces it, so the next signed-out page
 * opens in the same language.
 *
 * @param user - The signed-in account.
 */
async function _applyUserLocale(user: ApiUser) {
  if (isSupportedLocale(user.lang)) {
    storeLocale(user.lang);

    await setLocale(user.lang);
  }
}

/**
 * Loads the product guides and tells them who is reading, where the install runs them.
 *
 * @param user - The signed-in account.
 */
function _installProductGuides(user: ApiUser) {
  if (!isPluginEnabled('IRENE_ENABLE_PENDO')) {
    return;
  }

  const pendoKey = configurationStore.getState().integrationData.pendo_key;
  installProductGuides(pendoKey);

  /* An account with no address on record still gets the agent, unnamed. */
  if (user.email) {
    identifyForProductGuides({ id: user.id, email: user.email });
  }
}

/**
 * Installs the chat widget for this account, where the install has chat at all.
 *
 * It is installed here rather than in the navigation so a conversation survives
 * a move between pages, and the navigation only opens it.
 *
 * @param user - The account the conversation belongs to.
 */
function _installChatSupport(user: ApiUser) {
  const organizationName = organizationStore.getState().selected?.name;

  if (!user.freshchat_hash || !organizationName) {
    return;
  }

  installFreshchat(configurationStore.getState().freshchatKey(), {
    firstName: user.first_name,
    lastName: user.last_name,
    email: user.email ?? '',
    organizationName,
    hash: user.freshchat_hash,
  });
}

/**
 * Loads what a screen cannot be drawn without: the organization, and what this
 * account may do in it.
 *
 * Which sections of a screen exist at all turns on this, so it is the one wait
 * a screen has to sit through. Everything else follows it in the background.
 *
 * This is what a route guard that reads `organizationStore` calls, rather than
 * `setupUserAndOrgContext`. A guard re-runs on every navigation within its
 * subtree, and the full setup also switches the locale and installs the chat
 * and guide widgets, which holds the previous page on screen while they settle.
 * The three queries here are cached for the session, so a repeat call awaits no
 * request.
 *
 * @param queryClient - The cache to load through.
 * @param userId - The user id the session carries.
 */
export async function loadOrganizationContext(queryClient: QueryClient, userId: number) {
  const organizations = await queryClient.query(organizationsOptions());

  await _selectOrganization(queryClient, organizations, userId);
}

/**
 * Loads the rest of what the signed-in pages read: the hosts the product links
 * to, the vulnerability catalogue, StoreKnox and the account itself.
 *
 * None of it decides what a screen is made of, so a screen need not wait for
 * it: a page that reads any of it asks for the same answers itself and draws
 * when they arrive.
 *
 * @param queryClient - The cache to load through.
 * @param userId - The user id the session carries.
 * @returns The signed-in account.
 */
export async function loadRemainingUserContext(queryClient: QueryClient, userId: number) {
  const [dashboardConfiguration, vulnerabilities] = await Promise.all([
    queryClient.query(dashboardConfigurationOptions()),
    queryClient.query(vulnerabilitiesOptions()),
  ]);

  configurationStore.getState().setDashboardConfiguration(dashboardConfiguration);
  vulnerabilityStore.getState().load(vulnerabilities);

  await _loadStoreknoxOrganization(queryClient);

  const user = await queryClient.query(userOptions(userId));
  await _applyUserLocale(user);

  return user;
}

/**
 * Loads what every signed-in page reads, and nothing a page owns.
 *
 * The organization comes first, since what a page is made of turns on it, and
 * the rest follows.
 *
 * Separate from `setupUserAndOrgContext` for a screen rendered inside another
 * application: the page there belongs to the host, which installs the support
 * widget and the guides itself. A second copy of either fights the first.
 *
 * @param queryClient - The cache to load through.
 * @param userId - The user id the session carries.
 * @returns The signed-in account.
 */
export async function loadUserAndOrgContext(queryClient: QueryClient, userId: number) {
  await loadOrganizationContext(queryClient, userId);

  return loadRemainingUserContext(queryClient, userId);
}

/**
 * Loads that context and installs what this application's own pages carry.
 *
 * @param queryClient - The cache to load through.
 * @param userId - The user id the session carries.
 * @returns The signed-in account.
 */
export async function setupUserAndOrgContext(queryClient: QueryClient, userId: number) {
  const user = await loadUserAndOrgContext(queryClient, userId);

  _installChatSupport(user);
  _installProductGuides(user);

  /* The knowledge base is opened from the top bar, so the widget loads with the page. */
  void installFreshdesk(configurationStore.getState().supportWidgetId());

  return user;
}
