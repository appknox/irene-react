import { akMT } from '@irene/translations/intl';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import type { RaspProtectionResponse } from '@irene/api/services/rasp';

import {
  RaspStatusChip,
  RaspTag,
  type RaspStatus,
} from '@/features/rasp/components/rasp-status-chip';

import {
  CutText,
  DetailsButton,
  DetailsPlaceholder,
  PillPlaceholder,
} from '@/features/rasp/pages/threats/components/table-cells';

import { raspModuleName } from '../utils';
import type { RaspDraftedResponse } from '../policy-draft';

const response = createAkTableColumns<RaspDraftedResponse>();

const STATUS: Record<RaspProtectionResponse, RaspStatus> = {
  monitor: 'monitoring',
  soft_block: 'warned',
  hard_block: 'blocked',
  built_in: 'off',
};

/** What a protection does, a soft block with what it does to the user. */
const responseText = ({ response: chosen, softBlockAction }: RaspDraftedResponse) =>
  chosen === 'soft_block' && softBlockAction
    ? akMT(`rasp.apps.policyTab.responses.soft.${softBlockAction}`)
    : akMT(`rasp.apps.policyTab.responses.names.${chosen}`);

/** Where a protection works. */
function screensText({ response: chosen, screens }: RaspDraftedResponse) {
  if (chosen === 'built_in') {
    return akMT('rasp.apps.policyTab.responses.wholeApp');
  }

  return screens.length > 0
    ? akMT('rasp.apps.policyTab.responses.screens', { count: screens.length })
    : akMT('rasp.apps.policyTab.responses.allScreens');
}

/**
 * The columns of an app's protections, each with its own placeholder.
 *
 * @param onEdit - Opens the protection whose `id` it is given; left out for
 *   someone who may only read.
 * @returns The columns.
 */
export const responseColumns = (onEdit?: (id: string) => void) =>
  response.columns([
    response.accessor('name', {
      header: () => akMT('rasp.apps.policyTab.responses.columns.protection'),
      meta: { width: '34%' },
      cell: ({ row: { original } }) => (
        <span className="flex min-w-0 items-center gap-2">
          <CutText text={original.name} />

          {original.isEdited && <RaspTag label={akMT('rasp.apps.policyTab.responses.edited')} />}
        </span>
      ),
    }),

    response.accessor('module', {
      header: () => akMT('rasp.apps.policyTab.responses.columns.module'),
      meta: { width: '20%' },
      cell: ({ getValue }) => <CutText text={raspModuleName(getValue())} />,
    }),

    response.accessor('response', {
      header: () => akMT('rasp.apps.policyTab.responses.columns.response'),
      meta: { width: '22%', placeholder: PillPlaceholder },
      cell: ({ row: { original } }) => (
        <RaspStatusChip status={STATUS[original.response]} label={responseText(original)} />
      ),
    }),

    response.accessor('screens', {
      header: () => akMT('rasp.apps.policyTab.responses.columns.screens'),
      meta: { width: '16%' },
      cell: ({ row: { original } }) => (
        <span title={original.screens.join(', ') || undefined}>{screensText(original)}</span>
      ),
    }),

    ...(onEdit
      ? [
          response.display({
            id: 'edit',
            header: () => akMT('rasp.apps.policyTab.responses.columns.edit'),
            meta: { width: '8%', placeholder: DetailsPlaceholder },
            cell: ({ row: { original } }) =>
              original.response !== 'built_in' && (
                <DetailsButton
                  label={akMT('rasp.apps.policyTab.responses.open', { name: original.name })}
                  onClick={() => onEdit(original.id)}
                />
              ),
          }),
        ]
      : []),
  ]);
