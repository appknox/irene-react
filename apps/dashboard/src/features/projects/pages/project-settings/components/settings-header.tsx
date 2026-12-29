import { openThroughHost } from '@irene/ember-bridge/host-navigation';
import { akMT } from '@irene/translations/intl';
import { AkAppIcon } from '@irene/ui/ak-app-icon';
import { AkPlatformIcon } from '@irene/ui/ak-platform-icon';
import { AkRouteBreadcrumbs } from '@irene/ui/ak-route-breadcrumbs';
import { AkTabs, AkTabsList, AkTabsTrigger } from '@irene/ui/ak-tabs';
import { AkTypography } from '@irene/ui/ak-typography';
import type { ApiProject } from '@irene/api/services/project';

import type { ProjectSettingsTab } from '@/features/projects/pages/project-settings/utils/navigation';
import type { ProjectSettingsTabItem } from '@/features/projects/pages/project-settings/utils/tabs';

interface ProjectCardProps {
  project: ApiProject | undefined;
}

/**
 * The project the settings are of: its icon, package name, id and platform.
 *
 * @param props.project - The project, absent while it loads.
 */
function ProjectCard({ project }: Readonly<ProjectCardProps>) {
  return (
    <div
      className="flex items-center rounded-xs border border-border bg-background p-3.5 shadow-8"
      data-test-project-settings-header-details
    >
      <div className="flex w-full items-center justify-between gap-5.25">
        <AkAppIcon
          src={project?.last_file?.icon_url ?? ''}
          alt=""
          className="size-9.5 shrink-0 border border-border"
          data-test-project-settings-header-icon
        />

        <div className="flex w-full flex-col justify-between">
          <AkTypography
            variant="body1"
            color="textSecondary"
            data-test-project-settings-header-package-name
          >
            {project?.package_name}
          </AkTypography>

          <AkTypography
            tag="h2"
            variant="h6"
            color="textPrimary"
            data-test-project-settings-header-project-id
          >
            {akMT('projectID')} - {project?.id}
          </AkTypography>
        </div>
      </div>

      {project === undefined ? null : (
        <AkPlatformIcon platform={project.platform} data-test-project-settings-header-platform />
      )}
    </div>
  );
}

interface SettingsTabsProps {
  tabs: ProjectSettingsTabItem[];
  activeTab: ProjectSettingsTab;
  drawnTabs: readonly ProjectSettingsTab[];
  onTabChange: (tab: ProjectSettingsTab) => void;
}

/**
 * The strip of settings tabs.
 *
 * A tab this screen draws reports its own id; a tab the host still serves is an
 * anchor handed back to it, which keeps a modifier-click opening a new tab.
 *
 * @param props.tabs - The tabs on offer.
 * @param props.activeTab - Which one is open.
 * @param props.drawnTabs - The tabs this screen draws itself.
 * @param props.onTabChange - Called with the id of a drawn tab that was chosen.
 */
function SettingsTabs({ tabs, activeTab, drawnTabs, onTabChange }: Readonly<SettingsTabsProps>) {
  /*
    Radix reports the chosen tab as a string, so it is matched back to a tab this
    strip offers. A tab this screen does not draw is left to its anchor, which
    hands the move to the host: routing to it here would land on an address the
    screen holds no page for, and the reader would be sent to the listing.
  */
  const openDrawnTab = (value: string) => {
    const chosen = tabs.find((tab) => tab.id === value);

    if (chosen !== undefined && drawnTabs.includes(chosen.id)) {
      onTabChange(chosen.id);
    }
  };

  return (
    <AkTabs
      value={activeTab}
      onValueChange={openDrawnTab}
      activationMode="manual"
      className="mt-2.5"
    >
      <AkTabsList className="rounded-t-xs rounded-b-none border border-border bg-background shadow-6">
        {tabs.map((tab) =>
          drawnTabs.includes(tab.id) ? (
            <AkTabsTrigger key={tab.id} value={tab.id} data-test-project-settings-tab={tab.id}>
              {tab.label}
            </AkTabsTrigger>
          ) : (
            <AkTabsTrigger key={tab.id} value={tab.id} asChild>
              <a
                href={tab.path}
                onClick={openThroughHost(tab.path)}
                data-test-project-settings-tab={tab.id}
              >
                {tab.label}
              </a>
            </AkTabsTrigger>
          )
        )}
      </AkTabsList>
    </AkTabs>
  );
}

interface ProjectSettingsHeaderProps {
  project: ApiProject | undefined;
  tabs: ProjectSettingsTabItem[];
  activeTab: ProjectSettingsTab;
  drawnTabs: readonly ProjectSettingsTab[];
  onTabChange: (tab: ProjectSettingsTab) => void;
}

/**
 * The settings screen's header: the trail, the title, the project and the tabs.
 *
 * It sticks to the top of the screen as the tab below it scrolls, and is drawn
 * on the page's own background so the content does not show through it. The
 * offset matches the gutter the screen cancels, so nothing of the page is
 * visible above it.
 *
 * @param props.project - The project the settings are of, absent while it loads.
 * @param props.tabs - The tabs on offer.
 * @param props.activeTab - Which tab is open.
 * @param props.drawnTabs - The tabs this screen draws itself.
 * @param props.onTabChange - Called with the id of a drawn tab that was chosen.
 */
export function ProjectSettingsHeader({
  project,
  tabs,
  activeTab,
  drawnTabs,
  onTabChange,
}: Readonly<ProjectSettingsHeaderProps>) {
  return (
    <div className="sticky -top-1.75 z-10 bg-background-subtle">
      <div className="pt-3.5" data-test-project-settings-header-breadcrumbs>
        <AkRouteBreadcrumbs />
      </div>

      <div className="my-3.5" data-test-project-settings-header-text>
        <AkTypography tag="h1" variant="h5" gutterBottom>
          {akMT('settings')}
        </AkTypography>

        <AkTypography variant="body2" className="text-neutral-500">
          {akMT('projectSettings.headerText')}
        </AkTypography>
      </div>

      <ProjectCard project={project} />

      <SettingsTabs
        tabs={tabs}
        activeTab={activeTab}
        drawnTabs={drawnTabs}
        onTabChange={onTabChange}
      />
    </div>
  );
}
