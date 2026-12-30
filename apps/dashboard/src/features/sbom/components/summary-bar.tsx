import { AkDivider } from '@irene/ui/ak-divider';
import { AkIcon, type AkIconProps } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';

/** One figure of the bar: an icon, what it counts, and the count. */
export interface SbomSummaryBarItem {
  iconName: AkIconProps['name'];
  label: string;
  value: number | string;
  hideDivider?: boolean;
  isPrimary?: boolean;
}

/**
 * The strip of counts under a scan's header.
 *
 * @param props.items - The figures, left to right.
 */
export function SbomSummaryBar({ items }: Readonly<{ items: SbomSummaryBarItem[] }>) {
  return (
    <div
      className="
        box-border flex w-full flex-wrap items-center rounded-xs border border-border bg-background
        px-3.5 py-1.75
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

          <AkTypography
            variant="h6"
            fontWeight={item.isPrimary ? 'bold' : undefined}
            data-test-sbom-summary-bar-value
          >
            {item.value}
          </AkTypography>

          {!item.hideDivider && (
            <AkDivider direction="vertical" color="dark" className="mx-1.75 h-4.5" />
          )}
        </div>
      ))}
    </div>
  );
}
