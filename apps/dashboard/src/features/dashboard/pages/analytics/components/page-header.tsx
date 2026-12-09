import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';

/**
 * What the page is and what it is for, above the figures.
 *
 * The subtitle says which question the page answers, so the panels below it
 * are read as one argument rather than three unrelated boxes.
 */
export function AnalyticsPageHeader() {
  return (
    <header
      className="
        flex flex-col justify-center gap-1 rounded-sm border border-border bg-background px-5 py-3.5
        shadow-3
      "
      data-test-analytics-page-header
    >
      <AkTypography tag="h1" variant="h5">
        {akMT('analytics')}
      </AkTypography>

      <AkTypography variant="body2" color="textSecondary">
        {akMT('analyticsModule.pageSubtitle')}
      </AkTypography>
    </header>
  );
}
