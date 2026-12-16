import type { Ref } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkRouteBreadcrumbs } from '@irene/ui/ak-route-breadcrumbs';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { AkTypography } from '@irene/ui/ak-typography';

import { AssessmentStatusCell } from '@/features/store-release-readiness/components/assessment-status-cell';
import type { AssessmentPolicyRow } from '@/features/store-release-readiness/utils/assessment';

/** The actions the header may offer, keyed by the name their selectors carry. */
const ACTIONS = [
  { variant: 'failed-edit', icon: 'material-symbols:edit', label: () => akMT('edit') },
  {
    variant: 'override-description',
    icon: 'material-symbols:description',
    label: () => akMT('description'),
  },
] as const;

type PolicyDetailsHeaderProps = {
  row: AssessmentPolicyRow;
  onEdit?: () => void;
  onShowReason?: () => void;
  ref?: Ref<HTMLElement>;
};

/**
 * The band above a finding: the trail back to its scan, its category and title,
 * its outcome, and the actions an owner or admin may take on it. It stays at
 * the top of the page as the sections scroll under it.
 *
 * @param props.row - The finding, as its scan's table lists it.
 * @param props.onEdit - Opens the override of a failed finding; no edit action without it.
 * @param props.onShowReason - Opens the reason an overridden finding was ignored with; no
 * reason action without it.
 * @param props.ref - The header element, which the page measures to keep its section headings clear.
 */
export function PolicyDetailsHeader({
  row,
  onEdit,
  onShowReason,
  ref,
}: Readonly<PolicyDetailsHeaderProps>) {
  const handlers = { 'failed-edit': onEdit, 'override-description': onShowReason };

  return (
    <header
      ref={ref}
      className="sticky top-0 z-2 bg-background-subtle pb-5.25"
      data-test-store-release-readiness-policy-details-header
    >
      <div className="box-border bg-background px-5.25 py-6 shadow-5">
        <div className="mx-auto flex w-4/5 max-w-240 flex-col justify-between">
          <div className="mb-7" data-test-store-release-readiness-policy-details-breadcrumbs>
            <AkRouteBreadcrumbs />
          </div>

          <div
            className="flex w-full items-center justify-between gap-3.5"
            data-test-store-release-readiness-policy-details-summary
          >
            <div className="flex flex-col gap-1">
              <AkTypography
                variant="body2"
                className="text-sm text-foreground"
                data-test-store-release-readiness-policy-details-category
              >
                {row.categoryLabel}
              </AkTypography>

              <AkTypography
                variant="h5"
                tag="h1"
                className="max-w-100"
                data-test-store-release-readiness-policy-details-title
              >
                {row.titleLabel}
              </AkTypography>
            </div>

            <div className="flex items-end justify-end gap-3.5">
              <AssessmentStatusCell row={row} showOverriddenEditIcon={false} />

              {ACTIONS.map((action) => {
                const onClick = handlers[action.variant];

                return (
                  onClick && (
                    <AkTooltip key={action.variant} title={action.label()} side="bottom" arrow>
                      {/* As irene draws it: a bordered box the height of the status chips beside it. */}
                      <button
                        type="button"
                        aria-label={action.label()}
                        onClick={onClick}
                        className="
                          inline-flex h-5.5 cursor-pointer items-center justify-center rounded-xs
                          border border-border-strong bg-background px-0.75 text-foreground
                          outline-none
                          focus-visible:ring-3 focus-visible:ring-ring/50
                        "
                        data-test-store-release-readiness-policy-details-action-chip={
                          action.variant
                        }
                      >
                        <AkIcon name={action.icon} className="size-4" />
                      </button>
                    </AkTooltip>
                  )
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
