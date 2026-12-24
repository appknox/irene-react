import { useEffect, useState } from 'react';

import { akMT } from '@irene/translations/intl';
import { AkButton } from '@irene/ui/ak-button';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkIconButton } from '@irene/ui/ak-icon-button';
import { AkInput } from '@irene/ui/ak-input';
import { cn } from '@irene/ui/cn';

import {
  listViewChange,
  treeViewChange,
  type ScanDetailsChange,
} from '@/features/sbom/utils/scan-details-changes';

import { SBOM_SEARCH_DEBOUNCE_MS, type ScanDetailsParams } from '@/features/sbom/utils/list-params';
import { useDebouncedValue } from '@/hooks/use-debounced-value';

/** The component search, handed on once the typing has stopped. */
function ComponentSearch({
  query,
  onCommit,
}: Readonly<{ query: string; onCommit: (query: string) => void }>) {
  const [typed, setTyped] = useState(query);
  const [shownQuery, setShownQuery] = useState(query);
  const settled = useDebouncedValue(typed, SBOM_SEARCH_DEBOUNCE_MS);

  /* The box follows a search the address changes by itself, such as when a tab clears it. */
  if (shownQuery !== query) {
    setShownQuery(query);
    setTyped(query);
  }

  useEffect(() => {
    if (settled === typed && typed !== query) {
      onCommit(typed);
    }
  }, [settled, typed, query, onCommit]);

  return (
    <div className="relative w-62.5">
      <AkIcon
        name="material-symbols:search"
        className="
          pointer-events-none absolute top-1/2 left-2 size-4.5 -translate-y-1/2
          text-foreground-muted
        "
      />

      <AkInput
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        placeholder={akMT('sbomModule.searchComponents')}
        aria-label={akMT('sbomModule.searchComponents')}
        className="pl-8"
        data-test-sbom-scan-search
      />
    </div>
  );
}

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
