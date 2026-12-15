import { Navigate } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { useReportingCapabilities } from '@/features/reports/hooks/use-reporting-capabilities';
import type { ReportingCapability } from '@irene/api/services/reporting-settings';

interface RequireCapabilityProps {
  capability: ReportingCapability;
  children: ReactNode;
}

/**
 * Shows a page only to an organization whose AI reporting mode grants the
 * capability, and sends everyone else to Generate Report.
 *
 * The capability comes from an API call, so nothing shows until it is read.
 *
 * @param props.capability - What the page needs.
 * @param props.children - The page.
 */
export function RequireCapability({ capability, children }: Readonly<RequireCapabilityProps>) {
  const { can, isPending } = useReportingCapabilities();

  if (isPending) {
    return null;
  }

  if (!can(capability)) {
    return <Navigate to="/dashboard/reports/generate" replace />;
  }

  return children;
}
