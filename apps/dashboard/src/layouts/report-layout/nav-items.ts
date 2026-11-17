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

/** What the organization has switched on within reporting. */
export interface ReportNavAccess {
  /** Whether saved reports are switched on for the organization. */
  hasSavedReports: boolean;
  /** How many reports the account has saved; shown beside the item when above zero. */
  savedReportsCount: number;
}

/**
 * The reporting navigation: Generate Report, and Saved reports when the
 * organization has them switched on, with the account's count beside it.
 *
 * @param access - What the organization has switched on within reporting.
 * @returns One entry per page reporting offers.
 */
export function buildReportNavItems(access: ReportNavAccess): ReportNavItem[] {
  const items: Array<ReportNavItem | false> = [
    {
      id: 'generate-report',
      label: akMT('reportModule.generateReport'),
      icon: 'material-symbols:auto-awesome',
      to: '/dashboard/reports/generate',
      /* A generated report opens on its own page, which still belongs to Generate. */
      activeWhen: ['/dashboard/reports/preview/$reportRequestId'],
    },

    access.hasSavedReports && {
      id: 'saved-reports',
      label: akMT('reportModule.savedReports.title'),
      icon: 'material-symbols:bookmark',
      to: '/dashboard/reports/saved',
      badge: access.savedReportsCount > 0 ? String(access.savedReportsCount) : undefined,
    },
  ];

  return items.filter((item): item is ReportNavItem => item !== false);
}
