import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

import { ProfileService, type ApiScanOptions } from '@irene/api/services/profile';
import { getApiErrorMessage } from '@irene/api/utils/errors';
import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkConfirmBox } from '@irene/ui/ak-confirm-box';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkInput } from '@irene/ui/ak-input';
import { AkTable } from '@irene/ui/ak-table';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import { akNotify } from '@irene/ui/notify';

import {
  apiScanFiltersOptions,
  projectSettingsKeys,
} from '@/features/projects/queries/project-settings';

import { isCapturableHost } from '@/features/projects/pages/project-settings/utils/api-url-filter';

/** One row of the filter table. */
interface UrlFilterRow {
  url: string;
}

const column = createAkTableColumns<UrlFilterRow>();

/**
 * The filter table's columns.
 *
 * @param onRemove - Asks for one endpoint to be removed.
 * @returns The columns, with the cells each draws.
 */
function buildUrlFilterColumns(onRemove: (url: string) => void) {
  return column.columns([
    column.accessor('url', {
      id: 'url',
      header: () => akMT('apiURLFilter'),
      cell: ({ getValue }) => (
        <AkTypography title={getValue()} noWrap>
          {getValue()}
        </AkTypography>
      ),
    }),

    column.display({
      id: 'action',
      header: () => akMT('action'),
      meta: { width: '60px', align: 'center' },
      cell: ({ row }) => (
        <AkIconButton
          size="small"
          onClick={() => onRemove(row.original.url)}
          aria-label={akMT('delete')}
          data-test-api-url-filter-delete={row.original.url}
        >
          <AkIcon name="material-symbols:delete" />
        </AkIconButton>
      ),
    }),
  ]);
}

/** Ties the field to the line under it that says what an endpoint looks like. */
const HELPER_TEXT_ID = 'api-url-filter-helper';

interface ApiUrlFilterProps {
  profileId: number | string;
}

/**
 * The hosts a project's API capture is limited to.
 *
 * The server replaces the whole list on every save, so adding or removing one
 * host sends the others with it. Removing is asked about first, because a
 * capture that was narrowed for a reason is widened by taking a host out.
 *
 * @param props.profileId - The project's active profile, which the filters are stored against.
 */
export function ApiUrlFilter({ profileId }: Readonly<ApiUrlFilterProps>) {
  const queryClient = useQueryClient();
  const { data: scanOptions } = useQuery(apiScanFiltersOptions(profileId));
  const [typedUrl, setTypedUrl] = useState('');
  const [urlToRemove, setUrlToRemove] = useState<string | null>(null);

  const filters = useMemo(() => scanOptions?.ds_api_capture_filters ?? [], [scanOptions]);
  const filterRows = useMemo(() => filters.map((url) => ({ url })), [filters]);

  const saveFilters = useMutation({
    mutationFn: (next: string[]) => ProfileService.updateApiScanOptions(profileId, next),
    onSuccess: (saved) => {
      queryClient.setQueryData<ApiScanOptions>(
        projectSettingsKeys.apiScanOptions(profileId),
        saved
      );

      akNotify.success(akMT('urlUpdated'));
    },
    onError: (error) => akNotify.error(getApiErrorMessage(error) ?? akMT('pleaseTryAgain')),
  });

  // Saves the typed host alongside the ones already held, once it is a host not already there.
  const addFilter = () => {
    const url = typedUrl.trim();

    if (url === '') {
      akNotify.error(akMT('emptyURLFilter'));

      return;
    }

    if (!isCapturableHost(url)) {
      akNotify.error(`${url} ${akMT('invalidURL')}`);

      return;
    }

    if (filters.includes(url)) {
      akNotify.error(akMT('urlAlreadyExists'));

      return;
    }

    saveFilters.mutate([...filters, url], { onSuccess: () => setTypedUrl('') });
  };

  // Saves the hosts without the one asked about.
  const removeFilter = () => {
    saveFilters.mutate(
      filters.filter((url) => url !== urlToRemove),
      { onSuccess: () => setUrlToRemove(null) }
    );
  };

  const captureFilterColumns = useMemo(() => buildUrlFilterColumns(setUrlToRemove), []);

  return (
    <div className="flex w-full flex-col" data-test-api-url-filter>
      <div className="flex max-w-187.5 items-start gap-2.5">
        <div className="flex w-full max-w-150 flex-col gap-1">
          <AkInput
            value={typedUrl}
            onChange={(event) => setTypedUrl(event.target.value)}
            placeholder={akMT('templates.enterAPIEndpoint')}
            aria-label={akMT('templates.enterAPIEndpoint')}
            aria-describedby={HELPER_TEXT_ID}
            data-test-api-url-filter-input
          />

          <AkTypography id={HELPER_TEXT_ID} variant="body2" color="textSecondary">
            {akMT('templates.enterEndpoint')}
          </AkTypography>
        </div>

        <AkButton
          variant="outlined"
          onClick={addFilter}
          disabled={saveFilters.isPending}
          loading={saveFilters.isPending}
          leftIcon={<AkIcon name="material-symbols:add" />}
          data-test-api-url-filter-add
        >
          {akMT('templates.addNewUrlFilter')}
        </AkButton>
      </div>

      {filterRows.length > 0 && (
        <div className="mt-3.5">
          <AkTable
            dense
            columns={captureFilterColumns}
            data={filterRows}
            getRowId={(row) => row.url}
            caption={akMT('templates.apiScanURLFilter')}
            data-test-api-url-filter-table
          />
        </div>
      )}

      <AkConfirmBox
        isOpen={urlToRemove !== null}
        description={akMT('confirmBox.removeURL')}
        confirmText={akMT('yes')}
        isWorking={saveFilters.isPending}
        blurOverlay
        onConfirm={removeFilter}
        onCancel={() => setUrlToRemove(null)}
      />
    </div>
  );
}
