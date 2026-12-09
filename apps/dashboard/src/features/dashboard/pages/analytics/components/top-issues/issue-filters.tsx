import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkMenu, AkMenuContent, AkMenuItem, AkMenuTrigger } from '@irene/ui/ak-menu';
import { AkTypography } from '@irene/ui/ak-typography';
import { cn } from '@irene/ui/cn';
import type { IconName } from '@irene/ui/icons/sets';

import { getScanTypeIcon, type IssueOrder } from './describe-issues';

interface ScanTypeCount {
  scanType: string;
  count: number;
}

interface IssueFiltersProps {
  scanTypeCounts: ScanTypeCount[];
  selectedScanType?: string;
  onScanTypeChange: (scanType?: string) => void;
  order: IssueOrder;
  onOrderChange: (order: IssueOrder) => void;
  totalIssues: number;
}

/**
 * The controls above the ranking: which scans to read, and in what order.
 *
 * The kind of scan is the dimension offered because it is the only one the
 * vulnerability carries. Severity belongs to a finding against a file rather
 * than to the vulnerability itself, so the endpoint behind this ranking has
 * none to filter on.
 *
 * @param props.scanTypeCounts - The kinds of scan that find something, and how much.
 * @param props.selectedScanType - The kind being read, absent while all are.
 * @param props.onScanTypeChange - Called with the kind to read, or nothing for all.
 * @param props.order - What the ranking is ordered by.
 * @param props.onOrderChange - Called with the order to read it in.
 * @param props.totalIssues - How many issues there are before any filter.
 */
export function IssueFilters({
  scanTypeCounts,
  selectedScanType,
  onScanTypeChange,
  order,
  onOrderChange,
  totalIssues,
}: Readonly<IssueFiltersProps>) {
  const isOneKind = scanTypeCounts.length === 1;

  return (
    <div
      className="
        flex flex-wrap items-center justify-between gap-3 border-b border-divider-strong px-5 py-2.5
      "
      data-test-issue-filters
    >
      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label={akMT('analyticsModule.filterByScanType')}
      >
        {/* One kind of scan is what the ranking is, not a choice between kinds. */}
        {!isOneKind && (
          <FilterPill
            label={akMT('analyticsModule.allIssuesWithCount', { count: totalIssues })}
            isSelected={!selectedScanType}
            onClick={() => onScanTypeChange(undefined)}
          />
        )}

        {scanTypeCounts.map(({ scanType, count }) => (
          <FilterPill
            key={scanType}
            label={akMT('analyticsModule.scanTypeWithCount', { type: scanType, count })}
            isSelected={isOneKind || selectedScanType === scanType}
            isOnlyKind={isOneKind}
            icon={getScanTypeIcon(scanType)}
            onClick={() => onScanTypeChange(scanType)}
          />
        ))}
      </div>

      <AkMenu>
        <AkMenuTrigger asChild>
          <button
            type="button"
            className="
              box-border flex h-7.5 shrink-0 cursor-pointer items-center gap-2 rounded-xs border
              border-border bg-background px-3 whitespace-nowrap
              hover:bg-background-subtle
              focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary
            "
            data-test-issue-sort-trigger
          >
            <AkIcon name="material-symbols:sort" className="size-3.5" />

            <AkTypography variant="body1" tag="span" color="textSecondary">
              {akMT('analyticsModule.sortBy')}:{' '}
              <AkTypography variant="body1" tag="b" fontWeight="bold">
                {getOrderLabel(order)}
              </AkTypography>
            </AkTypography>
          </button>
        </AkMenuTrigger>

        <AkMenuContent align="end">
          {(['files', 'name'] as const).map((option) => (
            <AkMenuItem
              key={option}
              onSelect={() => onOrderChange(option)}
              className="text-base"
              data-test-issue-sort-option
            >
              <AkIcon
                name="material-symbols:check"
                className={cn('size-3', order !== option && 'text-transparent')}
              />

              {getOrderLabel(option)}
            </AkMenuItem>
          ))}
        </AkMenuContent>
      </AkMenu>
    </div>
  );
}

/**
 * One kind of scan, and how many issues come from it.
 *
 * Drawn as the chips in the ranking are — the same icon, the same tint when it
 * is the kind being read — so the control and the rows it governs are plainly
 * the same thing. A real button rather than an `AkChip`, because `aria-pressed`
 * says this one is a toggle and a chip has nowhere to put it.
 *
 * @param props.label - The kind and its count.
 * @param props.isSelected - Whether the ranking is filtered to this kind.
 * @param props.isOnlyKind - Whether it is the one kind the ranking holds, which filters nothing.
 * @param props.icon - What marks the kind, absent on the control that clears the filter.
 * @param props.onClick - Called when the kind is chosen.
 */
function FilterPill({
  label,
  isSelected,
  isOnlyKind = false,
  icon,
  onClick,
}: Readonly<{
  label: string;
  isSelected: boolean;
  isOnlyKind?: boolean;
  icon?: IconName;
  onClick: () => void;
}>) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isOnlyKind}
      aria-pressed={isOnlyKind ? undefined : isSelected}
      className={cn(
        `
          inline-flex h-7.5 items-center gap-2 rounded-full border px-3 text-base font-semibold
          transition-colors
          focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary
        `,
        isOnlyKind ? 'cursor-default' : 'cursor-pointer',
        isSelected
          ? 'border-primary bg-primary-surface text-primary'
          : 'border-border bg-background text-foreground hover:bg-background-subtle'
      )}
      data-test-issue-filter-pill
    >
      {icon && <AkIcon name={icon} className="size-4" />}

      {label}
    </button>
  );
}

/**
 * What an order is called.
 *
 * @param order - What the ranking is ordered by.
 * @returns The name to put on the control.
 */
function getOrderLabel(order: IssueOrder) {
  return order === 'name'
    ? akMT('analyticsModule.sortByName')
    : akMT('analyticsModule.sortByFilesAffected');
}
