import { akMT } from '@irene/translations/intl';
import { AkTypography } from '@irene/ui/ak-typography';
import type { SbomComponent, SbomFile } from '@irene/api/services/sbom';

import { SbomComponentSummary } from '@/features/sbom/components/component-summary';
import { SbomTreeSkeleton } from '@/features/sbom/components/component-tree/tree-skeleton';
import { isMLModel } from '@/relations/sbom';

import { SbomFocusedTree } from './focused-tree';
import { SbomMultipleParents } from './multiple-parents';
import { useParentCheck } from './parent-check';

/** Props for the `SbomComponentOverview` component. */
interface SbomComponentOverviewProps {
  component: SbomComponent;
  file: SbomFile;
  packageName: string;
  /** The SBOM project, scan and parent in the address. */
  projectId: string;
  fileId: string;
  parentId: string;
}

/**
 * The component's facts and, unless it is an ML model or its scan is outdated,
 * its place in the dependency tree. The parent in the address is checked either
 * way.
 *
 * @param props.component - The component.
 * @param props.file - Its scan.
 * @param props.packageName - Names the tree.
 */
export function SbomComponentOverview({
  component,
  file,
  packageName,
  projectId,
  fileId,
  parentId,
}: Readonly<SbomComponentOverviewProps>) {
  const check = useParentCheck({
    component,
    parentId,
    projectId: file.projectId,
    fileId: file.id,
  });

  const showTree = !isMLModel(component.type) && !file.isOutdated;

  return (
    <div className="flex flex-col">
      <div className="mt-3.5 rounded-xs border border-border bg-background">
        <div className="border-b border-border bg-neutral-100 px-3.5 py-1.75">
          <AkTypography variant="h6" fontWeight="medium">
            {akMT('sbomModule.componentDetails')}
          </AkTypography>
        </div>

        <div className="p-1.75">
          <SbomComponentSummary component={component} />
        </div>
      </div>

      {showTree && (
        <div className="mt-5.25 flex flex-col" data-test-sbom-component-tree>
          <div className="rounded-t-xs border border-b-0 border-border bg-neutral-100 px-3.5 py-1.75">
            <AkTypography variant="h6" fontWeight="medium" data-test-sbom-component-tree-title>
              {akMT('dependencyTree')}
            </AkTypography>
          </div>

          {check.isChecking ? (
            <SbomTreeSkeleton isFocused />
          ) : (
            <SbomFocusedTree
              key={check.rootParentId}
              file={file}
              packageName={packageName}
              componentId={component.id}
              rootParentId={check.rootParentId}
              multipleParents={
                check.hasMultipleParents && (
                  <SbomMultipleParents
                    parents={check.otherParents}
                    projectId={projectId}
                    fileId={fileId}
                  />
                )
              }
            />
          )}
        </div>
      )}
    </div>
  );
}
