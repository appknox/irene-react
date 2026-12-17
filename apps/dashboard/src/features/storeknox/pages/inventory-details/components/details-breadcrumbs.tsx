import { Link } from '@tanstack/react-router';

import { akMT } from '@irene/translations/intl';
import { AkBreadcrumbs, type AkBreadcrumb } from '@irene/ui/ak-breadcrumbs';
import { useInventoryListSearch } from '@/features/storeknox/store';
import type { ApiSkInventoryApp } from '@irene/api/services/storeknox';

interface DetailsBreadcrumbsProps {
  app: ApiSkInventoryApp;
  current?: string;
}

/**
 * The breadcrumbs above an app's details: inventory, the app by package name, then `current`.
 * irene shows this trail only as a fallback for direct links; here every page shows it.
 */
export function DetailsBreadcrumbs({ app, current }: Readonly<DetailsBreadcrumbsProps>) {
  const listSearch = useInventoryListSearch();

  const inventoryTitle = akMT('storeknox.appInventory');
  const detailsTitle = `${akMT('storeknox.inventoryDetails')} (${app.app_metadata.package_name})`;

  const items: AkBreadcrumb[] = [
    {
      title: inventoryTitle,
      link: (
        <Link to="/dashboard/storeknox/inventory/app-list" search={listSearch ?? {}}>
          {inventoryTitle}
        </Link>
      ),
    },
    {
      title: detailsTitle,
      link: current ? (
        <Link to="/dashboard/storeknox/inventory-details/$id" params={{ id: String(app.id) }}>
          {detailsTitle}
        </Link>
      ) : undefined,
    },
    ...(current ? [{ title: current }] : []),
  ];

  return <AkBreadcrumbs items={items} className="pb-5.25" />;
}
