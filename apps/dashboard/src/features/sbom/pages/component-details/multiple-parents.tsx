import { akMT } from '@irene/translations/intl';
import { AkIcon } from '@irene/ui/ak-icon';
import { AkTypography } from '@irene/ui/ak-typography';
import type { SbomComponent } from '@irene/api/services/sbom';

import { SbomAnchor } from '@/features/sbom/components/sbom-anchor';
import { useSbomNavigation, type SbomTarget } from '@/features/sbom/contexts/navigation-context';
import { componentPurl } from '@/features/sbom/utils/purl';

/** Props for the `SbomMultipleParents` component. */
interface SbomMultipleParentsProps {
  parents: SbomComponent[];
  projectId: string;
  fileId: string;
}

/**
 * The parents the tree does not start from, each a link to its own overview.
 *
 * @param props.parents - The parents to list.
 * @param props.projectId - The SBOM project in the address.
 * @param props.fileId - The scan in the address.
 */
export function SbomMultipleParents({
  parents,
  projectId,
  fileId,
}: Readonly<SbomMultipleParentsProps>) {
  const navigation = useSbomNavigation();

  return (
    <div
      className="mx-3.5 mb-3.5 rounded-xs border border-border"
      data-test-sbom-component-multiple-parents
    >
      <div className="flex items-center gap-1.75 border-b border-border bg-neutral-100 px-3.5 py-1.75">
        <AkIcon name="material-symbols:description-outline" />

        <AkTypography variant="h6" fontWeight="medium">
          {akMT('multipleParents')}
        </AkTypography>
      </div>

      <div className="flex flex-col gap-3.5 p-3.5">
        {parents.map((parent) => {
          const target: SbomTarget = {
            page: 'componentDetails',
            tab: 'overview',
            projectId,
            fileId,
            componentId: parent.id,
            parentId: '0',
          };

          return (
            <div key={parent.id} className="flex items-center gap-1.75">
              <AkIcon name="material-symbols:east" />

              <SbomAnchor
                href={navigation.hrefOf(target)}
                onOpen={() => navigation.open(target)}
                className="font-mono underline"
                data-test-sbom-component-parent-link
              >
                {componentPurl(parent)}
              </SbomAnchor>
            </div>
          );
        })}
      </div>
    </div>
  );
}
