import { Fragment } from 'react';

import { formatDateTime } from '@irene/translations/date-time';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkDivider } from '@irene/ui/ak-divider';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';
import RiskOverridden from '@irene/ui/svgs/risk-overridden.svg?react';
import type { IconName } from '@irene/ui/icons/sets';

import { getRiskLabel } from '@/components/analysis-risk/risk';
import { AnalysisRiskText } from '@/components/analysis-risk/risk-text';

import { getOverrideCriteriaText } from './criteria';
import { LabelDivider } from './label-divider';
import { VulnerabilityName } from './vulnerability-name';
import type { RiskOverrideModel, RiskOverrideView } from './types';

interface OverrideDetailsProps {
  model: RiskOverrideModel;
  onView: (view: RiskOverrideView) => void;
}

/**
 * What an existing override was set to, by whom and when, with the way to
 * change or clear it.
 *
 * The original-to-overridden chip is drawn only where both severities are
 * held: a vulnerability preference has no original, so it shows the audit
 * chips alone.
 *
 * @param props.model - What the drawer draws and calls.
 * @param props.onView - Opens another panel of the drawer.
 */
export function OverrideDetails({ model, onView }: Readonly<OverrideDetailsProps>) {
  const showsSeverityChange = model.risk !== null && model.overriddenRisk !== null;

  return (
    <Fragment>
      <VulnerabilityName model={model} />

      <AkDivider color="dark" className="mt-3.5 mb-1.75" />

      <div className="p-5.25">
        <div className="flex flex-col gap-1.75">
          <AkTypography
            variant="subtitle1"
            className="text-xs"
            data-test-override-drawer-overridden-as-title
          >
            {akMT('editOverrideVulnerability.overriddenAs')}
          </AkTypography>

          <div className="flex items-center gap-2 rounded-xs border border-border px-3.5 py-2.5">
            <AkTypography data-test-override-drawer-overridden-risk>
              {getRiskLabel(model.overriddenRisk)}
            </AkTypography>

            <LabelDivider label={akMT('for')} />

            <AkTypography data-test-override-drawer-overridden-criteria>
              {getOverrideCriteriaText(model.overrideCriteria)}
            </AkTypography>
          </div>

          <AkDivider className="my-3.5" />

          <div className="flex flex-col gap-1.75">
            <AkTypography
              variant="subtitle1"
              className="text-xs"
              data-test-override-drawer-reason-title
            >
              {akMT('reason')}
            </AkTypography>

            <AkTypography data-test-override-drawer-reason-value>
              {model.overriddenRiskComment}
            </AkTypography>
          </div>
        </div>

        <AkDivider color="dark" className="my-5.25" />

        <div className="flex flex-col gap-3.5">
          <AuditChip
            label={akMT('editOverrideVulnerability.overriddenOn')}
            icon="material-symbols:event"
            value={formatDateTime(model.overriddenOn, 'mediumDate')}
          />

          <AuditChip
            label={akMT('editOverrideVulnerability.overriddenBy')}
            icon="material-symbols:account-circle"
            value={model.overriddenBy ?? ''}
          />

          {showsSeverityChange && (
            <div
              className="
                inline-flex w-fit items-center gap-1.75 rounded-full border border-border px-3.5
                py-1.25
              "
              data-test-override-drawer-audit={akMT('editOverrideVulnerability.overriddenSeverity')}
            >
              <RiskOverridden aria-hidden="true" className="size-4" />

              <AkTypography variant="subtitle1" className="text-xs">
                {akMT('editOverrideVulnerability.overriddenSeverity')} -
              </AkTypography>

              <AnalysisRiskText risk={model.risk} />

              <AkIcon
                name="material-symbols:east"
                aria-hidden="true"
                className="size-4 text-foreground-secondary"
              />

              <AnalysisRiskText risk={model.overriddenRisk} />
            </div>
          )}
        </div>
      </div>

      {model.canEdit && (
        <Fragment>
          <AkDivider color="dark" />

          <div className="flex items-center gap-3.5 px-5.25 py-3.5">
            <AkButton onClick={() => onView('form')} data-test-override-drawer-edit-button>
              {akMT('edit')}
            </AkButton>

            <AkButton
              variant="outlined"
              color="neutral"
              onClick={() => onView('reset')}
              data-test-override-drawer-reset-button
            >
              {akMT('resetOverride')}
            </AkButton>
          </div>
        </Fragment>
      )}
    </Fragment>
  );
}

interface AuditChipProps {
  label: string;
  icon: IconName;
  value: string;
}

/**
 * One fact about the override, in a pill of its own.
 *
 * @param props.label - What the fact is.
 * @param props.icon - The glyph beside it.
 * @param props.value - The fact itself.
 */
function AuditChip({ label, icon, value }: Readonly<AuditChipProps>) {
  return (
    <div
      className="
        inline-flex w-fit items-center gap-1.75 rounded-full border border-border px-3.5 py-1.25
      "
      data-test-override-drawer-audit={label}
    >
      <AkIcon name={icon} aria-hidden="true" className="size-4" />

      <AkTypography variant="subtitle1" className="text-xs">
        {label} -
      </AkTypography>

      <AkTypography color="secondary">{value}</AkTypography>
    </div>
  );
}
