import { useQuery } from '@tanstack/react-query';

import { akMT } from '@irene/translations/intl';
import { AkRouteBreadcrumbs } from '@irene/ui/ak-route-breadcrumbs';
import { AkTabs, AkTabsContent, AkTabsList, AkTabsTrigger } from '@irene/ui/ak-tabs';
import { AkTypography } from '@irene/ui/ak-typography';
import type { SbomComponent } from '@irene/api/services/sbom';

import {
  sbomComponentQuery,
  sbomFileQuery,
  sbomKeys,
  sbomProjectQuery,
} from '@/features/sbom/queries/sbom';

import { SbomAnchor } from '@/features/sbom/components/sbom-anchor';
import { useSbomNavigation, type SbomTarget } from '@/features/sbom/contexts/navigation-context';
import { useDropOnLeave } from '@/features/sbom/hooks/use-drop-on-leave';
import { isMLModel, useSbomFile, useSbomProject } from '@/relations/sbom';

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

/** The records the page is drawn from; each waits on the one before it. */
function useComponentRecords(componentId: string) {
  const component = useQuery(sbomComponentQuery(componentId));

  const file = useQuery({
    ...sbomFileQuery(component.data?.fileId ?? ''),
    enabled: component.data !== undefined,
  });

  const project = useQuery({
    ...sbomProjectQuery(file.data?.projectId ?? ''),
    enabled: file.data !== undefined,
  });

  const { app } = useSbomProject(project.data, { app: true });

  /* A pushed scan is read again, so one that has become outdated loses its tree at once. */
  useSbomFile(file.data, { updates: true });

  return { component: component.data, file: file.data, project: project.data, app };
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
  const { component, file, project, app } = useComponentRecords(componentId);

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
