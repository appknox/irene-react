import { Fragment } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import { PolicySection } from '@/features/store-release-readiness/components/policy-section';
import type { StoreReleaseReadinessFinding } from '@irene/api/services/store-release-readiness';

type PolicyExplanationProps = {
  finding: StoreReleaseReadinessFinding;
  overridden: boolean;
};

/**
 * The finding explained in full, for an owner or admin who may act on it: the
 * evidence as a table of what was checked, where, what was expected and what
 * was found, then the remediation steps as a numbered list, or a dash where there are none.
 *
 * @param props.finding - The finding.
 * @param props.overridden - Whether the finding has been overridden.
 */
export function StructuredExplanation({ finding, overridden }: Readonly<PolicyExplanationProps>) {
  const rows = [
    { label: akMT('storeReleaseReadiness.explanationSource'), value: finding.source },
    { label: akMT('storeReleaseReadiness.explanationFieldChecked'), value: finding.fieldChecked },
    { label: akMT('storeReleaseReadiness.explanationExpected'), value: finding.expected },
    { label: akMT('storeReleaseReadiness.explanationActualFound'), value: finding.evidence },
    { label: akMT('storeReleaseReadiness.explanation'), value: finding.explanation },
  ];

  /* A finding read on its own may come without `remediation_steps`, which shows as a dash. */
  const steps = finding.remediationSteps ?? [];

  return (
    <Fragment>
      <PolicySection
        overridden={overridden}
        contentClassName="p-5.25"
        heading={
          <AkTypography
            variant="subtitle1"
            tag="h2"
            data-test-store-release-readiness-policy-details-evidence-heading
          >
            {akMT('storeReleaseReadiness.evidence')}
          </AkTypography>
        }
      >
        <div
          role="table"
          aria-label={akMT('storeReleaseReadiness.explanation')}
          className="box-border w-full border border-border"
          data-test-store-release-readiness-policy-details-explanation-table
        >
          {rows.map((row, index) => (
            <div
              key={row.label}
              role="row"
              className="
                grid grid-cols-[minmax(140px,20%)_1fr] border-t border-border
                first:border-t-0
              "
              data-test-store-release-readiness-policy-details-explanation-row={index}
            >
              <div
                role="rowheader"
                className="box-border border-r border-border px-3.5 py-2.75"
                data-test-store-release-readiness-policy-details-explanation-label
              >
                <AkTypography variant="body2" fontWeight="bold">
                  {row.label}
                </AkTypography>
              </div>

              <div
                role="cell"
                className="box-border px-3.5 py-2.75"
                data-test-store-release-readiness-policy-details-explanation-value
              >
                <AkTypography variant="body2" className="wrap-break-word">
                  {row.value}
                </AkTypography>
              </div>
            </div>
          ))}
        </div>
      </PolicySection>

      <PolicySection
        overridden={overridden}
        contentClassName="flex flex-col gap-1.75 p-5.25"
        heading={
          <AkTypography
            variant="subtitle1"
            tag="h2"
            data-test-store-release-readiness-policy-details-remediation-heading
          >
            {akMT('storeReleaseReadiness.remediation')}
          </AkTypography>
        }
      >
        {steps.length > 0 ? (
          <ol
            className="flex list-decimal flex-col gap-1.75 pl-5"
            data-test-store-release-readiness-policy-details-remediation-steps
          >
            {steps.map((text, index) => (
              // Steps are plain strings and may repeat, so the position is the key.
              <li key={index} data-test-store-release-readiness-policy-details-remediation-step>
                <AkTypography tag="span">{text}</AkTypography>
              </li>
            ))}
          </ol>
        ) : (
          <AkTypography data-test-store-release-readiness-policy-details-remediation-empty>
            —
          </AkTypography>
        )}
      </PolicySection>
    </Fragment>
  );
}

/**
 * The finding's explanation on its own, for a member, or for a finding no one
 * may act on.
 *
 * @param props.finding - The finding.
 * @param props.overridden - Whether the finding has been overridden.
 */
export function PlainExplanation({ finding, overridden }: Readonly<PolicyExplanationProps>) {
  return (
    <PolicySection
      overridden={overridden}
      contentClassName="flex p-5.25"
      heading={
        <AkTypography
          variant="subtitle1"
          tag="h2"
          data-test-store-release-readiness-policy-details-evidence-heading
        >
          {akMT('storeReleaseReadiness.explanation')}
        </AkTypography>
      }
    >
      <AkTypography>{finding.explanation}</AkTypography>
    </PolicySection>
  );
}
