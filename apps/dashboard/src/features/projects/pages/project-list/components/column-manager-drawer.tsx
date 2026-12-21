import { akMT } from '@irene/translations/intl';
import { AkDrawer, AkDrawerBody, AkDrawerContent, AkDrawerHeader } from '@irene/ui/ak-drawer';
import type { ProjectColumn } from '@/features/projects/utils/columns';

import { ColumnManager } from './column-manager';

interface ColumnManagerDrawerProps {
  open: boolean;
  columns: ProjectColumn[];
  onOpenChange: (open: boolean) => void;
  onApply: (columns: ProjectColumn[]) => void;
}

/**
 * The panel the column manager sits in.
 *
 * The manager is keyed to the columns it opened on, so it starts from what the
 * table is drawing now rather than from what was abandoned the last time.
 *
 * @param props.open - Whether the panel is on screen.
 * @param props.columns - The table's columns as they stand.
 * @param props.onOpenChange - Called as the panel opens and closes.
 * @param props.onApply - Called with the columns to draw from now on.
 */
export function ColumnManagerDrawer({
  open,
  columns,
  onOpenChange,
  onApply,
}: Readonly<ColumnManagerDrawerProps>) {
  return (
    <AkDrawer open={open} onOpenChange={onOpenChange}>
      <AkDrawerContent anchor="right" data-test-project-column-manager-drawer>
        <AkDrawerHeader title={akMT('projectList.manageColumns')} closeLabel={akMT('close')} />

        <AkDrawerBody noGutter>
          <ColumnManager
            key={open ? 'open' : 'closed'}
            columns={columns}
            onApply={(next) => {
              onApply(next);
              onOpenChange(false);
            }}
          />
        </AkDrawerBody>
      </AkDrawerContent>
    </AkDrawer>
  );
}
