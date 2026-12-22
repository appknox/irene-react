import { ENUMS } from '@irene/enums';
import { akMT } from '@irene/translations/intl';
import { AkCheckbox } from '@irene/ui/ak-checkbox';
import { AkIcon } from '@irene/ui/ak-icon';
import { createAkTableColumns } from '@irene/ui/ak-table/helpers';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiOrganizationProject } from '@irene/api/services/organization';

const projectColumn = createAkTableColumns<ApiOrganizationProject>();

/** What the picking column needs to draw and answer. */
interface AddProjectColumnsOptions {
  picked: number[];
  isAdding: boolean;
  onPick: (projectId: number, isPicked: boolean) => void;
}

/**
 * Builds the two columns the add-project table shows: the project, and the box
 * that picks it out.
 *
 * @param options.picked - The projects already picked out.
 * @param options.isAdding - Whether a send is in flight, which closes the boxes.
 * @param options.onPick - Called with a project and whether it is now picked.
 * @returns The columns, ready for `AkTable`.
 */
export const buildAddProjectColumns = ({ picked, isAdding, onPick }: AddProjectColumnsOptions) =>
  projectColumn.columns([
    projectColumn.accessor('package_name', {
      header: () => akMT('name'),
      meta: { width: '75%' },
      cell: ({ row, getValue }) => (
        <div className="flex min-w-0 items-center gap-3.5">
          <AkIcon
            name={
              row.original.platform === ENUMS.PLATFORM.IOS
                ? 'fa-brands:apple'
                : 'material-symbols:android'
            }
            size="1.2rem"
            className={row.original.platform === ENUMS.PLATFORM.IOS ? 'text-ios' : 'text-android'}
            aria-hidden
          />

          <AkTypography
            tag="span"
            noWrap
            title={getValue()}
            className="min-w-0"
            data-test-add-project-name
          >
            {getValue()}
          </AkTypography>
        </div>
      ),
    }),

    projectColumn.display({
      id: 'action',
      header: () => akMT('action'),
      meta: { width: '25%', align: 'center' },
      cell: ({ row }) => (
        <AkCheckbox
          checked={picked.includes(row.original.id)}
          disabled={isAdding}
          onCheckedChange={(checked) => onPick(row.original.id, checked === true)}
          aria-label={`${akMT('addProject')} ${row.original.package_name}`}
          data-test-add-project-pick
        />
      ),
    }),
  ]);
