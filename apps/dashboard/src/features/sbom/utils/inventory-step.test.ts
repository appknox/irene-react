import { faker } from '@faker-js/faker';
import { beforeEach, describe, expect, it } from 'vitest';

import { readTrail, saveTrail, type TrailCrumb } from '@irene/ui/ak-route-breadcrumbs/helpers';

import { sbomAppsCrumb, sbomComponentInventoryCrumb } from './crumbs';
import { recordInventorySearch } from './inventory-step';

const INVENTORY = sbomComponentInventoryCrumb();

const buildStep = (): TrailCrumb => ({
  title: faker.commerce.productName(),
  route: `authenticated.dashboard.${faker.lorem.slug()}`,
  to: `/dashboard/${faker.lorem.slug()}`,
});

const buildSearch = () => ({ component_query: faker.string.alpha(8), component_limit: 25 });

beforeEach(() => window.sessionStorage.clear());

describe("the inventory's step of the recorded trail", () => {
  it('takes the search, and every step above it stays', () => {
    const above = [sbomAppsCrumb(), buildStep()];
    const search = buildSearch();

    saveTrail(INVENTORY.route, [...above, INVENTORY]);
    recordInventorySearch(search);

    expect(readTrail()).toEqual({
      route: INVENTORY.route,
      items: [
        ...above,
        {
          ...INVENTORY,
          to: `${INVENTORY.to}?component_query=${search.component_query}&component_limit=25`,
        },
      ],
    });
  });

  it('goes back to the bare address when the search has been cleared', () => {
    saveTrail(INVENTORY.route, [INVENTORY]);
    recordInventorySearch(buildSearch());
    recordInventorySearch({ component_limit: 50, component_offset: 0 });

    expect(readTrail()?.items).toEqual([INVENTORY]);
  });

  it.each([
    ["another page's trail that goes through the inventory", buildStep(), [INVENTORY]],
    ['a trail of other pages alone', buildStep(), []],
  ])('leaves %s as it is', (_, last, before) => {
    saveTrail(last.route, [...before, last]);
    recordInventorySearch(buildSearch());

    expect(readTrail()).toEqual({ route: last.route, items: [...before, last] });
  });

  it('leaves a trail as it is when it was recorded for a page other than its last step', () => {
    const { route } = buildStep();

    saveTrail(route, [INVENTORY]);
    recordInventorySearch(buildSearch());

    expect(readTrail()).toEqual({ route, items: [INVENTORY] });
  });

  it('leaves the last step as it is when it is not the inventory', () => {
    const last = buildStep();

    saveTrail(INVENTORY.route, [last]);
    recordInventorySearch(buildSearch());

    expect(readTrail()).toEqual({ route: INVENTORY.route, items: [last] });
  });

  it('records nothing where no trail is', () => {
    recordInventorySearch(buildSearch());

    expect(readTrail()).toBeUndefined();
  });
});
