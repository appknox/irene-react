import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { ProjectSettingsHeader } from '@/features/projects/pages/project-settings/components/settings-header';
import { buildProjectSettingsTabs } from '@/features/projects/pages/project-settings/utils/tabs';
import { projectOptions } from '@/features/projects/queries/projects';
import { useOrganization } from '@/hooks/use-organization';
import { useServerConfiguration } from '@/hooks/use-server-configuration';
import type { ProjectSettingsTab } from '@/features/projects/pages/project-settings/utils/navigation';

interface ProjectSettingsPageProps {
  projectId: string;
  activeTab: ProjectSettingsTab;
  drawnTabs: readonly ProjectSettingsTab[];
  onTabChange: (tab: ProjectSettingsTab) => void;
  children: ReactNode;
}

/**
 * One project's settings: the header, and whichever tab is open below it.
 *
 * The header is the same on every tab, so it is drawn here rather than by each
 * tab, which is how the host composes them too. The project it names is read
 * once and shared by the tabs through the query cache.
 *
 * @param props.projectId - The project whose settings these are.
 * @param props.activeTab - Which tab is open.
 * @param props.drawnTabs - The tabs this screen draws itself; the rest are handed back to the host.
 * @param props.onTabChange - Called with the id of a drawn tab that was chosen.
 * @param props.children - The open tab's content.
 */
export function ProjectSettingsPage({
  projectId,
  activeTab,
  drawnTabs,
  onTabChange,
  children,
}: Readonly<ProjectSettingsPageProps>) {
  const { data: project } = useQuery(projectOptions(projectId));
  const upsellStatus = useOrganization().upsellStatus();
  const { isEnterprise } = useServerConfiguration();

  const tabs = buildProjectSettingsTabs(projectId, {
    isEnterprise,
    hidesDastUpsell: upsellStatus.dynamicScanAutomation,
  });

  return (
    <div data-test-project-settings>
      <ProjectSettingsHeader
        project={project}
        tabs={tabs}
        activeTab={activeTab}
        drawnTabs={drawnTabs}
        onTabChange={onTabChange}
      />

      {children}
    </div>
  );
}
