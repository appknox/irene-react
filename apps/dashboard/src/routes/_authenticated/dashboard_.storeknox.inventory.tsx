import { createFileRoute } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { InventoryLayout } from '@/features/storeknox/pages/inventory';

/* The inventory's heading and tabs, around whichever list is open. */
export const Route = createFileRoute('/_authenticated/dashboard_/storeknox/inventory')({
  staticData: { pageTitle: () => akMT('storeknox.inventory') },
  component: InventoryLayout,
});
