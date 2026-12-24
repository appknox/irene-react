import { Button } from 'react-aria-components/Button';

import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTooltip } from '@irene/ui/ak-tooltip';
import { cn } from '@irene/ui/cn';
import type { SbomComponent } from '@irene/api/services/sbom';

import { SbomComponentStatus } from '@/features/sbom/components/component-status';
import { SbomReachabilityStatus } from '@/features/sbom/components/reachability-status';

import { SbomTreeConnectors } from './connectors';
import { useSbomTree } from './tree-context';

/** The button that opens and closes a node's dependencies. */
function Expander({ isExpanded }: Readonly<{ isExpanded: boolean }>) {
  const { isLoadingChildren } = useSbomTree();

  return (
    /*
      irene disables every expander while any node is loading. Its queries cannot
      overwrite each other here, but the guard is ported; pending, unlike
      disabled, keeps the focus where it is.
    */
    <Button
      slot="chevron"
      isPending={isLoadingChildren}
      aria-label={isExpanded ? akMT('collapse') : akMT('expand')}
      aria-expanded={isExpanded}
      className="
        absolute top-1.75 -left-2.5 z-10 inline-flex size-5 cursor-pointer items-center
        justify-center rounded-xs bg-background text-foreground-muted outline-none
        data-focus-visible:ring-2 data-focus-visible:ring-ring
      "
      data-test-sbom-tree-expander
    >
      <AkIcon
        name={isExpanded ? 'material-symbols:indeterminate-check-box' : 'material-symbols:add-box'}
        className="size-5"
      />
    </Button>
  );
}

/** The mark beside the component the tree is focused on. */
function ReturnMark() {
  const label = akMT('highlightedNodeTooltip');

  return (
    <AkTooltip title={<span data-test-sbom-tree-return-tooltip>{label}</span>} arrow side="right">
      <button
        type="button"
        aria-label={label}
        className="inline-flex shrink-0 rounded-full bg-black p-0.5 text-white"
        data-test-sbom-tree-return
      >
        <AkIcon name="material-symbols:keyboard-return" className="size-4" />
      </button>
    </AkTooltip>
  );
}

/** Props for the `SbomTreeNodeContent` component. */
interface SbomTreeNodeContentProps {
  component: SbomComponent;
  purl: string;
  /** The immediate parent, `'0'` at a root. */
  parentId: string;
  guides: boolean[];
  isExpanded: boolean;
  isHighlighted: boolean;
}

/**
 * One row of the tree: its lines and expander, the component's PURL, which
 * opens its details, and what it stands at.
 */
export function SbomTreeNodeContent({
  component,
  purl,
  parentId,
  guides,
  isExpanded,
  isHighlighted,
}: Readonly<SbomTreeNodeContentProps>) {
  const { showReachability, onOpen } = useSbomTree();
  const verdict = component.reachability?.verdict;

  return (
    <div className="flex h-8.5 w-max items-center gap-3.5 pr-3.5 pl-10.25">
      <SbomTreeConnectors guides={guides}>
        {component.dependencyCount > 0 && <Expander isExpanded={isExpanded} />}
      </SbomTreeConnectors>

      <Button
        onPress={() => onOpen(component, parentId)}
        data-highlighted={isHighlighted}
        className={cn(
          `
            cursor-pointer rounded-sm font-mono whitespace-nowrap outline-none
            [font-variant-ligatures:none]
            data-focus-visible:ring-2 data-focus-visible:ring-ring
            data-hovered:underline
          `,
          isHighlighted && 'bg-black px-1.25 py-0.5 text-white data-hovered:no-underline'
        )}
        data-test-sbom-tree-label
      >
        {purl}
      </Button>

      <div className="flex items-center gap-1.75">
        <SbomComponentStatus component={component} />

        {showReachability && verdict && <SbomReachabilityStatus verdict={verdict} compact />}
      </div>

      {isHighlighted && <ReturnMark />}
    </div>
  );
}
