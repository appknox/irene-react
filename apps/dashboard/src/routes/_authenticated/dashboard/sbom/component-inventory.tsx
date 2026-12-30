import { createFileRoute } from '@tanstack/react-router';

import {
  sbomComponentInventoryCrumb,
  sbomComponentInventoryTitle,
} from '@/features/sbom/utils/crumbs';

import { SbomComponentInventoryRouteScreen } from '@/features/sbom/route-screens';
import { inventorySearchSchema } from '@/features/sbom/utils/inventory-search-schema';
import { recordInventorySearch } from '@/features/sbom/utils/inventory-step';
import { sbomRouteTitle } from '@/features/sbom/utils/route-titles';

/* The components of every app, searched, narrowed and paged through the address. */
export const Route = createFileRoute('/_authenticated/dashboard/sbom/component-inventory')({
  staticData: {
    pageTitle: sbomRouteTitle(sbomComponentInventoryTitle),
    breadcrumb: sbomComponentInventoryCrumb,
  },

  validateSearch: inventorySearchSchema,

  onLeave: ({ search }) => recordInventorySearch(search),

  component: SbomComponentInventoryRouteScreen,
});
