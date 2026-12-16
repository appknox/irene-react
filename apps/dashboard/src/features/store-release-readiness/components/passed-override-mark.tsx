import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';

/**
 * The mark beside a passed count when checks were overridden to pass, with the
 * count overridden on hover or focus. Draws nothing when none were.
 *
 * @param props.overridden - Checks overridden to pass.
 */
export function PassedOverrideMark({ overridden }: Readonly<{ overridden: number }>) {
  if (overridden <= 0) {
    return null;
  }

  const overrideMessage = akMT('storeReleaseReadiness.summaryOverrideMessage', {
    overriddenCount: overridden,
  });

  return (
    <AkTooltip
      arrow
      side="bottom"
      title={
        <AkTypography
          variant="body2"
          className="w-60 p-1.75 whitespace-normal"
          data-test-store-release-readiness-summary-passed-override-tooltipContent
        >
          {overrideMessage}
        </AkTypography>
      }
    >
      <span
        className="inline-flex"
        data-test-store-release-readiness-summary-passed-override-tooltip
      >
        <AkIcon
          name="material-symbols:border-color-outline"
          role="img"
          aria-hidden={false}
          aria-label={overrideMessage}
          className="size-4 text-secondary"
          data-test-store-release-readiness-summary-passed-override-icon
        />
      </span>
    </AkTooltip>
  );
}
