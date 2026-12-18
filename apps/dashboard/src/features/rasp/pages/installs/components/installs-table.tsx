import { useMemo, useState } from 'react';

import {
  AkSelect,
  AkSelectContent,
  AkSelectItem,
  AkSelectTrigger,
  AkSelectValue,
} from '@irene/ui/ak-select';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkInput } from '@irene/ui/ak-input';
import { AkLabel } from '@irene/ui/ak-label';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspInstallRow, ApiRaspRiskRow } from '@irene/api/services/rasp';

import {
  raspInstallStateLabel,
  raspInstallStatus,
  raspRiskTone,
} from '@/features/rasp/pages/installs/utils';

import { RaspEmptyState } from '@/features/rasp/components/rasp-states';
import { RaspStatusChip } from '@/features/rasp/components/rasp-status-chip';
import { RaspTimestamp } from '@/features/rasp/components/rasp-timestamp';
import { RASP_INSTALL_STATES } from '@/features/rasp/queries/installs';
import { shortenRaspDigest } from '@/features/rasp/utils/format';

/** The state filter's value for every state. */
const ALL_STATES = 'all';

/** One install, with its risk score joined from the risk read, when it has one. */
interface RaspInstallListRow extends ApiRaspInstallRow {
  risk?: ApiRaspRiskRow;
}

/** What the action column needs: whether the member may ask, and how. */
interface RaspInstallActions {
  canRequest: boolean;
  isRequesting: boolean;
  onRequest: (install: ApiRaspInstallRow, revoke: boolean) => void;
}

const installColumn = createAkTableColumns<RaspInstallListRow>();

/**
 * An install's risk score out of 100, coloured by its band, marked risky when
 * rasp-api says so; a dash for an install the events have not scored.
 *
 * @param props.risk - The install's score, undefined when it has none.
 */
function RiskCell({ risk }: Readonly<{ risk?: ApiRaspRiskRow }>) {
  if (!risk) {
    return (
      <AkTypography tag="span" variant="body2" color="textSecondary">
        {akMT('rasp.common.none')}
      </AkTypography>
    );
  }

  return (
    <span
      className="inline-flex items-baseline gap-1"
      title={akMT('rasp.installs.list.riskDetail', {
        severity: risk.severityMax,
        events: risk.events,
        days: risk.lastSeenDays,
      })}
      data-test-rasp-install-risk
    >
      <AkTypography
        tag="span"
        variant="body2"
        fontWeight="bold"
        color={raspRiskTone(risk.riskScore)}
        className="font-mono"
      >
        {risk.riskScore}
      </AkTypography>

      <AkTypography tag="span" variant="body2" color="textSecondary">
        {akMT('rasp.installs.list.riskOutOf')}
      </AkTypography>

      {risk.risky && (
        <AkTypography
          tag="span"
          variant="body2"
          color={raspRiskTone(risk.riskScore)}
          className="font-mono"
          data-test-rasp-install-risky
        >
          {akMT('rasp.installs.list.risky')}
        </AkTypography>
      )}
    </span>
  );
}

/**
 * The columns of the installs table. The action column is there only for a
 * member who may ask for a revocation or a restore.
 *
 * @param actions - Whether the member may ask, and how.
 * @returns The columns.
 */
function installColumns({ canRequest, isRequesting, onRequest }: RaspInstallActions) {
  const columns = installColumn.columns([
    installColumn.accessor('installId', {
      header: () => akMT('rasp.installs.list.columns.install'),
      meta: { width: '18%' },
      cell: ({ row }) => (
        <div className="flex min-w-0 flex-col">
          <AkTypography
            tag="span"
            variant="body2"
            className="font-mono break-all"
            title={row.original.installId}
          >
            {shortenRaspDigest(row.original.installId)}
          </AkTypography>

          <AkTypography tag="span" variant="body2" color="textSecondary">
            {row.original.algorithm}
          </AkTypography>
        </div>
      ),
    }),

    installColumn.accessor('risk', {
      header: () => akMT('rasp.installs.list.columns.risk'),
      meta: { width: '11%' },
      cell: ({ getValue }) => <RiskCell risk={getValue()} />,
    }),

    installColumn.accessor('appId', {
      header: () => akMT('rasp.installs.list.columns.app'),
      meta: { width: '22%' },
      cell: ({ row }) => (
        <div className="flex min-w-0 flex-col">
          <AkTypography tag="span" variant="body2" fontWeight="medium" breakWord>
            {row.original.appId}
          </AkTypography>

          <AkTypography tag="span" variant="body2" color="textSecondary">
            {[row.original.platform, row.original.appVersion]
              .map((part) => part ?? akMT('rasp.common.none'))
              .join(' · ')}
          </AkTypography>
        </div>
      ),
    }),

    installColumn.accessor('state', {
      header: () => akMT('rasp.installs.list.columns.state'),
      meta: { width: '12%' },
      cell: ({ getValue }) => (
        <RaspStatusChip
          status={raspInstallStatus(getValue())}
          label={raspInstallStateLabel(getValue())}
        />
      ),
    }),

    installColumn.accessor('policyVersionServed', {
      header: () => akMT('rasp.installs.list.columns.policy'),
      meta: { width: '9%' },
      cell: ({ getValue }) => {
        const version = getValue();

        return (
          <AkTypography tag="span" variant="body2" color="textSecondary" className="font-mono">
            {version === null || version === undefined
              ? akMT('rasp.common.none')
              : akMT('rasp.installs.list.policyVersion', { version })}
          </AkTypography>
        );
      },
    }),

    installColumn.accessor('lastSeenAt', {
      header: () => akMT('rasp.installs.list.columns.seen'),
      meta: { width: '18%' },
      cell: ({ row }) => (
        <div className="flex flex-col gap-1">
          <RaspTimestamp iso={row.original.firstSeenAt} withRelative={false} />

          <RaspTimestamp iso={row.original.lastSeenAt} />
        </div>
      ),
    }),
  ]);

  if (!canRequest) {
    return columns;
  }

  return installColumn.columns([
    ...columns,
    installColumn.display({
      id: 'action',
      header: () => <span className="sr-only">{akMT('rasp.installs.list.columns.action')}</span>,
      meta: { width: '10%', align: 'right' },
      cell: ({ row }) => {
        const revoke = row.original.state !== 'revoked';

        return (
          <AkButton
            variant="outlined"
            color={revoke ? 'error' : 'neutral'}
            size="sm"
            disabled={isRequesting}
            onClick={() => onRequest(row.original, revoke)}
            data-test-rasp-install-action={revoke ? 'revoke' : 'restore'}
          >
            {revoke ? akMT('rasp.installs.list.revoke') : akMT('rasp.installs.list.restore')}
          </AkButton>
        );
      },
    }),
  ]);
}

/** Props for `RaspInstallsTable`. */
interface RaspInstallsTableProps extends RaspInstallActions {
  installs: ApiRaspInstallRow[];
  risk?: ApiRaspRiskRow[];
}

/**
 * One page of installs, each with its risk score joined from the risk read,
 * narrowed to those whose install id starts with what the member typed.
 *
 * @param props.installs - The page of installs.
 * @param props.risk - Every install's score; an install it does not name reads a dash.
 * @param props.canRequest - Whether the member may ask to revoke or restore.
 * @param props.isRequesting - Whether a request is on its way, which disables the actions.
 * @param props.onRequest - Asks to revoke an install, or to restore a revoked one.
 */
export function RaspInstallsTable({
  installs,
  risk,
  canRequest,
  isRequesting,
  onRequest,
}: Readonly<RaspInstallsTableProps>) {
  const [query, setQuery] = useState('');

  const columns = useMemo(
    () => installColumns({ canRequest, isRequesting, onRequest }),
    [canRequest, isRequesting, onRequest]
  );

  const rows = useMemo((): RaspInstallListRow[] => {
    const byInstall = new Map((risk ?? []).map((entry) => [entry.installId, entry]));
    const needle = query.trim().toLowerCase();

    return installs
      .filter((install) => install.installId.toLowerCase().startsWith(needle))
      .map((install) => ({ ...install, risk: byInstall.get(install.installId) }));
  }, [installs, risk, query]);

  return (
    <div className="flex flex-col" data-test-rasp-installs-table>
      <div className="flex w-60 flex-col gap-1 px-4 pt-3">
        <AkLabel htmlFor="rasp-installs-find" size="small">
          {akMT('rasp.installs.list.findLabel')}
        </AkLabel>

        <AkInput
          id="rasp-installs-find"
          value={query}
          maxLength={128}
          placeholder={akMT('rasp.installs.list.findPlaceholder')}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      <AkTable
        columns={columns}
        data={rows}
        caption={akMT('rasp.installs.list.tableCaption')}
        getRowId={(install) => install.id}
        emptyState={<RaspEmptyState title={akMT('rasp.installs.list.noMatch')} />}
      />
    </div>
  );
}

/** Props for `RaspInstallStateFilter`. */
interface RaspInstallStateFilterProps {
  state: string;
  onStateChange: (state: string) => void;
}

/**
 * Narrows the installs to one state, which rasp-api applies, so the page and
 * its total are those of the state.
 *
 * @param props.state - The state chosen; empty for every state.
 * @param props.onStateChange - Chooses a state; empty for every state.
 */
export function RaspInstallStateFilter({
  state,
  onStateChange,
}: Readonly<RaspInstallStateFilterProps>) {
  return (
    <div className="flex w-40 flex-col gap-1">
      <AkLabel id="rasp-installs-state-label" size="small">
        {akMT('rasp.installs.list.stateLabel')}
      </AkLabel>

      <AkSelect
        value={state || ALL_STATES}
        onValueChange={(value) => onStateChange(value === ALL_STATES ? '' : value)}
      >
        <AkSelectTrigger aria-labelledby="rasp-installs-state-label" className="h-9 w-full">
          <AkSelectValue />
        </AkSelectTrigger>

        <AkSelectContent position="popper">
          <AkSelectItem value={ALL_STATES}>{akMT('rasp.installs.list.allStates')}</AkSelectItem>

          {RASP_INSTALL_STATES.map((option) => (
            <AkSelectItem key={option} value={option}>
              {raspInstallStateLabel(option)}
            </AkSelectItem>
          ))}
        </AkSelectContent>
      </AkSelect>
    </div>
  );
}
