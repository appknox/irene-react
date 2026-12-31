import { akMT } from '@irene/translations/intl';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import type { ApiRaspAppBuildRow } from '@irene/api/services/rasp';

import {
  CutText,
  DetailsButton,
  DetailsPlaceholder,
  PillPlaceholder,
} from '@/features/rasp/pages/threats/components/table-cells';

import { RaspStatusChip, RaspTag } from '@/features/rasp/components/rasp-status-chip';
import { RaspTimestamp } from '@/features/rasp/components/rasp-timestamp';
import { raspBuildStatus, raspBuildStatusName } from '@/features/rasp/utils/builds';

const build = createAkTableColumns<ApiRaspAppBuildRow>();

/** What the columns need to know beyond the rows. */
interface BuildColumnsOptions {
  latestId: string | undefined;
  onOpen: (id: string) => void;
}

/**
 * The columns of an app's builds, each with its own placeholder.
 *
 * @param options.latestId - The newest build that did not fail, marked "Latest".
 * @param options.onOpen - Opens the build whose `id` it is given.
 * @returns The columns.
 */
export const buildColumns = ({ latestId, onOpen }: BuildColumnsOptions) =>
  build.columns([
    build.accessor('id', {
      header: () => akMT('rasp.apps.builds.columns.build'),
      meta: { width: '20%' },
      cell: ({ getValue }) => (
        <span className="flex items-center gap-2">
          <span className="font-mono" title={getValue()}>
            {getValue().slice(0, 8)}
          </span>

          {getValue() === latestId && <RaspTag label={akMT('rasp.apps.builds.latest')} />}
        </span>
      ),
    }),

    build.accessor('status', {
      header: () => akMT('rasp.apps.builds.columns.status'),
      meta: { width: '14%', placeholder: PillPlaceholder },
      cell: ({ getValue }) => (
        <RaspStatusChip
          status={raspBuildStatus(getValue())}
          label={raspBuildStatusName(getValue())}
        />
      ),
    }),

    build.accessor('sourceName', {
      header: () => akMT('rasp.apps.builds.columns.file'),
      meta: { width: '26%' },
      cell: ({ getValue }) => <CutText text={getValue()} />,
    }),

    build.accessor('profile', {
      header: () => akMT('rasp.apps.builds.columns.profile'),
      meta: { width: '18%' },
      cell: ({ getValue }) => <CutText text={getValue() ?? null} />,
    }),

    build.accessor('createdAt', {
      header: () => akMT('rasp.apps.builds.columns.created'),
      meta: { width: '14%' },
      cell: ({ getValue }) => <RaspTimestamp iso={getValue()} withRelative={false} />,
    }),

    build.display({
      id: 'details',
      header: () => akMT('rasp.apps.builds.columns.details'),
      meta: { width: '8%', placeholder: DetailsPlaceholder },
      cell: ({ row: { original } }) => (
        <DetailsButton
          label={akMT('rasp.apps.builds.open', { id: original.id.slice(0, 8) })}
          onClick={() => onOpen(original.id)}
        />
      ),
    }),
  ]);
