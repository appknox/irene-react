import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { cn } from '@irene/ui/cn';

import {
  listViewChange,
  treeViewChange,
  type ScanDetailsChange,
} from '@/features/sbom/utils/scan-details-changes';

import type { ScanDetailsParams } from '@/features/sbom/utils/list-params';

import { ComponentSearch } from './component-search';

/** The two joined buttons that choose between the dependency tree and the list. */
function ViewToggle({
  isTree,
  onChange,
}: Readonly<{ isTree: boolean; onChange: (change: ScanDetailsChange) => void }>) {
  return (
    <div className="flex">
      <AkIconButton
        variant="outlined"
        aria-label={akMT('sbomModule.treeView')}
        aria-pressed={isTree}
        onClick={() => onChange(treeViewChange())}
        className={cn('rounded-r-none border-r-0', isTree && 'bg-primary/10')}
        data-test-sbom-scan-tree-button
      >
        <AkIcon name="material-symbols:account-tree" className={cn(isTree && 'text-primary')} />
      </AkIconButton>

      <AkIconButton
        variant="outlined"
        aria-label={akMT('listView')}
        aria-pressed={!isTree}
        onClick={() => onChange(listViewChange())}
        className={cn('rounded-l-none', !isTree && 'bg-primary/10')}
        data-test-sbom-scan-list-button
      >
        <AkIcon
          name="material-symbols:format-list-bulleted"
          className={cn(!isTree && 'text-primary')}
        />
      </AkIconButton>
    </div>
  );
}

/** Props for the `SbomScanToolbar` component. */
interface SbomScanToolbarProps {
  params: ScanDetailsParams;
  /** Whether the view switch sits above, which the toolbar joins. */
  isAttached: boolean;
  showSearch: boolean;
  showToggle: boolean;
  /** Whether a node of the tree is open. */
  canCollapse: boolean;
  onCollapseAll: () => void;
  onChange: (change: ScanDetailsChange) => void;
}

/**
 * The row above the components: the search, the tree / list toggle and, under
 * the tree, "Collapse All".
 *
 * @param props.params - What the address narrows the view to.
 * @param props.isAttached - Whether the view switch sits above.
 * @param props.showSearch - Whether to draw the search.
 * @param props.showToggle - Whether to draw the toggle.
 * @param props.canCollapse - Whether a node of the tree is open.
 * @param props.onCollapseAll - Closes every node.
 * @param props.onChange - Called with what a control sets.
 */
export function SbomScanToolbar({
  params,
  isAttached,
  showSearch,
  showToggle,
  canCollapse,
  onCollapseAll,
  onChange,
}: Readonly<SbomScanToolbarProps>) {
  const isTree = params.viewType === 'tree';

  return (
    <div
      className={cn(
        'flex items-center justify-end border border-b-0 border-border bg-background px-3.5 py-2.5',
        showSearch && 'justify-between',
        isAttached ? 'border-t-0' : 'mt-3.5 rounded-t-xs'
      )}
      data-test-sbom-scan-toolbar
    >
      {showSearch && (
        <ComponentSearch
          query={params.query}
          placeholder={akMT('sbomModule.searchComponents')}
          onCommit={(query) => onChange({ query, offset: 0 })}
        />
      )}

      {showToggle && (
        <div className="flex items-center gap-3.5">
          {isTree && (
            <AkButton
              variant="outlined"
              color="neutral"
              disabled={!canCollapse}
              onClick={onCollapseAll}
              leftIcon={<AkIcon name="material-symbols:unfold-less" />}
              data-test-sbom-scan-collapse-all
            >
              {akMT('collapseAll')}
            </AkButton>
          )}

          <ViewToggle isTree={isTree} onChange={onChange} />
        </div>
      )}
    </div>
  );
}
