import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import type { ApiRaspPolicyActivityRow, ApiRaspPolicyVersionRow } from '@irene/api/services/rasp';

import { RaspStatusChip, type RaspStatus } from '@/features/rasp/components/rasp-status-chip';
import { RaspTimestamp } from '@/features/rasp/components/rasp-timestamp';
import { raspApprovalActionName } from '@/features/rasp/pages/approvals/utils';
import { CutText, PillPlaceholder } from '@/features/rasp/pages/threats/components/table-cells';

const version = createAkTableColumns<ApiRaspPolicyVersionRow>();
const activity = createAkTableColumns<ApiRaspPolicyActivityRow>();

const VERSION_STATUS: Record<ApiRaspPolicyVersionRow['status'], RaspStatus> = {
  active: 'ok',
  rolling_out: 'monitoring',
  replaced: 'off',
};

/** The states a request can be in, as the console names and colours them. */
const REQUEST_STATUS = {
  pending: 'warned',
  approved: 'ok',
  refused: 'blocked',
  expired: 'off',
  outdated: 'off',
} as const satisfies Record<string, RaspStatus>;

/** Whether the console has a name for a request's state. */
const isNamedState = (state: string): state is keyof typeof REQUEST_STATUS =>
  state in REQUEST_STATUS;

/** Someone's address, or that they are no longer a member. */
const personName = (name: string) => name || akMT('rasp.apps.policyTab.unknownPerson');

/**
 * Says in one line what a version changed.
 *
 * @param row - The version.
 * @returns The line.
 */
function changeText({ isFirst, rollbackFrom, changed, rolloutPercent }: ApiRaspPolicyVersionRow) {
  if (rollbackFrom) {
    return akMT('rasp.apps.policyTab.history.rolledBack', { from: rollbackFrom });
  }

  if (isFirst) {
    return akMT('rasp.apps.policyTab.history.first');
  }

  if (changed.length > 0) {
    return changed.join(', ');
  }

  return rolloutPercent > 10
    ? akMT('rasp.apps.policyTab.history.rolledOut', { percent: rolloutPercent })
    : akMT('rasp.apps.policyTab.history.otherSettings');
}

/** Says in one line what was asked. */
function requestText({
  action,
  version: wanted,
  rolloutPercent,
  rollbackFrom,
}: ApiRaspPolicyActivityRow) {
  if (rollbackFrom && wanted) {
    return akMT('rasp.apps.policyTab.history.asks.rollback', {
      from: rollbackFrom,
      version: wanted,
    });
  }

  return action === 'policy.publish' && wanted
    ? akMT('rasp.apps.policyTab.history.asks.publish', { version: wanted, percent: rolloutPercent })
    : raspApprovalActionName(action);
}

/**
 * The columns of an app's policy versions.
 *
 * @param onRollBack - Asks to go back to the version it is given; left out for
 *   someone who may only read.
 * @returns The columns.
 */
export const versionColumns = (onRollBack?: (version: number) => void) =>
  version.columns([
    version.accessor('version', {
      header: () => akMT('rasp.apps.policyTab.history.columns.version'),
      meta: { width: '9%' },
      cell: ({ getValue }) => `v${getValue()}`,
    }),

    version.accessor('status', {
      header: () => akMT('rasp.apps.policyTab.history.columns.status'),
      meta: { width: '14%', placeholder: PillPlaceholder },
      cell: ({ getValue }) => (
        <RaspStatusChip
          status={VERSION_STATUS[getValue()]}
          label={akMT(`rasp.apps.policyTab.status.${getValue()}`)}
        />
      ),
    }),

    version.accessor('changed', {
      header: () => akMT('rasp.apps.policyTab.history.columns.change'),
      meta: { width: '27%' },
      cell: ({ row: { original } }) => <CutText text={changeText(original)} />,
    }),

    version.accessor('publishedAt', {
      header: () => akMT('rasp.apps.policyTab.history.columns.published'),
      meta: { width: '17%' },
      cell: ({ getValue }) => <RaspTimestamp iso={getValue()} withRelative={false} />,
    }),

    version.accessor('publishedBy', {
      header: () => akMT('rasp.apps.policyTab.history.columns.by'),
      meta: { width: '20%' },
      cell: ({ row: { original } }) => (
        <span className="flex min-w-0 flex-col">
          <CutText text={personName(original.publishedBy)} />

          {original.approvedBy && (
            <span className="truncate text-sm text-foreground-muted" title={original.approvedBy}>
              {akMT('rasp.apps.policyTab.history.approvedBy', { name: original.approvedBy })}
            </span>
          )}
        </span>
      ),
    }),

    ...(onRollBack
      ? [
          version.display({
            id: 'rollBack',
            header: () => akMT('rasp.apps.policyTab.history.columns.rollBack'),
            meta: { width: '13%' },
            cell: ({ row: { original } }) =>
              original.status === 'replaced' && (
                <AkButton
                  variant="outlined"
                  color="neutral"
                  size="sm"
                  aria-label={akMT('rasp.apps.policyTab.history.rollBackLabel', {
                    version: original.version,
                  })}
                  onClick={() => onRollBack(original.version)}
                >
                  {akMT('rasp.apps.policyTab.history.rollBack')}
                </AkButton>
              ),
          }),
        ]
      : []),
  ]);

/**
 * The columns of what was asked about an app's policy.
 *
 * @returns The columns.
 */
export const activityColumns = () =>
  activity.columns([
    activity.accessor('requestedAt', {
      header: () => akMT('rasp.apps.policyTab.history.columns.date'),
      meta: { width: '18%' },
      cell: ({ getValue }) => <RaspTimestamp iso={getValue()} withRelative={false} />,
    }),

    activity.accessor('action', {
      header: () => akMT('rasp.apps.policyTab.history.columns.change'),
      meta: { width: '36%' },
      cell: ({ row: { original } }) => <CutText text={requestText(original)} />,
    }),

    activity.accessor('requestedBy', {
      header: () => akMT('rasp.apps.policyTab.history.columns.by'),
      meta: { width: '20%' },
      cell: ({ getValue }) => <CutText text={personName(getValue())} />,
    }),

    activity.accessor('state', {
      header: () => akMT('rasp.apps.policyTab.history.columns.outcome'),
      meta: { width: '26%', placeholder: PillPlaceholder },
      cell: ({ row: { original } }) => (
        <span className="flex min-w-0 items-center gap-2">
          <RaspStatusChip
            status={isNamedState(original.state) ? REQUEST_STATUS[original.state] : 'off'}
            label={
              isNamedState(original.state)
                ? akMT(`rasp.apps.policyTab.history.states.${original.state}`)
                : original.state
            }
          />

          {original.decidedBy && (
            <CutText
              text={akMT('rasp.apps.policyTab.history.decidedBy', { name: original.decidedBy })}
            />
          )}
        </span>
      ),
    }),
  ]);
