import { useQuery } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspEvalCaseDetail } from '@irene/api/services/rasp';

import { RaspKeyValues } from '@/features/rasp/components/rasp-key-values';
import { RaspPanel, RaspPanelBody } from '@/features/rasp/components/rasp-panel';
import { RaspErrorState, RaspLoadingState } from '@/features/rasp/components/rasp-states';
import { RaspStatusChip } from '@/features/rasp/components/rasp-status-chip';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspEvalCaseOptions, raspEvalEvidenceOptions } from '@/features/rasp/queries/settings';

import {
  evalEffectText,
  evalEvidenceText,
  evalPreventionStatus,
  evalVerdictStatus,
} from '../utils';

import { EvalHeading } from './eval-heading';

/**
 * A case's facts, as the record states them; what the record did not measure
 * or observe says so.
 *
 * @param theCase - The case.
 * @returns The facts, in order.
 */
const caseFacts = (theCase: ApiRaspEvalCaseDetail) => [
  {
    id: 'verdict',
    label: akMT('rasp.settings.evals.case.runnerVerdict'),
    value: (
      <RaspStatusChip
        status={evalVerdictStatus(theCase.runnerVerdict)}
        label={theCase.runnerVerdict}
      />
    ),
  },
  {
    id: 'blocked-class',
    label: akMT('rasp.settings.evals.case.blockedClass'),
    value: theCase.blockedClass ?? akMT('rasp.settings.evals.case.none'),
  },
  {
    id: 'attack-executed',
    label: akMT('rasp.settings.evals.case.attackExecuted'),
    value:
      theCase.attackExecuted === null
        ? akMT('rasp.settings.evals.notMeasured')
        : String(theCase.attackExecuted),
  },
  {
    id: 'observed-response',
    label: akMT('rasp.settings.evals.case.observedResponse'),
    value: theCase.observedResponse ?? akMT('rasp.settings.evals.case.notObserved'),
  },
  {
    id: 'business-effect',
    label: akMT('rasp.settings.evals.case.businessEffect'),
    value: evalEffectText(theCase),
  },
  {
    id: 'environment',
    label: akMT('rasp.settings.evals.environment'),
    value: theCase.environmentCode ?? akMT('rasp.common.unknown'),
  },
  {
    id: 'source-pointer',
    label: akMT('rasp.settings.evals.case.sourcePointer'),
    value: (
      <span className="font-mono">
        {theCase.sourcePointer || akMT('rasp.settings.evals.case.theRecord')}
      </span>
    ),
  },
];

/**
 * One case: how the server reads it, which never claims prevention from a
 * bench, its facts, and its evidence. The first evidence's metadata is read,
 * and that evidence says whether it can be downloaded and, if not, why.
 *
 * @param props.caseId - The case.
 */
export function RaspEvalCaseDetail({ caseId }: Readonly<{ caseId: string }>) {
  const organizationId = useRaspOrganizationId();
  const theCase = useQuery(raspEvalCaseOptions(organizationId, caseId));
  const firstEvidenceId = theCase.data?.evidence[0]?.id ?? '';
  const evidence = useQuery(raspEvalEvidenceOptions(organizationId, firstEvidenceId));

  if (theCase.isPending) {
    return <RaspLoadingState />;
  }

  if (theCase.isError) {
    return <RaspErrorState error={theCase.error} onRetry={() => void theCase.refetch()} />;
  }

  const { interpretation } = theCase.data;

  return (
    <RaspPanel
      title={theCase.data.sourceRowKey}
      note={
        <RaspStatusChip
          status={evalPreventionStatus(interpretation.prevention)}
          label={interpretation.prevention}
        />
      }
    >
      <RaspPanelBody>
        <AkAlert variant="warning" role="note">
          <AkAlertDescription>{interpretation.preventionNote}</AkAlertDescription>
        </AkAlert>

        <RaspKeyValues rows={caseFacts(theCase.data)} />

        <div className="flex flex-col gap-1" data-test-rasp-eval-evidence>
          <EvalHeading>{akMT('rasp.settings.evals.case.evidence')}</EvalHeading>

          {theCase.data.evidence.length === 0 && (
            <AkTypography variant="body2" color="textSecondary">
              {akMT('rasp.settings.evals.case.noEvidence')}
            </AkTypography>
          )}

          {theCase.data.evidence.map((ref) => (
            <div key={ref.id} className="flex flex-wrap items-center gap-2">
              <AkTypography tag="span" variant="body2">
                {`${ref.kind}:`}
              </AkTypography>

              <AkTypography tag="span" variant="body2" className="font-mono text-sm break-all">
                {ref.sha256 ?? akMT('rasp.settings.evals.case.noDigest')}
              </AkTypography>

              <RaspStatusChip status="warned" label={ref.verification} />

              <AkTypography tag="span" variant="body2" color="textSecondary">
                {ref.sourcePointer}
                {evidence.data?.id === ref.id && ` — ${evalEvidenceText(evidence.data)}`}
              </AkTypography>
            </div>
          ))}
        </div>
      </RaspPanelBody>
    </RaspPanel>
  );
}
