import { click, currentURL, settled } from '@ember/test-helpers';
import { faker } from '@faker-js/faker';

import {
  browser,
  recordedTrail,
  setupInsightsTests,
} from 'irene/tests/helpers/sbom-insights-embed-utils';

/** The inventory's address without a search. */
export const INVENTORY = '/dashboard/sbom/component-inventory';

/** The route the inventory's trail is recorded under. */
export const INVENTORY_ROUTE =
  'authenticated.dashboard.sbom.component-inventory';

/** The query params of an address, by name. */
export const paramsOf = (address) =>
  Object.fromEntries(new URL(address, 'https://irene.test').searchParams);

/** The query params of the address irene is on. */
export const currentParams = () => paramsOf(currentURL());

/** The inventory's address with query params, a text written as React's router writes it. */
export const inventoryAt = (params) =>
  `${INVENTORY}?${new URLSearchParams(params)}`;

/** Leaves an address in the inventory's step, as React does ahead of Back and Forward. */
export const leaveInventoryStep = (owner, address) => {
  const { route, items } = recordedTrail(owner);
  const steps = [...items.slice(0, -1), { ...items.at(-1), to: address }];

  browser(owner).sessionStorage.setItem(
    'lastBreadcrumbsState',
    JSON.stringify({ route, items: steps })
  );
};

/**
 * Opens the inventory as a link of irene's that names no search does.
 *
 * The transition is not awaited: Ember aborts it to start one with the params it remembers.
 */
export async function openInventoryBare(owner) {
  owner.lookup('service:router').transitionTo(INVENTORY_ROUTE);
  await settled();
}

/** Presses "View component" of the only notification, in the drawer of the bell. */
export async function pressNotification() {
  await click('[data-test-bell-icon]');
  await click('[data-test-nf-sbom-comp-update-link]');
}

/** Sets up an app with one scan of two components, one notification of a component, and React stubbed. */
export function setupInventoryTests(hooks) {
  setupInsightsTests(hooks);

  hooks.beforeEach(function () {
    const [notified, searched] = faker.helpers.uniqueArray(faker.lorem.slug, 2);

    this.setProperties({ notified: `npm::${notified}`, searched });

    this.server.create('nf-in-app-notification', {
      hasRead: false,
      messageCode: 'NF_SBOM_COMP_UPDATE',
      context: { component_name: this.notified },
    });
  });
}
