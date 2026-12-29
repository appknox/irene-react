import { useNavigate, useParams } from '@tanstack/react-router';
import { Fragment, useEffect, type ReactNode } from 'react';

import { requestHostNavigation } from '@irene/ember-bridge/host-navigation';
import { AkRouteBreadcrumbs } from '@irene/ui/ak-route-breadcrumbs';

import {
  ALL_PROJECTS_PATH,
  dastScenarioPath,
  DRAWN_PROJECT_SETTINGS_TABS,
  projectSettingsPath,
  type ProjectSettingsTab,
} from '@/features/projects/pages/project-settings/utils/navigation';

import { ProjectSettingsPage } from '@/features/projects/pages/project-settings';
import { AnalysisSettings } from '@/features/projects/pages/project-settings/analysis';
import { DastAutomationSettings } from '@/features/projects/pages/project-settings/dast-automation';
import { DastScenarioPage } from '@/features/projects/pages/project-settings/dast-automation/scenario';
import { DastScenarioV2Page } from '@/features/projects/pages/project-settings/dast-automation/scenario-v2';
import { GeneralSettings } from '@/features/projects/pages/project-settings/general';
import { IntegrationsSettings } from '@/features/projects/pages/project-settings/integrations';

interface SettingsShellProps {
  tab: ProjectSettingsTab;
  children: (projectId: string) => ReactNode;
}

/**
 * The frame every tab is drawn in, wired to the screen's own router.
 *
 * The only router-aware part of the screen. A tab this app does not draw is
 * left to the strip, which hands the move back to the host.
 *
 * @param props.tab - Which tab is open.
 * @param props.children - The open tab's own content.
 */
function SettingsShell({ tab, children }: Readonly<SettingsShellProps>) {
  const navigate = useNavigate();
  const { projectId } = useParams({ strict: false });
  const openProjectId = projectId ?? '';

  return (
    <ProjectSettingsPage
      projectId={openProjectId}
      activeTab={tab}
      drawnTabs={DRAWN_PROJECT_SETTINGS_TABS}
      onTabChange={(next) => void navigate({ to: projectSettingsPath(openProjectId, next) })}
    >
      {children(openProjectId)}
    </ProjectSettingsPage>
  );
}

/** One project's general settings, routed by the screen's own router. */
export function ProjectSettingsRoute() {
  return (
    <SettingsShell tab="general">
      {(projectId) => <GeneralSettings projectId={projectId} />}
    </SettingsShell>
  );
}

/** One project's analysis settings, routed by the screen's own router. */
export function ProjectSettingsAnalysisRoute() {
  return (
    <SettingsShell tab="analysis">
      {(projectId) => <AnalysisSettings projectId={projectId} />}
    </SettingsShell>
  );
}

/** One project's integration settings, routed by the screen's own router. */
export function ProjectSettingsIntegrationsRoute() {
  return (
    <SettingsShell tab="integrations">
      {(projectId) => <IntegrationsSettings projectId={projectId} />}
    </SettingsShell>
  );
}

/** One project's DAST automation settings, routed by the screen's own router. */
export function ProjectSettingsDastAutomationRoute() {
  const navigate = useNavigate();

  return (
    <SettingsShell tab="dast-automation">
      {(projectId) => (
        <DastAutomationSettings
          projectId={projectId}
          onOpenScenario={(scenarioId) =>
            void navigate({ to: dastScenarioPath(projectId, scenarioId, 'v1') })
          }
          onOpenScenarioV2={(scenarioId) =>
            void navigate({ to: dastScenarioPath(projectId, scenarioId, 'v2') })
          }
        />
      )}
    </SettingsShell>
  );
}

/** One first-generation DAST scenario, routed by the screen's own router. */
export function ProjectSettingsDastScenarioRoute() {
  const navigate = useNavigate();
  const { projectId, id } = useParams({ strict: false });
  const openProjectId = projectId ?? '';

  return (
    <Fragment>
      <div className="py-3.5">
        <AkRouteBreadcrumbs />
      </div>

      <DastScenarioPage
        projectId={openProjectId}
        scenarioId={id ?? ''}
        onDeleted={() =>
          void navigate({ to: projectSettingsPath(openProjectId, 'dast-automation') })
        }
      />
    </Fragment>
  );
}

/** One second-generation DAST scenario, routed by the screen's own router. */
export function ProjectSettingsDastScenarioV2Route() {
  const navigate = useNavigate();
  const { projectId, id } = useParams({ strict: false });
  const openProjectId = projectId ?? '';

  return (
    <Fragment>
      <div className="py-3.5">
        <AkRouteBreadcrumbs />
      </div>

      <DastScenarioV2Page
        projectId={openProjectId}
        scenarioId={id ?? ''}
        onDeleted={() =>
          void navigate({ to: projectSettingsPath(openProjectId, 'dast-automation') })
        }
      />
    </Fragment>
  );
}

/**
 * What the screen shows when its address names no project.
 *
 * The host only mounts this screen from a settings route, so the address always
 * names one. Reaching this means the mount is wrong, and the reader is returned
 * to the listing rather than left on an empty frame.
 */
export function ProjectSettingsFallback() {
  useEffect(() => {
    requestHostNavigation(ALL_PROJECTS_PATH);
  }, []);

  return null;
}
