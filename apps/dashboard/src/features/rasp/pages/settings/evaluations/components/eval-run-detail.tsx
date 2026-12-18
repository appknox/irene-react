import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';
import { AkButton } from '@irene/ui/ak-button';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspEvalCaseRow, ApiRaspEvalRunDetail } from '@irene/api/services/rasp';

import { RaspKeyValues } from '@/features/rasp/components/rasp-key-values';
import { RaspPanel, RaspPanelBody } from '@/features/rasp/components/rasp-panel';
import { RaspErrorState, RaspLoadingState } from '@/features/rasp/components/rasp-states';
import { RaspStatusChip, RaspTag } from '@/features/rasp/components/rasp-status-chip';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspEvalCasesOptions, raspEvalRunOptions } from '@/features/rasp/queries/settings';

import { evalEffectText, evalLegLabel, evalTimeline, evalVerdictStatus } from '../utils';
import { RaspEvalCaseDetail } from './eval-case-detail';
import { EvalHeading } from './eval-heading';

/**
 * A run's facts, the published sources it was imported from, and the
 * artefacts it measured.
 *
 * @param props.run - The run.
 */
function RunRecord({ run }: Readonly<{ run: ApiRaspEvalRunDetail }>) {
  return (
    <>
      <RaspKeyValues
        rows={[
          {
            id: 'run-date',
            label: akMT('rasp.settings.evals.run.runDate'),
            value: run.runAt
              ? `${run.runDate} ${run.runAt}`
              : akMT('rasp.settings.evals.run.noTime', { day: run.runDate }),
          },
          {
            id: 'environment',
            label: akMT('rasp.settings.evals.environment'),
            value: run.environmentCode ?? akMT('rasp.common.unknown'),
          },
          {
            id: 'commit',
            label: akMT('rasp.settings.evals.run.commit'),
            value: (
              <span className="font-mono">
                {run.targetCoreCommit ?? akMT('rasp.settings.evals.notNamed')}
              </span>
            ),
          },
          {
            id: 'imported',
            label: akMT('rasp.settings.evals.run.imported'),
            value: run.importedAt,
          },
        ]}
      />

      <div className="flex flex-col gap-1">
        <EvalHeading>{akMT('rasp.settings.evals.run.sources')}</EvalHeading>

        {run.sources.map((source) => (
          <AkTypography key={source.path} variant="body2" className="font-mono text-sm break-all">
            {source.path}

            <AkTypography tag="span" variant="body2" color="textSecondary" className="text-sm">
              {` — ${source.sha256}`}
            </AkTypography>
          </AkTypography>
        ))}
      </div>

      <div className="flex flex-col gap-1">
        <EvalHeading>{akMT('rasp.settings.evals.run.artefacts')}</EvalHeading>

        {run.artifacts.map((artifact) => (
          <div
            key={`${artifact.role}:${artifact.sha256 ?? ''}:${artifact.variant ?? ''}`}
            className="flex flex-wrap items-center gap-2"
          >
            <AkTypography tag="span" variant="body2">
              {`${artifact.role}:`}
            </AkTypography>

            <AkTypography tag="span" variant="body2" className="font-mono text-sm break-all">
              {artifact.sha256 ?? akMT('rasp.settings.evals.run.noDigestNamed')}
            </AkTypography>

            <RaspStatusChip
              status={artifact.digestState === 'verified' ? 'ok' : 'warned'}
              label={artifact.digestState ?? akMT('rasp.common.unknown')}
            />
          </div>
        ))}
      </div>
    </>
  );
}

/**
 * The honest timeline of a run: each case's leg, verdict and detections, and
 * its effect only when a probe measured one. A replay of the record.
 *
 * @param props.cases - The run's cases.
 */
function RunTimeline({ cases }: Readonly<{ cases: ApiRaspEvalCaseRow[] }>) {
  return (
    <div className="flex flex-col gap-2">
      <EvalHeading>{akMT('rasp.settings.evals.run.timeline')}</EvalHeading>

      <ol className="flex flex-col gap-2" data-test-rasp-eval-timeline>
        {evalTimeline(cases).map((theCase) => (
          <li key={theCase.id} className="flex flex-col gap-1 rounded-sm border border-border p-3">
            <div className="flex flex-wrap items-center gap-2">
              <RaspTag label={evalLegLabel(theCase.leg)} />

              <RaspStatusChip
                status={evalVerdictStatus(theCase.runnerVerdict)}
                label={theCase.runnerVerdict}
              />

              {theCase.blockedClass && (
                <RaspStatusChip status="blocked" label={theCase.blockedClass} />
              )}

              <AkTypography tag="span" variant="body2" color="textSecondary">
                {theCase.sourceRowKey}
              </AkTypography>
            </div>

            <AkTypography variant="body2">
              {akMT('rasp.settings.evals.run.detections')}{' '}
              {theCase.detections.length > 0
                ? theCase.detections.map((detection) => (
                    <span key={`${detection.threatId}:${detection.source}`} className="mr-2">
                      <span className="font-mono">{detection.threatId}</span>{' '}
                      <AkTypography tag="span" variant="body2" color="textSecondary">
                        {`(${detection.source})`}
                      </AkTypography>
                    </span>
                  ))
                : akMT('rasp.settings.evals.run.noDetections')}
            </AkTypography>

            <AkTypography variant="body2">
              {akMT('rasp.settings.evals.run.effect', { effect: evalEffectText(theCase) })}
              {!theCase.effectProbeKind && ` ${akMT('rasp.settings.evals.run.noProbe')}`}
            </AkTypography>
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * The cases of a run as a row of buttons, and the one chosen beneath them.
 *
 * @param props.cases - The run's cases.
 */
function RunCases({ cases }: Readonly<{ cases: ApiRaspEvalCaseRow[] }>) {
  const [caseId, setCaseId] = useState('');

  return (
    <>
      <div className="flex flex-col gap-2">
        <AkTypography variant="body2" fontWeight="medium">
          {akMT('rasp.settings.evals.run.cases')}
        </AkTypography>

        <div className="flex flex-wrap gap-2" data-test-rasp-eval-cases>
          {cases.map((theCase) => (
            <AkButton
              key={theCase.id}
              size="sm"
              variant={theCase.id === caseId ? 'filled' : 'outlined'}
              color={theCase.id === caseId ? 'primary' : 'neutral'}
              aria-pressed={theCase.id === caseId}
              onClick={() => setCaseId(theCase.id)}
            >
              {theCase.sourceRowKey}
            </AkButton>
          ))}
        </div>
      </div>

      {caseId && <RaspEvalCaseDetail caseId={caseId} />}
    </>
  );
}

/**
 * One run: its record and timeline in a panel, then its cases and the case
 * chosen. The panel waits on both the run and its cases, as the console it
 * replaces did.
 *
 * @param props.runId - The run.
 */
export function RaspEvalRunDetail({ runId }: Readonly<{ runId: string }>) {
  const organizationId = useRaspOrganizationId();
  const run = useQuery(raspEvalRunOptions(organizationId, runId));
  const cases = useQuery(raspEvalCasesOptions(organizationId, runId));

  if (run.isPending || cases.isPending) {
    return <RaspLoadingState />;
  }

  if (run.isError) {
    return <RaspErrorState error={run.error} onRetry={() => void run.refetch()} />;
  }

  return (
    <div className="flex flex-col gap-4" data-test-rasp-eval-run-detail>
      <RaspPanel title={run.data.externalRunId} note={<RaspTag label={run.data.sourceKind} />}>
        <RaspPanelBody>
          <AkAlert variant="info" role="note">
            <AkAlertDescription>{run.data.summary}</AkAlertDescription>
          </AkAlert>

          <RunRecord run={run.data} />

          {cases.isError ? (
            <RaspErrorState error={cases.error} onRetry={() => void cases.refetch()} />
          ) : (
            <RunTimeline cases={cases.data} />
          )}
        </RaspPanelBody>
      </RaspPanel>

      {cases.isSuccess && <RunCases cases={cases.data} />}
    </div>
  );
}
