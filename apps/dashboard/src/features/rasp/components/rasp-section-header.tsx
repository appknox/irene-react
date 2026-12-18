import type { ReactNode } from 'react';

import { AkBreadcrumbs, type AkBreadcrumb } from '@irene/ui/ak-breadcrumbs';
import { AkTypography } from '@irene/ui/ak-typography';
import { RaspFreshness } from '@/features/rasp/components/rasp-freshness';
import type { RaspFreshnessState } from '@/features/rasp/utils/freshness';

/** Props for `RaspSectionHeader`. */
interface RaspSectionHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  breadcrumbs?: AkBreadcrumb[];
  meta?: ReactNode;
  freshness?: RaspFreshnessState;
  actions?: ReactNode;
}

/**
 * The head of every RASP page: where it sits, what it is called, what it shows,
 * how fresh its data is and what can be done from it.
 *
 * A section's title and subtitle are the same on every one of its tabs, and
 * `RaspSectionTabs` follows directly under it. Freshness belongs to the data
 * sections only (Apps, Threats, Installs, Integrations); Policy, Approvals,
 * Assistant, Settings and the protect flow pass none.
 *
 * @example
 * <RaspSectionHeader
 *   title={akMT('rasp.apps.title')}
 *   subtitle={akMT('rasp.apps.list.subtitle', { count })}
 *   freshness={raspFreshnessOf(apps, digest)}
 *   actions={<AkButton asChild><Link to="/dashboard/rasp/apps/protect">…</Link></AkButton>}
 * />
 *
 * @param props.title - The page's title, rendered as its one `h1`.
 * @param props.subtitle - What the page shows, in a sentence.
 * @param props.breadcrumbs - The trail above a page below its section, e.g. Apps › an app.
 * @param props.meta - A row of chips under the subtitle, e.g. an app's platform and path.
 * @param props.freshness - The data's freshness, from `raspFreshnessOf`; data sections only.
 * @param props.actions - The page's actions, at the trailing edge; a primary action comes last.
 */
export function RaspSectionHeader({
  title,
  subtitle,
  breadcrumbs,
  meta,
  freshness,
  actions,
}: Readonly<RaspSectionHeaderProps>) {
  return (
    <header className="flex flex-col gap-3" data-test-rasp-section-header>
      {breadcrumbs && <AkBreadcrumbs items={breadcrumbs} separator="›" />}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-1">
          <AkTypography tag="h1" variant="h3" breakWord data-test-rasp-section-title>
            {title}
          </AkTypography>

          {subtitle && (
            <AkTypography variant="body2" color="textSecondary" data-test-rasp-section-subtitle>
              {subtitle}
            </AkTypography>
          )}

          {meta && <div className="mt-1 flex flex-wrap items-center gap-2">{meta}</div>}
        </div>

        {(freshness || actions) && (
          <div className="flex flex-wrap items-center gap-3">
            {freshness && <RaspFreshness {...freshness} />}
            {actions}
          </div>
        )}
      </div>
    </header>
  );
}
