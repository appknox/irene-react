import { akMT } from '@irene/translations/intl';
import { AkCheckbox } from '@irene/ui/ak-checkbox';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiOrganizationUser } from '@irene/api/services/organization';

const userColumn = createAkTableColumns<ApiOrganizationUser>();

/** What the picking column needs to draw and answer. */
interface AddMemberColumnsOptions {
  picked: number[];
  isAdding: boolean;
  onPick: (userId: number, isPicked: boolean) => void;
}

/**
 * Builds the two columns the add-member table shows: the person, and the box
 * that picks them out.
 *
 * @param options.picked - The people already picked out.
 * @param options.isAdding - Whether a send is in flight, which closes the boxes.
 * @param options.onPick - Called with a person and whether they are now picked.
 * @returns The columns, ready for `AkTable`.
 */
export const buildAddMemberColumns = ({ picked, isAdding, onPick }: AddMemberColumnsOptions) =>
  userColumn.columns([
    userColumn.accessor('username', {
      header: () => akMT('name'),
      meta: { width: '75%' },
      cell: ({ getValue }) => (
        <AkTypography tag="span" noWrap title={getValue()} data-test-add-member-name>
          {getValue()}
        </AkTypography>
      ),
    }),

    userColumn.display({
      id: 'action',
      header: () => akMT('action'),
      meta: { width: '25%', align: 'center' },
      cell: ({ row }) => (
        <AkCheckbox
          checked={picked.includes(row.original.id)}
          disabled={isAdding}
          onCheckedChange={(checked) => onPick(row.original.id, checked === true)}
          aria-label={`${akMT('addUser')} ${row.original.username}`}
          data-test-add-member-pick
        />
      ),
    }),
  ]);
