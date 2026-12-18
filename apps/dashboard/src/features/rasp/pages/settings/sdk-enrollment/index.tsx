import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkAlert, AkAlertDescription } from '@irene/ui/ak-alert';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiRaspSdkIntegrationRow } from '@irene/api/services/rasp';

import {
  RaspEmptyState,
  RaspErrorState,
  RaspLoadingState,
} from '@/features/rasp/components/rasp-states';

import { RaspPanel, RaspPanelBody } from '@/features/rasp/components/rasp-panel';
import { RaspStatusChip } from '@/features/rasp/components/rasp-status-chip';
import { useRaspCan, useRaspMe } from '@/features/rasp/hooks/use-rasp-me';
import { useRaspOrganizationId } from '@/features/rasp/hooks/use-rasp-organization-id';
import { raspSdkEnrollmentsOptions } from '@/features/rasp/queries/settings';
import { shortenRaspDigest } from '@/features/rasp/utils/format';

import { RaspSdkBundle } from './components/sdk-bundle';
import { RaspSdkEnrollForm } from './components/sdk-enroll-form';

const releaseColumn = createAkTableColumns<ApiRaspSdkIntegrationRow>();

/**
 * The columns of the registered releases; the last opens a release's public bundle.
 *
 * @param onView - Called with the release whose bundle to show.
 * @returns The columns.
 */
const releaseColumns = (onView: (release: ApiRaspSdkIntegrationRow) => void) =>
  releaseColumn.columns([
    releaseColumn.accessor('appId', {
      header: () => akMT('rasp.settings.sdk.columns.app'),
      meta: { width: '34%' },
      cell: ({ getValue }) => (
        <AkTypography tag="span" variant="body2" className="font-mono break-all">
          {getValue()}
        </AkTypography>
      ),
    }),

    releaseColumn.accessor('releaseDigest', {
      header: () => akMT('rasp.settings.sdk.columns.release'),
      meta: { width: '26%' },
      cell: ({ getValue }) => (
        <AkTypography tag="span" variant="body2" className="font-mono" title={getValue()}>
          {shortenRaspDigest(getValue())}
        </AkTypography>
      ),
    }),

    releaseColumn.accessor('releaseTrust', {
      header: () => akMT('rasp.settings.sdk.columns.trust'),
      meta: { width: '24%' },
      cell: ({ getValue }) =>
        getValue() === 'declared' ? (
          <RaspStatusChip status="warned" label={akMT('rasp.settings.sdk.trustDeclared')} />
        ) : (
          <RaspStatusChip status="closed" label={getValue()} />
        ),
    }),

    releaseColumn.display({
      id: 'bundle',
      header: () => akMT('rasp.settings.sdk.columns.bundle'),
      meta: { width: '16%' },
      cell: ({ row }) => (
        <AkButton
          variant="outlined"
          color="neutral"
          size="sm"
          aria-label={akMT('rasp.settings.sdk.viewBundleOf', { app: row.original.appId })}
          onClick={() => onView(row.original)}
          data-test-rasp-sdk-view-bundle
        >
          <AkIcon name="material-symbols:visibility" />
          {akMT('rasp.settings.sdk.viewBundle')}
        </AkButton>
      ),
    }),
  ]);

/**
 * SDK enrollment: registering a signed Android release, the releases already
 * registered, and the public bundle of the one chosen.
 *
 * Registering needs `enrollments:write`; a member without it reads the
 * releases only. The bundle is read when a release is chosen.
 */
export function RaspSdkEnrollmentPage() {
  const organizationId = useRaspOrganizationId();
  const releases = useQuery(raspSdkEnrollmentsOptions(organizationId));
  const me = useRaspMe();
  const canEnroll = useRaspCan('enrollments:write');
  const [chosen, setChosen] = useState<ApiRaspSdkIntegrationRow | null>(null);

  const columns = useMemo(() => releaseColumns(setChosen), []);

  return (
    <RaspPanel
      title={akMT('rasp.settings.sdk.title')}
      note={releases.isSuccess && akMT('rasp.settings.sdk.count', { count: releases.data.length })}
    >
      <RaspPanelBody>
        <AkAlert variant="info" role="note">
          <AkAlertDescription>{akMT('rasp.settings.sdk.declaredNote')}</AkAlertDescription>
        </AkAlert>

        {canEnroll && <RaspSdkEnrollForm />}

        {me.data && !canEnroll && (
          <AkTypography variant="body2" color="textSecondary" data-test-rasp-sdk-cannot-enroll>
            {akMT('rasp.settings.sdk.cannotEnroll')}
          </AkTypography>
        )}
      </RaspPanelBody>

      {releases.isPending && <RaspLoadingState />}

      {releases.isError && (
        <RaspErrorState error={releases.error} onRetry={() => void releases.refetch()} />
      )}

      {releases.isSuccess && (
        <AkTable
          columns={columns}
          data={releases.data}
          caption={akMT('rasp.settings.sdk.tableCaption')}
          getRowId={(release) => release.id}
          emptyState={<RaspEmptyState title={akMT('rasp.settings.sdk.emptyTitle')} />}
        />
      )}

      {chosen && <RaspSdkBundle release={chosen} />}
    </RaspPanel>
  );
}
