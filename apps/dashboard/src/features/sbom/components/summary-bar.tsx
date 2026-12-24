import { akMT } from '@irene/translations/intl';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkIcon, type AkIconProps } from '@irene/ui/ak-icon';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';

/** One figure of the bar: an icon, what it counts, and the count. */
export interface SbomSummaryBarItem {
  iconName: AkIconProps['name'];
  label: string;
  value: number | string;
  /** Makes the value a button; without it the value is text. */
  onValueClick?: () => void;
  isNewFeature?: boolean;
  hideDivider?: boolean;
  isPrimary?: boolean;
}

/**
 * The strip of counts under a scan's header.
 *
 * irene's `isClickable` is folded into `onValueClick`: a value is a button exactly when it has a handler.
 *
 * @param props.items - The figures, left to right.
 */
export function SbomSummaryBar({ items }: Readonly<{ items: SbomSummaryBarItem[] }>) {
  return (
    <div
      className="
        box-border flex w-full flex-wrap items-center rounded-xs border border-border
        bg-background-subtle px-3.5 py-1.75
      "
      data-test-sbom-summary-bar
    >
      {items.map((item, index) => (
        <div
          key={`${item.label}-${index}`}
          className="flex items-center"
          data-test-sbom-summary-bar-item={item.label}
        >
          <div className="flex items-center gap-1.75">
            <AkIcon name={item.iconName} className="size-4" data-test-sbom-summary-bar-icon />

            <AkTypography
              fontWeight={item.isPrimary ? 'bold' : undefined}
              data-test-sbom-summary-bar-label
            >
              {item.label}
            </AkTypography>
          </div>

          <AkTypography className="mx-1.75">-</AkTypography>

          {item.onValueClick ? (
            <button type="button" onClick={item.onValueClick} className="cursor-pointer">
              <AkTypography
                tag="span"
                variant="h6"
                color="primary"
                fontWeight={item.isPrimary ? 'bold' : undefined}
                data-test-sbom-summary-bar-value
              >
                {item.value}
              </AkTypography>
            </button>
          ) : (
            <AkTypography
              variant="h6"
              fontWeight={item.isPrimary ? 'bold' : undefined}
              data-test-sbom-summary-bar-value
            >
              {item.value}
            </AkTypography>
          )}

          {item.isNewFeature && (
            <AkTooltip title={akMT('sbomModule.newFeature')} arrow side="bottom">
              <button
                type="button"
                aria-label={akMT('sbomModule.newFeature')}
                className="ml-1.75 inline-flex rounded-xs bg-new-feature-surface p-0.75"
                data-test-sbom-summary-bar-new-feature
              >
                <AkIcon name="mdi:wand" className="size-4 text-new-feature" />
              </button>
            </AkTooltip>
          )}

          {!item.hideDivider && (
            <AkDivider direction="vertical" color="dark" className="mx-1.75 h-4.5" />
          )}
        </div>
      ))}
    </div>
  );
}
