import { akMT } from '@irene/translations/intl';
import { AkRouteBreadcrumbs } from '@irene/ui/ak-route-breadcrumbs';
import { AkTabs, AkTabsContent, AkTabsList, AkTabsTrigger } from '@irene/ui/ak-tabs';
import { AkTypography } from '@irene/ui/ak-typography';
import type { SbomComponent } from '@irene/api/services/sbom';

import { SbomAnchor } from '@/features/sbom/components/sbom-anchor';
import { useSbomNavigation, type SbomTarget } from '@/features/sbom/contexts/navigation-context';
import { useSbomComponentRecords } from '@/features/sbom/hooks/use-component-records';
import { useDropOnLeave } from '@/features/sbom/hooks/use-drop-on-leave';
import { sbomKeys } from '@/features/sbom/queries/keys';
import { isMLModel } from '@/relations/sbom';

import { SbomComponentOverview } from './overview-tab';
import { SbomComponentPageSkeleton } from './page-skeleton';
import { SbomComponentVulnerabilities } from './vulnerabilities-tab';

type ComponentTab = 'overview' | 'vulnerabilities';

/** The bom-ref up to its last colon, then the name. */
const headingOf = ({ bomRef, name }: SbomComponent) =>
  `${bomRef.substring(0, bomRef.lastIndexOf(':'))}  :  ${name}`;

/** Props for the `SbomComponentDetailsPage` component. */
interface SbomComponentDetailsPageProps {
  /** The SBOM project, scan, component and parent in the address; parent `'0'` for none. */
  projectId: string;
  fileId: string;
  componentId: string;
  parentId: string;
  tab: ComponentTab;
}

/** The tabs, each a link that keeps the parent; an ML model has no vulnerabilities tab. */
function ComponentTabs({
  component,
  address,
}: Readonly<{ component: SbomComponent; address: Omit<SbomComponentDetailsPageProps, 'tab'> }>) {
  const navigation = useSbomNavigation();

  const tabs: ComponentTab[] = isMLModel(component.type)
    ? ['overview']
    : ['overview', 'vulnerabilities'];

  return (
    <AkTabsList>
      {tabs.map((tab) => {
        const target: SbomTarget = { page: 'componentDetails', ...address, tab };

        return (
          <AkTabsTrigger key={tab} value={tab} asChild>
            <SbomAnchor
              href={navigation.hrefOf(target)}
              onOpen={() => navigation.open(target)}
              data-test-sbom-component-tab={tab}
            >
              {akMT(tab)}
            </SbomAnchor>
          </AkTabsTrigger>
        );
      })}
    </AkTabsList>
  );
}

/**
 * One component of a scan: its facts and place in the dependency tree, or its
 * vulnerabilities. The component is read when the page is opened and dropped
 * when it is left.
 *
 * @param props.projectId - The SBOM project.
 * @param props.fileId - The scan.
 * @param props.componentId - The component.
 * @param props.parentId - The parent it was opened under.
 * @param props.tab - Which tab is shown.
 */
export function SbomComponentDetailsPage({
  tab,
  ...address
}: Readonly<SbomComponentDetailsPageProps>) {
  const { componentId, projectId, fileId, parentId } = address;
  const { component, file, project, app } = useSbomComponentRecords(componentId);

  useDropOnLeave(sbomKeys.component(componentId), sbomKeys.parents(componentId));

  if (!component || !file || !project) {
    return <SbomComponentPageSkeleton />;
  }

  return (
    <div className="flex w-full flex-col" data-test-sbom-component-page>
      <div className="pt-3.5 pb-5.25">
        <AkRouteBreadcrumbs />
      </div>

      <div className="py-1.75">
        <div className="rounded-xs border border-border bg-background p-3.5">
          <AkTypography variant="h5" className="mt-1 font-mono" data-test-sbom-component-title>
            {headingOf(component)}
          </AkTypography>
        </div>

        <AkTabs value={tab} activationMode="manual" className="mt-5.25 gap-0">
          <ComponentTabs component={component} address={address} />

          <AkTabsContent value={tab}>
            {tab === 'overview' ? (
              <SbomComponentOverview
                component={component}
                file={file}
                packageName={app?.package_name ?? project.packageName}
                projectId={projectId}
                fileId={fileId}
                parentId={parentId}
              />
            ) : (
              <SbomComponentVulnerabilities component={component} address={address} />
            )}
          </AkTabsContent>
        </AkTabs>
      </div>
    </div>
  );
}
