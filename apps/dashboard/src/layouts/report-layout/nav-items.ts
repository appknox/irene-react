import { akMT } from '@irene/translations/intl';
import type { IconName } from '@irene/ui/icons/sets';
import type { SideNavItemDefinition } from '@/components/side-nav/nav-item';
import type { FileRouteTypes } from '@/routeTree.gen';

/* Every page beneath reporting, read from the generated tree. */
export type ReportNavRoute = Extract<FileRouteTypes['to'], `/dashboard/reports/${string}`>;

/** One entry in the reporting navigation, narrowed to the routes it leads to. */
export interface ReportNavItem extends SideNavItemDefinition {
  icon: IconName;
  to: ReportNavRoute;
}

/**
 * The reporting navigation: Generate Report, and Saved reports with the
 * account's count beside it where the mode lets accounts save.
 *
 * @param savedReportsCount - How many reports the account has saved; shown beside the item when above zero.
 * @param canSave - Whether the mode grants saving; without it Saved reports is left out.
 * @returns One entry per page reporting offers.
 */
export function buildReportNavItems(savedReportsCount: number, canSave: boolean): ReportNavItem[] {
  const items: ReportNavItem[] = [
    {
      id: 'generate-report',
      label: akMT('reportModule.generateReport'),
      icon: 'material-symbols:auto-awesome',
      to: '/dashboard/reports/generate',
      /* A generated report opens on its own page, which still belongs to Generate. */
      activeWhen: ['/dashboard/reports/preview/$reportId'],
    },
  ];

  if (!canSave) {
    return items;
  }

  return [
    ...items,
    {
      id: 'saved-reports',
      label: akMT('reportModule.savedReports.title'),
      icon: 'material-symbols:bookmark',
      to: '/dashboard/reports/saved',
      badge: savedReportsCount > 0 ? String(savedReportsCount) : undefined,
    },
  ];
}
